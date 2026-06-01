#!/usr/bin/env node
import { Command, Option } from "commander";
import { runPrint, type PrintOptions } from "./commands/print.js";
import { runConfig, type ConfigOptions } from "./commands/config.js";

const program = new Command();

program
  .name("weather-receipts")
  .description("Print weather forecasts to a thermal receipt printer")
  .version("0.1.0");

program
  .command("print", { isDefault: true })
  .description("Fetch and print a weather forecast")
  .option("-d, --days <n>", "Number of days (1-7, default 1)")
  .option("-t, --tomorrow", "Print tomorrow's forecast only")
  .option("-l, --location <text>", 'Location to forecast (e.g. "Zurich, CH")')
  .addOption(
    new Option("-u, --units <units>", "Unit system").choices([
      "metric",
      "imperial",
    ]),
  )
  .option(
    "-p, --printer <interface>",
    'Printer: "usb", "usb:VID:PID", "tcp://host:port", or CUPS name',
  )
  .addOption(
    new Option(
      "--printermodel <model>",
      "Epson model when --printer is 'usb' (selects USB Product ID)",
    ).choices(["t88v", "t88vii"]),
  )
  .option("--dry-run", "Build the receipt buffer but don't send to a printer")
  .action(async (options: PrintOptions) => {
    try {
      await runPrint(options);
    } catch (err) {
      process.stderr.write(`Error: ${(err as Error).message}\n`);
      process.exit(1);
    }
  });

program
  .command("config")
  .description("Manage configuration")
  .option("--show", "Display current configuration")
  .option("--set <key=value>", "Set a configuration value")
  .option("--reset", "Reset configuration to defaults")
  .action(async (options: ConfigOptions) => {
    try {
      await runConfig(options);
    } catch (err) {
      process.stderr.write(`Error: ${(err as Error).message}\n`);
      process.exit(1);
    }
  });

void program.parseAsync(process.argv);
