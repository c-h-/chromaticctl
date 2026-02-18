/** Shared types derived from the Chromatic public GraphQL schema. */

export type BuildStatus =
	| "ANNOUNCED"
	| "PUBLISHED"
	| "PREPARED"
	| "IN_PROGRESS"
	| "PASSED"
	| "PENDING"
	| "ACCEPTED"
	| "DENIED"
	| "BROKEN"
	| "FAILED"
	| "CANCELLED";

export type TestStatus =
	| "IN_PROGRESS"
	| "PASSED"
	| "PENDING"
	| "ACCEPTED"
	| "DENIED"
	| "BROKEN"
	| "FAILED";

export type TestResult =
	| "EQUAL"
	| "FIXED"
	| "ADDED"
	| "CHANGED"
	| "REMOVED"
	| "CAPTURE_ERROR"
	| "SYSTEM_ERROR"
	| "SKIPPED";

export type ComparisonResult =
	| "ADDED"
	| "CHANGED"
	| "EQUAL"
	| "FIXED"
	| "REMOVED"
	| "CAPTURE_ERROR"
	| "SYSTEM_ERROR"
	| "SKIPPED";

export interface CaptureImage {
	imageUrl: string;
	thumbnailUrl: string;
	imageWidth: number;
	imageHeight: number;
}

export interface Capture {
	id: string;
	captureImage: CaptureImage | null;
}

export interface CaptureDiff {
	id: string;
	result: string;
	diffImage: { imageUrl: string } | null;
	focusImage: { imageUrl: string } | null;
}

export interface TestComparison {
	id: string;
	result: ComparisonResult;
	browser: { name: string; version: string };
	viewport: { name: string; width: number };
	baseCapture: Capture | null;
	headCapture: Capture | null;
	captureDiff: CaptureDiff | null;
}

export interface Story {
	id: string;
	storyId: string;
	name: string;
	component: { name: string; title: string };
}

export interface Test {
	id: string;
	status: TestStatus;
	result: TestResult | null;
	webUrl: string;
	story: Story | null;
	mode: { name: string };
	comparisons: TestComparison[];
}

export interface BuildData {
	id: string;
	number: number;
	status: BuildStatus;
	result?: string;
	branch: string;
	commit: string;
	createdAt: string;
	webUrl?: string;
	storybookUrl?: string;
	specCount?: number;
	componentCount?: number;
	testCount?: number;
	tests?: {
		nodes: Test[];
		totalCount: number;
		pageInfo: { hasNextPage: boolean; endCursor: string | null };
	};
}

export interface ProjectData {
	id: string;
	name: string;
	webUrl: string;
	lastBuild: BuildData | null;
}
