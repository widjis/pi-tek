import { randomUUID } from "node:crypto";
import type { JsonObject, PiTekPlugin, PluginTool, PluginToolDeclaration, ToolActor } from "@pi-tek/plugin-sdk";
import {
	type ManifestValidationIssue,
	type ProjectManifestV1,
	validateProjectManifest,
} from "@pi-tek/project-contracts";
import type { RuntimeAdapter, RuntimeEvent, RuntimeMessage, RuntimeToolResult } from "@pi-tek/runtime-contracts";

export interface ConversationMessage {
	id: string;
	role: "user" | "assistant";
	text: string;
	createdAt: string;
}

export interface ConversationRecord {
	id: string;
	taskId: string;
	messages: ConversationMessage[];
}

export interface ConversationRepository {
	get(id: string): Promise<ConversationRecord | undefined>;
	save(record: ConversationRecord): Promise<void>;
}

export class InMemoryConversationRepository implements ConversationRepository {
	readonly #records = new Map<string, ConversationRecord>();

	async get(id: string): Promise<ConversationRecord | undefined> {
		const record = this.#records.get(id);
		return record ? structuredClone(record) : undefined;
	}

	async save(record: ConversationRecord): Promise<void> {
		this.#records.set(record.id, structuredClone(record));
	}
}

export type AuditEvent = {
	type:
		| "conversation.received"
		| "runtime.started"
		| "tool.proposed"
		| "policy.decided"
		| "tool.completed"
		| "conversation.completed"
		| "conversation.cancelled";
	traceId: string;
	conversationId: string;
	taskId: string;
	data: JsonObject;
	createdAt: string;
};

export interface AuditSink {
	emit(event: AuditEvent): void | Promise<void>;
}

export class InMemoryAuditSink implements AuditSink {
	readonly events: AuditEvent[] = [];
	emit(event: AuditEvent): void {
		this.events.push(structuredClone(event));
	}
}

export interface TelemetryEvent {
	name: AuditEvent["type"];
	traceId: string;
	conversationId: string;
	taskId: string;
	attributes: JsonObject;
	timestamp: string;
}

export interface TelemetrySink {
	record(event: TelemetryEvent): void | Promise<void>;
}

export class InMemoryTelemetrySink implements TelemetrySink {
	readonly events: TelemetryEvent[] = [];
	record(event: TelemetryEvent): void {
		this.events.push(structuredClone(event));
	}
}

const NOOP_TELEMETRY: TelemetrySink = { record: () => undefined };

export class PluginRegistry {
	readonly #tools = new Map<string, PluginTool>();

