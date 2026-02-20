/** Output formatting helpers. */

import type { BuildData, Test, TestComparison } from "./types.js";

const STATUS_ICONS: Record<string, string> = {
	PASSED: "✅",
	ACCEPTED: "✅",
	PENDING: "🟡",
	DENIED: "❌",
	BROKEN: "💥",
	FAILED: "⚠️",
	IN_PROGRESS: "⏳",
	CANCELLED: "🚫",
	ANNOUNCED: "📢",
	PUBLISHED: "📦",
	PREPARED: "🔧",
};

const RESULT_ICONS: Record<string, string> = {
	EQUAL: "=",
	CHANGED: "△",
	ADDED: "+",
	FIXED: "🔧",
	REMOVED: "-",
	CAPTURE_ERROR: "💥",
	SYSTEM_ERROR: "⚠️",
	SKIPPED: "⊘",
};

export function statusIcon(status: string): string {
	return STATUS_ICONS[status] ?? "?";
}

export function resultIcon(result: string): string {
	return RESULT_ICONS[result] ?? "?";
}

export function formatBuild(build: BuildData): string {
	const lines: string[] = [];
	lines.push(
		`${statusIcon(build.status)} Build #${build.number} — ${build.status}${build.result ? ` (${build.result})` : ""}`,
	);
	lines.push(`  Branch: ${build.branch} | Commit: ${build.commit.slice(0, 8)}`);
	lines.push(`  Created: ${new Date(build.createdAt).toLocaleString()}`);
	if (build.specCount != null)
		lines.push(`  Stories: ${build.specCount} | Components: ${build.componentCount}`);
	if (build.testCount != null) lines.push(`  Tests: ${build.testCount}`);
	if (build.webUrl) lines.push(`  URL: ${build.webUrl}`);
	return lines.join("\n");
}

export function formatTest(test: Test): string {
	const story = test.story;
	const name = story ? `${story.component.title} / ${story.name}` : "(unknown story)";
	const mode = test.mode.name ? ` [${test.mode.name}]` : "";
	return `${statusIcon(test.status)} ${resultIcon(test.result ?? "EQUAL")} ${name}${mode}`;
}

export function formatComparison(comp: TestComparison): string {
	const browser = `${comp.browser.name} ${comp.browser.version}`;
	const viewport = `${comp.viewport.width}px`;
	return `  ${resultIcon(comp.result)} ${browser} @ ${viewport}`;
}

export function formatTestDetail(test: Test): string {
	const lines: string[] = [formatTest(test)];
	lines.push(`  Status: ${test.status} | Result: ${test.result ?? "N/A"}`);
	lines.push(`  URL: ${test.webUrl}`);
	for (const comp of test.comparisons) {
		lines.push(formatComparison(comp));
		if (comp.baseCapture?.captureImage) {
			lines.push(`    Before: ${comp.baseCapture.captureImage.imageUrl}`);
		}
		if (comp.headCapture?.captureImage) {
			lines.push(`    After:  ${comp.headCapture.captureImage.imageUrl}`);
		}
		if (comp.captureDiff?.diffImage) {
			lines.push(`    Diff:   ${comp.captureDiff.diffImage.imageUrl}`);
		}
	}
	return lines.join("\n");
}
