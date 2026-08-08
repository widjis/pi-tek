import { definePlugin, defineTool } from "@pi-tek/plugin-sdk";

export const EXAMPLE_STATUS_TOOL = "example.status.get";

export function createExampleReadonlyPlugin(onExecute?: () => void) {
	const statusTool = defineTool({
		declaration: {
			name: EXAMPLE_STATUS_TOOL,
			description: "Return deterministic demonstration service status.",
			risk: "READ" as const,
			inputSchema: {
				type: "object",
				properties: { service: { type: "string" } },
				required: ["service"],
				additionalProperties: false,
			},
			outputSchema: {
				type: "object",
				properties: { service: { type: "string" }, status: { type: "string" } },
				required: ["service", "status"],
				additionalProperties: false,
			},
			permissions: ["example:status:read"],
			executionMode: "parallel-safe" as const,
			timeoutMs: 1_000,
			idempotency: "not-applicable" as const,
		},
		async execute(context, input) {
			context.signal.throwIfAborted();
			onExecute?.();
			const data = { service: input.service, status: "operational" };
			return { data, modelContent: data, userContent: data, sideEffect: "none" as const };
		},
	});

	return definePlugin({
		manifest: {
			apiVersion: 1,
			id: "example-readonly",
			name: "Example Read-only",
			version: "0.1.0",
			description: "Phase 1 deterministic read-only capability.",
			piTekVersion: ">=0.1.0",
			permissions: ["example:status:read"],
			tools: [statusTool.declaration],
		},
		register(registration) {
			registration.registerTool(statusTool);
		},
	});
}
