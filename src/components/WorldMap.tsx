"use client";

import {
  memo,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
} from "react";
import { geoGraticule10, geoNaturalEarth1, geoPath } from "d3-geo";
import type { GeoSphere } from "d3-geo";
import { Maximize2, ZoomIn, ZoomOut } from "lucide-react";
import { getCountry } from "@/data/countries";
import type {
  CaptureFlash,
  CountryFeature,
  OwnerMap,
  WrongFlash,
} from "@/types/game";

const MAP_WIDTH = 960;
const MAP_HEIGHT = 500;
const MIN_ZOOM = 1;
const MAX_ZOOM = 8;
const DRAG_THRESHOLD_PX = 5;

const COLORS = {
  neutral: "#1e293b",
  unplayable: "#131c2d",
  player: "#06b6d4",
  bot: "#f43f5e",
  neutralStroke: "#475569",
  playerStroke: "#a5f3fc",
  botStroke: "#fecdd3",
  target: "#f59e0b",
  botTarget: "#fb7185",
} as const;

const SPHERE: GeoSphere = { type: "Sphere" };

interface ViewTransform {
  k: number;
  x: number;
  y: number;
}

interface RenderedCountry {
  key: string;
  /** ISO numeric id, or null for map features without one (Kosovo, Somaliland...). */
  id: number | null;
  d: string;
  /** Name from the topology (used for countries outside the catalogue). */
  atlasName: string;
}

const clamp = (value: number, min: number, max: number): number =>
  Math.min(max, Math.max(min, value));

/** Keeps the map covering the whole viewport while zoomed. */
function clampView(view: ViewTransform): ViewTransform {
  return {
    k: view.k,
    x: clamp(view.x, MAP_WIDTH - MAP_WIDTH * view.k, 0),
    y: clamp(view.y, MAP_HEIGHT - MAP_HEIGHT * view.k, 0),
  };
}

/* ---------------------------------------------------------------- paths */

interface CountryPathProps {
  index: number;
  d: string;
  fill: string;
  stroke: string;
  hoverable: boolean;
  glow: "player" | "bot" | null;
}

/** Memoised so hover / zoom updates never re-render all ~175 paths. */
const CountryPath = memo(function CountryPath({
  index,
  d,
  fill,
  stroke,
  hoverable,
  glow,
}: CountryPathProps) {
  const className = [
    "map-country",
    hoverable ? "map-country-hoverable" : "",
    glow === "player" ? "glow-player" : "",
    glow === "bot" ? "glow-bot" : "",
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <path
      data-idx={index}
      d={d}
      fill={fill}
      stroke={stroke}
      strokeWidth={glow ? 0.9 : 0.5}
      strokeLinejoin="round"
      vectorEffect="non-scaling-stroke"
      className={className}
    />
  );
});

/* ------------------------------------------------------------ component */

export interface WorldMapProps {
  features: CountryFeature[];
  owners: OwnerMap;
  playableIds: ReadonlySet<number>;
  /** Pulsing amber outline (hint) for the player's current question. */
  targetId: number | null;
  /** Dashed crimson outline for the territory the bot is working on. */
  botTargetId: number | null;
  /** Hides country names in tooltips (Map Click mode). */
  hideNames: boolean;
  /** When true, clicking a country is reported to `onCountryClick`. */
  interactive: boolean;
  lastCapture: CaptureFlash | null;
  wrongFlash: WrongFlash | null;
  onCountryClick: (countryId: number) => void;
}

