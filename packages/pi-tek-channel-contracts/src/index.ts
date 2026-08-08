export const CHANNEL_CONTRACT_VERSION = 1 as const;

export type ChannelKind = "cli" | "telegram" | "whatsapp";

export interface ChannelAttachment {
	id: string;
	kind: "image" | "audio" | "video" | "document";
	mimeType?: string;
	fileName?: string;
	providerFileId?: string;
}

export interface ChannelSenderBinding {
	channel: ChannelKind;
	externalUserId: string;
	externalConversationId: string;
	displayName?: string;
	username?: string;
	phoneNumber?: string;
	verifiedBy: "local-development" | "telegram-webhook" | "whatsapp-signature";
}

export interface InboundChannelMessage {
	contractVersion: typeof CHANNEL_CONTRACT_VERSION;
	channel: ChannelKind;
	externalMessageId: string;
	externalConversationId: string;
	deduplicationKey: string;
	sender: ChannelSenderBinding;
	text: string;
	attachments: ChannelAttachment[];
	replyToExternalMessageId?: string;
	receivedAt: string;
}

export interface OutboundChannelMessage {
	channel: ChannelKind;
	externalConversationId: string;
	text: string;
	replyToExternalMessageId?: string;
}

export interface ChannelDeliveryResult {
	channel: ChannelKind;
	externalConversationId: string;
	externalMessageId: string;
	deliveredAt: string;
}

export type ChannelMessageHandler = (message: InboundChannelMessage) => Promise<OutboundChannelMessage | undefined>;

export interface ChannelAdapter {
	readonly id: string;
	readonly kind: ChannelKind;
	start(handler: ChannelMessageHandler): Promise<void>;
	stop(): Promise<void>;
	send(message: OutboundChannelMessage, signal?: AbortSignal): Promise<ChannelDeliveryResult>;
}

export class ChannelValidationError extends Error {}

export function assertOutboundMessage(message: OutboundChannelMessage, expected: ChannelKind): void {
	if (message.channel !== expected) throw new ChannelValidationError(`Expected ${expected} outbound channel.`);
	if (!message.externalConversationId.trim()) throw new ChannelValidationError("externalConversationId is required.");
	if (!message.text.trim()) throw new ChannelValidationError("Outbound text is required.");
}
