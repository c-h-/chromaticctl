/** Show visual diff summary for a build. */

import { gql } from "../lib/client.js";
import { formatBuild, resultIcon, statusIcon } from "../lib/format.js";
import { GET_BUILD } from "../lib/queries.js";
import type { BuildData } from "../lib/types.js";

export interface DiffOptions {
	buildId: string;
	json?: boolean;
}

export async function diff(opts: DiffOptions): Promise<void> {
	const { build } = await gql<{ build: BuildData }>(GET_BUILD, { buildId: opts.buildId });

	if (!build) {
		console.error("Build not found");
		process.exit(1);
	}

	console.log(formatBuild(build));
	console.log();

	if (!build.tests) {
		console.log("No test data available yet.");
		return;
	}

	// Aggregate results
	const counts: Record<string, number> = {};
	for (const test of build.tests.nodes) {
		const r = test.result ?? "UNKNOWN";
		counts[r] = (counts[r] ?? 0) + 1;
	}

	console.log("Test Results Summary:");
	for (const [result, count] of Object.entries(counts).sort((a, b) => b[1] - a[1])) {
		console.log(`  ${resultIcon(result)} ${result}: ${count}`);
	}

	// Status breakdown
	const statusCounts: Record<string, number> = {};
	for (const test of build.tests.nodes) {
		statusCounts[test.status] = (statusCounts[test.status] ?? 0) + 1;
	}

	console.log("\nReview Status:");
	for (const [status, count] of Object.entries(statusCounts).sort((a, b) => b[1] - a[1])) {
		console.log(`  ${statusIcon(status)} ${status}: ${count}`);
	}

	if (opts.json) {
		console.log(`\n${JSON.stringify({ counts, statusCounts, tests: build.tests.nodes }, null, 2)}`);
	}
}
