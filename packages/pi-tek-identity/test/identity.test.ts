import assert from "node:assert/strict";
import test from "node:test";
import { IdentityConfigurationError, IdentityService, InMemoryIdentityRepository } from "../src/index.ts";

test("resolves only an active exact channel binding", async () => {
	const service = new IdentityService(new InMemoryIdentityRepository());
	await service.registerTenant({ id: "tenant-1", name: "Tenant", status: "active" });
	await service.registerActor({
		id: "actor-1",
		tenantId: "tenant-1",
		roles: ["helpdesk", "helpdesk"],
		authenticationLevel: "strong",
		status: "active",
	});
	await service.bindChannel({
		id: "binding-1",
		tenantId: "tenant-1",
		actorId: "actor-1",
		channel: "telegram",
		externalUserId: "5",
		externalConversationId: "42",
		status: "active",
		verifiedAt: "2026-08-08T00:00:00.000Z",
	});
	const actor = await service.resolveChannelActor({
		channel: "telegram",
		externalUserId: "5",
		externalConversationId: "42",
		verifiedBy: "telegram-webhook",
	});
	assert.deepEqual(actor?.roles, ["helpdesk"]);
	assert.equal(
		await service.resolveChannelActor({
			channel: "telegram",
			externalUserId: "5",
			externalConversationId: "other",
			verifiedBy: "telegram-webhook",
		}),
		undefined,
	);
});

test("rejects a cross-tenant channel binding", async () => {
	const service = new IdentityService(new InMemoryIdentityRepository());
	await service.registerTenant({ id: "tenant-a", name: "A", status: "active" });
	await service.registerTenant({ id: "tenant-b", name: "B", status: "active" });
	await service.registerActor({
		id: "actor-a",
		tenantId: "tenant-a",
		roles: [],
		authenticationLevel: "strong",
		status: "active",
	});
	await assert.rejects(
		() =>
			service.bindChannel({
				id: "binding",
				tenantId: "tenant-b",
				actorId: "actor-a",
				channel: "whatsapp",
				externalUserId: "62811",
				externalConversationId: "62811",
				status: "active",
				verifiedAt: "2026-08-08T00:00:00.000Z",
			}),
		IdentityConfigurationError,
	);
});

test("fails closed when tenant or actor is suspended", async () => {
	const repository = new InMemoryIdentityRepository();
	const service = new IdentityService(repository);
	await service.registerTenant({ id: "tenant-1", name: "Tenant", status: "active" });
	await service.registerActor({
		id: "actor-1",
		tenantId: "tenant-1",
		roles: [],
		authenticationLevel: "strong",
		status: "active",
	});
	await service.bindChannel({
		id: "binding",
		tenantId: "tenant-1",
		actorId: "actor-1",
		channel: "cli",
		externalUserId: "local",
		externalConversationId: "dev",
		status: "active",
		verifiedAt: "2026-08-08T00:00:00.000Z",
	});
	await service.registerTenant({ id: "tenant-1", name: "Tenant", status: "suspended" });
	assert.equal(
		await service.resolveChannelActor({
			channel: "cli",
			externalUserId: "local",
			externalConversationId: "dev",
			verifiedBy: "local-development",
		}),
		undefined,
	);
});
