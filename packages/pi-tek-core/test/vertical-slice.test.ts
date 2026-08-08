import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { createExampleReadonlyPlugin } from "../../pi-tek-plugin-example-readonly/src/index.ts";
import type { ProjectManifestV1 } from "../../pi-tek-project-contracts/src/index.ts";
import { DeterministicRuntimeAdapter } from "../../pi-tek-runtime-fake/src/index.ts";
import {
	ConversationService,
	InMemoryAuditSink,
	InMemoryConversationRepository,
	InMemoryTelemetrySink,
	PhaseOnePolicyEngine,
	PluginRegistry,
	registerProject,
} from "../src/index.ts";

const project: ProjectManifestV1 = {
	schemaVersion: 1,
	project: { id: "pi-tek-example", name: "Pi-Tek Example" },
	ownership: { team: "Pi-Tek Platform", contact: "platform-owner" },
	integration: { openapi: { path: "docs/openapi.yaml" } },
	capabilities: [{ operationId: "example.status.get", enabled: true, risk: "READ" }],
};

async function setup(roles = ["example:status:read"], runtime = new DeterministicRuntimeAdapter()) {
	let executions = 0;
	const plugins = new PluginRegistry();
	await plugins.discover([createExampleReadonlyPlugin(() => executions++)]);
	const repository = new InMemoryConversationRepository();
	const audit = new InMemoryAuditSink();
	const telemetry = new InMemoryTelemetrySink();
	const service = new ConversationService(
		runtime,
		repository,
		plugins,
		new PhaseOnePolicyEngine(),
		project,
		audit,
		telemetry,
	);
	return {
		service,
		repository,
		audit,
		telemetry,
		actor: { id: "user-1", tenantId: "tenant-1", roles, authenticationLevel: "strong" },
		executions: () => executions,
	};
}

test("ordinary conversation completes without executing a tool", async () => {
	const context = await setup();
	const response = await context.service.handle({ message: "hello", actor: context.actor });
	assert.equal(response.text, "You said: hello");
	assert.equal(context.executions(), 0);
});

test("registers the demonstration project from its validated local manifest", async () => {
	const path = new URL("../../pi-tek-plugin-example-readonly/pi-tek.project.json", import.meta.url);
	const manifest = registerProject(JSON.parse(await readFile(path, "utf8")));
	assert.equal(manifest.project.id, "pi-tek-example");
	assert.equal(manifest.capabilities[0]?.operationId, "example.status.get");
});

test("authorized request validates, executes, audits, and preserves task continuity", async () => {
	const context = await setup();
	const first = await context.service.handle({ message: "show service status", actor: context.actor });
	const second = await context.service.handle({
		conversationId: first.conversationId,
		message: "thanks",
		actor: context.actor,
	});
	assert.match(first.text, /operational/);
	assert.equal(context.executions(), 1);
	assert.equal(second.taskId, first.taskId);
	const stored = await context.repository.get(first.conversationId);
	assert.equal(stored?.messages.length, 4);
	assert.deepEqual(
		context.audit.events.filter((event) => event.type === "policy.decided").map((event) => event.data.outcome),
		["ALLOW"],
	);
	assert.equal(
		context.telemetry.events.some((event) => event.name === "tool.completed"),
		true,
	);
	assert.equal(
		context.telemetry.events.every((event) => event.traceId.length > 0),
		true,
	);
});

test("policy denial never executes the plugin", async () => {
	const context = await setup([]);
	const response = await context.service.handle({ message: "show status", actor: context.actor });
	assert.match(response.text, /not authorized/);
	assert.equal(context.executions(), 0);
	assert.deepEqual(
		context.audit.events.filter((event) => event.type === "policy.decided").map((event) => event.data.outcome),
		["DENY"],
	);
});

test("invalid proposed arguments never execute the plugin", async () => {
	const context = await setup(["example:status:read"], new DeterministicRuntimeAdapter({ service: 42 }));
	const response = await context.service.handle({ message: "show status", actor: context.actor });
	assert.match(response.text, /not authorized or valid/);
	assert.equal(context.executions(), 0);
});

test("an aborted request returns a cancelled outcome", async () => {
	const context = await setup();
	const controller = new AbortController();
	controller.abort();
	const response = await context.service.handle({
		message: "show status",
		actor: context.actor,
		signal: controller.signal,
	});
	assert.equal(response.status, "cancelled");
	assert.equal(context.executions(), 0);
});
