import { loadConfig } from "../core/config-manager.js";
import { resolveLocation } from "../core/geocoder.js";
import { fetchForecast } from "../core/weather-fetcher.js";
import { buildWeatherReceipt, type View } from "../core/receipt-builder.js";
import { previewReceipt } from "../core/preview.js";
import { ThermalPrinter } from "../core/thermal-printer.js";
import type { PrinterModel, Units } from "../types/config.js";

export interface PrintOptions {
  days?: string;
  tomorrow?: boolean;
  location?: string;
  units?: Units;
  printer?: string;
  printermodel?: PrinterModel;
  dryRun?: boolean;
}

export async function runPrint(options: PrintOptions): Promise<void> {
  const config = await loadConfig();

  const locationQuery = options.location ?? config.location;
  if (!locationQuery) {
    throw new Error(
      'No location set. Use --location "City, CC" or `weather-receipts config --set location="City, CC"`',
    );
  }

  const units: Units = options.units ?? config.units ?? "metric";

  if (options.tomorrow && options.days) {
    throw new Error("--tomorrow and --days are mutually exclusive");
  }

  let view: View;
  let fetchDays: number;
  let includeHourly: boolean;

  if (options.tomorrow) {
    view = { kind: "tomorrow" };
    fetchDays = 2;
    includeHourly = true;
  } else {
    const days = options.days ? parseInt(options.days, 10) : 1;
    if (!Number.isFinite(days) || days < 1 || days > 7) {
      throw new Error(`--days must be between 1 and 7 (got ${options.days})`);
    }
    view = days === 1 ? { kind: "today" } : { kind: "multi", days };
    fetchDays = days;
    includeHourly = days === 1;
  }

  const printerSpec = options.printer ?? config.printer ?? "usb";
  const printerModel: PrinterModel =
    options.printermodel ?? config.printermodel ?? "t88v";

  process.stderr.write(`Resolving "${locationQuery}"...\n`);
  const resolved = await resolveLocation(locationQuery);

  const label =
    view.kind === "today"
      ? "today"
      : view.kind === "tomorrow"
        ? "tomorrow"
        : `${view.days}-day`;
  process.stderr.write(
    `Fetching ${label} forecast for ${resolved.name}, ${resolved.country}...\n`,
  );
  const forecast = await fetchForecast(
    resolved.lat,
    resolved.lon,
    fetchDays,
    units,
    includeHourly,
  );

  const buffer = buildWeatherReceipt(forecast, resolved, units, view);

  if (options.dryRun) {
    if (process.stdout.isTTY) {
      // Terminal can't render ESC/POS — show a decoded preview instead.
      process.stdout.write(previewReceipt(buffer) + "\n");
    } else {
      // Piped/redirected — write raw ESC/POS bytes so they can be saved.
      process.stdout.write(buffer);
    }
    process.stderr.write(
      `[dry-run] ${buffer.length} bytes — not sent to printer\n`,
    );
    return;
  }

  process.stderr.write(`Sending to printer (${printerSpec})...\n`);
  const printer = new ThermalPrinter();
  await printer.print(buffer, printerSpec, printerModel);

  process.stderr.write(
    `Done. Printed ${label} forecast for ${resolved.name}.\n`,
  );
}
