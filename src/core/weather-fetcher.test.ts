import { afterEach, describe, expect, it, vi } from "vitest";
import { fetchForecast } from "./weather-fetcher.js";
import type { OpenMeteoForecastResponse } from "../types/weather.js";

const SAMPLE_RESPONSE: OpenMeteoForecastResponse = {
  latitude: 47.37,
  longitude: 8.55,
  timezone: "Europe/Zurich",
  current: {
    time: "2026-06-01T17:00",
    temperature_2m: 24.3,
    apparent_temperature: 22.8,
    relative_humidity_2m: 36,
    wind_speed_10m: 8,
    wind_direction_10m: 288,
    weather_code: 2,
  },
  daily: {
    time: ["2026-06-01", "2026-06-02"],
    weather_code: [80, 95],
    temperature_2m_max: [24.3, 24.0],
    temperature_2m_min: [16.7, 15.0],
    precipitation_sum: [0.2, 15.8],
    wind_speed_10m_max: [8.6, 21.0],
    sunrise: ["2026-06-01T05:33", "2026-06-02T05:32"],
    sunset: ["2026-06-01T21:14", "2026-06-02T21:15"],
  },
  hourly: {
    time: ["2026-06-01T17:00", "2026-06-01T18:00"],
    temperature_2m: [24.3, 24.0],
    precipitation_probability: [0, 5],
    weather_code: [2, 1],
  },
};

interface FetchCall {
  url: URL;
}

function mockFetch(payload: unknown): FetchCall[] {
  const calls: FetchCall[] = [];
  vi.stubGlobal(
    "fetch",
    vi.fn((input: string | URL) => {
      calls.push({ url: new URL(input.toString()) });
      return Promise.resolve({
        ok: true,
        status: 200,
        statusText: "OK",
        json: () => Promise.resolve(payload),
      } as Response);
    }),
  );
  return calls;
}

describe("fetchForecast", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("requests correct params for 1-day metric", async () => {
    const calls = mockFetch(SAMPLE_RESPONSE);

    await fetchForecast(47.37, 8.55, 1, "metric");

    expect(calls).toHaveLength(1);
    const p = calls[0].url.searchParams;
    expect(p.get("latitude")).toBe("47.37");
    expect(p.get("longitude")).toBe("8.55");
    expect(p.get("forecast_days")).toBe("1");
    expect(p.get("timezone")).toBe("auto");
    expect(p.get("temperature_unit")).toBe("celsius");
    expect(p.get("wind_speed_unit")).toBe("kmh");
    expect(p.get("precipitation_unit")).toBe("mm");
    expect(p.get("hourly")).toContain("temperature_2m");
    expect(p.get("current")).toContain("weather_code");
    expect(p.get("daily")).toContain("sunrise");
  });

  it("omits hourly when days > 1", async () => {
    const calls = mockFetch(SAMPLE_RESPONSE);

    await fetchForecast(47.37, 8.55, 7, "metric");

    expect(calls[0].url.searchParams.get("hourly")).toBeNull();
    expect(calls[0].url.searchParams.get("forecast_days")).toBe("7");
  });

  it("uses imperial units when requested", async () => {
    const calls = mockFetch(SAMPLE_RESPONSE);

    await fetchForecast(35.6, 139.7, 1, "imperial");

    const p = calls[0].url.searchParams;
    expect(p.get("temperature_unit")).toBe("fahrenheit");
    expect(p.get("wind_speed_unit")).toBe("mph");
    expect(p.get("precipitation_unit")).toBe("inch");
  });

  it("maps response to internal Forecast", async () => {
    mockFetch(SAMPLE_RESPONSE);

    const f = await fetchForecast(47.37, 8.55, 1, "metric");

    expect(f.timezone).toBe("Europe/Zurich");
    expect(f.current.temperature).toBe(24.3);
    expect(f.current.weatherCode).toBe(2);
    expect(f.current.humidity).toBe(36);
    expect(f.daily).toHaveLength(2);
    expect(f.daily[0]).toEqual({
      date: "2026-06-01",
      weatherCode: 80,
      tempMax: 24.3,
      tempMin: 16.7,
      precipitation: 0.2,
      windMax: 8.6,
      sunrise: "2026-06-01T05:33",
      sunset: "2026-06-01T21:14",
    });
    expect(f.hourly).toHaveLength(2);
    expect(f.hourly?.[0]).toEqual({
      time: "2026-06-01T17:00",
      temperature: 24.3,
      precipitationProbability: 0,
      weatherCode: 2,
    });
  });

  it("returns undefined hourly when API omits it", async () => {
    const noHourly: OpenMeteoForecastResponse = {
      ...SAMPLE_RESPONSE,
      hourly: undefined,
    };
    mockFetch(noHourly);

    const f = await fetchForecast(47.37, 8.55, 7, "metric");

    expect(f.hourly).toBeUndefined();
  });

  it("throws on HTTP error", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(() =>
        Promise.resolve({
          ok: false,
          status: 503,
          statusText: "Service Unavailable",
        }),
      ),
    );

    await expect(fetchForecast(0, 0, 1, "metric")).rejects.toThrow(
      /Forecast API request failed: 503/,
    );
  });
});
