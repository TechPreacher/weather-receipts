import type { Units } from "../types/config.js";

export function formatTemp(value: number, units: Units): string {
  const unit = units === "imperial" ? "F" : "C";
  return `${Math.round(value)}°${unit}`;
}

export function formatTempShort(value: number): string {
  return `${Math.round(value)}°`;
}

const COMPASS_16 = [
  "N",
  "NNE",
  "NE",
  "ENE",
  "E",
  "ESE",
  "SE",
  "SSE",
  "S",
  "SSW",
  "SW",
  "WSW",
  "W",
  "WNW",
  "NW",
  "NNW",
];

export function compassDirection(degrees: number): string {
  const normalized = ((degrees % 360) + 360) % 360;
  const index = Math.round(normalized / 22.5) % 16;
  return COMPASS_16[index];
}

export function windUnitLabel(units: Units): string {
  return units === "imperial" ? "mph" : "km/h";
}

export function formatWind(
  speed: number,
  direction: number,
  units: Units,
): string {
  return `${Math.round(speed)} ${windUnitLabel(units)} ${compassDirection(direction)}`;
}

export function precipUnitLabel(units: Units): string {
  return units === "imperial" ? "in" : "mm";
}

export function formatPrecip(value: number, units: Units): string {
  const decimals = units === "imperial" ? 2 : 1;
  return `${value.toFixed(decimals)} ${precipUnitLabel(units)}`;
}

// Open-Meteo returns times in the requested timezone without an offset
// suffix (e.g. "2026-06-02T04:26"). Those strings are already local
// to the forecast timezone, so we extract components directly instead
// of pushing them through Date + Intl (which would re-translate to host TZ).

function parseLocalIso(iso: string): {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
} {
  const m = /^(\d{4})-(\d{2})-(\d{2})(?:T(\d{2}):(\d{2}))?/.exec(iso);
  if (!m) {
    throw new Error(`Unrecognized Open-Meteo timestamp: ${iso}`);
  }
  return {
    year: parseInt(m[1], 10),
    month: parseInt(m[2], 10),
    day: parseInt(m[3], 10),
    hour: m[4] ? parseInt(m[4], 10) : 0,
    minute: m[5] ? parseInt(m[5], 10) : 0,
  };
}

const WEEKDAY_SHORT = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MONTH_SHORT = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

export function formatTime(iso: string, _timezone?: string): string {
  const p = parseLocalIso(iso);
  return `${p.hour.toString().padStart(2, "0")}:${p.minute.toString().padStart(2, "0")}`;
}

export function formatShortDate(iso: string, _timezone?: string): string {
  const p = parseLocalIso(iso);
  // Use a UTC Date purely to derive weekday from the date components.
  const d = new Date(Date.UTC(p.year, p.month - 1, p.day));
  const weekday = WEEKDAY_SHORT[d.getUTCDay()];
  const month = MONTH_SHORT[p.month - 1];
  return `${weekday}, ${month} ${p.day}`;
}

export function formatLocalDateTime(iso: string): string {
  const p = parseLocalIso(iso);
  const month = MONTH_SHORT[p.month - 1];
  const hh = p.hour.toString().padStart(2, "0");
  const mm = p.minute.toString().padStart(2, "0");
  return `${p.day} ${month} ${p.year}  ${hh}:${mm}`;
}

export function formatLocalDate(iso: string): string {
  const p = parseLocalIso(iso);
  const month = MONTH_SHORT[p.month - 1];
  return `${p.day} ${month} ${p.year}`;
}

export function timezoneOffsetLabel(timezone: string): string {
  // Get the current UTC offset for the given IANA zone via Intl.
  const now = new Date();
  const fmt = new Intl.DateTimeFormat("en-US", {
    timeZone: timezone,
    timeZoneName: "shortOffset",
  });
  const parts = fmt.formatToParts(now);
  const tz = parts.find((p) => p.type === "timeZoneName");
  return tz?.value ?? "";
}
