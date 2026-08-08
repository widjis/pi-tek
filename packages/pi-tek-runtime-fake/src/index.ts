import type {
	JsonObject,
	RuntimeAdapter,
	RuntimeRun,
	RuntimeRunInput,
	RuntimeToolResult,
} from "@pi-tek/runtime-contracts";

export class DeterministicRuntimeAdapter implements RuntimeAdapter {
	readonly id = "deterministic-fake";
	readonly capabilities = { streaming: true, images: false, steering: false, parallelToolProposals: false };
	readonly #proposalArguments: JsonObject;

	constructor(proposalArguments: JsonObject = { service: "pi-tek" }) {
		this.#proposalArguments = proposalArguments;
	}

	async start(input: RuntimeRunInput, signal?: AbortSignal): Promise<RuntimeRun> {
		let submitted: RuntimeToolResult | undefined;
		let resolveResult: (() => void) | undefined;
		const resultReady = new Promise<void>((resolve) => {
			resolveResult = resolve;
		});
		const run: RuntimeRun = {
			runId: input.runId,
			events: this.events(input, () => submitted, resultReady, this.#proposalArguments, signal),
			submitToolResult: async (result) => {
				submitted = result;
				resolveResult?.();
			},
			cancel: () => resolveResult?.(),
		};
		return run;
	}

	private async *events(
		input: RuntimeRunInput,
		result: () => RuntimeToolResult | undefined,
		resultReady: Promise<void>,
		proposalArguments: JsonObject,
		signal?: AbortSignal,
	): RuntimeRun["events"] {
		yield { type: "run.started", runId: input.runId, contractVersion: 1 };
		if (signal?.aborted) {
			yield { type: "run.cancelled", runId: input.runId, reason: "Request aborted." };
			return;
		}
		yield { type: "turn.started", runId: input.runId, turn: 1 };
		const latest = [...input.messages].reverse().find((message) => message.role === "user");
		const text =
			latest?.content
				.filter((item) => item.type === "text")
				.map((item) => item.text)
				.join(" ") ?? "";
		const capability = input.capabilities[0];
		if (!/status/i.test(text) || !capability) {
			const answer = `You said: ${text}`;
			yield { type: "content.delta", runId: input.runId, turn: 1, delta: answer };
			yield { type: "turn.completed", runId: input.runId, turn: 1 };
			yield { type: "run.completed", runId: input.runId, finalText: answer };
			return;
		}
		yield {
			type: "tool.proposed",
			runId: input.runId,
			turn: 1,
			proposalId: `${input.runId}:1`,
			capability: capability.name,
			arguments: proposalArguments,
		};
		await Promise.race([resultReady, aborted(signal)]);
		if (signal?.aborted) {
			yield { type: "run.cancelled", runId: input.runId, reason: "Request aborted." };
			return;
		}
		const toolResult = result();
		const answer =
			toolResult?.status === "completed"
				? `Current status: ${JSON.stringify(toolResult.modelContent)}`
				: "I could not retrieve the status because execution was not authorized or valid.";
		yield { type: "content.delta", runId: input.runId, turn: 1, delta: answer };
		yield { type: "turn.completed", runId: input.runId, turn: 1 };
		yield { type: "run.completed", runId: input.runId, finalText: answer };
	}
}

function aborted(signal?: AbortSignal): Promise<void> {
	if (!signal) return new Promise(() => undefined);
	if (signal.aborted) return Promise.resolve();
	return new Promise((resolve) => signal.addEventListener("abort", () => resolve(), { once: true }));
}
