import { createHash, randomUUID } from "node:crypto";
import type { JsonValue } from "@pi-tek/runtime-contracts";

export interface ExecutionScope {
	tenantId: string;
	projectId: string;
	environmentId: string;
	capability: string;
}

export interface ExecutionRecord {
	id: string;
	scopeKey: string;
	idempotencyKey: string;
	requestDigest: string;
	status: "in_progress" | "completed" | "failed";
	result?: JsonValue;
	errorCode?: string;
	createdAt: string;
	updatedAt: string;
}

export interface ExecutionRepository {
	get(scopeKey: string, idempotencyKey: string): Promise<ExecutionRecord | undefined>;
	createIfAbsent(record: ExecutionRecord): Promise<ExecutionRecord>;
	save(record: ExecutionRecord): Promise<void>;
}

export class InMemoryExecutionRepository implements ExecutionRepository {
	readonly #records = new Map<string, ExecutionRecord>();
	async get(scopeKey: string, idempotencyKey: string): Promise<ExecutionRecord | undefined> {
		const record = this.#records.get(`${scopeKey}:${idempotencyKey}`);
		return record ? structuredClone(record) : undefined;
	}
	async createIfAbsent(record: ExecutionRecord): Promise<ExecutionRecord> {
		const key = `${record.scopeKey}:${record.idempotencyKey}`;
		const existing = this.#records.get(key);
		if (existing) return structuredClone(existing);
		this.#records.set(key, structuredClone(record));
		return structuredClone(record);
	}
	async save(record: ExecutionRecord): Promise<void> {
		this.#records.set(`${record.scopeKey}:${record.idempotencyKey}`, structuredClone(record));
	}
}

export type ExecutionStart =
	| { outcome: "acquired"; record: ExecutionRecord }
	| { outcome: "cached"; record: ExecutionRecord }
	| { outcome: "in_progress"; record: ExecutionRecord }
	| { outcome: "failed"; record: ExecutionRecord }
	| { outcome: "conflict"; record: ExecutionRecord };

export class IdempotentExecutionCoordinator {
	readonly #repository: ExecutionRepository;
	constructor(repository: ExecutionRepository) {
		this.#repository = repository;
	}

	async begin(scope: ExecutionScope, idempotencyKey: string, request: JsonValue): Promise<ExecutionStart> {
		if (!idempotencyKey.trim()) throw new Error("Idempotency key is required.");
		const scopeKey = executionScopeKey(scope);
		const requestDigest = digestJson(request);
		const now = new Date().toISOString();
		const candidate: ExecutionRecord = {
			id: randomUUID(),
			scopeKey,
			idempotencyKey,
			requestDigest,
			status: "in_progress",
			createdAt: now,
			updatedAt: now,
		};
		const record = await this.#repository.createIfAbsent(candidate);
		if (record.id === candidate.id) return { outcome: "acquired", record };
		if (record.requestDigest !== requestDigest) return { outcome: "conflict", record };
		if (record.status === "completed") return { outcome: "cached", record };
		if (record.status === "failed") return { outcome: "failed", record };
		return { outcome: "in_progress", record };
	}

	async complete(record: ExecutionRecord, result: JsonValue): Promise<ExecutionRecord> {
		const updated: ExecutionRecord = { ...record, status: "completed", result, updatedAt: new Date().toISOString() };
		await this.#repository.save(updated);
		return updated;
	}

	async fail(record: ExecutionRecord, errorCode: string): Promise<ExecutionRecord> {
		const updated: ExecutionRecord = { ...record, status: "failed", errorCode, updatedAt: new Date().toISOString() };
		await this.#repository.save(updated);
		return updated;
	}
}

export function executionScopeKey(scope: ExecutionScope): string {
	return [scope.tenantId, scope.projectId, scope.environmentId, scope.capability].map(encodeURIComponent).join("/");
}

function digestJson(value: JsonValue): string {
	return createHash("sha256").update(canonicalJson(value)).digest("hex");
}

function canonicalJson(value: JsonValue): string {
	if (value === null || typeof value !== "object") return JSON.stringify(value);
	if (Array.isArray(value)) return `[${value.map(canonicalJson).join(",")}]`;
	return `{${Object.keys(value)
		.sort()
		.map((key) => `${JSON.stringify(key)}:${canonicalJson(value[key] as JsonValue)}`)
		.join(",")}}`;
}
