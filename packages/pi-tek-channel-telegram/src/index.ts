import { timingSafeEqual } from "node:crypto";
import {
	assertOutboundMessage,
	type ChannelAdapter,
	type ChannelAttachment,
	type ChannelDeliveryResult,
	type ChannelMessageHandler,
	type InboundChannelMessage,
	type OutboundChannelMessage,
} from "@pi-tek/channel-contracts";

export interface TelegramChannelOptions {
	botToken: string;
	webhookSecret: string;
	fetch?: typeof fetch;
	apiBaseUrl?: string;
}

export class TelegramChannelAdapter implements ChannelAdapter {
	readonly id = "telegram";
	readonly kind = "telegram" as const;
	readonly #options: TelegramChannelOptions;
	readonly #fetch: typeof fetch;
	readonly #seen = new Set<string>();
	#handler?: ChannelMessageHandler;

	constructor(options: TelegramChannelOptions) {
		if (!options.botToken || !options.webhookSecret)
			throw new Error("Telegram botToken and webhookSecret are required.");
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

	verifyWebhookSecret(value: string | undefined): boolean {
		return safeEqual(value, this.#options.webhookSecret);
	}

	async handleWebhookUpdate(
		value: unknown,
		secretHeader: string | undefined,
	): Promise<InboundChannelMessage | undefined> {
		if (!this.#handler) throw new Error("Telegram channel is not running.");
		if (!this.verifyWebhookSecret(secretHeader)) throw new Error("Telegram webhook authentication failed.");
		const inbound = parseTelegramUpdate(value);
		if (!inbound || this.#seen.has(inbound.deduplicationKey)) return undefined;
		remember(this.#seen, inbound.deduplicationKey);
		const response = await this.#handler(inbound);
		if (response) await this.send(response);
		return inbound;
	}

	async send(message: OutboundChannelMessage, signal?: AbortSignal): Promise<ChannelDeliveryResult> {
		assertOutboundMessage(message, "telegram");
		const endpoint = `${this.#options.apiBaseUrl ?? "https://api.telegram.org"}/bot${this.#options.botToken}/sendMessage`;
		const response = await this.#fetch(endpoint, {
			method: "POST",
			headers: { "content-type": "application/json" },
			body: JSON.stringify({
				chat_id: message.externalConversationId,
				text: message.text,
				...(message.replyToExternalMessageId
					? { reply_parameters: { message_id: Number(message.replyToExternalMessageId) } }
					: {}),
			}),
			signal,
		});
		if (!response.ok) throw new Error(`Telegram delivery failed with HTTP ${response.status}.`);
		const body = await response.json();
		const messageId = readTelegramResultMessageId(body);
		return {
			channel: "telegram",
			externalConversationId: message.externalConversationId,
			externalMessageId: messageId,
			deliveredAt: new Date().toISOString(),
		};
	}
}

export function parseTelegramUpdate(value: unknown): InboundChannelMessage | undefined {
	if (!isRecord(value) || typeof value.update_id !== "number" || !isRecord(value.message)) return undefined;
	const message = value.message;
	if (typeof message.message_id !== "number" || !isRecord(message.chat) || !isRecord(message.from)) return undefined;
	if (typeof message.chat.id !== "number" || typeof message.from.id !== "number") return undefined;
	const text =
		typeof message.text === "string" ? message.text : typeof message.caption === "string" ? message.caption : "";
	const attachments = telegramAttachments(message);
	if (!text.trim() && attachments.length === 0) return undefined;
	const updateId = String(value.update_id);
	const chatId = String(message.chat.id);
	return {
		contractVersion: 1,
		channel: "telegram",
		externalMessageId: String(message.message_id),
		externalConversationId: chatId,
		deduplicationKey: `telegram:${updateId}`,
		sender: {
			channel: "telegram",
			externalUserId: String(message.from.id),
			externalConversationId: chatId,
			...(typeof message.from.first_name === "string" ? { displayName: message.from.first_name } : {}),
			...(typeof message.from.username === "string" ? { username: message.from.username } : {}),
			verifiedBy: "telegram-webhook",
		},
		text: text.trim(),
		attachments,
		...(isRecord(message.reply_to_message) && typeof message.reply_to_message.message_id === "number"
			? { replyToExternalMessageId: String(message.reply_to_message.message_id) }
			: {}),
		receivedAt: providerTimestamp(message.date),
	};
}

function telegramAttachments(message: Record<string, unknown>): ChannelAttachment[] {
	const attachments: ChannelAttachment[] = [];
	if (Array.isArray(message.photo)) {
		const photo = [...message.photo].reverse().find((item) => isRecord(item) && typeof item.file_id === "string");
		if (isRecord(photo) && typeof photo.file_id === "string")
			attachments.push({ id: `telegram:${photo.file_id}`, kind: "image", providerFileId: photo.file_id });
	}
	for (const [field, kind] of [
		["audio", "audio"],
		["video", "video"],
		["document", "document"],
	] as const) {
		const item = message[field];
		if (isRecord(item) && typeof item.file_id === "string")
			attachments.push({
				id: `telegram:${item.file_id}`,
				kind,
				providerFileId: item.file_id,
				...(typeof item.mime_type === "string" ? { mimeType: item.mime_type } : {}),
				...(typeof item.file_name === "string" ? { fileName: item.file_name } : {}),
			});
	}
	return attachments;
}

function readTelegramResultMessageId(value: unknown): string {
	if (!isRecord(value) || value.ok !== true || !isRecord(value.result) || typeof value.result.message_id !== "number")
		throw new Error("Telegram returned an invalid delivery response.");
	return String(value.result.message_id);
}

function safeEqual(left: string | undefined, right: string): boolean {
	if (left === undefined) return false;
	const a = Buffer.from(left);
	const b = Buffer.from(right);
	return a.length === b.length && timingSafeEqual(a, b);
}

function providerTimestamp(value: unknown): string {
	const seconds = typeof value === "number" && Number.isFinite(value) && value >= 0 ? value : Date.now() / 1000;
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
