# chromaticctl

CLI for reviewing [Chromatic](https://www.chromatic.com/) visual regression tests from the terminal.

Built for integration with AI agents and automation workflows — pipe structured snapshot data to vision models for automated visual review.

## Why chromaticctl?

Chromatic's web UI is designed for humans. But when AI coding agents trigger Storybook builds, they need a programmatic way to check for visual regressions, review diffs, and accept changes. chromaticctl bridges that gap:

- **Terminal-native** — query builds, view diffs, and accept changes without leaving the CLI
- **Structured output** — every command supports `--json` for machine consumption
- **Vision model ready** — the `review` command outputs before/after/diff image URLs in a format purpose-built for piping to multimodal AI models
- **OAuth device flow** — secure browser-based login, no manual token management

## Installation

```bash
npm install -g chromaticctl
```

Requires Node.js >= 20.

## Quick Start

```bash
# Sign in to Chromatic via browser
chromaticctl login

# List the latest build for a project
chromaticctl builds --project-id Project:abc123

# See what changed in a build
chromaticctl diff <build-id>

# Review snapshots with before/after image URLs
chromaticctl snapshots <build-id>

# Pipe snapshot pairs to a vision model for automated review
chromaticctl review <build-id> --json | your-vision-tool

# Accept all pending changes
chromaticctl accept <build-id> --all
```

## CLI Reference

### `chromaticctl login`

Sign in to Chromatic via browser (OAuth device flow with PKCE). Saves token to `~/.chromatic-ctl/token.json`.

```bash
chromaticctl login
```

Opens your default browser. If the browser doesn't open, copy the displayed URL manually.

### `chromaticctl builds`

List the latest build for a project.

```bash
chromaticctl builds --project-id <id> [--branch <name>] [--json]
```

| Flag | Description |
|------|-------------|
| `--project-id <id>` | Chromatic project ID (or set `CHROMATIC_PROJECT_ID`) |
| `--branch <name>` | Filter builds by branch |
| `--json` | Output as JSON |

### `chromaticctl snapshots <build-id>`

List changed snapshots with before/after image URLs.

```bash
chromaticctl snapshots <build-id> [--json]
```

Shows each changed test with browser, viewport, and signed image URLs for baseline, head, and diff captures.

### `chromaticctl diff <build-id>`

Show visual diff summary — test result counts and review status breakdown.

```bash
chromaticctl diff <build-id> [--json]
```

Outputs aggregated counts of test results (CHANGED, ADDED, EQUAL, etc.) and review statuses (PENDING, ACCEPTED, DENIED, etc.).

### `chromaticctl accept <build-id>`

Accept pending visual changes.

```bash
# Accept all pending changes in the build (batch)
chromaticctl accept <build-id> --all

# Accept a single test
chromaticctl accept <build-id> --test-id <test-id>
```

| Flag | Description |
|------|-------------|
| `--all` | Accept all pending changes in the build |
| `--test-id <id>` | Accept a single test by ID |

Without `--all` or `--test-id`, lists pending tests with their IDs for selective acceptance.

### `chromaticctl review <build-id>`

Output structured snapshot pairs for vision model analysis.

```bash
chromaticctl review <build-id> [--json]
```

Each snapshot pair includes:
- **testId** — Chromatic test identifier
- **storyName** / **componentTitle** — Storybook story metadata
- **beforeUrl** — baseline screenshot
- **afterUrl** — new screenshot
- **diffUrl** — pixel diff overlay
- **focusUrl** — focused diff overlay

Auto-detects piped output and switches to JSON mode. Example:

```bash
# Extract image URLs for vision model consumption
chromaticctl review <build-id> --json | jq '.pairs[].comparisons[] | {before: .beforeUrl, after: .afterUrl}'
```

## Authentication

### OAuth Device Flow (recommended)

```bash
chromaticctl login
```

Uses PKCE-secured OAuth device flow. Opens your browser, you authorize, and the CLI receives a JWT stored at `~/.chromatic-ctl/token.json`. The token is checked for expiration on each request (60s buffer).

### Environment Variable

```bash
export CHROMATIC_TOKEN="your-user-access-token"
```

Get a user access token from **Chromatic dashboard > Account > Manage > Access Tokens**. This takes precedence over stored OAuth tokens.

## Environment Variables

| Variable | Required | Description |
|----------|----------|-------------|
| `CHROMATIC_TOKEN` | No | User access token (alternative to `chromaticctl login`) |
| `CHROMATIC_PROJECT_ID` | No | Default project ID (overridden by `--project-id`) |

## Configuration

```
~/.chromatic-ctl/
  token.json        # OAuth JWT (written by `chromaticctl login`)
```

## CI Integration

### GitHub Actions — automated visual review

```yaml
- name: Review Chromatic changes
  env:
    CHROMATIC_TOKEN: ${{ secrets.CHROMATIC_TOKEN }}
  run: |
    npx chromaticctl diff ${{ steps.chromatic.outputs.buildId }} --json
```

### AI Agent Workflow

```bash
# 1. Get structured snapshot data
REVIEW_DATA=$(chromaticctl review "$BUILD_ID" --json)

# 2. Pipe to vision model for analysis
echo "$REVIEW_DATA" | your-vision-tool analyze

# 3. Accept if approved
chromaticctl accept "$BUILD_ID" --all
```

### Claude Code / Coding Agent Integration

chromaticctl is designed to be called by AI coding agents that need to review visual regressions as part of their workflow. The `review` command outputs structured JSON with signed image URLs that can be passed directly to multimodal models.

## Contributing

```bash
git clone https://github.com/c-h-/chromaticctl.git
cd chromaticctl
npm install
npm run build
npm test
npm run typecheck
npx biome check src/
```

See [AGENTS.md](AGENTS.md) for architecture, conventions, and development workflow.

## License

MIT
