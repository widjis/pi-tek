import { createHmac, timingSafeEqual } from "node:crypto";
import {
	assertOutboundMessage,
	type ChannelAdapter,
	type ChannelAttachment,
	type ChannelDeliveryResult,
	type ChannelMessageHandler,
	type InboundChannelMessage,
	type OutboundChannelMessage,
} from "@pi-tek/channel-contracts";

export interface WhatsAppChannelOptions {
	accessToken: string;
	appSecret: string;
	verifyToken: string;
	phoneNumberId: string;
	graphApiVersion: string;
	fetch?: typeof fetch;
	graphBaseUrl?: string;
}

export class WhatsAppChannelAdapter implements ChannelAdapter {
	readonly id = "whatsapp";
	readonly kind = "whatsapp" as const;
	readonly #options: WhatsAppChannelOptions;
	readonly #fetch: typeof fetch;
	readonly #seen = new Set<string>();
	#handler?: ChannelMessageHandler;

	constructor(options: WhatsAppChannelOptions) {
		for (const value of [
			options.accessToken,
			options.appSecret,
			options.verifyToken,
			options.phoneNumberId,
			options.graphApiVersion,
		]) {
			if (!value) throw new Error("All WhatsApp channel options are required.");
		}
		this.#options = options;
		this.#fetch = options.fetch ?? fetch;
	}

	async start(handler: ChannelMessageHandler): Promise<void> {
		this.#handler = handler;
	}

	async stop(): Promise<void> {
		this.#handler = undefined;
		this.#seen.clear();
	}

