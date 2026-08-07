export const PROJECT_MANIFEST_VERSION = 1 as const;
export const PROJECT_CAPABILITY_RISKS = ["READ", "WRITE", "SENSITIVE", "CRITICAL"] as const;

export type ProjectCapabilityRisk = (typeof PROJECT_CAPABILITY_RISKS)[number];

export interface ProjectManifestV1 {
	schemaVersion: typeof PROJECT_MANIFEST_VERSION;
	project: {
		id: string;
		name: string;
		description?: string;
	};
	ownership: {
		team: string;
		contact: string;
	};
	integration: {
		openapi: {
			path?: string;
			url?: string;
		};
	};
	documentation?: {
		businessRules?: string[];
	};
	capabilities: ProjectCapabilityV1[];
	dataPolicy?: {
		modelVisible?: string[];
		restricted?: string[];
	};
}

export interface ProjectCapabilityV1 {
	operationId: string;
	enabled: boolean;
	risk: ProjectCapabilityRisk;
	approval?: "required";
}

export type ManifestValidationCode =
	| "invalid_type"
	| "invalid_value"
	| "missing_value"
	| "unknown_property"
	| "duplicate_operation"
	| "conflicting_value";

export interface ManifestValidationIssue {
	path: string;
	code: ManifestValidationCode;
	message: string;
}

export type ManifestValidationResult =
	| { ok: true; manifest: ProjectManifestV1 }
	| { ok: false; issues: ManifestValidationIssue[] };

type UnknownRecord = Record<string, unknown>;

function isRecord(value: unknown): value is UnknownRecord {
	return typeof value === "object" && value !== null && !Array.isArray(value);
}

function addUnknownProperties(
	value: UnknownRecord,
	allowed: readonly string[],
	path: string,
	issues: ManifestValidationIssue[],
): void {
	for (const key of Object.keys(value)) {
		if (!allowed.includes(key)) {
			issues.push({
				path: path === "$" ? `$.${key}` : `${path}.${key}`,
				code: "unknown_property",
				message: `Unknown property "${key}".`,
			});
		}
	}
}

function readRecord(
	parent: UnknownRecord,
	key: string,
	path: string,
	issues: ManifestValidationIssue[],
): UnknownRecord | undefined {
	const value = parent[key];
	if (!isRecord(value)) {
		issues.push({
			path: `${path}.${key}`,
			code: value === undefined ? "missing_value" : "invalid_type",
			message: `Expected "${key}" to be an object.`,
		});
		return undefined;
	}
	return value;
}

function readRequiredString(
	parent: UnknownRecord,
	key: string,
	path: string,
	issues: ManifestValidationIssue[],
): string | undefined {
	const value = parent[key];
	if (typeof value !== "string" || value.trim().length === 0) {
		issues.push({
			path: `${path}.${key}`,
			code: value === undefined ? "missing_value" : "invalid_value",
			message: `Expected "${key}" to be a non-empty string.`,
		});
		return undefined;
	}
	return value;
}

function readOptionalString(
	parent: UnknownRecord,
	key: string,
	path: string,
	issues: ManifestValidationIssue[],
): string | undefined {
	const value = parent[key];
	if (value === undefined) return undefined;
	return readRequiredString(parent, key, path, issues);
}

function readStringArray(
	parent: UnknownRecord,
	key: string,
	path: string,
	issues: ManifestValidationIssue[],
): string[] | undefined {
	const value = parent[key];
	if (value === undefined) return undefined;
	if (!Array.isArray(value) || value.some((item) => typeof item !== "string" || item.trim().length === 0)) {
		issues.push({
			path: `${path}.${key}`,
			code: "invalid_type",
			message: `Expected "${key}" to be an array of non-empty strings.`,
		});
		return undefined;
	}
	return [...value];
}

function parseCapability(
	value: unknown,
	index: number,
	issues: ManifestValidationIssue[],
): ProjectCapabilityV1 | undefined {
	const path = `$.capabilities[${index}]`;
	if (!isRecord(value)) {
		issues.push({ path, code: "invalid_type", message: "Expected capability to be an object." });
		return undefined;
	}

	addUnknownProperties(value, ["operationId", "enabled", "risk", "approval"], path, issues);
	const operationId = readRequiredString(value, "operationId", path, issues);
	const enabled = value.enabled;
	if (typeof enabled !== "boolean") {
		issues.push({
			path: `${path}.enabled`,
			code: enabled === undefined ? "missing_value" : "invalid_type",
			message: 'Expected "enabled" to be a boolean.',
		});
	}

	const risk = value.risk;
	if (typeof risk !== "string" || !PROJECT_CAPABILITY_RISKS.includes(risk as ProjectCapabilityRisk)) {
		issues.push({
			path: `${path}.risk`,
			code: risk === undefined ? "missing_value" : "invalid_value",
			message: "Expected risk to be READ, WRITE, SENSITIVE, or CRITICAL.",
		});
	}

	const approval = value.approval;
	if (approval !== undefined && approval !== "required") {
		issues.push({
			path: `${path}.approval`,
			code: "invalid_value",
			message: 'The only supported approval value is "required".',
		});
	}

	if ((risk === "SENSITIVE" || risk === "CRITICAL") && approval !== "required") {
		issues.push({
			path: `${path}.approval`,
			code: "missing_value",
			message: `${risk} capabilities require approval.`,
		});
	}

	if (
		!operationId ||
		typeof enabled !== "boolean" ||
		!PROJECT_CAPABILITY_RISKS.includes(risk as ProjectCapabilityRisk)
	) {
		return undefined;
	}

	return {
		operationId,
		enabled,
		risk: risk as ProjectCapabilityRisk,
		...(approval === "required" ? { approval } : {}),
	};
}

