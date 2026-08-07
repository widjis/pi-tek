import assert from "node:assert/strict";
import test from "node:test";
import { PROJECT_MANIFEST_VERSION, validateProjectManifest } from "../src/index.ts";

function validManifest() {
	return {
		schemaVersion: PROJECT_MANIFEST_VERSION,
		project: {
			id: "preventive-pilot",
			name: "Preventive Pilot",
		},
		ownership: {
			team: "engineering",
			contact: "preventive-pilot-owner",
		},
		integration: {
			openapi: {
				path: "docs/openapi.yaml",
			},
		},
		capabilities: [
			{
				operationId: "getProposalByPrf",
				enabled: true,
				risk: "READ",
			},
		],
		dataPolicy: {
			modelVisible: ["proposalNumber", "status"],
			restricted: ["internalCost"],
		},
	};
}

test("accepts and normalizes a valid version 1 manifest", () => {
	const result = validateProjectManifest(validManifest());
	assert.equal(result.ok, true);
	if (!result.ok) return;
	assert.equal(result.manifest.project.id, "preventive-pilot");
	assert.equal(result.manifest.capabilities[0]?.risk, "READ");
});

test("rejects unknown fields and duplicate operations", () => {
	const manifest = validManifest();
	const result = validateProjectManifest({
		...manifest,
		credential: "must-not-be-here",
		capabilities: [...manifest.capabilities, { ...manifest.capabilities[0] }],
	});

	assert.equal(result.ok, false);
	if (result.ok) return;
	assert(result.issues.some((issue) => issue.code === "unknown_property"));
	assert(result.issues.some((issue) => issue.code === "duplicate_operation"));
});

test("requires approval for sensitive and critical capabilities", () => {
	const manifest = validManifest();
	const result = validateProjectManifest({
		...manifest,
		capabilities: [
			{
				operationId: "approveProposal",
				enabled: false,
				risk: "CRITICAL",
			},
		],
	});

	assert.equal(result.ok, false);
	if (result.ok) return;
	assert(result.issues.some((issue) => issue.path.endsWith(".approval")));
});

test("requires exactly one OpenAPI source", () => {
	const manifest = validManifest();
	const result = validateProjectManifest({
		...manifest,
		integration: {
			openapi: {
				path: "docs/openapi.yaml",
				url: "https://example.invalid/openapi.yaml",
			},
		},
	});

	assert.equal(result.ok, false);
	if (result.ok) return;
	assert(result.issues.some((issue) => issue.path === "$.integration.openapi"));
});

test("rejects data fields that are both model-visible and restricted", () => {
	const manifest = validManifest();
	const result = validateProjectManifest({
		...manifest,
		dataPolicy: {
			modelVisible: ["internalCost"],
			restricted: ["internalCost"],
		},
	});

	assert.equal(result.ok, false);
	if (result.ok) return;
	assert(result.issues.some((issue) => issue.path === "$.dataPolicy"));
});
