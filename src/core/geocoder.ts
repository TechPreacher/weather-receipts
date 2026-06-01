import type {
  OpenMeteoGeocodingResult,
  ResolvedLocation,
} from "../types/weather.js";

const GEOCODING_URL = "https://geocoding-api.open-meteo.com/v1/search";

export async function resolveLocation(
  query: string,
): Promise<ResolvedLocation> {
  // Accept formats like "Zurich", "Zurich, CH", or "Zurich, Switzerland".
  // Open-Meteo's geocoding API expects the city in `name` only; we filter
  // multiple results by the optional second component locally.
  const parts = query
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  const name = parts[0];
  const countryFilter = parts[1]?.toUpperCase();

  const url = new URL(GEOCODING_URL);
  url.searchParams.set("name", name);
  url.searchParams.set("count", countryFilter ? "10" : "1");
  url.searchParams.set("language", "en");
  url.searchParams.set("format", "json");

  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(
      `Geocoding API request failed: ${res.status} ${res.statusText}`,
    );
  }

  const data = (await res.json()) as OpenMeteoGeocodingResult;
  const results = data.results ?? [];

  const hit = countryFilter
    ? (results.find(
        (r) =>
          r.country_code.toUpperCase() === countryFilter ||
          r.country.toUpperCase() === countryFilter,
      ) ?? results[0])
    : results[0];

  if (!hit) {
    throw new Error(`No location found for "${query}"`);
  }

  return {
    lat: hit.latitude,
    lon: hit.longitude,
    name: hit.name,
    country: hit.country_code,
    timezone: hit.timezone,
  };
}
