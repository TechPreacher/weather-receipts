import { describe, expect, it } from "vitest";
import { describeWeather } from "./weather-codes.js";

describe("describeWeather", () => {
  it("maps known WMO codes", () => {
    expect(describeWeather(0)).toBe("Clear sky");
    expect(describeWeather(2)).toBe("Partly cloudy");
    expect(describeWeather(61)).toBe("Light rain");
    expect(describeWeather(95)).toBe("Thunderstorm");
    expect(describeWeather(99)).toBe("Heavy thunderstorm");
  });

  it("falls back for unknown codes", () => {
    expect(describeWeather(7)).toBe("Code 7");
    expect(describeWeather(-1)).toBe("Code -1");
  });
});
