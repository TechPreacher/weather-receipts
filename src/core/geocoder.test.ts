import { afterEach, describe, expect, it, vi } from "vitest";
import { resolveLocation } from "./geocoder.js";

interface FetchCall {
  url: URL;
}

function mockFetch(
  payload: unknown,
  ok = true,
  status = 200,
): { calls: FetchCall[] } {
  const calls: FetchCall[] = [];
  vi.stubGlobal(
    "fetch",
    vi.fn((input: string | URL) => {
      calls.push({ url: new URL(input.toString()) });
      return Promise.resolve({
        ok,
        status,
        statusText: ok ? "OK" : "ERR",
        json: () => Promise.resolve(payload),
      } as Response);
    }),
  );
  return { calls };
}

describe("resolveLocation", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("sends bare city name + count=1 when no country given", async () => {
    const { calls } = mockFetch({
      results: [
        {
          latitude: 47.37,
          longitude: 8.55,
          name: "Zurich",
          country_code: "CH",
          country: "Switzerland",
          timezone: "Europe/Zurich",
        },
      ],
    });

    const r = await resolveLocation("Zurich");

    expect(calls).toHaveLength(1);
    expect(calls[0].url.searchParams.get("name")).toBe("Zurich");
    expect(calls[0].url.searchParams.get("count")).toBe("1");
    expect(r).toEqual({
      lat: 47.37,
      lon: 8.55,
      name: "Zurich",
      country: "CH",
      timezone: "Europe/Zurich",
    });
  });

  it("requests 10 results when country filter present", async () => {
    const { calls } = mockFetch({
      results: [
        {
          latitude: 32.22,
          longitude: -110.93,
          name: "Tucson",
          country_code: "US",
          country: "United States",
          timezone: "America/Phoenix",
        },
        {
          latitude: 47.37,
          longitude: 8.55,
          name: "Zurich",
          country_code: "CH",
          country: "Switzerland",
          timezone: "Europe/Zurich",
        },
      ],
    });

    const r = await resolveLocation("Zurich, CH");

    expect(calls[0].url.searchParams.get("name")).toBe("Zurich");
    expect(calls[0].url.searchParams.get("count")).toBe("10");
    expect(r.country).toBe("CH");
    expect(r.name).toBe("Zurich");
  });

  it("falls back to first result when country filter unmatched", async () => {
    mockFetch({
      results: [
        {
          latitude: 1,
          longitude: 2,
          name: "Foo",
          country_code: "US",
          country: "United States",
          timezone: "UTC",
        },
      ],
    });

    const r = await resolveLocation("Foo, XX");
    expect(r.country).toBe("US");
  });

  it("matches by full country name", async () => {
    mockFetch({
      results: [
        {
          latitude: 1,
          longitude: 2,
          name: "Foo",
          country_code: "US",
          country: "United States",
          timezone: "UTC",
        },
        {
          latitude: 3,
          longitude: 4,
          name: "Foo",
          country_code: "DE",
          country: "Germany",
          timezone: "Europe/Berlin",
        },
      ],
    });

    const r = await resolveLocation("Foo, Germany");
    expect(r.country).toBe("DE");
  });

  it("throws when no results", async () => {
    mockFetch({});
    await expect(resolveLocation("Nowhereville")).rejects.toThrow(
      /No location found/,
    );
  });

  it("throws on HTTP error", async () => {
    mockFetch({}, false, 500);
    await expect(resolveLocation("Zurich")).rejects.toThrow(
      /Geocoding API request failed/,
    );
  });
});