	async discover(plugins: readonly PiTekPlugin[]): Promise<void> {
		for (const plugin of plugins) {
			if (plugin.manifest.apiVersion !== 1)
				throw new Error(`Unsupported plugin API version for ${plugin.manifest.id}.`);
			await plugin.register({
				registerTool: (tool) => {
					if (this.#tools.has(tool.declaration.name)) throw new Error(`Duplicate tool ${tool.declaration.name}.`);
					this.#tools.set(tool.declaration.name, tool);
				},
			});
		}
	}

	get(name: string): PluginTool | undefined {
		return this.#tools.get(name);
	}

	declarations(): PluginToolDeclaration[] {
		return [...this.#tools.values()].map((tool) => tool.declaration);
	}
}

export interface PolicyDecision {
	id: string;
	outcome: "ALLOW" | "DENY";
	policyVersion: string;
	reason: string;
}

export class PhaseOnePolicyEngine {
	evaluate(input: { actor: ToolActor; project: ProjectManifestV1; tool: PluginToolDeclaration }): PolicyDecision {
		const capability = input.project.capabilities.find((item) => item.operationId === input.tool.name);
		const permitted = input.tool.permissions.every((permission) => input.actor.roles.includes(permission));
		const allowed =
			capability?.enabled === true && capability.risk === "READ" && input.tool.risk === "READ" && permitted;
		return {
			id: randomUUID(),
			outcome: allowed ? "ALLOW" : "DENY",
			policyVersion: "phase-one-v1",
			reason: allowed
				? "Enabled READ capability and actor permission matched."
				: "Capability is disabled, non-READ, or actor permission is missing.",
		};
	}
}

export interface ConversationRequest {
	conversationId?: string;
	message: string;
	actor: ToolActor;
	signal?: AbortSignal;
}

export interface ConversationResponse {
	conversationId: string;
	taskId: string;
	messageId: string;
	text: string;
	status: "completed" | "cancelled";
}

export class ConversationInputError extends Error {}

export class ProjectRegistrationError extends Error {
	readonly issues: ManifestValidationIssue[];
	constructor(issues: ManifestValidationIssue[]) {
		super("Project manifest validation failed.");
		this.issues = issues;
	}
}

export function registerProject(value: unknown): ProjectManifestV1 {
	const result = validateProjectManifest(value);
	if (!result.ok) throw new ProjectRegistrationError(result.issues);
	return result.manifest;
}

export class ConversationService {
	readonly #runtime: RuntimeAdapter;
	readonly #repository: ConversationRepository;
	readonly #plugins: PluginRegistry;
	readonly #policy: PhaseOnePolicyEngine;
	readonly #project: ProjectManifestV1;
	readonly #audit: AuditSink;
	readonly #telemetry: TelemetrySink;

	constructor(
		runtime: RuntimeAdapter,
		repository: ConversationRepository,
		plugins: PluginRegistry,
		policy: PhaseOnePolicyEngine,
		project: ProjectManifestV1,
		audit: AuditSink,
		telemetry: TelemetrySink = NOOP_TELEMETRY,
	) {
		this.#runtime = runtime;
		this.#repository = repository;
		this.#plugins = plugins;
		this.#policy = policy;
		this.#project = project;
		this.#audit = audit;
		this.#telemetry = telemetry;
	}

	async handle(request: ConversationRequest): Promise<ConversationResponse> {
		const message = request.message.trim();
		if (!message) throw new ConversationInputError("message must be a non-empty string");
		const now = new Date().toISOString();
		const traceId = randomUUID();
		const conversationId = request.conversationId ?? randomUUID();
		const conversation = (await this.#repository.get(conversationId)) ?? {
			id: conversationId,
			taskId: randomUUID(),
			messages: [],
		};
		conversation.messages.push({ id: randomUUID(), role: "user", text: message, createdAt: now });
		await this.#repository.save(conversation);
		await this.emit("conversation.received", traceId, conversation, { actorId: request.actor.id });

		const runId = randomUUID();
		const run = await this.#runtime.start(
			{
				runId,
				conversationId,
				taskId: conversation.taskId,
				model: { provider: "configured", model: "default" },
				systemInstructions: "Respond conversationally. Propose only supplied capabilities.",
				messages: conversation.messages.map(toRuntimeMessage),
				authorizedContext: { projectId: this.#project.project.id },
				capabilities: this.#plugins.declarations().map((tool) => ({
					name: tool.name,
					description: tool.description,
					inputSchema: tool.inputSchema,
				})),
				limits: { maxTurns: 3, maxToolProposals: 1, maxDurationMs: 30_000 },
			},
			request.signal,
		);
		await this.emit("runtime.started", traceId, conversation, { runId });

		let text = "";
		let cancelled = false;
		for await (const event of run.events) {
			if (event.type === "content.delta") text += event.delta;
			if (event.type === "tool.proposed") {
				await this.handleProposal(
					event,
					run.submitToolResult.bind(run),
					request.actor,
					traceId,
					conversation,
					request.signal,
				);
			}
			if (event.type === "run.completed") text = event.finalText;
			if (event.type === "run.cancelled") cancelled = true;
			if (event.type === "run.failed") throw new Error(`Runtime failed (${event.code}): ${event.message}`);
		}

