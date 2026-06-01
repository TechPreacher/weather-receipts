import { describe, expect, it } from "vitest";
import {
  compassDirection,
  formatLocalDate,
  formatLocalDateTime,
  formatPrecip,
  formatShortDate,
  formatTemp,
  formatTempShort,
  formatTime,
  formatWind,
  precipUnitLabel,
  windUnitLabel,
} from "./formatting.js";

describe("formatTemp", () => {
  it("metric → °C, rounded", () => {
    expect(formatTemp(21.4, "metric")).toBe("21°C");
    expect(formatTemp(21.6, "metric")).toBe("22°C");
    expect(formatTemp(-0.4, "metric")).toBe("0°C");
  });

  it("imperial → °F, rounded", () => {
    expect(formatTemp(68.2, "imperial")).toBe("68°F");
  });
});

describe("formatTempShort", () => {
  it("emits no unit suffix", () => {
    expect(formatTempShort(21.4)).toBe("21°");
    expect(formatTempShort(-3.7)).toBe("-4°");
  });
});

describe("compassDirection", () => {
  it("returns cardinal points at 0/90/180/270", () => {
    expect(compassDirection(0)).toBe("N");
    expect(compassDirection(90)).toBe("E");
    expect(compassDirection(180)).toBe("S");
    expect(compassDirection(270)).toBe("W");
  });

  it("returns 16-point intermediates", () => {
    expect(compassDirection(45)).toBe("NE");
    expect(compassDirection(22.5)).toBe("NNE");
    expect(compassDirection(315)).toBe("NW");
  });

  it("normalizes negatives and overflow", () => {
    expect(compassDirection(-90)).toBe("W");
    expect(compassDirection(360)).toBe("N");
    expect(compassDirection(450)).toBe("E");
  });
});

describe("formatWind", () => {
  it("metric → km/h with compass", () => {
    expect(formatWind(12.4, 288, "metric")).toBe("12 km/h WNW");
  });

  it("imperial → mph with compass", () => {
    expect(formatWind(5.6, 0, "imperial")).toBe("6 mph N");
  });
});

describe("formatPrecip", () => {
  it("metric → 1 decimal mm", () => {
    expect(formatPrecip(0.23, "metric")).toBe("0.2 mm");
    expect(formatPrecip(15.81, "metric")).toBe("15.8 mm");
  });

  it("imperial → 2 decimals inch", () => {
    expect(formatPrecip(0.034, "imperial")).toBe("0.03 in");
  });
});

describe("unit labels", () => {
  it("wind label", () => {
    expect(windUnitLabel("metric")).toBe("km/h");
    expect(windUnitLabel("imperial")).toBe("mph");
  });

  it("precip label", () => {
    expect(precipUnitLabel("metric")).toBe("mm");
    expect(precipUnitLabel("imperial")).toBe("in");
  });
});

describe("formatTime (local-no-offset string)", () => {
  it("extracts HH:mm regardless of host timezone", () => {
    // Open-Meteo returns "2026-06-02T04:26" already in target timezone
    expect(formatTime("2026-06-02T04:26")).toBe("04:26");
    expect(formatTime("2026-06-02T18:51")).toBe("18:51");
  });

  it("handles single-hour edge cases", () => {
    expect(formatTime("2026-01-01T00:00")).toBe("00:00");
    expect(formatTime("2026-12-31T23:59")).toBe("23:59");
  });

  it("throws on unparseable input", () => {
    expect(() => formatTime("not-a-date")).toThrow();
  });
});

describe("formatShortDate", () => {
  it("returns weekday + month + day", () => {
    expect(formatShortDate("2026-06-01")).toBe("Mon, Jun 1");
    expect(formatShortDate("2026-06-02")).toBe("Tue, Jun 2");
    expect(formatShortDate("2026-12-31")).toBe("Thu, Dec 31");
  });

  it("accepts datetimes too", () => {
    expect(formatShortDate("2026-06-01T17:00")).toBe("Mon, Jun 1");
  });
});

describe("formatLocalDateTime", () => {
  it("formats as `D Mon YYYY  HH:mm`", () => {
    expect(formatLocalDateTime("2026-06-01T17:00")).toBe("1 Jun 2026  17:00");
    expect(formatLocalDateTime("2026-12-25T00:05")).toBe("25 Dec 2026  00:05");
  });
});

describe("formatLocalDate", () => {
  it("formats as `D Mon YYYY` without time", () => {
    expect(formatLocalDate("2026-06-02")).toBe("2 Jun 2026");
    expect(formatLocalDate("2026-12-25")).toBe("25 Dec 2026");
    expect(formatLocalDate("2026-06-02T05:32")).toBe("2 Jun 2026");
  });
});
