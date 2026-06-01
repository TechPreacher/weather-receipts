# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [0.1.0] - 2026-06-01

### Added

- Initial CLI with `print` and `config` commands.
- Today (`--days 1`, default), tomorrow (`--tomorrow`), and multi-day
  (`--days N`, up to 7) forecast views.
- Hourly forecast in 8 slots (00:00–21:00, every 3 hours) for the
  today and tomorrow views.
- Configurable units (`metric` / `imperial`) and persistent
  configuration at `~/.weather-receipts.config.json`.
- Open-Meteo geocoding (`"City, CC"` filter) and forecast clients.
- Thermal printer transport over USB (libusb), raw TCP (port 9100 by
  default), and CUPS.
- `--dry-run` mode: human-readable preview when stdout is a TTY,
  raw ESC/POS bytes when piped to a file.
- CP437 (PC437) text encoding so `°` and other Latin-1 characters
  render correctly on Epson TM-T88-series printers.
- Vitest suite covering helpers, API clients, the receipt builder,
  the preview decoder, and the CP437 codec.

[Unreleased]: https://github.com/TechPreacher/weather-receipts/compare/v0.1.0...HEAD
[0.1.0]: https://github.com/TechPreacher/weather-receipts/releases/tag/v0.1.0
