/**
 * Chromatic GraphQL API client.
 *
 * Authentication: pass a **user token** (OAuth / CLI token) via `CHROMATIC_TOKEN`.
 * The project token only works for the chromatic CLI uploads — the public GraphQL
 * API requires a user-scoped token obtained via `createCLIToken` mutation or the
 * Chromatic dashboard (Account > Manage > Access Tokens).
 */

const CHROMATIC_API = "https://www.chromatic.com/graphql";

export interface ClientOptions {
	token: string;
}

export function getToken(): string {
	const token = process.env.CHROMATIC_TOKEN;
	if (!token) {
		throw new Error(
			"CHROMATIC_TOKEN environment variable is required.\n" +
				"Get a user token from Chromatic dashboard: Account → Manage → Access Tokens,\n" +
				"or run: chromatic-ctl create-token --project-id <id>",
		);
	}
	return token;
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
