import assert from "node:assert/strict";
import test from "node:test";
import type { StreamFn } from "@earendil-works/pi-agent-core";
import {
	type AssistantMessage,
	type AssistantMessageEvent,
	EventStream,
	type Model,
} from "@earendil-works/pi-ai/compat";
import type { RuntimeEvent, RuntimeRunInput } from "../../pi-tek-runtime-contracts/src/index.ts";
import { PiRuntimeAdapter } from "../src/index.ts";

const model: Model<"openai-responses"> = {
	id: "fake-model",
	name: "Fake Model",
	api: "openai-responses",
	provider: "openai",
	baseUrl: "http://not-used.invalid",
	reasoning: false,
	input: ["text"],
	cost: { input: 0, output: 0, cacheRead: 0, cacheWrite: 0 },
	contextWindow: 8_000,
	maxTokens: 1_000,
};

const input: RuntimeRunInput = {
	runId: "run-1",
	conversationId: "conversation-1",
	taskId: "task-1",
	model: { provider: "fake", model: "fake-model" },
	systemInstructions: "Test",
	messages: [
		{
			id: "message-1",
			role: "user",
			content: [{ type: "text", text: "show status" }],
			createdAt: "2026-08-08T00:00:00.000Z",
		},
	],
	authorizedContext: {},
	capabilities: [
		{
			name: "example.status.get",
			description: "Get status",
			inputSchema: {
				type: "object",
				properties: { service: { type: "string" } },
				required: ["service"],
				additionalProperties: false,
			},
		},
	],
	limits: { maxTurns: 3, maxToolProposals: 1, maxDurationMs: 5_000 },
};

test("translates a Pi tool round trip into runtime-neutral events", async () => {
	const adapter = new PiRuntimeAdapter({ resolveModel: () => model, streamFn: createToolRoundTripStream() });
	const run = await adapter.start(input);
	const events: RuntimeEvent[] = [];
	for await (const event of run.events) {
		events.push(event);
		if (event.type === "tool.proposed") {
			assert.equal(event.capability, "example.status.get");
			assert.deepEqual(event.arguments, { service: "pi-tek" });
			await run.submitToolResult({
				proposalId: event.proposalId,
				capability: event.capability,
				status: "completed",
				modelContent: { status: "operational" },
				isError: false,
			});
		}
	}
	assert.equal(events[0]?.type, "run.started");
	assert.equal(events.filter((event) => event.type === "tool.proposed").length, 1);
	const completed = events.find((event) => event.type === "run.completed");
	assert.ok(completed?.type === "run.completed");
	assert.equal(completed.finalText, "Status is operational.");
});

test("maps an aborted Pi run to run.cancelled", async () => {
	const controller = new AbortController();
	controller.abort();
	const adapter = new PiRuntimeAdapter({ resolveModel: () => model, streamFn: createToolRoundTripStream() });
	const run = await adapter.start({ ...input, runId: "run-cancelled" }, controller.signal);
	const events: RuntimeEvent[] = [];
	for await (const event of run.events) events.push(event);
	assert.equal(events.at(-1)?.type, "run.cancelled");
});

function createToolRoundTripStream(): StreamFn {
	return (_model, context) => {
		const stream = new MockAssistantStream();
		queueMicrotask(() => {
			const hasResult = context.messages.some((message) => message.role === "toolResult");
			const message = hasResult
				? assistant([{ type: "text", text: "Status is operational." }], "stop")
				: assistant(
						[
							{
								type: "toolCall",
								id: "proposal-1",
								name: "example.status.get",
								arguments: { service: "pi-tek" },
							},
						],
						"toolUse",
					);
			stream.push({ type: "done", reason: hasResult ? "stop" : "toolUse", message });
		});
		return stream;
	};
}

class MockAssistantStream extends EventStream<AssistantMessageEvent, AssistantMessage> {
	constructor() {
		super(
			(event) => event.type === "done" || event.type === "error",
			(event) => {
				if (event.type === "done") return event.message;
				if (event.type === "error") return event.error;
				throw new Error("Unexpected nonterminal event.");
			},
		);
	}
}

function assistant(content: AssistantMessage["content"], stopReason: "stop" | "toolUse"): AssistantMessage {
	return {
		role: "assistant",
		content,
		api: "openai-responses",
		provider: "openai",
		model: "fake-model",
		usage: {
			input: 1,
			output: 1,
			cacheRead: 0,
			cacheWrite: 0,
			totalTokens: 2,
			cost: { input: 0, output: 0, cacheRead: 0, cacheWrite: 0, total: 0 },
		},
		stopReason,
		timestamp: Date.now(),
	};
}
