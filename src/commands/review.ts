/**
 * Output snapshot pairs in a format suitable for vision model analysis.
 * Produces structured JSON with before/after/diff image URLs for each changed test.
 */

import { gql } from "../lib/client.js";
import { GET_BUILD_CHANGED_TESTS } from "../lib/queries.js";
import type { BuildData } from "../lib/types.js";

export interface ReviewOptions {
	buildId: string;
	json?: boolean;
}

export interface SnapshotPair {
	testId: string;
	storyName: string;
	componentTitle: string;
	mode: string;
	status: string;
	result: string | null;
	webUrl: string;
	comparisons: Array<{
		browser: string;
		viewport: string;
		result: string;
		beforeUrl: string | null;
		afterUrl: string | null;
		diffUrl: string | null;
		focusUrl: string | null;
	}>;
}

export async function review(opts: ReviewOptions): Promise<void> {
	const { build } = await gql<{ build: BuildData }>(GET_BUILD_CHANGED_TESTS, {
		buildId: opts.buildId,
	});

	if (!build?.tests) {
		console.error("Build not found or has no test data.");
		process.exit(1);
	}

	const pairs: SnapshotPair[] = build.tests.nodes.map((test) => ({
		testId: test.id,
		storyName: test.story?.name ?? "unknown",
		componentTitle: test.story?.component.title ?? "unknown",
		mode: test.mode.name,
		status: test.status,
		result: test.result,
		webUrl: test.webUrl,
		comparisons: test.comparisons.map((c) => ({
			browser: `${c.browser.name} ${c.browser.version}`,
			viewport: `${c.viewport.width}px`,
			result: c.result,
			beforeUrl: c.baseCapture?.captureImage?.imageUrl ?? null,
			afterUrl: c.headCapture?.captureImage?.imageUrl ?? null,
			diffUrl: c.captureDiff?.diffImage?.imageUrl ?? null,
			focusUrl: c.captureDiff?.focusImage?.imageUrl ?? null,
		})),
	}));

	if (opts.json || !process.stdout.isTTY) {
		// Machine-readable output for piping to vision model tools
		console.log(
			JSON.stringify({ buildId: opts.buildId, buildNumber: build.number, pairs }, null, 2),
		);
	} else {
		console.log(`Build #${build.number} — ${pairs.length} changed snapshot(s)\n`);
		console.log("Snapshot pairs for vision model review:\n");
		for (const pair of pairs) {
			console.log(`📸 ${pair.componentTitle} / ${pair.storyName} [${pair.mode}]`);
			console.log(`   Status: ${pair.status} | Result: ${pair.result}`);
			console.log(`   Chromatic: ${pair.webUrl}`);
			for (const c of pair.comparisons) {
				console.log(`   ${c.browser} @ ${c.viewport} — ${c.result}`);
				if (c.beforeUrl) console.log(`     Before: ${c.beforeUrl}`);
				if (c.afterUrl) console.log(`     After:  ${c.afterUrl}`);
				if (c.diffUrl) console.log(`     Diff:   ${c.diffUrl}`);
			}
			console.log();
		}

		console.log("💡 Tip: Pipe to a vision model for automated review:");
		console.log("   chromaticctl review <build-id> --json | <your-vision-tool>");
	}
}
