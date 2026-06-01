import { describe, expect, it } from "vitest";
import { previewReceipt } from "./preview.js";
import { EscPosBuilder, newBuilder } from "./thermal-printer.js";

describe("previewReceipt", () => {
  it("decodes plain text lines", () => {
    const b = newBuilder();
    b.line("hello");
    b.line("world");
    expect(previewReceipt(b.build())).toBe("hello\nworld");
  });

  it("centers text within 40 columns when align=center", () => {
    const b = newBuilder();
    b.align("center");
    b.line("WEATHER FORECAST");
    // "WEATHER FORECAST" is 16 chars; (40-16)/2 = 12 spaces prefix
    expect(previewReceipt(b.build())).toBe(" ".repeat(12) + "WEATHER FORECAST");
  });

  it("right-aligns when align=right", () => {
    const b = newBuilder();
    b.align("right");
    b.line("X");
    expect(previewReceipt(b.build())).toBe(" ".repeat(39) + "X");
  });

  it("returns to left-align after explicit reset", () => {
    const b = newBuilder();
    b.align("center");
    b.line("ABC");
    b.align("left");
    b.line("def");
    const out = previewReceipt(b.build()).split("\n");
    expect(out[0]).toBe(" ".repeat(18) + "ABC");
    expect(out[1]).toBe("def");
  });

  it("strips bold and print-mode commands", () => {
    const b = newBuilder();
    b.bold(true);
    b.doubleHeight();
    b.line("BIG");
    b.bold(false);
    b.normalSize();
    expect(previewReceipt(b.build())).toBe("BIG");
  });

  it("strips left-margin and partial-cut commands", () => {
    const b = new EscPosBuilder();
    b.init();
    b.leftMargin(12);
    b.line("x");
    b.partialCut();
    expect(previewReceipt(b.build())).toBe("x");
  });

  it("handles UTF-8 multi-byte characters", () => {
    const b = newBuilder();
    b.line("21°C");
    // "21°C" is 4 code points; left-aligned so output equals input
    expect(previewReceipt(b.build())).toBe("21°C");
  });
});
