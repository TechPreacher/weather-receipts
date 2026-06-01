import { describe, expect, it } from "vitest";
import { decodeCp437, encodeCp437 } from "./cp437.js";

describe("encodeCp437", () => {
  it("encodes ASCII unchanged", () => {
    expect(Array.from(encodeCp437("Hello 1+2"))).toEqual([
      0x48, 0x65, 0x6c, 0x6c, 0x6f, 0x20, 0x31, 0x2b, 0x32,
    ]);
  });

  it("encodes ° to a single CP437 byte (0xF8), not UTF-8 0xC2 0xB0", () => {
    expect(Array.from(encodeCp437("°"))).toEqual([0xf8]);
    expect(Array.from(encodeCp437("21°C"))).toEqual([0x32, 0x31, 0xf8, 0x43]);
  });

  it("encodes common Latin-1 accented chars", () => {
    expect(Array.from(encodeCp437("é"))).toEqual([0x82]);
    expect(Array.from(encodeCp437("ü"))).toEqual([0x81]);
    expect(Array.from(encodeCp437("ß"))).toEqual([0xe1]);
  });

  it("falls back to '?' for unmappable code points", () => {
    expect(Array.from(encodeCp437("中"))).toEqual([0x3f]);
  });
});

describe("decodeCp437", () => {
  it("round-trips ASCII", () => {
    expect(decodeCp437(encodeCp437("Hello"))).toBe("Hello");
  });

  it("round-trips degree sign", () => {
    expect(decodeCp437(encodeCp437("21°C"))).toBe("21°C");
  });

  it("decodes raw 0xF8 to °", () => {
    expect(decodeCp437(Buffer.from([0xf8]))).toBe("°");
  });

  it("decodes raw 0xC2 0xB0 (the bug) to its CP437 glyphs", () => {
    // This is what the printer used to render: ┬ (0xC2) + ░ (0xB0)
    expect(decodeCp437(Buffer.from([0xc2, 0xb0]))).toBe("┬░");
  });
});
