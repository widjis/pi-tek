import { Agent, type AgentMessage, type AgentTool, type StreamFn } from "@earendil-works/pi-agent-core";
import type { Api, Model } from "@earendil-works/pi-ai";
import type {
	JsonValue,
	RuntimeAdapter,
	RuntimeEvent,
	RuntimeMessage,
	RuntimeModelRef,
	RuntimeRun,
	RuntimeRunInput,
	RuntimeToolResult,
} from "@pi-tek/runtime-contracts";
import type { TSchema } from "typebox";

export interface PiRuntimeAdapterOptions {
	resolveModel(reference: RuntimeModelRef): Model<Api>;
	streamFn: StreamFn;
	getApiKey?: (provider: string) => Promise<string | undefined> | string | undefined;
}

export class PiRuntimeAdapter implements RuntimeAdapter {
	readonly id = "pi";
	readonly capabilities = { streaming: true, images: false, steering: false, parallelToolProposals: false };
	readonly #options: PiRuntimeAdapterOptions;

	constructor(options: PiRuntimeAdapterOptions) {
		this.#options = options;
	}

	async start(input: RuntimeRunInput, signal?: AbortSignal): Promise<RuntimeRun> {
		const queue = new RuntimeEventQueue();
		if (signal?.aborted) {
			queue.push({ type: "run.started", runId: input.runId, contractVersion: 1 });
			queue.push({ type: "run.cancelled", runId: input.runId, reason: "Pi run was cancelled before start." });
			queue.close();
			return { runId: input.runId, events: queue, submitToolResult: async () => undefined, cancel: () => undefined };
		}
		const pending = new Map<string, PendingToolResult>();
		const early = new Map<string, RuntimeToolResult>();
		let proposalCount = 0;
		let turn = 0;
		let finalText = "";
		let cancelled = false;
		let failed = false;
		let terminalError: string | undefined;
		const agent = new Agent({
			streamFn: this.#options.streamFn,
			getApiKey: this.#options.getApiKey,
			initialState: {
				systemPrompt: input.systemInstructions,
				model: this.#options.resolveModel(input.model),
				messages: input.messages.map(toPiMessage),
				tools: input.capabilities.map((capability) =>
					createPiTool(capability, input, pending, early, () => proposalCount > input.limits.maxToolProposals),
				),
			},
			toolExecution: "sequential",
		});

		agent.subscribe((event) => {
			if (event.type === "agent_start") queue.push({ type: "run.started", runId: input.runId, contractVersion: 1 });
			if (event.type === "turn_start") {
				turn++;
				queue.push({ type: "turn.started", runId: input.runId, turn });
				if (turn > input.limits.maxTurns) agent.abort();
			}
			if (event.type === "message_update" && event.assistantMessageEvent.type === "text_delta") {
				queue.push({ type: "content.delta", runId: input.runId, turn, delta: event.assistantMessageEvent.delta });
			}
			if (event.type === "tool_execution_start") {
				proposalCount++;
				queue.push({
					type: "tool.proposed",
					runId: input.runId,
					turn,
					proposalId: event.toolCallId,
					capability: event.toolName,
					arguments: isJsonObject(event.args) ? event.args : {},
				});
			}
			if (event.type === "turn_end") {
				const assistant = event.message.role === "assistant" ? event.message : undefined;
				if (assistant)
					finalText = assistant.content
						.filter((item) => item.type === "text")
						.map((item) => item.text)
						.join("");
				queue.push({
					type: "turn.completed",
					runId: input.runId,
					turn,
					...(assistant ? { usage: toRuntimeUsage(assistant.usage) } : {}),
				});
			}
			if (event.type === "agent_end") {
				const last = [...event.messages].reverse().find((message) => message.role === "assistant");
				if (last?.role === "assistant" && last.stopReason === "aborted") cancelled = true;
				if (last?.role === "assistant" && last.stopReason === "error")
					terminalError = last.errorMessage ?? "Pi provider failed.";
				if (last?.role === "assistant")
					finalText = last.content
						.filter((item) => item.type === "text")
						.map((item) => item.text)
						.join("");
			}
		});

		const timeout = setTimeout(() => agent.abort(), input.limits.maxDurationMs);
		const abort = () => agent.abort();
		signal?.addEventListener("abort", abort, { once: true });
		void agent
			.continue()
			.catch((error: unknown) => {
				failed = true;
				queue.push({
					type: "run.failed",
					runId: input.runId,
					code: "internal_error",
					message: error instanceof Error ? error.message : "Pi runtime failed.",
					retryable: false,
				});
			})
			.finally(() => {
				clearTimeout(timeout);
				signal?.removeEventListener("abort", abort);
				if (!failed && terminalError)
					queue.push({
						type: "run.failed",
						runId: input.runId,
						code: "unavailable",
						message: terminalError,
						retryable: true,
					});
				else if (!failed)
					queue.push(
						cancelled || signal?.aborted
							? { type: "run.cancelled", runId: input.runId, reason: "Pi run was cancelled." }
							: { type: "run.completed", runId: input.runId, finalText },
					);
				queue.close();
			});

		return {
			runId: input.runId,
			events: queue,
			async submitToolResult(result) {
				const waiter = pending.get(result.proposalId);
				if (waiter) {
					pending.delete(result.proposalId);
					waiter.resolve(result);
				} else {
					early.set(result.proposalId, result);
				}
			},
			cancel: () => agent.abort(),
		};
	}
}

