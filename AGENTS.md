# chromaticctl

CLI for reviewing Chromatic visual regression tests — built for AI agent integration.

## Quick Start

```bash
npm install
npm run build
npm link         # makes `chromaticctl` available globally
```

## Development

```bash
npm run dev        # tsc --watch (rebuild on change)
npm test           # vitest run
npm run test:watch # vitest in watch mode
npm run typecheck  # tsc --noEmit
npm run lint       # biome check src/
npm run lint:fix   # biome check --write src/
npm run format     # biome format --write src/
```

## Project Structure

- `src/cli.ts` — CLI entry point, argument parser, command router
- `src/commands/login.ts` — OAuth device flow with PKCE
- `src/commands/builds.ts` — List recent builds for a project
- `src/commands/snapshots.ts` — List changed snapshots with image URLs
- `src/commands/diff.ts` — Visual diff summary with result/status counts
- `src/commands/accept.ts` — Accept pending changes (batch or single)
- `src/commands/review.ts` — Output snapshot pairs for vision model analysis
- `src/lib/client.ts` — Chromatic GraphQL API client, token management
- `src/lib/queries.ts` — GraphQL query/mutation definitions
- `src/lib/types.ts` — TypeScript types from Chromatic public schema
- `src/lib/format.ts` — Output formatting helpers (status/result icons)
- `src/lib/format.test.ts` — Tests for formatting functions

## Conventions

- **Language:** TypeScript (strict mode), ESM-only (`"type": "module"`)
- **Testing:** vitest — test files live next to source (`*.test.ts`)
- **Linting:** biome (check + format), tab indentation, 100-char line width
- **Build:** tsc -> dist/
- **Node:** Requires >= 20

## Architecture

The CLI uses a custom argument parser (no framework dependency). Commands are async functions in `src/commands/` that call the GraphQL client in `src/lib/client.ts`.

**API:** Uses `https://www.chromatic.com/api` (the addon/review GraphQL API, not the CLI upload API at `index.chromatic.com`).

**Auth:** Two paths — `CHROMATIC_TOKEN` env var (checked first) or OAuth JWT stored in `~/.chromatic-ctl/token.json` (via `chromaticctl login`).

## Git

- Work on feature branches, PR to `main`
- CI runs on push/PR to main: lint -> typecheck -> build -> test

## Release

```bash
npm version patch|minor|major
npm run build
npm publish
```

The `prepublishOnly` script runs `npm run build` automatically before publish.

## Quality Gate — MANDATORY Before Declaring Done

**The work is not done until ALL of these pass:**

1. `npm run typecheck` — zero errors
2. `npm run lint` — zero errors (use `lint:fix` first)
3. `npm run build` — succeeds
4. `npm test` — all tests pass
5. **New logic requires new tests.** If you added or changed a function, write a test for it.
6. **If you can't make tests pass, say so explicitly.** Do not silently skip failing tests.

### Anti-Patterns — DO NOT:
- ❌ Commit without running the full verify suite (typecheck + lint + build + test)
- ❌ Skip writing tests for new functionality
- ❌ Declare "done" when tests are failing
- ❌ Assume the code works because it compiles
