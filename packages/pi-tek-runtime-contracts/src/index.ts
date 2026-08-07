export const RUNTIME_CONTRACT_VERSION = 1 as const;

export type JsonPrimitive = null | boolean | number | string;
export type JsonValue = JsonPrimitive | JsonValue[] | { [key: string]: JsonValue };
export type JsonObject = { [key: string]: JsonValue };

export interface RuntimeModelRef {
	provider: string;
	model: string;
}

export interface RuntimeTextContent {
	type: "text";
	text: string;
}

export interface RuntimeImageContent {
	type: "image";
	artifactId: string;
	mimeType: string;
}

export type RuntimeInputContent = RuntimeTextContent | RuntimeImageContent;

export interface RuntimeMessage {
	id: string;
	role: "user" | "assistant" | "tool";
	content: RuntimeInputContent[];
	createdAt: string;
}

export interface RuntimeCapability {
	name: string;
	description: string;
	inputSchema: JsonObject;
}

export interface RuntimeLimits {
	maxTurns: number;
	maxToolProposals: number;
	maxDurationMs: number;
	maxInputTokens?: number;
	maxOutputTokens?: number;
}

export interface RuntimeRunInput {
	runId: string;
	conversationId: string;
	taskId: string;
	model: RuntimeModelRef;
	systemInstructions: string;
	messages: RuntimeMessage[];
	authorizedContext: JsonObject;
	capabilities: RuntimeCapability[];
	limits: RuntimeLimits;
}

export interface RuntimeUsage {
	inputTokens: number;
	outputTokens: number;
	cacheReadTokens?: number;
	cacheWriteTokens?: number;
	costUsd?: number;
}

export type RuntimeErrorCode =
	| "unavailable"
	| "rate_limited"
	| "invalid_context"
	| "invalid_tool_proposal"
	| "timeout"
	| "cancelled"
	| "budget_exhausted"
	| "internal_error";

export type RuntimeEvent =
	| {
			type: "run.started";
			runId: string;
			contractVersion: typeof RUNTIME_CONTRACT_VERSION;
	  }
	| {
			type: "turn.started";
			runId: string;
			turn: number;
	  }
	| {
			type: "content.delta";
			runId: string;
			turn: number;
			delta: string;
	  }
	| {
			type: "tool.proposed";
			runId: string;
			turn: number;
			proposalId: string;
			capability: string;
			arguments: JsonObject;
	  }
	| {
			type: "turn.completed";
			runId: string;
			turn: number;
			usage?: RuntimeUsage;
	  }
	| {
			type: "run.completed";
			runId: string;
			finalText: string;
			usage?: RuntimeUsage;
	  }
	| {
			type: "run.failed";
			runId: string;
			code: Exclude<RuntimeErrorCode, "cancelled">;
			message: string;
			retryable: boolean;
	  }
	| {
			type: "run.cancelled";
			runId: string;
			reason?: string;
	  };

export interface RuntimeToolResult {
	proposalId: string;
	capability: string;
	status: "completed" | "denied" | "failed";
	modelContent: JsonValue;
	isError: boolean;
}

export interface RuntimeRun {
	readonly runId: string;
	readonly events: AsyncIterable<RuntimeEvent>;
	submitToolResult(result: RuntimeToolResult): Promise<void>;
	cancel(reason?: string): void;
}

export interface RuntimeAdapterCapabilities {
	streaming: boolean;
	images: boolean;
	steering: boolean;
	parallelToolProposals: boolean;
}

export interface RuntimeAdapter {
	readonly id: string;
	readonly capabilities: RuntimeAdapterCapabilities;
	start(input: RuntimeRunInput, signal?: AbortSignal): Promise<RuntimeRun>;
}
