#!/usr/bin/env node

/**
 * chromaticctl — CLI for reviewing Chromatic visual regression tests.
 *
 * Usage:
 *   chromaticctl builds --project-id <id> [--branch <branch>] [--json]
 *   chromaticctl snapshots <build-id> [--json]
 *   chromaticctl diff <build-id> [--json]
 *   chromaticctl accept <build-id> [--all] [--test-id <id>]
 *   chromaticctl review <build-id> [--json]
 *
 * Environment:
 *   CHROMATIC_TOKEN — Required. User access token for the Chromatic GraphQL API.
 *   CHROMATIC_PROJECT_ID — Default project ID (can be overridden with --project-id).
 */

import { readFileSync } from "node:fs";
import { accept } from "./commands/accept.js";
import { builds } from "./commands/builds.js";
import { diff } from "./commands/diff.js";
import { login } from "./commands/login.js";
import { review } from "./commands/review.js";
import { snapshots } from "./commands/snapshots.js";

function parseArgs(argv: string[]): {
	command: string;
	args: string[];
	flags: Record<string, string | boolean>;
} {
	const command = argv[0] ?? "help";
	const args: string[] = [];
	const flags: Record<string, string | boolean> = {};

	for (let i = 1; i < argv.length; i++) {
		const arg = argv[i];
		if (arg.startsWith("--")) {
			const key = arg.slice(2);
			const next = argv[i + 1];
			if (next && !next.startsWith("--")) {
				flags[key] = next;
				i++;
			} else {
				flags[key] = true;
			}
		} else {
			args.push(arg);
		}
	}

	return { command, args, flags };
}

function getProjectId(flags: Record<string, string | boolean>): string {
	const id = (flags["project-id"] as string) || process.env.CHROMATIC_PROJECT_ID;
	if (!id) {
		console.error("Error: --project-id or CHROMATIC_PROJECT_ID is required.");
		process.exit(1);
	}
	return id;
}

function getBuildId(args: string[], flags: Record<string, string | boolean>): string {
	const id = args[0] || (flags["build-id"] as string);
	if (!id) {
		console.error("Error: <build-id> argument is required.");
		process.exit(1);
	}
	return id;
}

const HELP = `
chromaticctl — CLI for reviewing Chromatic visual regression tests

Commands:
  login                           Sign in to Chromatic via browser (OAuth device flow)
  builds                          List the last build for a project
  snapshots <build-id>            List changed snapshots with before/after URLs
  diff <build-id>                 Show visual diff summary
  accept <build-id> [--all]       Accept changes (use --all for batch, --test-id for single)
  review <build-id>               Output snapshot pairs for vision model analysis

Options:
  --project-id <id>    Chromatic project ID (or set CHROMATIC_PROJECT_ID)
  --branch <name>      Filter builds by branch
  --json               Output as JSON
  --all                Accept all pending changes (with accept command)
  --test-id <id>       Accept a specific test (with accept command)
  --version, -v        Show version number

Environment:
  CHROMATIC_TOKEN        Required. User access token.
  CHROMATIC_PROJECT_ID   Default project ID.
`.trim();

async function main(): Promise<void> {
	const { command, args, flags } = parseArgs(process.argv.slice(2));

	try {
		switch (command) {
			case "login":
				await login();
				break;

			case "builds":
				await builds({
					projectId: getProjectId(flags),
					branch: flags.branch as string | undefined,
					json: !!flags.json,
				});
				break;

			case "snapshots":
				await snapshots({ buildId: getBuildId(args, flags), json: !!flags.json });
				break;

			case "diff":
				await diff({ buildId: getBuildId(args, flags), json: !!flags.json });
				break;

			case "accept":
				await accept({
					buildId: getBuildId(args, flags),
					all: !!flags.all,
					testId: flags["test-id"] as string | undefined,
				});
				break;

			case "review":
				await review({ buildId: getBuildId(args, flags), json: !!flags.json });
				break;

			case "version":
			case "--version":
			case "-v": {
				const pkg = JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf-8"));
				console.log(pkg.version);
				break;
			}

			case "help":
			case "--help":
			case "-h":
				console.log(HELP);
				break;

			default:
				console.error(`Unknown command: ${command}\n`);
				console.log(HELP);
				process.exit(1);
		}
	} catch (err) {
		console.error(err instanceof Error ? err.message : String(err));
		process.exit(1);
	}
}

main();
