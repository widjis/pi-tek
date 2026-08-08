import assert from "node:assert/strict";
import test from "node:test";
import { IdempotentExecutionCoordinator, InMemoryExecutionRepository } from "../src/index.ts";

const scope = { tenantId: "tenant-1", projectId: "prf", environmentId: "production", capability: "prf.update" };

test("returns a completed result for an exact idempotent replay", async () => {
	const coordinator = new IdempotentExecutionCoordinator(new InMemoryExecutionRepository());
	const first = await coordinator.begin(scope, "request-1", { id: "PRF-1", status: "approved" });
	assert.equal(first.outcome, "acquired");
	if (first.outcome !== "acquired") return;
	await coordinator.complete(first.record, { status: "saved" });
	const replay = await coordinator.begin(scope, "request-1", { status: "approved", id: "PRF-1" });
	assert.equal(replay.outcome, "cached");
	assert.deepEqual(replay.record.result, { status: "saved" });
});

test("rejects idempotency-key reuse with mutated parameters", async () => {
	const coordinator = new IdempotentExecutionCoordinator(new InMemoryExecutionRepository());
	await coordinator.begin(scope, "request-1", { id: "PRF-1" });
	assert.equal((await coordinator.begin(scope, "request-1", { id: "PRF-2" })).outcome, "conflict");
});

test("isolates idempotency records by tenant and execution scope", async () => {
	const coordinator = new IdempotentExecutionCoordinator(new InMemoryExecutionRepository());
	assert.equal((await coordinator.begin(scope, "same-key", {})).outcome, "acquired");
	assert.equal((await coordinator.begin({ ...scope, tenantId: "tenant-2" }, "same-key", {})).outcome, "acquired");
});

test("retains failed execution state for an explicit retry decision", async () => {
	const coordinator = new IdempotentExecutionCoordinator(new InMemoryExecutionRepository());
	const first = await coordinator.begin(scope, "failed-key", { id: "PRF-1" });
	assert.equal(first.outcome, "acquired");
	if (first.outcome !== "acquired") return;
	await coordinator.fail(first.record, "dependency_unavailable");
	const replay = await coordinator.begin(scope, "failed-key", { id: "PRF-1" });
	assert.equal(replay.outcome, "failed");
	assert.equal(replay.record.errorCode, "dependency_unavailable");
});
