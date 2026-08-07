import assert from "node:assert/strict";
import test from "node:test";
import {
	RUNTIME_CONTRACT_VERSION,
	type RuntimeAdapter,
	type RuntimeEvent,
	type RuntimeRunInput,
} from "../src/index.ts";

test("runtime contract version is stable", () => {
	assert.equal(RUNTIME_CONTRACT_VERSION, 1);
});

test("a fake adapter can implement the contract without Pi types", async () => {
	const input: RuntimeRunInput = {
		runId: "run-1",
		conversationId: "conversation-1",
		taskId: "task-1",
		model: { provider: "faux", model: "deterministic" },
		systemInstructions: "Answer safely.",
		messages: [],
		authorizedContext: {},
		capabilities: [],
		limits: {
			maxTurns: 2,
			maxToolProposals: 1,
			maxDurationMs: 1_000,
		},
	};

	const events: RuntimeEvent[] = [
		{ type: "run.started", runId: input.runId, contractVersion: RUNTIME_CONTRACT_VERSION },
		{ type: "run.completed", runId: input.runId, finalText: "ok" },
	];

	const adapter: RuntimeAdapter = {
		id: "fake",
		capabilities: {
			streaming: true,
			images: false,
			steering: false,
			parallelToolProposals: false,
		},
		async start() {
			return {
				runId: input.runId,
				events: (async function* () {
					yield* events;
				})(),
				async submitToolResult() {},
				cancel() {},
			};
		},
	};

	const run = await adapter.start(input);
	const received: RuntimeEvent[] = [];
	for await (const event of run.events) received.push(event);

	assert.deepEqual(received, events);
});
