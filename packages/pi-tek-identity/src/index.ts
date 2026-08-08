import type { ChannelKind, ChannelSenderBinding } from "@pi-tek/channel-contracts";
import type { ToolActor } from "@pi-tek/plugin-sdk";

export interface TenantRecord {
	id: string;
	name: string;
	status: "active" | "suspended";
}

export interface ActorRecord extends ToolActor {
	status: "active" | "suspended";
}

export interface ChannelIdentityBinding {
	id: string;
	tenantId: string;
	actorId: string;
	channel: ChannelKind;
	externalUserId: string;
	externalConversationId: string;
	status: "active" | "revoked";
	verifiedAt: string;
}

export interface IdentityRepository {
	getTenant(id: string): Promise<TenantRecord | undefined>;
	getActor(id: string): Promise<ActorRecord | undefined>;
	getChannelBinding(key: string): Promise<ChannelIdentityBinding | undefined>;
	saveTenant(tenant: TenantRecord): Promise<void>;
	saveActor(actor: ActorRecord): Promise<void>;
	saveChannelBinding(key: string, binding: ChannelIdentityBinding): Promise<void>;
}

export class InMemoryIdentityRepository implements IdentityRepository {
	readonly #tenants = new Map<string, TenantRecord>();
	readonly #actors = new Map<string, ActorRecord>();
	readonly #bindings = new Map<string, ChannelIdentityBinding>();

	async getTenant(id: string): Promise<TenantRecord | undefined> {
		const value = this.#tenants.get(id);
		return value ? structuredClone(value) : undefined;
	}
	async getActor(id: string): Promise<ActorRecord | undefined> {
		const value = this.#actors.get(id);
		return value ? structuredClone(value) : undefined;
	}
	async getChannelBinding(key: string): Promise<ChannelIdentityBinding | undefined> {
		const value = this.#bindings.get(key);
		return value ? structuredClone(value) : undefined;
	}
	async saveTenant(tenant: TenantRecord): Promise<void> {
		this.#tenants.set(tenant.id, structuredClone(tenant));
	}
	async saveActor(actor: ActorRecord): Promise<void> {
		this.#actors.set(actor.id, structuredClone(actor));
	}
	async saveChannelBinding(key: string, binding: ChannelIdentityBinding): Promise<void> {
		this.#bindings.set(key, structuredClone(binding));
	}
}

export class IdentityConfigurationError extends Error {}

export class IdentityService {
	readonly #repository: IdentityRepository;
	constructor(repository: IdentityRepository) {
		this.#repository = repository;
	}

	async registerTenant(tenant: TenantRecord): Promise<void> {
		assertId(tenant.id, "tenant id");
		if (!tenant.name.trim()) throw new IdentityConfigurationError("Tenant name is required.");
		await this.#repository.saveTenant(tenant);
	}

	async registerActor(actor: ActorRecord): Promise<void> {
		assertId(actor.id, "actor id");
		const tenant = await this.#repository.getTenant(actor.tenantId);
		if (!tenant) throw new IdentityConfigurationError("Actor tenant does not exist.");
		await this.#repository.saveActor({ ...actor, roles: [...new Set(actor.roles)].sort() });
	}

	async bindChannel(binding: ChannelIdentityBinding): Promise<void> {
		const actor = await this.#repository.getActor(binding.actorId);
		if (!actor || actor.tenantId !== binding.tenantId)
			throw new IdentityConfigurationError("Channel binding actor and tenant do not match.");
		await this.#repository.saveChannelBinding(bindingKey(binding), binding);
	}

	async resolveChannelActor(sender: ChannelSenderBinding): Promise<ToolActor | undefined> {
		const binding = await this.#repository.getChannelBinding(bindingKey(sender));
		if (!binding || binding.status !== "active") return undefined;
		const [tenant, actor] = await Promise.all([
			this.#repository.getTenant(binding.tenantId),
			this.#repository.getActor(binding.actorId),
		]);
		if (!tenant || tenant.status !== "active" || !actor || actor.status !== "active") return undefined;
		if (actor.tenantId !== tenant.id) return undefined;
		return {
			id: actor.id,
			tenantId: actor.tenantId,
			roles: [...actor.roles],
			authenticationLevel: actor.authenticationLevel,
		};
	}
}

function bindingKey(
	value: Pick<ChannelIdentityBinding, "channel" | "externalUserId" | "externalConversationId">,
): string {
	return `${value.channel}:${value.externalUserId}:${value.externalConversationId}`;
}

function assertId(value: string, name: string): void {
	if (!/^[a-zA-Z0-9][a-zA-Z0-9._:-]{0,127}$/.test(value)) throw new IdentityConfigurationError(`Invalid ${name}.`);
}
