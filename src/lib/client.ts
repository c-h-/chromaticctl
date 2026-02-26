/**
 * Chromatic GraphQL API client.
 *
 * Two API endpoints:
 * - https://www.chromatic.com/api — the addon/review API (requires OAuth JWT)
 * - https://index.chromatic.com/graphql — the CLI upload API (uses project token)
 *
 * This client uses the /api endpoint for review operations.
 * Authentication: OAuth device flow → JWT stored in ~/.chromatic-ctl/token.json
 */

import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import type { BuildData } from "./types.js";

const CHROMATIC_API = "https://www.chromatic.com/api";
const CHROMATIC_BASE = "https://www.chromatic.com";
const CLIENT_ID = "chromaui:addon-visual-tests";
const CONFIG_DIR = join(homedir(), ".chromatic-ctl");
const TOKEN_FILE = join(CONFIG_DIR, "token.json");

export interface TokenData {
	accessToken: string;
	refreshToken?: string;
	expiresAt: number;
}

export function saveToken(data: TokenData): void {
	mkdirSync(CONFIG_DIR, { recursive: true });
	writeFileSync(TOKEN_FILE, JSON.stringify(data, null, 2));
}

export function loadToken(): TokenData | null {
	if (!existsSync(TOKEN_FILE)) return null;
	try {
		return JSON.parse(readFileSync(TOKEN_FILE, "utf-8")) as TokenData;
	} catch {
		return null;
	}
}

async function refreshAccessToken(refreshToken: string): Promise<TokenData | null> {
	try {
		const res = await fetch(`${CHROMATIC_BASE}/token`, {
			method: "POST",
			headers: { "Content-Type": "application/x-www-form-urlencoded" },
			body: `client_id=${encodeURIComponent(CLIENT_ID)}&grant_type=refresh_token&refresh_token=${encodeURIComponent(refreshToken)}`,
		});
		if (!res.ok) return null;
		const { access_token, refresh_token, expires_in } = (await res.json()) as {
			access_token: string;
			refresh_token?: string;
			expires_in: number;
		};
		const data: TokenData = {
			accessToken: access_token,
			refreshToken: refresh_token ?? refreshToken,
			expiresAt: Date.now() + expires_in * 1000,
		};
		saveToken(data);
		return data;
	} catch {
		return null;
	}
}

export async function getToken(): Promise<string> {
	// First check env var
	const envToken = process.env.CHROMATIC_TOKEN;
	if (envToken) return envToken;

	// Then check stored token from device flow
	const stored = loadToken();
	if (!stored) {
		throw new Error(
			"Not authenticated. Run `chromaticctl login` to sign in via browser,\n" +
				"or set CHROMATIC_TOKEN environment variable.",
		);
	}

	// If token is still valid (with 60s buffer), use it
	if (stored.expiresAt && Date.now() <= stored.expiresAt - 60_000) {
		return stored.accessToken;
	}

	// Token expired — try to refresh
	if (stored.refreshToken) {
		const refreshed = await refreshAccessToken(stored.refreshToken);
		if (refreshed) return refreshed.accessToken;
	}

	throw new Error(
		"Session expired. Run `chromaticctl login` to sign in again,\n" +
			"or set CHROMATIC_TOKEN environment variable.",
	);
}

export async function gql<T = unknown>(
	query: string,
	variables: Record<string, unknown> = {},
	token?: string,
): Promise<T> {
	const t = token ?? (await getToken());
	const res = await fetch(CHROMATIC_API, {
		method: "POST",
		headers: {
			"Content-Type": "application/json",
			Authorization: `Bearer ${t}`,
		},
		body: JSON.stringify({ query, variables }),
	});

	if (!res.ok) {
		throw new Error(`Chromatic API error: ${res.status} ${res.statusText}`);
	}

	const json = (await res.json()) as { data?: T; errors?: Array<{ message: string }> };
	if (json.errors?.length) {
		throw new Error(`GraphQL errors:\n${json.errors.map((e) => `  - ${e.message}`).join("\n")}`);
	}
	if (!json.data) {
		throw new Error("No data returned from Chromatic API");
	}
	return json.data;
}

/**
 * Inject an `after` cursor into a query's `tests(first: N, ...)` calls.
 * Chromatic's API rejects `$after` as a declared query variable, so we
 * inline the cursor value directly into the query string for pagination.
 */
function injectAfterCursor(query: string, cursor: string): string {
	return query.replace(/tests\(first:\s*(\d+),/g, `tests(first: $1, after: "${cursor}",`);
}

/**
 * Fetch a build and paginate through all test results.
 * Collects all test nodes across pages into a single build object.
 */
export async function fetchBuildWithAllTests(
	query: string,
	variables: Record<string, unknown>,
): Promise<BuildData> {
	const { build } = await gql<{ build: BuildData }>(query, variables);
	if (!build?.tests?.pageInfo?.hasNextPage) return build;

	const allNodes = [...build.tests.nodes];
	let cursor = build.tests.pageInfo.endCursor;

	while (cursor) {
		const paginatedQuery = injectAfterCursor(query, cursor);
		const { build: nextPage } = await gql<{ build: BuildData }>(paginatedQuery, variables);
		if (!nextPage?.tests) break;
		allNodes.push(...nextPage.tests.nodes);
		if (!nextPage.tests.pageInfo?.hasNextPage) break;
		cursor = nextPage.tests.pageInfo.endCursor;
	}

	build.tests.nodes = allNodes;
	return build;
}
