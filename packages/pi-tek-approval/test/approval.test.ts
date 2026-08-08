import assert from "node:assert/strict";
import test from "node:test";
import {
	type ApprovalAction,
	ApprovalService,
	digestApprovalAction,
	InMemoryApprovalRepository,
} from "../src/index.ts";

const action: ApprovalAction = {
	tenantId: "tenant-1",
	actorId: "actor-1",
	projectId: "prf",
	environmentId: "production",
	capability: "prf.update",
	capabilityVersion: "1.0.0",
	arguments: { status: "approved", id: "PRF-1" },
	targetResource: "PRF-1",
};

test("canonical action digest is independent of object key order", () => {
	assert.equal(
		digestApprovalAction(action),
		digestApprovalAction({ ...action, arguments: { id: "PRF-1", status: "approved" } }),
	);
});

test("approval binds exact action and permits only its execution count", async () => {
	const service = new ApprovalService(new InMemoryApprovalRepository());
	const requested = await service.request(action, "actor-1", "2030-01-01T00:00:00.000Z");
	await service.decide(requested.id, "approver-1", "approve");
	assert.equal(
		(await service.consume(requested.id, { ...action, arguments: { ...action.arguments, status: "rejected" } })).ok,
		false,
	);
	assert.equal((await service.consume(requested.id, action)).ok, true);
	assert.deepEqual(await service.consume(requested.id, action), { ok: false, reason: "exhausted" });
});

test("expired and cross-tenant approvals fail closed", async () => {
	const service = new ApprovalService(new InMemoryApprovalRepository());
	const requested = await service.request(action, "actor-1", "2026-01-01T00:00:00.000Z");
	await service.decide(requested.id, "approver-1", "approve", new Date("2025-01-01T00:00:00.000Z"));
	assert.deepEqual(await service.consume(requested.id, action, new Date("2026-08-08T00:00:00.000Z")), {
		ok: false,
		reason: "expired",
	});
	assert.deepEqual(
		await service.consume(requested.id, { ...action, tenantId: "tenant-2" }, new Date("2025-06-01T00:00:00.000Z")),
		{ ok: false, reason: "action_mismatch" },
	);
});
