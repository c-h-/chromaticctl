/** Accept changes on a build. */

import { gql } from "../lib/client.js";
import { GET_BUILD_CHANGED_TESTS, REVIEW_TEST } from "../lib/queries.js";
import type { BuildData } from "../lib/types.js";

export interface AcceptOptions {
	buildId: string;
	all?: boolean;
	testId?: string;
}

interface ReviewResult {
	reviewTest: {
		updatedTests: Array<{ id: string; status: string }> | null;
		userErrors: Array<{ message: string }>;
	};
}

export async function accept(opts: AcceptOptions): Promise<void> {
	if (opts.testId) {
		// Accept a single test
		await acceptTest(opts.testId);
		return;
	}

	// Get changed tests
	const { build } = await gql<{ build: BuildData }>(GET_BUILD_CHANGED_TESTS, {
		buildId: opts.buildId,
	});

	if (!build?.tests) {
		console.error("Build not found or has no test data.");
		process.exit(1);
	}

	const pendingTests = build.tests.nodes.filter(
		(t) => t.status === "PENDING" || t.status === "DENIED",
	);

	if (pendingTests.length === 0) {
		console.log("No pending changes to accept.");
		return;
	}

	if (opts.all) {
		// Use batch accept on the first test
		console.log(`Accepting all ${pendingTests.length} changed test(s)...`);
		const result = await gql<ReviewResult>(REVIEW_TEST, {
			input: {
				testId: pendingTests[0].id,
				status: "ACCEPTED",
				batch: "BUILD",
			},
		});

		if (result.reviewTest.userErrors.length > 0) {
			console.error("Errors:");
			for (const err of result.reviewTest.userErrors) {
				console.error(`  - ${err.message}`);
			}
			process.exit(1);
		}

		const count = result.reviewTest.updatedTests?.length ?? 0;
		console.log(`✅ Accepted ${count} test(s).`);
	} else {
		console.log(
			`Found ${pendingTests.length} pending test(s). Use --all to accept all, or --test-id <id> for one.`,
		);
		for (const t of pendingTests) {
			const name = t.story ? `${t.story.component.title} / ${t.story.name}` : t.id;
			console.log(`  🟡 ${name} (${t.id})`);
		}
	}
}

async function acceptTest(testId: string): Promise<void> {
	console.log(`Accepting test ${testId}...`);
	const result = await gql<ReviewResult>(REVIEW_TEST, {
		input: { testId, status: "ACCEPTED" },
	});

	if (result.reviewTest.userErrors.length > 0) {
		console.error("Errors:");
		for (const err of result.reviewTest.userErrors) {
			console.error(`  - ${err.message}`);
		}
		process.exit(1);
	}

	console.log("✅ Test accepted.");
}
