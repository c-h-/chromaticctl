/** List recent builds for a project. */

import { gql } from "../lib/client.js";
import { formatBuild } from "../lib/format.js";
import { GET_PROJECT_LAST_BUILD } from "../lib/queries.js";
import type { ProjectData } from "../lib/types.js";

export interface BuildsOptions {
	projectId: string;
	branch?: string;
	json?: boolean;
}

export async function builds(opts: BuildsOptions): Promise<void> {
	const { project } = await gql<{ project: ProjectData }>(GET_PROJECT_LAST_BUILD, {
		projectId: opts.projectId,
		branches: opts.branch ? [opts.branch] : undefined,
	});

	if (!project) {
		console.error("Project not found");
		process.exit(1);
	}

	console.log(`Project: ${project.name} (${project.webUrl})\n`);

	if (!project.lastBuild) {
		console.log("No builds found.");
		return;
	}

	if (opts.json) {
		console.log(JSON.stringify(project.lastBuild, null, 2));
	} else {
		console.log(formatBuild(project.lastBuild));
	}
}