	verifyWebhookSignature(rawBody: Uint8Array, signature: string | undefined): boolean {
		if (!signature?.startsWith("sha256=")) return false;
		const supplied = Buffer.from(signature.slice(7), "hex");
		const expected = createHmac("sha256", this.#options.appSecret).update(rawBody).digest();
		return supplied.length === expected.length && timingSafeEqual(supplied, expected);
	}

	verifyChallenge(
		mode: string | undefined,
		token: string | undefined,
		challenge: string | undefined,
	): string | undefined {
		return mode === "subscribe" && safeEqual(token, this.#options.verifyToken) && challenge ? challenge : undefined;
	}

	async handleWebhook(rawBody: Uint8Array, signature: string | undefined): Promise<InboundChannelMessage[]> {
		if (!this.#handler) throw new Error("WhatsApp channel is not running.");
		if (!this.verifyWebhookSignature(rawBody, signature)) throw new Error("WhatsApp webhook authentication failed.");
		const value: unknown = JSON.parse(Buffer.from(rawBody).toString("utf8"));
		const inboundMessages = parseWhatsAppWebhook(value).filter(
			(message) => !this.#seen.has(message.deduplicationKey),
		);
		for (const inbound of inboundMessages) {
			remember(this.#seen, inbound.deduplicationKey);
			const response = await this.#handler(inbound);
			if (response) await this.send(response);
		}
		return inboundMessages;
	}

	async send(message: OutboundChannelMessage, signal?: AbortSignal): Promise<ChannelDeliveryResult> {
		assertOutboundMessage(message, "whatsapp");
		const base = this.#options.graphBaseUrl ?? "https://graph.facebook.com";
		const endpoint = `${base}/${this.#options.graphApiVersion}/${this.#options.phoneNumberId}/messages`;
		const response = await this.#fetch(endpoint, {
			method: "POST",
			headers: { authorization: `Bearer ${this.#options.accessToken}`, "content-type": "application/json" },
			body: JSON.stringify({
				messaging_product: "whatsapp",
				to: message.externalConversationId,
				type: "text",
				text: { body: message.text },
				...(message.replyToExternalMessageId ? { context: { message_id: message.replyToExternalMessageId } } : {}),
			}),
			signal,
		});
		if (!response.ok) throw new Error(`WhatsApp delivery failed with HTTP ${response.status}.`);
		const body = await response.json();
		const messageId = readWhatsAppMessageId(body);
		return {
			channel: "whatsapp",
			externalConversationId: message.externalConversationId,
			externalMessageId: messageId,
			deliveredAt: new Date().toISOString(),
		};
	}
}

export function parseWhatsAppWebhook(value: unknown): InboundChannelMessage[] {
	if (!isRecord(value) || value.object !== "whatsapp_business_account" || !Array.isArray(value.entry)) return [];
	const result: InboundChannelMessage[] = [];
	for (const entry of value.entry) {
		if (!isRecord(entry) || !Array.isArray(entry.changes)) continue;
		for (const change of entry.changes) {
			if (!isRecord(change) || change.field !== "messages" || !isRecord(change.value)) continue;
			const contacts = Array.isArray(change.value.contacts) ? change.value.contacts : [];
			const contact = contacts.find(isRecord);
			const displayName =
				contact && isRecord(contact.profile) && typeof contact.profile.name === "string"
					? contact.profile.name
					: undefined;
			if (!Array.isArray(change.value.messages)) continue;
			for (const rawMessage of change.value.messages) {
				const parsed = parseWhatsAppMessage(rawMessage, displayName);
				if (parsed) result.push(parsed);
			}
		}
	}
	return result;
}

function parseWhatsAppMessage(value: unknown, displayName?: string): InboundChannelMessage | undefined {
	if (
		!isRecord(value) ||
		typeof value.id !== "string" ||
		typeof value.from !== "string" ||
		typeof value.type !== "string"
	)
		return undefined;
	let text = "";
	const attachments: ChannelAttachment[] = [];
	if (value.type === "text" && isRecord(value.text) && typeof value.text.body === "string") text = value.text.body;
	for (const kind of ["image", "audio", "video", "document"] as const) {
		const media = value[kind];
		if (value.type === kind && isRecord(media) && typeof media.id === "string") {
			attachments.push({
				id: `whatsapp:${media.id}`,
				kind,
				providerFileId: media.id,
				...(typeof media.mime_type === "string" ? { mimeType: media.mime_type } : {}),
				...(typeof media.filename === "string" ? { fileName: media.filename } : {}),
			});
			if (typeof media.caption === "string") text = media.caption;
		}
	}
	if (!text.trim() && attachments.length === 0) return undefined;
	return {
		contractVersion: 1,
		channel: "whatsapp",
		externalMessageId: value.id,
		externalConversationId: value.from,
		deduplicationKey: `whatsapp:${value.id}`,
		sender: {
			channel: "whatsapp",
			externalUserId: value.from,
			externalConversationId: value.from,
			phoneNumber: value.from,
			...(displayName ? { displayName } : {}),
			verifiedBy: "whatsapp-signature",
		},
		text: text.trim(),
		attachments,
		...(isRecord(value.context) && typeof value.context.id === "string"
			? { replyToExternalMessageId: value.context.id }
			: {}),
		receivedAt: providerTimestamp(value.timestamp),
	};
}

function readWhatsAppMessageId(value: unknown): string {
	if (
		!isRecord(value) ||
		!Array.isArray(value.messages) ||
		!isRecord(value.messages[0]) ||
		typeof value.messages[0].id !== "string"
	)
		throw new Error("WhatsApp returned an invalid delivery response.");
	return value.messages[0].id;
}

function safeEqual(left: string | undefined, right: string): boolean {
	if (left === undefined) return false;
	const a = Buffer.from(left);
	const b = Buffer.from(right);
	return a.length === b.length && timingSafeEqual(a, b);
}

function providerTimestamp(value: unknown): string {
	const parsed = typeof value === "string" ? Number(value) : Number.NaN;
	const seconds = Number.isFinite(parsed) && parsed >= 0 ? parsed : Date.now() / 1000;
	return new Date(seconds * 1000).toISOString();
}

function remember(values: Set<string>, value: string): void {
	values.add(value);
	if (values.size <= 10_000) return;
	const oldest = values.values().next().value;
	if (oldest !== undefined) values.delete(oldest);
}

function isRecord(value: unknown): value is Record<string, unknown> {
	return typeof value === "object" && value !== null && !Array.isArray(value);
}
