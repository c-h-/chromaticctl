# Changelog

## 0.1.0 — 2025-02-20

Initial public release.

### Features

- **login** — OAuth device flow with PKCE for browser-based Chromatic authentication
- **builds** — List the latest build for a project, with branch filtering
- **snapshots** — List changed snapshots with signed before/after image URLs
- **diff** — Visual diff summary with test result and review status breakdowns
- **accept** — Accept pending visual changes (batch or single test)
- **review** — Output structured snapshot pairs for vision model analysis (auto-detects piped output)
- **JSON output** — All read commands support `--json` for machine consumption
- **Dual auth** — Supports `CHROMATIC_TOKEN` env var and OAuth device flow (`~/.chromatic-ctl/token.json`)
