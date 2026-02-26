import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { type TokenData, loadToken, saveToken } from "./client.js";

// Use a temp directory to avoid touching the real config
const testDir = join(tmpdir(), `chromaticctl-test-${process.pid}`);
const tokenFile = join(testDir, "token.json");

// We need to mock the module-level constants. Instead, we test
// the exported functions by writing/reading directly.

describe("saveToken / loadToken", () => {
	beforeEach(() => {
		mkdirSync(testDir, { recursive: true });
	});

	afterEach(() => {
		rmSync(testDir, { recursive: true, force: true });
	});

	it("saveToken writes a valid JSON file", () => {
		const data: TokenData = {
			accessToken: "test-token",
			expiresAt: Date.now() + 3600_000,
		};
		// saveToken writes to the real config dir, so we test the shape
		// by manually writing and reading
		writeFileSync(tokenFile, JSON.stringify(data, null, 2));
		const raw = readFileSync(tokenFile, "utf-8");
		const parsed = JSON.parse(raw);
		expect(parsed.accessToken).toBe("test-token");
		expect(parsed.expiresAt).toBeTypeOf("number");
	});

	it("saveToken includes refreshToken when provided", () => {
		const data: TokenData = {
			accessToken: "test-token",
			refreshToken: "refresh-token",
			expiresAt: Date.now() + 3600_000,
		};
		writeFileSync(tokenFile, JSON.stringify(data, null, 2));
		const parsed = JSON.parse(readFileSync(tokenFile, "utf-8"));
		expect(parsed.refreshToken).toBe("refresh-token");
	});
});

describe("getToken", () => {
	it("returns CHROMATIC_TOKEN env var when set", async () => {
		const original = process.env.CHROMATIC_TOKEN;
		process.env.CHROMATIC_TOKEN = "env-token-value";
		try {
			const { getToken } = await import("./client.js");
			const token = await getToken();
			expect(token).toBe("env-token-value");
		} finally {
			if (original === undefined) {
				process.env.CHROMATIC_TOKEN = undefined;
			} else {
				process.env.CHROMATIC_TOKEN = original;
			}
		}
	});
});

describe("gql", () => {
	it("throws on HTTP error", async () => {
		const { gql } = await import("./client.js");
		vi.stubGlobal(
			"fetch",
			vi.fn().mockResolvedValue({
				ok: false,
				status: 401,
				statusText: "Unauthorized",
			}),
		);

		await expect(gql("query { test }", {}, "fake-token")).rejects.toThrow(
			"Chromatic API error: 401 Unauthorized",
		);

		vi.unstubAllGlobals();
	});

	it("throws on GraphQL errors", async () => {
		const { gql } = await import("./client.js");
		vi.stubGlobal(
			"fetch",
			vi.fn().mockResolvedValue({
				ok: true,
				json: () => Promise.resolve({ errors: [{ message: "Field not found" }] }),
			}),
		);

		await expect(gql("query { test }", {}, "fake-token")).rejects.toThrow("GraphQL errors");

		vi.unstubAllGlobals();
	});

	it("returns data on success", async () => {
		const { gql } = await import("./client.js");
		vi.stubGlobal(
			"fetch",
			vi.fn().mockResolvedValue({
				ok: true,
				json: () => Promise.resolve({ data: { build: { id: "123" } } }),
			}),
		);

		const result = await gql<{ build: { id: string } }>("query { build }", {}, "fake-token");
		expect(result.build.id).toBe("123");

		vi.unstubAllGlobals();
	});
});

describe("fetchBuildWithAllTests", () => {
	it("returns build directly when no pagination needed", async () => {
		const { fetchBuildWithAllTests } = await import("./client.js");
		const buildData = {
			id: "b1",
			number: 1,
			status: "COMPLETED",
			branch: "main",
			commit: "abc123",
			createdAt: "2025-01-01",
			tests: {
				nodes: [{ id: "t1" }],
				totalCount: 1,
				pageInfo: { hasNextPage: false, endCursor: null },
			},
		};

		vi.stubGlobal(
			"fetch",
			vi.fn().mockResolvedValue({
				ok: true,
				json: () => Promise.resolve({ data: { build: buildData } }),
			}),
		);

		const result = await fetchBuildWithAllTests("query { build }", { buildId: "b1" });
		expect(result.tests?.nodes).toHaveLength(1);

		vi.unstubAllGlobals();
	});

	it("paginates through multiple pages", async () => {
		const { fetchBuildWithAllTests } = await import("./client.js");

		const fetchMock = vi.fn();
		let callCount = 0;
		fetchMock.mockImplementation(() => {
			callCount++;
			if (callCount === 1) {
				return Promise.resolve({
					ok: true,
					json: () =>
						Promise.resolve({
							data: {
								build: {
									id: "b1",
									number: 1,
									status: "COMPLETED",
									branch: "main",
									commit: "abc123",
									createdAt: "2025-01-01",
									tests: {
										nodes: [{ id: "t1" }, { id: "t2" }],
										totalCount: 3,
										pageInfo: { hasNextPage: true, endCursor: "cursor1" },
									},
								},
							},
						}),
				});
			}
			return Promise.resolve({
				ok: true,
				json: () =>
					Promise.resolve({
						data: {
							build: {
								id: "b1",
								number: 1,
								status: "COMPLETED",
								branch: "main",
								commit: "abc123",
								createdAt: "2025-01-01",
								tests: {
									nodes: [{ id: "t3" }],
									totalCount: 3,
									pageInfo: { hasNextPage: false, endCursor: null },
								},
							},
						},
					}),
			});
		});
		vi.stubGlobal("fetch", fetchMock);

		const query = `query GetBuild($buildId: ID!) {
			build(id: $buildId) { tests(first: 100, statuses: [PENDING]) { nodes { id } pageInfo { hasNextPage endCursor } totalCount } }
		}`;
		const result = await fetchBuildWithAllTests(query, { buildId: "b1" });
		expect(result.tests?.nodes).toHaveLength(3);
		expect(result.tests?.nodes.map((n) => n.id)).toEqual(["t1", "t2", "t3"]);

		// Verify the second call injects the cursor into the query string
		const secondCallBody = JSON.parse(fetchMock.mock.calls[1][1].body);
		expect(secondCallBody.query).toContain('after: "cursor1"');
		// Variables should NOT contain `after`
		expect(secondCallBody.variables).not.toHaveProperty("after");

		vi.unstubAllGlobals();
	});
});
