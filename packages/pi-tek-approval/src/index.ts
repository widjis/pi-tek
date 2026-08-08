import { createHash, randomUUID } from "node:crypto";
import type { JsonObject, JsonValue } from "@pi-tek/runtime-contracts";

export interface ApprovalAction {
	tenantId: string;
	actorId: string;
	projectId: string;
	environmentId: string;
	capability: string;
	capabilityVersion: string;
	arguments: JsonObject;
	targetResource?: string;
}

export interface ApprovalRecord {
	id: string;
	actionDigest: string;
	tenantId: string;
	actorId: string;
	requestedBy: string;
	approvedBy?: string;
	status: "pending" | "approved" | "rejected" | "exhausted";
	expiresAt: string;
	remainingExecutions: number;
	createdAt: string;
	decidedAt?: string;
}

export interface ApprovalRepository {
	get(id: string): Promise<ApprovalRecord | undefined>;
	save(record: ApprovalRecord): Promise<void>;
}

export class InMemoryApprovalRepository implements ApprovalRepository {
	readonly #records = new Map<string, ApprovalRecord>();
	async get(id: string): Promise<ApprovalRecord | undefined> {
		const record = this.#records.get(id);
		return record ? structuredClone(record) : undefined;
	}
	async save(record: ApprovalRecord): Promise<void> {
		this.#records.set(record.id, structuredClone(record));
	}
}

export type ApprovalConsumption =
	| { ok: true; record: ApprovalRecord }
	| { ok: false; reason: "not_found" | "not_approved" | "expired" | "action_mismatch" | "exhausted" };

export class ApprovalService {
	readonly #repository: ApprovalRepository;
	constructor(repository: ApprovalRepository) {
		this.#repository = repository;
	}

	async request(
		action: ApprovalAction,
		requestedBy: string,
		expiresAt: string,
		allowedExecutions = 1,
	): Promise<ApprovalRecord> {
		if (!requestedBy.trim()) throw new Error("requestedBy is required.");
		if (!Number.isSafeInteger(allowedExecutions) || allowedExecutions < 1)
			throw new Error("allowedExecutions must be a positive integer.");
		if (!Number.isFinite(Date.parse(expiresAt))) throw new Error("expiresAt must be a valid timestamp.");
		const record: ApprovalRecord = {
			id: randomUUID(),
			actionDigest: digestApprovalAction(action),
			tenantId: action.tenantId,
			actorId: action.actorId,
			requestedBy,
			status: "pending",
			expiresAt,
			remainingExecutions: allowedExecutions,
			createdAt: new Date().toISOString(),
		};
		await this.#repository.save(record);
		return record;
	}

	async decide(
		id: string,
		approverId: string,
		outcome: "approve" | "reject",
		now = new Date(),
	): Promise<ApprovalRecord | undefined> {
		const record = await this.#repository.get(id);
		if (!record || record.status !== "pending") return undefined;
		const updated: ApprovalRecord = {
			...record,
			status: outcome === "approve" ? "approved" : "rejected",
			approvedBy: approverId,
			decidedAt: now.toISOString(),
		};
		await this.#repository.save(updated);
		return updated;
	}

	async consume(id: string, action: ApprovalAction, now = new Date()): Promise<ApprovalConsumption> {
		const record = await this.#repository.get(id);
		if (!record) return { ok: false, reason: "not_found" };
		if (record.status === "exhausted" || record.remainingExecutions < 1) return { ok: false, reason: "exhausted" };
		if (record.status !== "approved") return { ok: false, reason: "not_approved" };
		if (Date.parse(record.expiresAt) <= now.getTime()) return { ok: false, reason: "expired" };
		if (record.actionDigest !== digestApprovalAction(action)) return { ok: false, reason: "action_mismatch" };
		const remainingExecutions = record.remainingExecutions - 1;
		const updated: ApprovalRecord = {
			...record,
			remainingExecutions,
			status: remainingExecutions === 0 ? "exhausted" : "approved",
		};
		await this.#repository.save(updated);
		return { ok: true, record: updated };
	}
}

export function digestApprovalAction(action: ApprovalAction): string {
	return createHash("sha256").update(canonicalJson(action)).digest("hex");
}

function canonicalJson(value: JsonValue | ApprovalAction): string {
	if (value === null || typeof value !== "object") return JSON.stringify(value);
	if (Array.isArray(value)) return `[${value.map((item) => canonicalJson(item)).join(",")}]`;
	const record = value as Record<string, JsonValue | undefined>;
	return `{${Object.keys(record)
		.filter((key) => record[key] !== undefined)
		.sort()
		.map((key) => `${JSON.stringify(key)}:${canonicalJson(record[key] as JsonValue)}`)
		.join(",")}}`;
}
