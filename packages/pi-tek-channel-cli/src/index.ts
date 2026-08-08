import { randomUUID } from "node:crypto";
import { createInterface, type Interface } from "node:readline";
import type { Readable, Writable } from "node:stream";
import {
	assertOutboundMessage,
	type ChannelAdapter,
	type ChannelDeliveryResult,
	type ChannelMessageHandler,
	type InboundChannelMessage,
	type OutboundChannelMessage,
} from "@pi-tek/channel-contracts";

export interface CliChannelOptions {
	input: Readable;
	output: Writable;
	externalUserId?: string;
	externalConversationId?: string;
	prompt?: string;
}

export class CliChannelAdapter implements ChannelAdapter {
	readonly id = "cli";
	readonly kind = "cli" as const;
	readonly #options: CliChannelOptions;
	#readline?: Interface;
	#handler?: ChannelMessageHandler;
	#running = false;

	constructor(options: CliChannelOptions) {
		this.#options = options;
	}

	async start(handler: ChannelMessageHandler): Promise<void> {
		if (this.#running) throw new Error("CLI channel is already running.");
		this.#running = true;
		this.#handler = handler;
		this.#readline = createInterface({ input: this.#options.input, output: this.#options.output, terminal: false });
		this.#options.output.write("Pi-Tek Development Chat (/exit to quit)\n");
		this.#options.output.write(this.#options.prompt ?? "You > ");
		this.#readline.on("line", (line) => void this.receive(line));
	}

	async stop(): Promise<void> {
		this.#running = false;
		this.#readline?.close();
		this.#readline = undefined;
		this.#handler = undefined;
	}

	async receive(line: string): Promise<void> {
		if (!this.#handler) throw new Error("CLI channel is not running.");
		if (line.trim() === "/exit") return this.stop();
		if (!line.trim()) return;
		const messageId = randomUUID();
		const inbound: InboundChannelMessage = {
			contractVersion: 1,
			channel: "cli",
			externalMessageId: messageId,
			externalConversationId: this.#options.externalConversationId ?? "cli-development",
			deduplicationKey: `cli:${messageId}`,
			sender: {
				channel: "cli",
				externalUserId: this.#options.externalUserId ?? "local-developer",
				externalConversationId: this.#options.externalConversationId ?? "cli-development",
				verifiedBy: "local-development",
			},
			text: line.trim(),
			attachments: [],
			receivedAt: new Date().toISOString(),
		};
		const response = await this.#handler(inbound);
		if (response) await this.send(response);
		if (this.#running) this.#options.output.write(this.#options.prompt ?? "You > ");
	}

	async send(message: OutboundChannelMessage): Promise<ChannelDeliveryResult> {
		assertOutboundMessage(message, "cli");
		const externalMessageId = randomUUID();
		this.#options.output.write(`Pi-Tek > ${message.text}\n`);
		return {
			channel: "cli",
			externalConversationId: message.externalConversationId,
			externalMessageId,
			deliveredAt: new Date().toISOString(),
		};
	}
}