function WorldMap({
  features,
  owners,
  playableIds,
  targetId,
  botTargetId,
  hideNames,
  interactive,
  lastCapture,
  wrongFlash,
  onCountryClick,
}: WorldMapProps) {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const tooltipRef = useRef<HTMLDivElement | null>(null);
  const dragMovedRef = useRef(false);
  const dragCleanupRef = useRef<(() => void) | null>(null);

  const [view, setView] = useState<ViewTransform>({ k: 1, x: 0, y: 0 });
  const [hoverIndex, setHoverIndex] = useState<number | null>(null);
  const [dragging, setDragging] = useState(false);

  /* ------------------------------------------------------- projection */

  const projected = useMemo(() => {
    const projection = geoNaturalEarth1().fitExtent(
      [
        [8, 8],
        [MAP_WIDTH - 8, MAP_HEIGHT - 8],
      ],
      SPHERE,
    );
    const pathGenerator = geoPath(projection);

    const countries: RenderedCountry[] = [];
    features.forEach((item, index) => {
      const d = pathGenerator(item);
      if (!d) return;
      const numericId = item.id === undefined ? Number.NaN : Number(item.id);
      countries.push({
        key: `${item.id ?? "x"}-${index}`,
        id: Number.isFinite(numericId) ? numericId : null,
        d,
        atlasName: item.properties?.name ?? "Unknown",
      });
    });

    return {
      countries,
      sphere: pathGenerator(SPHERE) ?? "",
      graticule: pathGenerator(geoGraticule10()) ?? "",
    };
  }, [features]);

  const pathById = useMemo(() => {
    const lookup = new Map<number, string>();
    projected.countries.forEach((country) => {
      if (country.id !== null) lookup.set(country.id, country.d);
    });
    return lookup;
  }, [projected]);

  /* --------------------------------------------------------- zoom/pan */

  const clientToSvg = useCallback((clientX: number, clientY: number) => {
    const svg = svgRef.current;
    if (!svg) return null;
    const rect = svg.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return null;
    const scale = Math.min(rect.width / MAP_WIDTH, rect.height / MAP_HEIGHT);
    const offsetX = (rect.width - MAP_WIDTH * scale) / 2;
    const offsetY = (rect.height - MAP_HEIGHT * scale) / 2;
    return {
      x: (clientX - rect.left - offsetX) / scale,
      y: (clientY - rect.top - offsetY) / scale,
      scale,
    };
  }, []);

  const zoomAt = useCallback(
    (clientX: number, clientY: number, factor: number) => {
      const point = clientToSvg(clientX, clientY);
      if (!point) return;
      setView((current) => {
        const k = clamp(current.k * factor, MIN_ZOOM, MAX_ZOOM);
        const ratio = k / current.k;
        return clampView({
          k,
          x: point.x - (point.x - current.x) * ratio,
          y: point.y - (point.y - current.y) * ratio,
        });
      });
    },
    [clientToSvg],
  );

  const zoomCenter = useCallback(
    (factor: number) => {
      const svg = svgRef.current;
      if (!svg) return;
      const rect = svg.getBoundingClientRect();
      zoomAt(rect.left + rect.width / 2, rect.top + rect.height / 2, factor);
    },
    [zoomAt],
  );

  // React registers wheel listeners as passive, so preventDefault needs a native listener.
  useEffect(() => {
    const svg = svgRef.current;
    if (!svg) return undefined;
    const onWheel = (event: WheelEvent) => {
      event.preventDefault();
      zoomAt(event.clientX, event.clientY, Math.exp(-event.deltaY * 0.0015));
    };
    svg.addEventListener("wheel", onWheel, { passive: false });
    return () => svg.removeEventListener("wheel", onWheel);
  }, [zoomAt]);

  useEffect(() => () => dragCleanupRef.current?.(), []);

  const handlePointerDown = (event: ReactPointerEvent<SVGSVGElement>) => {
    if (event.button !== 0 || dragCleanupRef.current) return;

    const pointerId = event.pointerId;
    const start = { x: event.clientX, y: event.clientY };
    let last = start;
    dragMovedRef.current = false;

    const onMove = (moveEvent: PointerEvent) => {
      if (moveEvent.pointerId !== pointerId) return;
      if (
        !dragMovedRef.current &&
        Math.hypot(moveEvent.clientX - start.x, moveEvent.clientY - start.y) <
          DRAG_THRESHOLD_PX
      ) {
        return;
      }
      if (!dragMovedRef.current) {
        dragMovedRef.current = true;
        setDragging(true);
        setHoverIndex(null);
      }
      const point = clientToSvg(moveEvent.clientX, moveEvent.clientY);
      const scale = point?.scale ?? 1;
      const dx = (moveEvent.clientX - last.x) / scale;
      const dy = (moveEvent.clientY - last.y) / scale;
      last = { x: moveEvent.clientX, y: moveEvent.clientY };
      setView((current) =>
        clampView({ k: current.k, x: current.x + dx, y: current.y + dy }),
      );
    };

    const cleanup = () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
      dragCleanupRef.current = null;
      setDragging(false);
    };

    function onUp(upEvent: PointerEvent) {
      if (upEvent.pointerId !== pointerId) return;
      cleanup();
    }

    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onUp);
    dragCleanupRef.current = cleanup;
  };

  /* ------------------------------------------- hover and click (delegated) */

  const indexFromEvent = (target: EventTarget): number | null => {
    if (!(target instanceof SVGElement)) return null;
    const raw = target.dataset.idx;
    if (raw === undefined) return null;
    const parsed = Number(raw);
    return Number.isInteger(parsed) ? parsed : null;
  };

  const handleCountryOver = (event: ReactPointerEvent<SVGGElement>) => {
    if (dragCleanupRef.current) return;
    const next = indexFromEvent(event.target);
    setHoverIndex((current) => (current === next ? current : next));
  };

  const handleCountryClick = (event: React.MouseEvent<SVGGElement>) => {
    if (dragMovedRef.current) {
      dragMovedRef.current = false;
      return;
    }
    if (!interactive) return;
    const index = indexFromEvent(event.target);
    if (index === null) return;
    const country = projected.countries[index];
    if (country?.id !== null && country?.id !== undefined) {
      onCountryClick(country.id);
    }
  };

  const handleContainerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    const container = containerRef.current;
    const tooltip = tooltipRef.current;
    if (!container || !tooltip) return;
    const rect = container.getBoundingClientRect();
    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;
    // Flip the tooltip to the left side near the right edge.
    const flip = x > rect.width - 220;
    tooltip.style.transform = `translate(${flip ? x - 12 : x + 14}px, ${y + 16}px) translateX(${flip ? "-100%" : "0"})`;
  };

  /* ------------------------------------------------------------ tooltip */

  const hovered = hoverIndex === null ? null : projected.countries[hoverIndex];
  const tooltip = useMemo(() => {
    if (!hovered) return null;
    const known = getCountry(hovered.id);
    const displayName = known?.name ?? hovered.atlasName;
    const owner = hovered.id === null ? undefined : owners[hovered.id];

    if (owner) {
      return {
        title: displayName,
        subtitle: owner === "player" ? "Conquered by you" : "Held by the Bot",
      };
    }
    if (hideNames) {
      return { title: "Unknown territory", subtitle: "Names are hidden in Map Click mode" };
    }
    if (hovered.id !== null && hovered.id === targetId) {
      return { title: "???", subtitle: "Your current objective" };
    }
    return {
      title: displayName,
      subtitle:
        hovered.id !== null && playableIds.has(hovered.id)
          ? "Neutral territory"
          : "Not part of this match",
    };
  }, [hovered, owners, hideNames, targetId, playableIds]);

  /* --------------------------------------------------------- rendering */

  const overlayPath = (id: number | null): string | undefined =>
    id === null ? undefined : pathById.get(id);

  const targetPath = overlayPath(targetId);
  const botTargetPath = overlayPath(botTargetId);
  const capturePath = overlayPath(lastCapture?.id ?? null);
  const wrongPath = overlayPath(wrongFlash?.id ?? null);

  return (
    <div
      ref={containerRef}
      className="relative h-full min-h-[260px] w-full overflow-hidden rounded-2xl border border-white/10 bg-[#050b18] shadow-[0_0_60px_-20px_rgba(6,182,212,0.35)]"
      onPointerMove={handleContainerMove}
      onPointerLeave={() => setHoverIndex(null)}
    >
      <svg
        ref={svgRef}
        viewBox={`0 0 ${MAP_WIDTH} ${MAP_HEIGHT}`}
        preserveAspectRatio="xMidYMid meet"
        className={`h-full w-full select-none ${dragging ? "cursor-grabbing" : "cursor-grab"}`}
        style={{ touchAction: "none" }}
        onPointerDown={handlePointerDown}
        role="img"
        aria-label="Interactive world map"
      >
        <defs>
          <radialGradient id="ocean-gradient" cx="50%" cy="45%" r="75%">
            <stop offset="0%" stopColor="#0c1a33" />
            <stop offset="100%" stopColor="#050b18" />
          </radialGradient>
        </defs>

        <rect width={MAP_WIDTH} height={MAP_HEIGHT} fill="url(#ocean-gradient)" />

        <g transform={`translate(${view.x} ${view.y}) scale(${view.k})`}>
          <path
            d={projected.sphere}
            fill="#0a1426"
            stroke="#1d3b63"
            strokeWidth={1}
            vectorEffect="non-scaling-stroke"
          />
          <path
            d={projected.graticule}
            fill="none"
            stroke="#1e293b"
            strokeWidth={0.4}
            opacity={0.55}
            vectorEffect="non-scaling-stroke"
            pointerEvents="none"
          />

          <g onPointerOver={handleCountryOver} onClick={handleCountryClick}>
            {projected.countries.map((country, index) => {
              const owner = country.id === null ? undefined : owners[country.id];
              const playable = country.id !== null && playableIds.has(country.id);
              const fill = owner
                ? owner === "player"
                  ? COLORS.player
                  : COLORS.bot
                : playable
                  ? COLORS.neutral
                  : COLORS.unplayable;
              const stroke = owner
                ? owner === "player"
                  ? COLORS.playerStroke
                  : COLORS.botStroke
                : COLORS.neutralStroke;
              return (
                <CountryPath
                  key={country.key}
                  index={index}
                  d={country.d}
                  fill={fill}
                  stroke={stroke}
                  hoverable={!owner && playable && interactive}
                  glow={owner ?? null}
                />
              );
            })}
          </g>

          {/* Highlight layer: always above the countries, never intercepts the pointer. */}
          <g pointerEvents="none" fill="none">
            {targetPath && (
              <path
                key={`target-${targetId}`}
                d={targetPath}
                fill={COLORS.target}
                fillOpacity={0.16}
                stroke={COLORS.target}
                strokeWidth={2.4}
                vectorEffect="non-scaling-stroke"
                className="anim-target"
              />
            )}
            {botTargetPath && (
              <path
                key={`bot-${botTargetId}`}
                d={botTargetPath}
                fill={COLORS.botTarget}
                fillOpacity={0.14}
                stroke={COLORS.botTarget}
                strokeWidth={2}
                vectorEffect="non-scaling-stroke"
                className="anim-bot-target"
              />
            )}
            {capturePath && lastCapture && (
              <path
                key={`capture-${lastCapture.at}`}
                d={capturePath}
                stroke={lastCapture.by === "player" ? "#67e8f9" : "#fda4af"}
                strokeWidth={5}
                vectorEffect="non-scaling-stroke"
                className="anim-ring"
              />
            )}
            {wrongPath && wrongFlash && (
              <path
                key={`wrong-${wrongFlash.at}`}
                d={wrongPath}
                stroke="#ef4444"
                fill="#ef4444"
                fillOpacity={0.35}
                strokeWidth={4}
                vectorEffect="non-scaling-stroke"
                className="anim-ring"
              />
            )}
          </g>
        </g>
      </svg>

      {/* Tooltip (position is updated imperatively to avoid re-renders). */}
      <div
        ref={tooltipRef}
        className={`pointer-events-none absolute left-0 top-0 z-20 min-w-[140px] rounded-lg border border-white/10 bg-slate-900/90 px-3 py-2 shadow-xl backdrop-blur-md transition-opacity duration-100 ${
          tooltip && !dragging ? "opacity-100" : "opacity-0"
        }`}
      >
        <p className="text-sm font-semibold text-white">{tooltip?.title}</p>
        <p className="text-xs text-slate-400">{tooltip?.subtitle}</p>
      </div>

      {/* Zoom controls */}
      <div className="absolute right-3 top-3 z-10 flex flex-col gap-1.5">
        {[
          { label: "Zoom in", icon: ZoomIn, onClick: () => zoomCenter(1.5) },
          { label: "Zoom out", icon: ZoomOut, onClick: () => zoomCenter(1 / 1.5) },
          {
            label: "Reset view",
            icon: Maximize2,
            onClick: () => setView({ k: 1, x: 0, y: 0 }),
          },
        ].map(({ label, icon: Icon, onClick }) => (
          <button
            key={label}
            type="button"
            aria-label={label}
            title={label}
            onClick={onClick}
            className="grid h-9 w-9 place-items-center rounded-lg border border-white/10 bg-slate-900/70 text-slate-200 backdrop-blur-md transition hover:border-cyan-400/50 hover:text-cyan-300 focus-visible:outline focus-visible:outline-2 focus-visible:outline-cyan-400"
          >
            <Icon className="h-4 w-4" />
          </button>
        ))}
      </div>

      {/* Legend */}
      <div className="pointer-events-none absolute bottom-3 left-3 z-10 flex flex-wrap items-center gap-x-4 gap-y-1 rounded-lg border border-white/10 bg-slate-900/70 px-3 py-1.5 text-xs text-slate-300 backdrop-blur-md">
        <span className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-sm bg-cyan-500 shadow-[0_0_8px_#06b6d4]" />
          You
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-sm bg-rose-500 shadow-[0_0_8px_#f43f5e]" />
          Bot
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-sm bg-slate-700" />
          Neutral
        </span>
      </div>
    </div>
  );
}

export default memo(WorldMap);
