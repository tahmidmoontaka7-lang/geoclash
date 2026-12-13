/**
 * Country catalogue used by GeoClash.
 *
 * `id` is the ISO 3166-1 numeric code. It matches the feature `id` of every
 * country in world-atlas@2 (countries-110m.json). Map features without an entry
 * here are still drawn, but they are not part of the match.
 */

export type Continent =
  | "Africa"
  | "Asia"
  | "Europe"
  | "North America"
  | "South America"
  | "Oceania";

export interface Country {
  /** ISO 3166-1 numeric code (matches the world-atlas feature id). */
  id: number;
  /** ISO 3166-1 alpha-2 code, lower case (used by flagcdn.com). */
  iso2: string;
  name: string;
  capital: string;
  continent: Continent;
}

type ContinentCode = "AF" | "AS" | "EU" | "NA" | "SA" | "OC";

const CONTINENTS: Record<ContinentCode, Continent> = {
  AF: "Africa",
  AS: "Asia",
  EU: "Europe",
  NA: "North America",
  SA: "South America",
  OC: "Oceania",
};

type RawCountry = readonly [
  id: number,
  iso2: string,
  name: string,
  capital: string,
  continent: ContinentCode,
];

const RAW_COUNTRIES: readonly RawCountry[] = [
  // ---------------------------------------------------------------- Africa
  [12, "dz", "Algeria", "Algiers", "AF"],
  [24, "ao", "Angola", "Luanda", "AF"],
  [204, "bj", "Benin", "Porto-Novo", "AF"],
  [72, "bw", "Botswana", "Gaborone", "AF"],
  [854, "bf", "Burkina Faso", "Ouagadougou", "AF"],
  [108, "bi", "Burundi", "Gitega", "AF"],
  [120, "cm", "Cameroon", "Yaoundé", "AF"],
  [140, "cf", "Central African Republic", "Bangui", "AF"],
  [148, "td", "Chad", "N'Djamena", "AF"],
  [180, "cd", "DR Congo", "Kinshasa", "AF"],
  [178, "cg", "Republic of the Congo", "Brazzaville", "AF"],
  [384, "ci", "Côte d'Ivoire", "Yamoussoukro", "AF"],
  [262, "dj", "Djibouti", "Djibouti", "AF"],
  [818, "eg", "Egypt", "Cairo", "AF"],
  [226, "gq", "Equatorial Guinea", "Malabo", "AF"],
  [232, "er", "Eritrea", "Asmara", "AF"],
  [748, "sz", "Eswatini", "Mbabane", "AF"],
  [231, "et", "Ethiopia", "Addis Ababa", "AF"],
  [266, "ga", "Gabon", "Libreville", "AF"],
  [270, "gm", "Gambia", "Banjul", "AF"],
  [288, "gh", "Ghana", "Accra", "AF"],
  [324, "gn", "Guinea", "Conakry", "AF"],
  [624, "gw", "Guinea-Bissau", "Bissau", "AF"],
  [404, "ke", "Kenya", "Nairobi", "AF"],
  [426, "ls", "Lesotho", "Maseru", "AF"],
  [430, "lr", "Liberia", "Monrovia", "AF"],
  [434, "ly", "Libya", "Tripoli", "AF"],
  [450, "mg", "Madagascar", "Antananarivo", "AF"],
  [454, "mw", "Malawi", "Lilongwe", "AF"],
  [466, "ml", "Mali", "Bamako", "AF"],
  [478, "mr", "Mauritania", "Nouakchott", "AF"],
  [504, "ma", "Morocco", "Rabat", "AF"],
  [508, "mz", "Mozambique", "Maputo", "AF"],
  [516, "na", "Namibia", "Windhoek", "AF"],
  [562, "ne", "Niger", "Niamey", "AF"],
  [566, "ng", "Nigeria", "Abuja", "AF"],
  [646, "rw", "Rwanda", "Kigali", "AF"],
  [686, "sn", "Senegal", "Dakar", "AF"],
  [694, "sl", "Sierra Leone", "Freetown", "AF"],
  [706, "so", "Somalia", "Mogadishu", "AF"],
  [710, "za", "South Africa", "Pretoria", "AF"],
  [728, "ss", "South Sudan", "Juba", "AF"],
  [729, "sd", "Sudan", "Khartoum", "AF"],
  [834, "tz", "Tanzania", "Dodoma", "AF"],
  [768, "tg", "Togo", "Lomé", "AF"],
  [788, "tn", "Tunisia", "Tunis", "AF"],
  [800, "ug", "Uganda", "Kampala", "AF"],
  [894, "zm", "Zambia", "Lusaka", "AF"],
  [716, "zw", "Zimbabwe", "Harare", "AF"],

  // ------------------------------------------------------------------ Asia
  [4, "af", "Afghanistan", "Kabul", "AS"],
  [51, "am", "Armenia", "Yerevan", "AS"],
  [31, "az", "Azerbaijan", "Baku", "AS"],
  [50, "bd", "Bangladesh", "Dhaka", "AS"],
  [64, "bt", "Bhutan", "Thimphu", "AS"],
  [96, "bn", "Brunei", "Bandar Seri Begawan", "AS"],
  [116, "kh", "Cambodia", "Phnom Penh", "AS"],
  [156, "cn", "China", "Beijing", "AS"],
  [268, "ge", "Georgia", "Tbilisi", "AS"],
  [356, "in", "India", "New Delhi", "AS"],
  [360, "id", "Indonesia", "Jakarta", "AS"],
  [364, "ir", "Iran", "Tehran", "AS"],
  [368, "iq", "Iraq", "Baghdad", "AS"],
  [376, "il", "Israel", "Jerusalem", "AS"],
  [392, "jp", "Japan", "Tokyo", "AS"],
  [400, "jo", "Jordan", "Amman", "AS"],
  [398, "kz", "Kazakhstan", "Astana", "AS"],
  [414, "kw", "Kuwait", "Kuwait City", "AS"],
  [417, "kg", "Kyrgyzstan", "Bishkek", "AS"],
  [418, "la", "Laos", "Vientiane", "AS"],
  [422, "lb", "Lebanon", "Beirut", "AS"],
  [458, "my", "Malaysia", "Kuala Lumpur", "AS"],
  [496, "mn", "Mongolia", "Ulaanbaatar", "AS"],
  [104, "mm", "Myanmar", "Naypyidaw", "AS"],
  [524, "np", "Nepal", "Kathmandu", "AS"],
  [408, "kp", "North Korea", "Pyongyang", "AS"],
  [512, "om", "Oman", "Muscat", "AS"],
  [586, "pk", "Pakistan", "Islamabad", "AS"],
  [608, "ph", "Philippines", "Manila", "AS"],
  [634, "qa", "Qatar", "Doha", "AS"],
  [682, "sa", "Saudi Arabia", "Riyadh", "AS"],
  [410, "kr", "South Korea", "Seoul", "AS"],
  [144, "lk", "Sri Lanka", "Colombo", "AS"],
  [760, "sy", "Syria", "Damascus", "AS"],
  [158, "tw", "Taiwan", "Taipei", "AS"],
  [762, "tj", "Tajikistan", "Dushanbe", "AS"],
  [764, "th", "Thailand", "Bangkok", "AS"],
  [626, "tl", "Timor-Leste", "Dili", "AS"],
  [792, "tr", "Turkey", "Ankara", "AS"],
  [795, "tm", "Turkmenistan", "Ashgabat", "AS"],
  [784, "ae", "United Arab Emirates", "Abu Dhabi", "AS"],
  [860, "uz", "Uzbekistan", "Tashkent", "AS"],
  [704, "vn", "Vietnam", "Hanoi", "AS"],
  [887, "ye", "Yemen", "Sana'a", "AS"],

  // ---------------------------------------------------------------- Europe
  [8, "al", "Albania", "Tirana", "EU"],
  [40, "at", "Austria", "Vienna", "EU"],
  [112, "by", "Belarus", "Minsk", "EU"],
  [56, "be", "Belgium", "Brussels", "EU"],
  [70, "ba", "Bosnia and Herzegovina", "Sarajevo", "EU"],
  [100, "bg", "Bulgaria", "Sofia", "EU"],
  [191, "hr", "Croatia", "Zagreb", "EU"],
  [196, "cy", "Cyprus", "Nicosia", "EU"],
  [203, "cz", "Czechia", "Prague", "EU"],
  [208, "dk", "Denmark", "Copenhagen", "EU"],
  [233, "ee", "Estonia", "Tallinn", "EU"],
  [246, "fi", "Finland", "Helsinki", "EU"],
  [250, "fr", "France", "Paris", "EU"],
  [276, "de", "Germany", "Berlin", "EU"],
  [300, "gr", "Greece", "Athens", "EU"],
  [348, "hu", "Hungary", "Budapest", "EU"],
  [352, "is", "Iceland", "Reykjavík", "EU"],
  [372, "ie", "Ireland", "Dublin", "EU"],
  [380, "it", "Italy", "Rome", "EU"],
  [428, "lv", "Latvia", "Riga", "EU"],
  [440, "lt", "Lithuania", "Vilnius", "EU"],
  [442, "lu", "Luxembourg", "Luxembourg City", "EU"],
  [498, "md", "Moldova", "Chișinău", "EU"],
  [499, "me", "Montenegro", "Podgorica", "EU"],
  [528, "nl", "Netherlands", "Amsterdam", "EU"],
  [807, "mk", "North Macedonia", "Skopje", "EU"],
  [578, "no", "Norway", "Oslo", "EU"],
  [616, "pl", "Poland", "Warsaw", "EU"],
  [620, "pt", "Portugal", "Lisbon", "EU"],
  [642, "ro", "Romania", "Bucharest", "EU"],
  [643, "ru", "Russia", "Moscow", "EU"],
  [688, "rs", "Serbia", "Belgrade", "EU"],
  [703, "sk", "Slovakia", "Bratislava", "EU"],
  [705, "si", "Slovenia", "Ljubljana", "EU"],
  [724, "es", "Spain", "Madrid", "EU"],
  [752, "se", "Sweden", "Stockholm", "EU"],
  [756, "ch", "Switzerland", "Bern", "EU"],
  [804, "ua", "Ukraine", "Kyiv", "EU"],
  [826, "gb", "United Kingdom", "London", "EU"],

  // --------------------------------------------------------- North America
  [84, "bz", "Belize", "Belmopan", "NA"],
  [124, "ca", "Canada", "Ottawa", "NA"],
  [188, "cr", "Costa Rica", "San José", "NA"],
  [192, "cu", "Cuba", "Havana", "NA"],
  [214, "do", "Dominican Republic", "Santo Domingo", "NA"],
  [222, "sv", "El Salvador", "San Salvador", "NA"],
  [320, "gt", "Guatemala", "Guatemala City", "NA"],
  [332, "ht", "Haiti", "Port-au-Prince", "NA"],
  [340, "hn", "Honduras", "Tegucigalpa", "NA"],
  [388, "jm", "Jamaica", "Kingston", "NA"],
  [484, "mx", "Mexico", "Mexico City", "NA"],
  [558, "ni", "Nicaragua", "Managua", "NA"],
  [591, "pa", "Panama", "Panama City", "NA"],
  [840, "us", "United States", "Washington, D.C.", "NA"],

  // --------------------------------------------------------- South America
  [32, "ar", "Argentina", "Buenos Aires", "SA"],
  [68, "bo", "Bolivia", "Sucre", "SA"],
  [76, "br", "Brazil", "Brasília", "SA"],
  [152, "cl", "Chile", "Santiago", "SA"],
  [170, "co", "Colombia", "Bogotá", "SA"],
  [218, "ec", "Ecuador", "Quito", "SA"],
  [328, "gy", "Guyana", "Georgetown", "SA"],
  [600, "py", "Paraguay", "Asunción", "SA"],
  [604, "pe", "Peru", "Lima", "SA"],
  [740, "sr", "Suriname", "Paramaribo", "SA"],
  [858, "uy", "Uruguay", "Montevideo", "SA"],
  [862, "ve", "Venezuela", "Caracas", "SA"],

  // --------------------------------------------------------------- Oceania
  [36, "au", "Australia", "Canberra", "OC"],
  [242, "fj", "Fiji", "Suva", "OC"],
  [554, "nz", "New Zealand", "Wellington", "OC"],
  [598, "pg", "Papua New Guinea", "Port Moresby", "OC"],
  [90, "sb", "Solomon Islands", "Honiara", "OC"],
  [548, "vu", "Vanuatu", "Port Vila", "OC"],
];

export const COUNTRIES: readonly Country[] = RAW_COUNTRIES.map(
  ([id, iso2, name, capital, continentCode]) => ({
    id,
    iso2,
    name,
    capital,
    continent: CONTINENTS[continentCode],
  }),
);

export const COUNTRY_BY_ID: ReadonlyMap<number, Country> = new Map(
  COUNTRIES.map((country) => [country.id, country] as const),
);

/** Safe lookup that accepts null/undefined (useful for optional ids). */
export function getCountry(id: number | null | undefined): Country | undefined {
  return id === null || id === undefined ? undefined : COUNTRY_BY_ID.get(id);
}

/** High-resolution flag image URL served by flagcdn.com. */
export function getFlagUrl(iso2: string, width: 320 | 640 = 320): string {
  return `https://flagcdn.com/w${width}/${iso2}.png`;
}

/** Emoji flag built from regional indicator symbols (fallback when the image fails). */
export function flagEmoji(iso2: string): string {
  return Array.from(iso2.toUpperCase())
    .map((char) => String.fromCodePoint(0x1f1e6 + char.charCodeAt(0) - 65))
    .join("");
}
