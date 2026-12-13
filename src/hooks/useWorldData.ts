"use client";

import { useCallback, useEffect, useState } from "react";
import { feature, neighbors } from "topojson-client";
import type { GeometryCollection, Topology } from "topojson-specification";
import { COUNTRIES } from "@/data/countries";
import type { CountryFeature, WorldData } from "@/types/game";

export const WORLD_ATLAS_URL =
  "https://cdn.jsdelivr.net/npm/world-atlas@2/countries-110m.json";

/** ISO numeric code of Antarctica: removed from the map to save space. */
const ANTARCTICA_ID = 10;

type WorldTopology = Topology<{
  countries: GeometryCollection<{ name: string }>;
}>;

/** Module-level cache so the map is downloaded once per page load. */
let worldPromise: Promise<WorldData> | null = null;

function featureId(item: CountryFeature): number {
  return item.id === undefined ? Number.NaN : Number(item.id);
}

async function fetchWorld(): Promise<WorldData> {
  const response = await fetch(WORLD_ATLAS_URL);
  if (!response.ok) {
    throw new Error(`Map download failed (HTTP ${response.status}).`);
  }

  const topology = (await response.json()) as WorldTopology;
  if (!topology?.objects?.countries) {
    throw new Error("Unexpected map format received from the CDN.");
  }

  const countries = topology.objects.countries;
  const allFeatures = feature(topology, countries).features as CountryFeature[];
  // Same order as `countries.geometries`, so indexes line up.
  const neighborIndexes = neighbors(countries.geometries);

  const adjacency = new Map<number, number[]>();
  const idsOnMap = new Set<number>();

  allFeatures.forEach((item, index) => {
    const id = featureId(item);
    if (!Number.isFinite(id)) return; // e.g. Kosovo / Somaliland have no id
    idsOnMap.add(id);
    const borderIds = (neighborIndexes[index] ?? [])
      .map((neighborIndex) => featureId(allFeatures[neighborIndex]))
      .filter((neighborId) => Number.isFinite(neighborId));
    adjacency.set(id, borderIds);
  });

  const features = allFeatures.filter((item) => featureId(item) !== ANTARCTICA_ID);
  const playableIds = COUNTRIES.filter((country) => idsOnMap.has(country.id)).map(
    (country) => country.id,
  );

  if (playableIds.length < 30) {
    throw new Error("The map data does not contain enough countries to play.");
  }

  return { features, adjacency, playableIds };
}

export type WorldStatus = "loading" | "ready" | "error";

export interface UseWorldData {
  data: WorldData | null;
  status: WorldStatus;
  error: string | null;
  retry: () => void;
}

export function useWorldData(): UseWorldData {
  const [data, setData] = useState<WorldData | null>(null);
  const [status, setStatus] = useState<WorldStatus>("loading");
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;
    setStatus("loading");
    setError(null);

    if (!worldPromise) {
      worldPromise = fetchWorld();
    }

    worldPromise
      .then((world) => {
        if (cancelled) return;
        setData(world);
        setStatus("ready");
      })
      .catch((reason: unknown) => {
        worldPromise = null; // allow a retry to hit the network again
        if (cancelled) return;
        setError(reason instanceof Error ? reason.message : "Unknown error.");
        setStatus("error");
      });

    return () => {
      cancelled = true;
    };
  }, [attempt]);

  const retry = useCallback(() => setAttempt((value) => value + 1), []);

  return { data, status, error, retry };
}
