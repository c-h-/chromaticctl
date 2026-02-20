import { describe, expect, it } from "vitest";
import { formatBuild, formatTest, resultIcon, statusIcon } from "./format.js";
import type { BuildData, Test } from "./types.js";

describe("statusIcon", () => {
	it("returns correct icons", () => {
		expect(statusIcon("PASSED")).toBe("✅");
		expect(statusIcon("PENDING")).toBe("🟡");
		expect(statusIcon("DENIED")).toBe("❌");
		expect(statusIcon("UNKNOWN")).toBe("?");
	});
});

describe("resultIcon", () => {
	it("returns correct icons", () => {
		expect(resultIcon("CHANGED")).toBe("△");
		expect(resultIcon("ADDED")).toBe("+");
		expect(resultIcon("EQUAL")).toBe("=");
	});
});

describe("formatBuild", () => {
	it("formats a build summary", () => {
		const build: BuildData = {
			id: "build-1",
			number: 42,
			status: "PASSED",
			branch: "main",
			commit: "abc123def456",
			createdAt: "2025-01-01T00:00:00Z",
			specCount: 10,
			componentCount: 5,
			testCount: 20,
			webUrl: "https://www.chromatic.com/build?appId=x&number=42",
		};
		const output = formatBuild(build);
		expect(output).toContain("Build #42");
		expect(output).toContain("PASSED");
		expect(output).toContain("main");
		expect(output).toContain("abc123de");
	});
});

describe("formatTest", () => {
	it("formats a test line", () => {
		const test: Test = {
			id: "t1",
			status: "PENDING",
			result: "CHANGED",
			webUrl: "https://example.com",
			story: {
				id: "s1",
				storyId: "button--primary",
				name: "Primary",
				component: { name: "Button", title: "Components/Button" },
			},
			mode: { name: "Desktop" },
			comparisons: [],
		};
		const output = formatTest(test);
		expect(output).toContain("Components/Button");
		expect(output).toContain("Primary");
		expect(output).toContain("Desktop");
	});
});
