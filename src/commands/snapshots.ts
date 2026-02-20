/** List changed snapshots for a build. */

import { gql } from "../lib/client.js";
import { formatTestDetail } from "../lib/format.js";
import { GET_BUILD_CHANGED_TESTS } from "../lib/queries.js";
import type { BuildData } from "../lib/types.js";

export interface SnapshotsOptions {
	buildId: string;
	json?: boolean;
}

export async function snapshots(opts: SnapshotsOptions): Promise<void> {
	const { build } = await gql<{ build: BuildData }>(GET_BUILD_CHANGED_TESTS, {
		buildId: opts.buildId,
	});

	if (!build) {
		console.error("Build not found");
		process.exit(1);
	}

	if (!build.tests) {
		console.log("Build has no test data yet (may still be in progress).");
		return;
	}

	const tests = build.tests.nodes;
	console.log(
		`Build #${build.number} — ${tests.length} changed snapshot(s) of ${build.tests.totalCount} total\n`,
	);

	if (opts.json) {
		console.log(JSON.stringify(tests, null, 2));
		return;
	}

	for (const test of tests) {
		console.log(formatTestDetail(test));
		console.log();
	}
}
