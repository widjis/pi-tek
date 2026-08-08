import assert from "node:assert/strict";
import { once } from "node:events";
import test from "node:test";
import {
	ConversationService,
	InMemoryAuditSink,
	InMemoryConversationRepository,
	PhaseOnePolicyEngine,
	PluginRegistry,
} from "../../pi-tek-core/src/index.ts";
import { createExampleReadonlyPlugin } from "../../pi-tek-plugin-example-readonly/src/index.ts";
import type { ProjectManifestV1 } from "../../pi-tek-project-contracts/src/index.ts";
import { DeterministicRuntimeAdapter } from "../../pi-tek-runtime-fake/src/index.ts";
import { createPiTekServer } from "../src/index.ts";

const project: ProjectManifestV1 = {
	schemaVersion: 1,
	project: { id: "pi-tek-example", name: "Pi-Tek Example" },
	ownership: { team: "Pi-Tek Platform", contact: "platform-owner" },
	integration: { openapi: { path: "docs/openapi.yaml" } },
	capabilities: [{ operationId: "example.status.get", enabled: true, risk: "READ" }],
};

test("HTTP endpoint uses server-resolved identity and returns a conversation response", async (t) => {
	const plugins = new PluginRegistry();
	await plugins.discover([createExampleReadonlyPlugin()]);
	const service = new ConversationService(
		new DeterministicRuntimeAdapter(),
		new InMemoryConversationRepository(),
		plugins,
		new PhaseOnePolicyEngine(),
		project,
		new InMemoryAuditSink(),
	);
	const server = createPiTekServer(service, () => ({
		id: "http-user",
		tenantId: "tenant-1",
		roles: ["example:status:read"],
		authenticationLevel: "strong",
	}));
	server.listen(0, "127.0.0.1");
	await once(server, "listening");
	t.after(() => server.close());
	const address = server.address();
	assert.ok(address && typeof address === "object");
	const response = await fetch(`http://127.0.0.1:${address.port}/v1/conversations/messages`, {
		method: "POST",
		headers: { "content-type": "application/json" },
		body: JSON.stringify({ message: "show status", actor: { id: "attacker" } }),
	});
	assert.equal(response.status, 400);
	const accepted = await fetch(`http://127.0.0.1:${address.port}/v1/conversations/messages`, {
		method: "POST",
		headers: { "content-type": "application/json" },
		body: JSON.stringify({ message: "show status" }),
	});
	assert.equal(accepted.status, 200);
	assert.match(JSON.stringify(await accepted.json()), /operational/);
});

test("HTTP endpoint fails unauthenticated requests before conversation processing", async (t) => {
	const plugins = new PluginRegistry();
	const service = new ConversationService(
		new DeterministicRuntimeAdapter(),
		new InMemoryConversationRepository(),
		plugins,
		new PhaseOnePolicyEngine(),
		project,
		new InMemoryAuditSink(),
	);
	const server = createPiTekServer(service, () => undefined);
	server.listen(0, "127.0.0.1");
	await once(server, "listening");
	t.after(() => server.close());
	const address = server.address();
	assert.ok(address && typeof address === "object");
	const response = await fetch(`http://127.0.0.1:${address.port}/v1/conversations/messages`, {
		method: "POST",
		body: JSON.stringify({ message: "hello" }),
	});
	assert.equal(response.status, 401);
});
