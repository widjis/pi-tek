import assert from "node:assert/strict";
import test from "node:test";
import { CAPABILITY_RISKS, definePlugin, defineTool, PLUGIN_API_VERSION, type PluginTool } from "../src/index.ts";

test("capability risk vocabulary is closed and ordered", () => {
	assert.deepEqual(CAPABILITY_RISKS, ["READ", "WRITE", "SENSITIVE", "CRITICAL"]);
});

test("plugin contracts do not require runtime implementation types", () => {
	const tool = defineTool({
		declaration: {
			name: "example.read",
			description: "Read an example resource.",
			risk: "READ",
			inputSchema: { type: "object" },
			outputSchema: { type: "object" },
			permissions: ["example:read"],
			executionMode: "parallel-safe",
			timeoutMs: 1_000,
			idempotency: "not-applicable",
		},
		async execute() {
			return {
				data: { value: "ok" },
				modelContent: { value: "ok" },
				sideEffect: "none",
			};
		},
	} satisfies PluginTool);

	const plugin = definePlugin({
		manifest: {
			apiVersion: PLUGIN_API_VERSION,
			id: "example",
			name: "Example",
			version: "0.1.0",
			description: "Example plugin.",
			piTekVersion: ">=0.1.0",
			permissions: ["example:read"],
			tools: [tool.declaration],
		},
		register(registration) {
			registration.registerTool(tool);
		},
	});

	assert.equal(plugin.manifest.tools[0]?.risk, "READ");
});
