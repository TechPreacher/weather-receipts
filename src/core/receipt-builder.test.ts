import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { buildWeatherReceipt } from "./receipt-builder.js";
import { decodeCp437 } from "../utils/cp437.js";
import type { Forecast, ResolvedLocation } from "../types/weather.js";

const LOCATION: ResolvedLocation = {
  lat: 47.37,
  lon: 8.55,
  name: "Zurich",
  country: "CH",
  timezone: "Europe/Zurich",
};

const FORECAST_1_DAY: Forecast = {
  timezone: "Europe/Zurich",
  current: {
    time: "2026-06-01T17:00",
    temperature: 24.3,
    apparentTemperature: 22.8,
    humidity: 36,
    windSpeed: 8,
    windDirection: 288,
    weatherCode: 2,
  },
  daily: [
    {
      date: "2026-06-01",
      weatherCode: 80,
      tempMax: 24.3,
      tempMin: 16.7,
      precipitation: 0.2,
      windMax: 8.6,
      sunrise: "2026-06-01T05:33",
      sunset: "2026-06-01T21:14",
    },
  ],
  hourly: Array.from({ length: 24 }, (_, h) => ({
    time: `2026-06-01T${h.toString().padStart(2, "0")}:00`,
    temperature: 15 + h * 0.4,
    precipitationProbability: h,
    weatherCode: 2,
  })),
};

const FORECAST_TOMORROW: Forecast = {
  timezone: "Europe/Zurich",
  current: {
    time: "2026-06-01T17:00",
    temperature: 24.3,
    apparentTemperature: 22.8,
    humidity: 36,
    windSpeed: 8,
    windDirection: 288,
    weatherCode: 2,
  },
  daily: [
    {
      date: "2026-06-01",
      weatherCode: 80,
      tempMax: 24.3,
      tempMin: 16.7,
      precipitation: 0.2,
      windMax: 8.6,
      sunrise: "2026-06-01T05:33",
      sunset: "2026-06-01T21:14",
    },
    {
      date: "2026-06-02",
      weatherCode: 95,
      tempMax: 24.0,
      tempMin: 15.0,
      precipitation: 15.8,
      windMax: 21.0,
      sunrise: "2026-06-02T05:32",
      sunset: "2026-06-02T21:15",
    },
  ],
  hourly: [
    ...Array.from({ length: 24 }, (_, h) => ({
      time: `2026-06-01T${h.toString().padStart(2, "0")}:00`,
      temperature: 15 + h * 0.4,
      precipitationProbability: 0,
      weatherCode: 2,
    })),
    ...Array.from({ length: 24 }, (_, h) => ({
      time: `2026-06-02T${h.toString().padStart(2, "0")}:00`,
      temperature: 13 + h * 0.5,
      precipitationProbability: 50 + h,
      weatherCode: 95,
    })),
  ],
};

const FORECAST_3_DAY: Forecast = {
  timezone: "Europe/Zurich",
  current: {
    time: "2026-06-01T17:00",
    temperature: 24.3,
    apparentTemperature: 22.8,
    humidity: 36,
    windSpeed: 8,
    windDirection: 288,
    weatherCode: 2,
  },
  daily: [
    {
      date: "2026-06-01",
      weatherCode: 80,
      tempMax: 24.3,
      tempMin: 16.7,
      precipitation: 0.2,
      windMax: 8.6,
      sunrise: "2026-06-01T05:33",
      sunset: "2026-06-01T21:14",
    },
    {
      date: "2026-06-02",
      weatherCode: 95,
      tempMax: 24.0,
      tempMin: 15.0,
      precipitation: 15.8,
      windMax: 21.0,
      sunrise: "2026-06-02T05:32",
      sunset: "2026-06-02T21:15",
    },
    {
      date: "2026-06-03",
      weatherCode: 61,
      tempMax: 18.0,
      tempMin: 13.0,
      precipitation: 7.4,
      windMax: 16.0,
      sunrise: "2026-06-03T05:31",
      sunset: "2026-06-03T21:15",
    },
  ],
};

