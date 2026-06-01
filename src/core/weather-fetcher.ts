import type { Units } from "../types/config.js";
import type { Forecast, OpenMeteoForecastResponse } from "../types/weather.js";

const FORECAST_URL = "https://api.open-meteo.com/v1/forecast";

export async function fetchForecast(
  lat: number,
  lon: number,
  days: number,
  units: Units,
  includeHourly: boolean = days === 1,
): Promise<Forecast> {
  const url = new URL(FORECAST_URL);
  url.searchParams.set("latitude", lat.toString());
  url.searchParams.set("longitude", lon.toString());
  url.searchParams.set(
    "current",
    "temperature_2m,apparent_temperature,relative_humidity_2m,wind_speed_10m,wind_direction_10m,weather_code",
  );
  url.searchParams.set(
    "daily",
    "weather_code,temperature_2m_max,temperature_2m_min,precipitation_sum,wind_speed_10m_max,sunrise,sunset",
  );

  if (includeHourly) {
    url.searchParams.set(
      "hourly",
      "temperature_2m,precipitation_probability,weather_code",
    );
  }

  url.searchParams.set("timezone", "auto");
  url.searchParams.set("forecast_days", days.toString());
  url.searchParams.set(
    "temperature_unit",
    units === "imperial" ? "fahrenheit" : "celsius",
  );
  url.searchParams.set("wind_speed_unit", units === "imperial" ? "mph" : "kmh");
  url.searchParams.set(
    "precipitation_unit",
    units === "imperial" ? "inch" : "mm",
  );

  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(
      `Forecast API request failed: ${res.status} ${res.statusText}`,
    );
  }

  const raw = (await res.json()) as OpenMeteoForecastResponse;

  return {
    timezone: raw.timezone,
    current: {
      time: raw.current.time,
      temperature: raw.current.temperature_2m,
      apparentTemperature: raw.current.apparent_temperature,
      humidity: raw.current.relative_humidity_2m,
      windSpeed: raw.current.wind_speed_10m,
      windDirection: raw.current.wind_direction_10m,
      weatherCode: raw.current.weather_code,
    },
    daily: raw.daily.time.map((date, i) => ({
      date,
      weatherCode: raw.daily.weather_code[i],
      tempMax: raw.daily.temperature_2m_max[i],
      tempMin: raw.daily.temperature_2m_min[i],
      precipitation: raw.daily.precipitation_sum[i],
      windMax: raw.daily.wind_speed_10m_max[i],
      sunrise: raw.daily.sunrise[i],
      sunset: raw.daily.sunset[i],
    })),
    hourly: raw.hourly
      ? ((h) =>
          h.time.map((time, i) => ({
            time,
            temperature: h.temperature_2m[i],
            precipitationProbability: h.precipitation_probability[i],
            weatherCode: h.weather_code[i],
          })))(raw.hourly)
      : undefined,
  };
}
