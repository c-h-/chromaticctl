/**
 * OAuth device flow login for Chromatic.
 * Opens a browser for the user to authorize, then polls for the token.
 */

import { saveToken } from "../lib/client.js";

const CHROMATIC_BASE = "https://www.chromatic.com";
const CLIENT_ID = "chromaui:addon-visual-tests";
const POLL_INTERVAL = 5_000;

function base64URLEncode(str: string): string {
	return Buffer.from(str)
		.toString("base64")
		.replace(/\+/g, "-")
		.replace(/\//g, "_")
		.replace(/=/g, "");
}

export async function login(): Promise<void> {
	// Generate PKCE verifier + challenge
	const verifier = base64URLEncode(
		Math.random().toString(36).slice(2) +
			Math.random().toString(36).slice(2) +
			Math.random().toString(36).slice(2) +
			Math.random().toString(36).slice(2),
	);

	const { createHash } = await import("node:crypto");
	const challengeBytes = createHash("sha256").update(verifier).digest();
	const challenge = challengeBytes
		.toString("base64")
		.replace(/\+/g, "-")
		.replace(/\//g, "_")
		.replace(/=/g, "");

	// Step 1: Request device code
	const authorizeRes = await fetch(`${CHROMATIC_BASE}/authorize`, {
		method: "POST",
		headers: { "Content-Type": "application/x-www-form-urlencoded" },
		body: `client_id=${encodeURIComponent(CLIENT_ID)}&code_challenge=${encodeURIComponent(challenge)}`,
	});

	if (!authorizeRes.ok) {
		throw new Error(`Failed to initiate login: ${authorizeRes.status} ${authorizeRes.statusText}`);
	}

	const { device_code, user_code, verification_uri_complete, expires_in } =
		(await authorizeRes.json()) as {
			device_code: string;
			user_code: string;
			verification_uri_complete: string;
			expires_in: number;
		};

	console.log("\nOpen this URL in your browser to sign in:\n");
	console.log(`  ${verification_uri_complete}\n`);
	console.log(`Your code: ${user_code}\n`);
	console.log("Waiting for authorization...");

	// Try to open the browser
	try {
		const { exec } = await import("node:child_process");
		exec(`open "${verification_uri_complete}"`);
	} catch {
		// Ignore — user can open manually
	}

	// Step 2: Poll for token
	const deadline = Date.now() + expires_in * 1000;

	while (Date.now() < deadline) {
		await new Promise((r) => setTimeout(r, POLL_INTERVAL));

		const tokenRes = await fetch(`${CHROMATIC_BASE}/token`, {
			method: "POST",
			headers: { "Content-Type": "application/x-www-form-urlencoded" },
			body: `client_id=${encodeURIComponent(CLIENT_ID)}&device_code=${encodeURIComponent(device_code)}&code_verifier=${encodeURIComponent(verifier)}&grant_type=urn:ietf:params:oauth:grant-type:device_code`,
		});

		if (tokenRes.ok) {
			const { access_token, expires_in: tokenExpires } = (await tokenRes.json()) as {
				access_token: string;
				expires_in: number;
			};

			saveToken({
				accessToken: access_token,
				expiresAt: Date.now() + tokenExpires * 1000,
			});

			console.log(
				"\n✓ Logged in successfully! Token saved to ~/.chromatic-ctl/token.json\n  Config dir: ~/.chromatic-ctl/",
			);
			return;
		}

		const errorBody = (await tokenRes.json()) as { error?: string };
		if (errorBody.error === "authorization_pending") {
			continue;
		}
		if (errorBody.error === "slow_down") {
			await new Promise((r) => setTimeout(r, POLL_INTERVAL));
			continue;
		}

		throw new Error(`Authorization failed: ${errorBody.error}`);
	}

	throw new Error("Login timed out. Please try again.");
}
