# Contributing to weather-receipts

Thanks for your interest in improving weather-receipts. This document
describes how to set up a development environment, the conventions used
in the codebase, and how to submit changes.

## Code of conduct

Be respectful and constructive. Disagreements about technical choices
are welcome; personal attacks are not. If you observe behavior that
makes the project less welcoming, open an issue or contact the
maintainer.

## Ways to contribute

- **Report a bug.** Open a GitHub issue with steps to reproduce, the
  command you ran, the output you got, and the output you expected.
  Include your Node version, OS, and printer model.
- **Suggest an enhancement.** Open an issue describing the use case
  before sending code, so we can agree on the scope.
- **Submit a pull request.** Small, focused PRs are easier to review.
  See the workflow below.
- **Improve documentation.** Typos, clarifications, and additional
  printer notes are always welcome.

## Development setup

### Prerequisites

- Node.js **22 or newer** (uses native `fetch` and modern `Intl` APIs)
- `npm`
- For native USB support: a working C/C++ toolchain (`node-gyp` will
  rebuild the `usb` package). On macOS install Xcode Command Line
  Tools; on Debian/Ubuntu install `build-essential` and
  `libudev-dev`.

### First-time setup

```bash
git clone https://github.com/TechPreacher/weather-receipts.git
cd weather-receipts
npm install
npm run build
```

`npm install` may print a warning that the `usb` package's install
script was skipped under npm's allow-scripts policy. If you intend to
print over USB, run `npm rebuild usb` (or `npm approve-scripts
--allow-scripts-pending`) to compile the native bindings. The TCP and
CUPS paths work without the native build.

### Useful scripts

| Command                | Purpose                                               |
| ---------------------- | ----------------------------------------------------- |
| `npm run build`        | Compile TypeScript to `dist/`                         |
| `npm run dev`          | Watch mode (`tsc --watch`)                            |
| `npm test`             | Run the full Vitest suite once                        |
| `npm run test:watch`   | Re-run affected tests on file changes                 |
| `npm run lint`         | ESLint + typescript-eslint type-checked rules         |
| `npm run lint:fix`     | Auto-fix lint problems that ESLint can fix            |
| `npm run format`       | Reformat TypeScript / JSON / Markdown with Prettier   |
| `npm run format:check` | Verify formatting without writing — what CI runs      |
| `npm start`            | Run the compiled CLI (`node bin/weather-receipts.js`) |

To install the local checkout globally so `weather-receipts` is on
your `PATH`, run `npm link`. To remove it: `npm rm --global
weather-receipts`.

## Project layout

```
src/
├── cli.ts                    # commander entry
├── commands/                 # CLI command handlers
├── core/                     # business logic + printer I/O
├── types/                    # TypeScript type definitions
└── utils/                    # pure helper functions
```

Tests live next to the code they cover, named `*.test.ts`. Vitest
picks them up automatically via `vitest.config.ts`.

## Coding conventions

- **TypeScript strict mode.** No `any` casts unless absolutely
  necessary, no `// @ts-ignore`. The compiler must pass with zero
  warnings.
- **ESM only.** Imports use the `.js` extension that points to the
  compiled output, e.g. `import { foo } from "./bar.js"`.
- **No new runtime dependencies** without prior discussion. The
  current footprint is `commander` and `usb`; anything new should
  justify its weight.
- **Pure functions where possible.** Side effects (fetch, file I/O,
  USB writes) live in `core/`; everything in `utils/` should be
  deterministic and unit-testable without mocks.
- **Comments explain _why_, not _what_.** Prefer well-named functions
  and obvious code. Add a comment when behavior would surprise a
  reader who has not read the issue tracker.
- **Width invariant.** All receipt output must fit inside the
  40-character column width. Renderers should rely on
  `EscPosBuilder.leftRight()` rather than hand-padding.
- **No emojis in code or commits** unless they are part of test data
  or printer output that is intentional.

## Testing

Every code change should come with a test, except for trivial
documentation updates.

- **Pure helpers** (`src/utils/`) → straightforward unit tests with
  hard-coded expected values.
- **API clients** (`geocoder`, `weather-fetcher`) → mock `globalThis.fetch`
  via `vi.stubGlobal("fetch", ...)`. Assert on the URL parameters and
  the parsed return value, not on the raw response.
- **Receipt builder** → decode the resulting buffer with the helper
  `decodeEscPos()` (defined in the test file) and assert on textual
  content plus invariants such as the final partial-cut command.
- **Time-dependent tests** → freeze the clock with
  `vi.useFakeTimers()` + `vi.setSystemTime(...)` so timezone offset
  labels are stable across environments and seasons.
- **No real network calls in tests.** Open-Meteo is reachable from CI,
  but flakiness, rate limits, and offline development make mocking
  always preferable.

Run the full check suite before opening a pull request:

```bash
npm run build         # zero TS errors against the published bundle
npm run lint          # zero ESLint errors
npm run format:check  # Prettier formatting matches
npm test              # all Vitest tests pass
```

## Testing with a real printer

If you have access to an Epson TM-T88V or TM-T88VII (or another
ESC/POS-compatible printer), please verify your change on hardware
before requesting review. At minimum:

1. `weather-receipts print` (today, USB)
2. `weather-receipts print --tomorrow`
3. `weather-receipts print --days 7`
4. `weather-receipts print --units imperial`

If you only have a network or CUPS-attached printer, mention that in
the PR description so reviewers know which paths were exercised.

For previewing receipt output without paper, use
`weather-receipts print --dry-run` (terminal-friendly preview) or
`weather-receipts print --dry-run > receipt.bin` (raw ESC/POS bytes).

## Pull request workflow

1. **Fork** the repository and create a feature branch off `main`:

   ```bash
   git checkout -b feature/short-description
   ```

2. **Make focused commits.** Use [Conventional
   Commits](https://www.conventionalcommits.org/) (`feat:`, `fix:`,
   `refactor:`, `docs:`, `test:`, `chore:`) for the subject line.

   Example:

   ```
   feat(print): add --tomorrow flag

   Adds a print mode that renders tomorrow's daily summary plus its
   8-slot hourly forecast. NOW + TODAY blocks are suppressed for
   this view. Mutually exclusive with --days.
   ```

3. **Run the checks** locally:

   ```bash
   npm run build
   npm test
   ```

4. **Open a pull request** against `main`. The PR description should
   answer:
   - What problem does this solve?
   - How does it solve it?
   - How did you test it (commands, printer model if applicable)?
   - Any follow-up work you deliberately deferred?

5. **Respond to review.** It is fine to push fixup commits during
   review; we will squash on merge unless the history is meaningful.

## Reporting security issues

Do **not** open a public issue for vulnerabilities. Email the
maintainer directly with details and a reproducible example. We will
respond within a few business days.

## License

By contributing you agree that your contributions are licensed under
the project's [MIT license](LICENSE).
