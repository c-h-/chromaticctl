# chromaticctl

CLI for reviewing [Chromatic](https://www.chromatic.com/) visual regression tests from the terminal.

Built for integration with AI agents and automation workflows — pipe structured snapshot data to vision models for automated visual review.

## Install

```bash
npm install -g chromaticctl
```

Requires Node.js >= 20.

## Authentication

### Option A: OAuth device flow (recommended)

```bash
chromaticctl login
```

Opens your browser to sign in to Chromatic. The token is saved to `~/.chromatic-ctl/token.json` and refreshed automatically.

### Option B: Environment variable

```bash
export CHROMATIC_TOKEN="your-user-access-token"
```

Get a user access token from **Chromatic dashboard > Account > Manage > Access Tokens**.

## Quickstart

```bash
# Sign in
chromaticctl login

# List the latest build for a project
chromaticctl builds --project-id Project:abc123

# See what changed in a build
chromaticctl diff <build-id>

# Review snapshots with before/after URLs
chromaticctl snapshots <build-id>

# Accept all pending changes
chromaticctl accept <build-id> --all
```

## CLI Reference

### `chromaticctl login`

Sign in to Chromatic via browser (OAuth device flow). Saves token to `~/.chromatic-ctl/token.json`.

### `chromaticctl builds`

List the latest build for a project.

```
chromaticctl builds --project-id <id> [--branch <name>] [--json]
```

| Flag | Description |
|------|-------------|
| `--project-id <id>` | Chromatic project ID (or set `CHROMATIC_PROJECT_ID`) |
| `--branch <name>` | Filter builds by branch |
| `--json` | Output as JSON |

### `chromaticctl snapshots <build-id>`

List changed snapshots with before/after image URLs.

```
chromaticctl snapshots <build-id> [--json]
```

### `chromaticctl diff <build-id>`

Show visual diff summary — test result counts and review status breakdown.

```
chromaticctl diff <build-id> [--json]
```

### `chromaticctl accept <build-id>`

Accept pending visual changes.

```
chromaticctl accept <build-id> --all
chromaticctl accept <build-id> --test-id <test-id>
```

| Flag | Description |
|------|-------------|
| `--all` | Accept all pending changes in the build |
| `--test-id <id>` | Accept a single test |

### `chromaticctl review <build-id>`

Output structured snapshot pairs for vision model analysis.

```
chromaticctl review <build-id> [--json]
```

Each snapshot pair includes:
- **beforeUrl** — baseline screenshot
- **afterUrl** — new screenshot
- **diffUrl** — pixel diff overlay
- **focusUrl** — focused diff overlay

Example: pipe to a vision model for automated review:

```bash
chromaticctl review <build-id> --json | jq '.pairs[].comparisons[] | {before: .beforeUrl, after: .afterUrl}'
```

## Environment Variables

| Variable | Required | Description |
|----------|----------|-------------|
| `CHROMATIC_TOKEN` | No | User access token (alternative to `chromaticctl login`) |
| `CHROMATIC_PROJECT_ID` | No | Default project ID (overridden by `--project-id`) |

## Development

```bash
git clone https://github.com/c-h-/chromatic-ctl.git
cd chromatic-ctl
npm install
npm run build
npm test
npm run typecheck
npx biome check src/
```

## License

MIT