function decodeEscPos(buf: Buffer): string {
  const out: number[] = [];
  for (let i = 0; i < buf.length; i++) {
    const b = buf[i];
    if (b === 0x1b) {
      // ESC <cmd> [args]
      const cmd = buf[i + 1];
      if (cmd === 0x21 || cmd === 0x45 || cmd === 0x61 || cmd === 0x74) {
        i += 2;
        continue;
      }
      if (cmd === 0x40) {
        i += 1;
        continue;
      }
      i += 1;
      continue;
    }
    if (b === 0x1d) {
      const cmd = buf[i + 1];
      if (cmd === 0x4c || cmd === 0x56) {
        i += 3;
        continue;
      }
      i += 1;
      continue;
    }
    out.push(b);
  }
  return decodeCp437(out);
}

describe("buildWeatherReceipt", () => {
  beforeEach(() => {
    // Freeze to summer DST for deterministic CEST offset label.
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-06-01T15:00:00Z"));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("returns a Buffer", () => {
    const buf = buildWeatherReceipt(FORECAST_1_DAY, LOCATION, "metric", {
      kind: "today",
    });
    expect(Buffer.isBuffer(buf)).toBe(true);
    expect(buf.length).toBeGreaterThan(0);
  });

  it("1-day metric receipt has expected sections + values", () => {
    const buf = buildWeatherReceipt(FORECAST_1_DAY, LOCATION, "metric", {
      kind: "today",
    });
    const text = decodeEscPos(buf);

    expect(text).toContain("WEATHER FORECAST");
    expect(text).toContain("Zurich, CH");
    expect(text).toContain("1 Jun 2026  17:00");
    expect(text).toContain("NOW");
    expect(text).toContain("24°C");
    expect(text).toContain("Partly cloudy");
    expect(text).toContain("Feels like");
    expect(text).toContain("23°C");
    expect(text).toContain("Humidity");
    expect(text).toContain("36%");
    expect(text).toContain("Wind");
    expect(text).toContain("8 km/h WNW");
    expect(text).toContain("TODAY");
    expect(text).toContain("Mon, Jun 1");
    expect(text).toContain("Light showers");
    expect(text).toContain("0.2 mm");
    expect(text).toContain("Sunrise");
    expect(text).toContain("05:33");
    expect(text).toContain("Sunset");
    expect(text).toContain("21:14");
    expect(text).toContain("HOURLY");
    expect(text).toContain("Powered by Open-Meteo");
  });

  it("hourly block lists whole day in 3-hour slots", () => {
    const buf = buildWeatherReceipt(FORECAST_1_DAY, LOCATION, "metric", {
      kind: "today",
    });
    const text = decodeEscPos(buf);

    const hourlyIdx = text.indexOf("HOURLY");
    const hourlySection = text.slice(hourlyIdx);

    // 8 slots: 00, 03, 06, 09, 12, 15, 18, 21
    for (const hh of [
      "00:00",
      "03:00",
      "06:00",
      "09:00",
      "12:00",
      "15:00",
      "18:00",
      "21:00",
    ]) {
      expect(hourlySection, `missing slot ${hh}`).toContain(hh);
    }

    // Off-cadence hours must not appear
    for (const hh of ["01:00", "02:00", "04:00", "17:00", "23:00"]) {
      expect(hourlySection, `unexpected slot ${hh}`).not.toContain(hh);
    }
  });

  it("multi-day receipt skips hourly, lists each day", () => {
    const buf = buildWeatherReceipt(FORECAST_3_DAY, LOCATION, "metric", {
      kind: "multi",
      days: 3,
    });
    const text = decodeEscPos(buf);

    expect(text).toContain("3-DAY FORECAST");
    expect(text).not.toContain("HOURLY");
    expect(text).toContain("Mon, Jun 1");
    expect(text).toContain("Tue, Jun 2");
    expect(text).toContain("Wed, Jun 3");
    expect(text).toContain("Thunderstorm");
    expect(text).toContain("15.8 mm");
    expect(text).toContain("21 km/h");
  });

  it("imperial units switch labels", () => {
    const buf = buildWeatherReceipt(FORECAST_1_DAY, LOCATION, "imperial", {
      kind: "today",
    });
    const text = decodeEscPos(buf);

    expect(text).toContain("°F");
    expect(text).toContain("mph");
    expect(text).toContain("in");
    expect(text).not.toContain("km/h");
    expect(text).not.toContain("mm");
  });

  it("lines stay within 40-char width (after stripping commands)", () => {
    const buf = buildWeatherReceipt(FORECAST_3_DAY, LOCATION, "metric", {
      kind: "multi",
      days: 3,
    });
    const text = decodeEscPos(buf);

    for (const line of text.split("\n")) {
      // Allow for UTF-8 multi-byte chars in degree sign / box drawing.
      // Length in characters (code points) matters for printer columns.
      const codePoints = [...line].length;
      expect(codePoints, `line too wide: "${line}"`).toBeLessThanOrEqual(40);
    }
  });

  it("ends with a partial-cut command", () => {
    const buf = buildWeatherReceipt(FORECAST_1_DAY, LOCATION, "metric", {
      kind: "today",
    });
    // GS V 66 3 = 0x1d 0x56 0x42 0x03
    const last4 = buf.subarray(buf.length - 4);
    expect(Array.from(last4)).toEqual([0x1d, 0x56, 0x42, 0x03]);
  });

  describe("tomorrow view", () => {
    it("renders tomorrow daily + hourly, skips NOW + TODAY", () => {
      const buf = buildWeatherReceipt(FORECAST_TOMORROW, LOCATION, "metric", {
        kind: "tomorrow",
      });
      const text = decodeEscPos(buf);

      expect(text).toContain("TOMORROW");
      expect(text).toContain("Tue, Jun 2");
      expect(text).toContain("Thunderstorm");
      expect(text).toContain("15.8 mm");
      expect(text).toContain("21 km/h");
      expect(text).toContain("05:32");
      expect(text).toContain("21:15");
      expect(text).toContain("HOURLY");

      // NOW + TODAY blocks suppressed
      expect(text).not.toContain("NOW");
      expect(text).not.toContain("TODAY");
    });

    it("header shows tomorrow's date, not today's", () => {
      const buf = buildWeatherReceipt(FORECAST_TOMORROW, LOCATION, "metric", {
        kind: "tomorrow",
      });
      const text = decodeEscPos(buf);

      // Header is the section before the first "TOMORROW" label.
      const header = text.slice(0, text.indexOf("TOMORROW"));
      expect(header).toContain("2 Jun 2026");
      expect(header).not.toContain("1 Jun 2026");
      // No time component in header for tomorrow view
      expect(header).not.toContain("17:00");
    });

    it("hourly block uses tomorrow's date only", () => {
      const buf = buildWeatherReceipt(FORECAST_TOMORROW, LOCATION, "metric", {
        kind: "tomorrow",
      });
      const text = decodeEscPos(buf);

      const hourlyIdx = text.indexOf("HOURLY");
      const hourlySection = text.slice(hourlyIdx);

      // All 8 slots present
      for (const hh of [
        "00:00",
        "03:00",
        "06:00",
        "09:00",
        "12:00",
        "15:00",
        "18:00",
        "21:00",
      ]) {
        expect(hourlySection).toContain(hh);
      }

      // Tomorrow's first slot was generated with precipitationProbability=50,
      // weatherCode=95 → "Thunderstorm". Today's 00:00 had pop=0 + code=2.
      // Verify the hourly section reflects tomorrow's data.
      expect(hourlySection).toMatch(/00:00.*Thunderstorm.*50%/);
    });
  });
});
