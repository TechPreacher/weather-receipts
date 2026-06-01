import { configPath, loadConfig, saveConfig } from "../core/config-manager.js";
import { DEFAULT_CONFIG } from "../types/config.js";

export interface ConfigOptions {
  show?: boolean;
  set?: string;
  reset?: boolean;
}

const ALLOWED_KEYS = new Set([
  "location",
  "units",
  "printer",
  "printermodel",
  "timezone",
]);

function parseValue(key: string, value: string): unknown {
  if (key === "units") {
    if (value !== "metric" && value !== "imperial") {
      throw new Error(`units must be "metric" or "imperial" (got "${value}")`);
    }
    return value;
  }
  if (key === "printermodel") {
    if (value !== "t88v" && value !== "t88vii") {
      throw new Error(
        `printermodel must be "t88v" or "t88vii" (got "${value}")`,
      );
    }
    return value;
  }
  return value;
}

export async function runConfig(options: ConfigOptions): Promise<void> {
  if (options.reset) {
    await saveConfig({ ...DEFAULT_CONFIG });
    process.stdout.write(`Config reset. (${configPath()})\n`);
    return;
  }

  if (options.set) {
    const eq = options.set.indexOf("=");
    if (eq < 0) {
      throw new Error(`--set expects key=value (got "${options.set}")`);
    }
    const key = options.set.slice(0, eq).trim();
    const value = options.set.slice(eq + 1).trim();

    if (!ALLOWED_KEYS.has(key)) {
      throw new Error(
        `Unknown config key "${key}". Allowed: ${[...ALLOWED_KEYS].join(", ")}`,
      );
    }

    const config = await loadConfig();
    const parsed = parseValue(key, value);
    (config as unknown as Record<string, unknown>)[key] = parsed;
    await saveConfig(config);
    process.stdout.write(`Set ${key} = ${value}\n`);
    return;
  }

  // Default to --show
  const config = await loadConfig();
  process.stdout.write(`Config: ${configPath()}\n`);
  process.stdout.write(`${JSON.stringify(config, null, 2)}\n`);
}
