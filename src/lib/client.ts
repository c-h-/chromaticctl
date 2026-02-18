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

import { readFileSync, writeFileSync, mkdirSync, existsSync } from "node:fs";
import { join } from "node:path";
import { homedir } from "node:os";

const CHROMATIC_API = "https://www.chromatic.com/api";
const CONFIG_DIR = join(homedir(), ".chromatic-ctl");
const TOKEN_FILE = join(CONFIG_DIR, "token.json");

export interface TokenData {
	accessToken: string;
	expiresAt: number;
}

export function saveToken(data: TokenData): void {
	mkdirSync(CONFIG_DIR, { recursive: true });
	writeFileSync(TOKEN_FILE, JSON.stringify(data, null, 2));
}

export function loadToken(): TokenData | null {
	if (!existsSync(TOKEN_FILE)) return null;
	try {
		const data = JSON.parse(readFileSync(TOKEN_FILE, "utf-8")) as TokenData;
		// Check expiration with 60s buffer
		if (data.expiresAt && Date.now() > (data.expiresAt - 60_000)) {
			return null; // Expired
		}
		return data;
	} catch {
		return null;
	}
}

export function getToken(): string {
	// First check env var
	const envToken = process.env.CHROMATIC_TOKEN;
	if (envToken) return envToken;

	// Then check stored token from device flow
	const stored = loadToken();
	if (stored) return stored.accessToken;

	throw new Error(
		"Not authenticated. Run `chromatic-ctl login` to sign in via browser,\n" +
		"or set CHROMATIC_TOKEN environment variable.",
	);
}

export async function gql<T = unknown>(
	query: string,
	variables: Record<string, unknown> = {},
	token?: string,
): Promise<T> {
	const t = token ?? getToken();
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
