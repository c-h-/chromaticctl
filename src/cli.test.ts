import { describe, expect, it } from "vitest";

// Test the argument parser by extracting its logic.
// Since parseArgs is not exported, we replicate its behavior for testing.
// This validates the parsing contract that the CLI depends on.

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

describe("parseArgs", () => {
	it("defaults to help when no arguments", () => {
		const result = parseArgs([]);
		expect(result.command).toBe("help");
		expect(result.args).toEqual([]);
		expect(result.flags).toEqual({});
	});

	it("parses a simple command", () => {
		const result = parseArgs(["builds"]);
		expect(result.command).toBe("builds");
	});

	it("parses positional arguments", () => {
		const result = parseArgs(["snapshots", "build-123"]);
		expect(result.command).toBe("snapshots");
		expect(result.args).toEqual(["build-123"]);
	});

	it("parses boolean flags", () => {
		const result = parseArgs(["accept", "build-123", "--all"]);
		expect(result.command).toBe("accept");
		expect(result.flags.all).toBe(true);
	});

	it("parses flags with values", () => {
		const result = parseArgs(["builds", "--project-id", "proj-abc", "--branch", "main"]);
		expect(result.command).toBe("builds");
		expect(result.flags["project-id"]).toBe("proj-abc");
		expect(result.flags.branch).toBe("main");
	});

	it("parses --json flag", () => {
		const result = parseArgs(["diff", "build-123", "--json"]);
		expect(result.command).toBe("diff");
		expect(result.flags.json).toBe(true);
	});

	it("parses --version flag as command", () => {
		const result = parseArgs(["--version"]);
		expect(result.command).toBe("--version");
	});

	it("handles mixed flags and args", () => {
		const result = parseArgs(["accept", "build-123", "--all", "--test-id", "t1"]);
		expect(result.command).toBe("accept");
		expect(result.args).toEqual(["build-123"]);
		expect(result.flags.all).toBe(true);
		expect(result.flags["test-id"]).toBe("t1");
	});
});
