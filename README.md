# chromatic-ctl

CLI tool for reviewing [Chromatic](https://www.chromatic.com/) visual regression tests from the command line.

Built for integration with AI agents (OpenClaw) to automate visual regression review workflows.

## Setup

### 1. Install

```bash
cd ~/personal/chromatic-cli
npm install
npm run build
npm link
```

### 2. Get a Chromatic Token

You need a **user access token** (not a project token) for the Chromatic GraphQL API.

1. Go to your Chromatic dashboard
2. Navigate to **Account → Manage → Access Tokens**
3. Create a new token
4. Export it:

```bash
export CHROMATIC_TOKEN="your-token-here"
```

### 3. Find your Project ID

Your Chromatic project ID looks like `Project:xxxxxxxxxx`. You can find it in the Chromatic dashboard URL or project settings.

```bash
export CHROMATIC_PROJECT_ID="Project:your-project-id"
```

## Usage

```bash
# List the last build for a project
chromatic-ctl builds --project-id Project:xxx

# List the last build for a specific branch
chromatic-ctl builds --project-id Project:xxx --branch main

# List changed snapshots with before/after URLs
chromatic-ctl snapshots <build-id>

# Show visual diff summary
chromatic-ctl diff <build-id>

# Accept all pending changes
chromatic-ctl accept <build-id> --all

# Accept a specific test
chromatic-ctl accept <build-id> --test-id <test-id>

# Output snapshot pairs for vision model analysis
chromatic-ctl review <build-id>

# Output as JSON (for piping)
chromatic-ctl review <build-id> --json
```

## Vision Model Integration

The `review` command outputs structured data with before/after/diff image URLs that can be consumed by vision models:

```bash
# Pipe to a vision model for automated review
chromatic-ctl review <build-id> --json | jq '.pairs[].comparisons[] | {before: .beforeUrl, after: .afterUrl}'
```

Each snapshot pair includes:
- **beforeUrl** — baseline screenshot
- **afterUrl** — new screenshot  
- **diffUrl** — pixel diff overlay
- **focusUrl** — focused diff overlay

## Environment Variables

| Variable | Required | Description |
|---|---|---|
| `CHROMATIC_TOKEN` | Yes | User access token for Chromatic GraphQL API |
| `CHROMATIC_PROJECT_ID` | No | Default project ID (overridden by `--project-id`) |

## API

This tool uses the [Chromatic Public GraphQL API](https://www.chromatic.com/graphql) with the schema documented in [addon-visual-tests](https://github.com/chromaui/addon-visual-tests/blob/main/src/gql/public-schema.graphql).

Key operations:
- **Query `build(id)`** — Get build details with tests and comparisons
- **Query `project(id)`** — Get project info and last build
- **Mutation `reviewTest`** — Accept/deny individual tests or batch by build

## Development

```bash
npm run dev        # Watch mode
npm test           # Run tests
npm run lint       # Lint with biome
npm run lint:fix   # Auto-fix lint issues
```