export function validateProjectManifest(value: unknown): ManifestValidationResult {
	const issues: ManifestValidationIssue[] = [];
	if (!isRecord(value)) {
		return {
			ok: false,
			issues: [{ path: "$", code: "invalid_type", message: "Expected manifest to be an object." }],
		};
	}

	addUnknownProperties(
		value,
		["schemaVersion", "project", "ownership", "integration", "documentation", "capabilities", "dataPolicy"],
		"$",
		issues,
	);

	if (value.schemaVersion !== PROJECT_MANIFEST_VERSION) {
		issues.push({
			path: "$.schemaVersion",
			code: value.schemaVersion === undefined ? "missing_value" : "invalid_value",
			message: `Expected schemaVersion to equal ${PROJECT_MANIFEST_VERSION}.`,
		});
	}

	const projectRecord = readRecord(value, "project", "$", issues);
	let project: ProjectManifestV1["project"] | undefined;
	if (projectRecord) {
		addUnknownProperties(projectRecord, ["id", "name", "description"], "$.project", issues);
		const id = readRequiredString(projectRecord, "id", "$.project", issues);
		const name = readRequiredString(projectRecord, "name", "$.project", issues);
		const description = readOptionalString(projectRecord, "description", "$.project", issues);
		if (id && name) project = { id, name, ...(description ? { description } : {}) };
	}

	const ownershipRecord = readRecord(value, "ownership", "$", issues);
	let ownership: ProjectManifestV1["ownership"] | undefined;
	if (ownershipRecord) {
		addUnknownProperties(ownershipRecord, ["team", "contact"], "$.ownership", issues);
		const team = readRequiredString(ownershipRecord, "team", "$.ownership", issues);
		const contact = readRequiredString(ownershipRecord, "contact", "$.ownership", issues);
		if (team && contact) ownership = { team, contact };
	}

	const integrationRecord = readRecord(value, "integration", "$", issues);
	let integration: ProjectManifestV1["integration"] | undefined;
	if (integrationRecord) {
		addUnknownProperties(integrationRecord, ["openapi"], "$.integration", issues);
		const openapiRecord = readRecord(integrationRecord, "openapi", "$.integration", issues);
		if (openapiRecord) {
			addUnknownProperties(openapiRecord, ["path", "url"], "$.integration.openapi", issues);
			const path = readOptionalString(openapiRecord, "path", "$.integration.openapi", issues);
			const url = readOptionalString(openapiRecord, "url", "$.integration.openapi", issues);
			if ((path ? 1 : 0) + (url ? 1 : 0) !== 1) {
				issues.push({
					path: "$.integration.openapi",
					code: "conflicting_value",
					message: "Configure exactly one of path or url.",
				});
			} else {
				integration = { openapi: { ...(path ? { path } : {}), ...(url ? { url } : {}) } };
			}
		}
	}

	let documentation: ProjectManifestV1["documentation"];
	if (value.documentation !== undefined) {
		if (!isRecord(value.documentation)) {
			issues.push({
				path: "$.documentation",
				code: "invalid_type",
				message: "Expected documentation to be an object.",
			});
		} else {
			addUnknownProperties(value.documentation, ["businessRules"], "$.documentation", issues);
			const businessRules = readStringArray(value.documentation, "businessRules", "$.documentation", issues);
			documentation = { ...(businessRules ? { businessRules } : {}) };
		}
	}

	let dataPolicy: ProjectManifestV1["dataPolicy"];
	if (value.dataPolicy !== undefined) {
		if (!isRecord(value.dataPolicy)) {
			issues.push({
				path: "$.dataPolicy",
				code: "invalid_type",
				message: "Expected dataPolicy to be an object.",
			});
		} else {
			addUnknownProperties(value.dataPolicy, ["modelVisible", "restricted"], "$.dataPolicy", issues);
			const modelVisible = readStringArray(value.dataPolicy, "modelVisible", "$.dataPolicy", issues);
			const restricted = readStringArray(value.dataPolicy, "restricted", "$.dataPolicy", issues);
			const overlap = (modelVisible ?? []).filter((field) => (restricted ?? []).includes(field));
			if (overlap.length > 0) {
				issues.push({
					path: "$.dataPolicy",
					code: "conflicting_value",
					message: `Fields cannot be both model-visible and restricted: ${overlap.join(", ")}.`,
				});
			}
			dataPolicy = {
				...(modelVisible ? { modelVisible } : {}),
				...(restricted ? { restricted } : {}),
			};
		}
	}

	const rawCapabilities = value.capabilities;
	const capabilities: ProjectCapabilityV1[] = [];
	if (!Array.isArray(rawCapabilities)) {
		issues.push({
			path: "$.capabilities",
			code: rawCapabilities === undefined ? "missing_value" : "invalid_type",
			message: "Expected capabilities to be an array.",
		});
	} else {
		for (const [index, capability] of rawCapabilities.entries()) {
			const parsed = parseCapability(capability, index, issues);
			if (parsed) capabilities.push(parsed);
		}
		const seen = new Set<string>();
		for (const [index, capability] of capabilities.entries()) {
			if (seen.has(capability.operationId)) {
				issues.push({
					path: `$.capabilities[${index}].operationId`,
					code: "duplicate_operation",
					message: `Duplicate operationId "${capability.operationId}".`,
				});
			}
			seen.add(capability.operationId);
		}
	}

	if (issues.length > 0 || !project || !ownership || !integration) return { ok: false, issues };

	return {
		ok: true,
		manifest: {
			schemaVersion: PROJECT_MANIFEST_VERSION,
			project,
			ownership,
			integration,
			...(documentation ? { documentation } : {}),
			capabilities,
			...(dataPolicy ? { dataPolicy } : {}),
		},
	};
}
