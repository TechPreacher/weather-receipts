// Minimal CP437 (PC437) <-> Unicode mapping.
//
// Epson TM-T88-series printers default to PC437. Sending UTF-8 bytes
// directly causes multi-byte sequences (e.g. "°" = 0xC2 0xB0) to render
// as garbled glyphs (┬░). We transcode strings to CP437 single-byte
// codepoints before they hit the printer, and reverse the mapping for
// the dry-run preview decoder.

// CP437 chars 0x80..0xFF.
// Source: IBM Code Page 437 reference (Microsoft "Code page 437"
// documentation), restricted to the printable upper half.
const CP437_HIGH = [
  "Ç",
  "ü",
  "é",
  "â",
  "ä",
  "à",
  "å",
  "ç",
  "ê",
  "ë",
  "è",
  "ï",
  "î",
  "ì",
  "Ä",
  "Å",
  "É",
  "æ",
  "Æ",
  "ô",
  "ö",
  "ò",
  "û",
  "ù",
  "ÿ",
  "Ö",
  "Ü",
  "¢",
  "£",
  "¥",
  "₧",
  "ƒ",
  "á",
  "í",
  "ó",
  "ú",
  "ñ",
  "Ñ",
  "ª",
  "º",
  "¿",
  "⌐",
  "¬",
  "½",
  "¼",
  "¡",
  "«",
  "»",
  "░",
  "▒",
  "▓",
  "│",
  "┤",
  "╡",
  "╢",
  "╖",
  "╕",
  "╣",
  "║",
  "╗",
  "╝",
  "╜",
  "╛",
  "┐",
  "└",
  "┴",
  "┬",
  "├",
  "─",
  "┼",
  "╞",
  "╟",
  "╚",
  "╔",
  "╩",
  "╦",
  "╠",
  "═",
  "╬",
  "╧",
  "╨",
  "╤",
  "╥",
  "╙",
  "╘",
  "╒",
  "╓",
  "╫",
  "╪",
  "┘",
  "┌",
  "█",
  "▄",
  "▌",
  "▐",
  "▀",
  "α",
  "ß",
  "Γ",
  "π",
  "Σ",
  "σ",
  "µ",
  "τ",
  "Φ",
  "Θ",
  "Ω",
  "δ",
  "∞",
  "φ",
  "ε",
  "∩",
  "≡",
  "±",
  "≥",
  "≤",
  "⌠",
  "⌡",
  "÷",
  "≈",
  "°",
  "∙",
  "·",
  "√",
  "ⁿ",
  "²",
  "■",
  " ",
];

const ENCODE_MAP = new Map<string, number>();
for (let i = 0; i < CP437_HIGH.length; i++) {
  ENCODE_MAP.set(CP437_HIGH[i], 0x80 + i);
}

export function encodeCp437(s: string): Buffer {
  const bytes: number[] = [];
  for (const ch of s) {
    const code = ch.codePointAt(0) ?? 0;
    if (code < 0x80) {
      bytes.push(code);
    } else {
      const mapped = ENCODE_MAP.get(ch);
      bytes.push(mapped ?? 0x3f); // ? for unmappable
    }
  }
  return Buffer.from(bytes);
}

export function decodeCp437(buf: Buffer | Uint8Array | number[]): string {
  const arr = Array.isArray(buf) ? buf : Array.from(buf);
  let out = "";
  for (const b of arr) {
    if (b < 0x80) {
      out += String.fromCharCode(b);
    } else {
      out += CP437_HIGH[b - 0x80] ?? "?";
    }
  }
  return out;
}