		if (cancelled) {
			await this.emit("conversation.cancelled", traceId, conversation, { runId });
			return { conversationId, taskId: conversation.taskId, messageId: randomUUID(), text: "", status: "cancelled" };
		}
		const output = { id: randomUUID(), role: "assistant" as const, text, createdAt: new Date().toISOString() };
		conversation.messages.push(output);
		await this.#repository.save(conversation);
		await this.emit("conversation.completed", traceId, conversation, { runId, messageId: output.id });
		return { conversationId, taskId: conversation.taskId, messageId: output.id, text, status: "completed" };
	}

	private async handleProposal(
		event: Extract<RuntimeEvent, { type: "tool.proposed" }>,
		submit: (result: RuntimeToolResult) => Promise<void>,
		actor: ToolActor,
		traceId: string,
		conversation: ConversationRecord,
		signal?: AbortSignal,
	): Promise<void> {
		await this.emit("tool.proposed", traceId, conversation, {
			capability: event.capability,
			proposalId: event.proposalId,
		});
		const tool = this.#plugins.get(event.capability);
		if (!tool || !validateObjectSchema(tool.declaration.inputSchema, event.arguments)) {
			await submit({
				proposalId: event.proposalId,
				capability: event.capability,
				status: "failed",
				modelContent: { error: "Invalid tool or arguments." },
				isError: true,
			});
			return;
		}
		const decision = this.#policy.evaluate({ actor, project: this.#project, tool: tool.declaration });
		await this.emit("policy.decided", traceId, conversation, {
			capability: event.capability,
			outcome: decision.outcome,
			reason: decision.reason,
		});
		if (decision.outcome === "DENY") {
			await submit({
				proposalId: event.proposalId,
				capability: event.capability,
				status: "denied",
				modelContent: { error: "Policy denied execution." },
				isError: true,
			});
			return;
		}
		const result = await tool.execute(
			{
				actor,
				conversationId: conversation.id,
				taskId: conversation.taskId,
				projectId: this.#project.project.id,
				environmentId: "development",
				policyDecision: {
					id: decision.id,
					outcome: "ALLOW",
					policyVersion: decision.policyVersion,
					expiresAt: new Date(Date.now() + 30_000).toISOString(),
				},
				traceId,
				signal: signal ?? new AbortController().signal,
			},
			event.arguments,
		);
		await this.emit("tool.completed", traceId, conversation, { capability: event.capability });
		await submit({
			proposalId: event.proposalId,
			capability: event.capability,
			status: "completed",
			modelContent: result.modelContent,
			isError: false,
		});
	}

	private async emit(
		type: AuditEvent["type"],
		traceId: string,
		conversation: ConversationRecord,
		data: JsonObject,
	): Promise<void> {
		const createdAt = new Date().toISOString();
		await Promise.all([
			this.#audit.emit({
				type,
				traceId,
				conversationId: conversation.id,
				taskId: conversation.taskId,
				data,
				createdAt,
			}),
			this.#telemetry.record({
				name: type,
				traceId,
				conversationId: conversation.id,
				taskId: conversation.taskId,
				attributes: data,
				timestamp: createdAt,
			}),
		]);
	}
}

function toRuntimeMessage(message: ConversationMessage): RuntimeMessage {
	return {
		id: message.id,
		role: message.role,
		content: [{ type: "text", text: message.text }],
		createdAt: message.createdAt,
	};
}

function validateObjectSchema(schema: JsonObject, value: JsonObject): boolean {
	if (schema.type !== "object" || typeof value !== "object" || value === null || Array.isArray(value)) return false;
	const properties =
		typeof schema.properties === "object" && schema.properties !== null && !Array.isArray(schema.properties)
			? schema.properties
			: {};
	const required = Array.isArray(schema.required)
		? schema.required.filter((item): item is string => typeof item === "string")
		: [];
	if (required.some((key) => !(key in value))) return false;
	if (schema.additionalProperties === false && Object.keys(value).some((key) => !(key in properties))) return false;
	for (const [key, raw] of Object.entries(value)) {
		const property = properties[key];
		if (typeof property !== "object" || property === null || Array.isArray(property)) continue;
		if (property.type === "string" && typeof raw !== "string") return false;
		if (property.type === "number" && typeof raw !== "number") return false;
		if (property.type === "boolean" && typeof raw !== "boolean") return false;
	}
	return true;
}
