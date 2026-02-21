# Maturity Report — chromaticctl

Assessment date: 2026-02-20
Reference standard: [orgloop/agentctl](https://github.com/orgloop/agentctl)

## What Was Done

### Documentation
- **README.md** — Rewritten with comprehensive structure: why it exists, installation, quick start, full CLI reference with all flags, authentication details, environment variables, configuration, CI integration patterns, contributing guide. Modeled after agentctl's README.
- **AGENTS.md** — Created developer/agent instructions: quick start, dev commands, project structure, conventions, architecture, git workflow, release process.
- **CLAUDE.md** — Created as pointer to AGENTS.md (matches agentctl pattern).
- **CHANGELOG.md** — Created documenting the 0.1.0 initial release features.

### Code Cleanup
- **Removed dead code** — Deleted unused `CREATE_CLI_TOKEN` GraphQL mutation from `src/lib/queries.ts`.
- **Formatting** — Fixed biome formatting issues in `package.json` and `queries.ts`.

### Package.json
- Fixed `repository`, `homepage`, and `bugs` URLs (were using old `chromatic-ctl` name, now `chromaticctl`).
- Updated `description` to mention AI agent integration.
- Added `ai-agent` and `automation` keywords for npm discoverability.

### CI
- Rewrote `.github/workflows/ci.yml`: added `typecheck` step, added `npm cache`, added named steps (Lint, Typecheck, Build, Test), reordered pipeline to match agentctl's lint -> typecheck -> build -> test flow.

### License
- Verified MIT license is present and correct (no changes needed).

### GitHub Issues
Created 6 issues for known gaps:
- [#2](https://github.com/c-h-/chromaticctl/issues/2) — Pagination: tests query limited to first 100 results
- [#3](https://github.com/c-h-/chromaticctl/issues/3) — Cross-platform: browser open only works on macOS
- [#4](https://github.com/c-h-/chromaticctl/issues/4) — OAuth token refresh: expired tokens require manual re-login
- [#5](https://github.com/c-h-/chromaticctl/issues/5) — Test coverage: only format.ts has unit tests
- [#6](https://github.com/c-h-/chromaticctl/issues/6) — Add --version flag
- [#7](https://github.com/c-h-/chromaticctl/issues/7) — PKCE verifier uses Math.random() instead of crypto

## Validation

All checks pass:
- `npm run build` — clean
- `npm test` — 4/4 tests pass
- `npm run typecheck` — clean
- `npx biome check .` — clean (16 files, 0 errors)

## Gaps Remaining

| Gap | Severity | Issue |
|-----|----------|-------|
| Test coverage is minimal (1 test file, 4 tests) | Medium | [#5](https://github.com/c-h-/chromaticctl/issues/5) |
| No pagination for builds with 100+ changed tests | Medium | [#2](https://github.com/c-h-/chromaticctl/issues/2) |
| Browser open is macOS-only | Low | [#3](https://github.com/c-h-/chromaticctl/issues/3) |
| No token refresh — requires re-login on expiry | Low | [#4](https://github.com/c-h-/chromaticctl/issues/4) |
| No `--version` flag | Low | [#6](https://github.com/c-h-/chromaticctl/issues/6) |
| PKCE uses Math.random() | Low | [#7](https://github.com/c-h-/chromaticctl/issues/7) |
| No publish workflow (tag-triggered npm publish) | Medium | — |
| No pre-push git hooks | Low | — |

## Risks Before Public Release

1. **Low test coverage** — The argument parser, token management, and command logic are untested. A regression in `parseArgs` or `getToken` would break the entire CLI silently.
2. **100-test pagination limit** — Projects with many visual changes will get silently truncated results, which could lead to missed regressions.
3. **No npm provenance** — agentctl publishes with `--provenance` for supply chain security. chromaticctl doesn't have a publish workflow yet.

## Recommended Next Steps

1. Add unit tests for `parseArgs`, `getToken`/`loadToken`/`saveToken`, and the `review` command's mapping logic ([#5](https://github.com/c-h-/chromaticctl/issues/5))
2. Implement cursor-based pagination ([#2](https://github.com/c-h-/chromaticctl/issues/2))
3. Add a tag-triggered publish workflow with `--provenance` (modeled after agentctl's `publish.yml`)
4. Add `--version` flag ([#6](https://github.com/c-h-/chromaticctl/issues/6))
5. Switch PKCE verifier to `crypto.randomBytes()` ([#7](https://github.com/c-h-/chromaticctl/issues/7))
