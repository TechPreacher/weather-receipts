import type { Units } from "../types/config.js";
import type { Forecast, ResolvedLocation } from "../types/weather.js";
import { type EscPosBuilder, WIDTH, newBuilder } from "./thermal-printer.js";
import {
  formatLocalDate,
  formatLocalDateTime,
  formatPrecip,
  formatShortDate,
  formatTemp,
  formatTempShort,
  formatTime,
  formatWind,
  timezoneOffsetLabel,
  windUnitLabel,
} from "../utils/formatting.js";
import { describeWeather } from "../utils/weather-codes.js";

export type View =
  | { kind: "today" }
  | { kind: "tomorrow" }
  | { kind: "multi"; days: number };

export function buildWeatherReceipt(
  forecast: Forecast,
  location: ResolvedLocation,
  units: Units,
  view: View,
): Buffer {
  const b = newBuilder();
  const tz = forecast.timezone;

  // --- Header ---
  b.drawLine("=");
  b.align("center");
  b.bold(true);
  b.doubleHeight();
  b.line("WEATHER FORECAST");
  b.normalSize();
  b.bold(false);
  b.line(`${location.name}, ${location.country}`);
  const headerDateLine =
    view.kind === "tomorrow" && forecast.daily[1]
      ? `${formatLocalDate(forecast.daily[1].date)} ${timezoneOffsetLabel(tz)}`
      : `${formatLocalDateTime(forecast.current.time)} ${timezoneOffsetLabel(tz)}`;
  b.line(headerDateLine);
  b.drawLine("=");
  b.line();

  // --- Current conditions (skipped for tomorrow view) ---
  if (view.kind !== "tomorrow") {
    b.align("left");
    b.bold(true);
    b.line("NOW");
    b.bold(false);
    b.drawLine("-");

    b.align("center");
    b.doubleSize();
    b.line(formatTemp(forecast.current.temperature, units));
    b.normalSize();
    b.line(describeWeather(forecast.current.weatherCode));
    b.line();

    b.align("left");
    b.leftRight(
      "Feels like",
      formatTemp(forecast.current.apparentTemperature, units),
    );
    b.leftRight("Humidity", `${Math.round(forecast.current.humidity)}%`);
    b.leftRight(
      "Wind",
      formatWind(
        forecast.current.windSpeed,
        forecast.current.windDirection,
        units,
      ),
    );
    b.line();
  }

  // --- Forecast body ---
  if (view.kind === "today") {
    renderDayBlock(b, forecast.daily[0], units, "TODAY", tz);
    if (forecast.hourly && forecast.hourly.length > 0) {
      renderHourlyBlock(b, forecast, units, tz, forecast.daily[0]?.date);
    }
  } else if (view.kind === "tomorrow") {
    const tomorrow = forecast.daily[1];
    if (tomorrow) {
      renderDayBlock(b, tomorrow, units, "TOMORROW", tz);
      if (forecast.hourly && forecast.hourly.length > 0) {
        renderHourlyBlock(b, forecast, units, tz, tomorrow.date);
      }
    }
  } else {
    renderMultiDayBlock(b, forecast, units, tz);
  }

  // --- Footer ---
  b.align("center");
  b.line();
  b.line("Powered by Open-Meteo");
  b.line();
  b.line();

  b.partialCut();
  return b.build();
}

function renderDayBlock(
  b: EscPosBuilder,
  day: Forecast["daily"][number] | undefined,
  units: Units,
  label: string,
  tz: string,
): void {
  if (!day) return;

  b.align("left");
  b.drawLine("-");
  b.bold(true);
  b.leftRight(label, formatShortDate(day.date, tz));
  b.bold(false);
  b.drawLine("-");
  b.line(`  ${describeWeather(day.weatherCode)}`);
  b.leftRight("  High", formatTemp(day.tempMax, units));
  b.leftRight("  Low", formatTemp(day.tempMin, units));
  b.leftRight("  Precip", formatPrecip(day.precipitation, units));
  b.leftRight(
    "  Wind max",
    `${Math.round(day.windMax)} ${windUnitLabel(units)}`,
  );
  b.leftRight("  Sunrise", formatTime(day.sunrise, tz));
  b.leftRight("  Sunset", formatTime(day.sunset, tz));
  b.line();
}

function renderHourlyBlock(
  b: EscPosBuilder,
  forecast: Forecast,
  units: Units,
  tz: string,
  isoDate?: string,
): void {
  if (!forecast.hourly) return;

  // 3-hour slots covering the target day: 00, 03, 06, 09, 12, 15, 18, 21.
  // Open-Meteo's local-time strings look like "2026-06-01T03:00".
  // If `isoDate` is provided, only include rows whose date matches it.
  const upcoming = forecast.hourly
    .filter((h) => {
      if (isoDate && !h.time.startsWith(isoDate)) return false;
      const hour = parseInt(h.time.slice(11, 13), 10);
      return hour % 3 === 0;
    })
    .slice(0, 8);

  if (upcoming.length === 0) return;

  b.align("left");
  b.drawLine("-");
  b.bold(true);
  b.line("HOURLY");
  b.bold(false);
  b.drawLine("-");

  for (const h of upcoming) {
    const time = formatTime(h.time, tz);
    const temp = formatTempShort(h.temperature).padStart(4);
    const pop = `${h.precipitationProbability}%`.padStart(4);
    const desc = describeWeather(h.weatherCode);

    // Layout: "  HH:mm  TEMP  DESC ............. POP"
    const left = `  ${time}  ${temp}  ${desc}`;
    const gap = WIDTH - left.length - pop.length;
    if (gap < 1) {
      const truncated = left.slice(0, WIDTH - pop.length - 1);
      b.line(`${truncated} ${pop}`);
    } else {
      b.line(`${left}${" ".repeat(gap)}${pop}`);
    }
  }
  b.line();
}

function renderMultiDayBlock(
  b: EscPosBuilder,
  forecast: Forecast,
  units: Units,
  tz: string,
): void {
  b.align("left");
  b.drawLine("-");
  b.bold(true);
  b.line(`${forecast.daily.length}-DAY FORECAST`);
  b.bold(false);
  b.drawLine("-");

  for (const day of forecast.daily) {
    const dateLabel = formatShortDate(day.date, tz);
    const hi = formatTempShort(day.tempMax);
    const lo = formatTempShort(day.tempMin);

    b.bold(true);
    b.leftRight(dateLabel, `${hi} / ${lo}`);
    b.bold(false);
    b.line(`  ${describeWeather(day.weatherCode)}`);
    b.leftRight("  Precip", formatPrecip(day.precipitation, units));
    b.leftRight(
      "  Wind max",
      `${Math.round(day.windMax)} ${windUnitLabel(units)}`,
    );
    b.leftRight(
      "  Sun",
      `${formatTime(day.sunrise, tz)} - ${formatTime(day.sunset, tz)}`,
    );
    b.drawLine("-");
  }
  b.line();
}
