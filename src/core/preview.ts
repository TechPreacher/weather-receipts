import { WIDTH } from "./thermal-printer.js";
import { decodeCp437 } from "../utils/cp437.js";

type Align = "left" | "center" | "right";

/**
 * Decode an ESC/POS buffer into a human-readable preview string.
 *
 * Honors:
 *   - ESC a n (alignment)
 *   - LF (line break)
 * Strips:
 *   - ESC @ init
 *   - ESC ! n print mode (double-height/width/bold)
 *   - ESC E n bold
 *   - GS L (left margin)
 *   - GS V (cut)
 *   - any other unknown ESC/GS sequences (best-effort: skip 2 bytes)
 */
export function previewReceipt(buf: Buffer): string {
  let align: Align = "left";
  let lineBytes: number[] = [];
  const out: string[] = [];

  const flushLine = () => {
    const text = decodeCp437(lineBytes);
    const len = [...text].length;
    let rendered = text;
    if (len > 0 && align === "center" && len < WIDTH) {
      rendered = " ".repeat(Math.floor((WIDTH - len) / 2)) + text;
    } else if (len > 0 && align === "right" && len < WIDTH) {
      rendered = " ".repeat(WIDTH - len) + text;
    }
    out.push(rendered);
    lineBytes = [];
  };

  for (let i = 0; i < buf.length; i++) {
    const b = buf[i];

    if (b === 0x1b) {
      const cmd = buf[i + 1];
      if (cmd === 0x40) {
        i += 1;
        continue;
      }
      if (cmd === 0x21 || cmd === 0x45 || cmd === 0x74) {
        i += 2;
        continue;
      }
      if (cmd === 0x61) {
        const n = buf[i + 2];
        align = n === 0 ? "left" : n === 1 ? "center" : "right";
        i += 2;
        continue;
      }
      i += 1;
      continue;
    }

    if (b === 0x1d) {
      const cmd = buf[i + 1];
      if (cmd === 0x4c) {
        i += 3;
        continue;
      }
      if (cmd === 0x56) {
        i += 3;
        continue;
      }
      i += 1;
      continue;
    }

    if (b === 0x0a) {
      flushLine();
      continue;
    }

    lineBytes.push(b);
  }

  if (lineBytes.length > 0) flushLine();
  return out.join("\n");
}