type PendingToolResult = { resolve(result: RuntimeToolResult): void };

function createPiTool(
	capability: RuntimeRunInput["capabilities"][number],
	input: RuntimeRunInput,
	pending: Map<string, PendingToolResult>,
	early: Map<string, RuntimeToolResult>,
	exceeded: () => boolean,
): AgentTool<TSchema, JsonValue> {
	return {
		name: capability.name,
		label: capability.name,
		description: capability.description,
		parameters: capability.inputSchema as TSchema,
		executionMode: "sequential",
		async execute(toolCallId, _params, signal) {
			if (exceeded()) throw new Error(`Pi-Tek tool proposal limit exceeded for run ${input.runId}.`);
			const result = early.get(toolCallId) ?? (await waitForToolResult(toolCallId, pending, signal));
			early.delete(toolCallId);
			return {
				content: [{ type: "text", text: JSON.stringify(result.modelContent) }],
				details: result.modelContent,
				terminate: false,
			};
		},
	};
}

function waitForToolResult(
	proposalId: string,
	pending: Map<string, PendingToolResult>,
	signal?: AbortSignal,
): Promise<RuntimeToolResult> {
	return new Promise((resolve, reject) => {
		const onAbort = () => {
			pending.delete(proposalId);
			reject(signal?.reason instanceof Error ? signal.reason : new Error("Tool execution cancelled."));
		};
		pending.set(proposalId, {
			resolve(result) {
				signal?.removeEventListener("abort", onAbort);
				resolve(result);
			},
		});
		if (signal?.aborted) onAbort();
		else signal?.addEventListener("abort", onAbort, { once: true });
	});
}

function toPiMessage(message: RuntimeMessage): AgentMessage {
	const text = message.content
		.filter((item) => item.type === "text")
		.map((item) => item.text)
		.join("\n");
	if (message.role === "user") return { role: "user", content: text, timestamp: Date.parse(message.createdAt) };
	return {
		role: "assistant",
		content: [{ type: "text", text }],
		api: "pi-messages",
		provider: "pi",
		model: "pi-tek-history",
		usage: emptyPiUsage(),
		stopReason: "stop",
		timestamp: Date.parse(message.createdAt),
	};
}

function toRuntimeUsage(usage: {
	input: number;
	output: number;
	cacheRead: number;
	cacheWrite: number;
	cost: { total: number };
}) {
	return {
		inputTokens: usage.input,
		outputTokens: usage.output,
		cacheReadTokens: usage.cacheRead,
		cacheWriteTokens: usage.cacheWrite,
		costUsd: usage.cost.total,
	};
}

function emptyPiUsage() {
	return {
		input: 0,
		output: 0,
		cacheRead: 0,
		cacheWrite: 0,
		totalTokens: 0,
		cost: { input: 0, output: 0, cacheRead: 0, cacheWrite: 0, total: 0 },
	};
}

function isJsonObject(value: unknown): value is { [key: string]: JsonValue } {
	return typeof value === "object" && value !== null && !Array.isArray(value);
}

class RuntimeEventQueue implements AsyncIterable<RuntimeEvent> {
	readonly #items: RuntimeEvent[] = [];
	readonly #waiters: Array<(result: IteratorResult<RuntimeEvent>) => void> = [];
	#closed = false;

	push(event: RuntimeEvent): void {
		if (this.#closed) return;
		const waiter = this.#waiters.shift();
		if (waiter) waiter({ value: event, done: false });
		else this.#items.push(event);
	}

	close(): void {
		this.#closed = true;
		for (const waiter of this.#waiters.splice(0)) waiter({ value: undefined, done: true });
	}

	async *[Symbol.asyncIterator](): AsyncIterator<RuntimeEvent> {
		while (true) {
			const item = this.#items.shift();
			if (item) yield item;
			else if (this.#closed) return;
			else {
				const next = await new Promise<IteratorResult<RuntimeEvent>>((resolve) => this.#waiters.push(resolve));
				if (next.done) return;
				yield next.value;
			}
		}
	}
}
