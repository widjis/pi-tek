export const PLUGIN_API_VERSION = 1 as const;
export const CAPABILITY_RISKS = ["READ", "WRITE", "SENSITIVE", "CRITICAL"] as const;

export type CapabilityRisk = (typeof CAPABILITY_RISKS)[number];
export type JsonPrimitive = null | boolean | number | string;
export type JsonValue = JsonPrimitive | JsonValue[] | { [key: string]: JsonValue };
export type JsonObject = { [key: string]: JsonValue };

export interface PluginManifestV1 {
	apiVersion: typeof PLUGIN_API_VERSION;
	id: string;
	name: string;
	version: string;
	description: string;
	piTekVersion: string;
	permissions: string[];
	tools: PluginToolDeclaration[];
}

export interface PluginToolDeclaration {
	name: string;
	description: string;
	risk: CapabilityRisk;
	inputSchema: JsonObject;
	outputSchema: JsonObject;
	permissions: string[];
	executionMode: "parallel-safe" | "sequential";
	timeoutMs: number;
	idempotency: "not-applicable" | "required" | "non-retryable";
}

export interface ToolActor {
	id: string;
	tenantId: string;
	roles: string[];
	authenticationLevel: string;
}

export interface ToolPolicyDecision {
	id: string;
	outcome: "ALLOW";
	policyVersion: string;
	expiresAt: string;
}

export interface ToolExecutionContext {
	actor: ToolActor;
	conversationId: string;
	taskId: string;
	projectId: string;
	environmentId: string;
	policyDecision: ToolPolicyDecision;
	approvalId?: string;
	traceId: string;
	idempotencyKey?: string;
	signal: AbortSignal;
}

export interface ToolArtifact {
	id: string;
	mimeType: string;
	name?: string;
}

export interface PluginToolResult {
	data: JsonValue;
	modelContent: JsonValue;
	userContent?: JsonValue;
	artifacts?: ToolArtifact[];
	sideEffect: "none" | "completed";
}

export interface PluginTool<TInput extends JsonObject = JsonObject> {
	readonly declaration: PluginToolDeclaration;
	execute(context: ToolExecutionContext, input: TInput): Promise<PluginToolResult>;
}

export interface PluginRegistration {
	registerTool(tool: PluginTool): void;
}

export interface PiTekPlugin {
	readonly manifest: PluginManifestV1;
	register(registration: PluginRegistration): void | Promise<void>;
	dispose?(): void | Promise<void>;
}

export function definePlugin<const TPlugin extends PiTekPlugin>(plugin: TPlugin): TPlugin {
	return plugin;
}

export function defineTool<const TTool extends PluginTool>(tool: TTool): TTool {
	return tool;
}
