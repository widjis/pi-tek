import { createServer as createNodeServer, type IncomingMessage, type Server, type ServerResponse } from "node:http";
import type { ChannelMessageHandler, ChannelSenderBinding, OutboundChannelMessage } from "@pi-tek/channel-contracts";
import { ConversationInputError, type ConversationService } from "@pi-tek/core";
import type { ToolActor } from "@pi-tek/plugin-sdk";

export type ActorResolver = (request: IncomingMessage) => Promise<ToolActor | undefined> | ToolActor | undefined;
export type ChannelActorResolver = (
	sender: ChannelSenderBinding,
) => Promise<ToolActor | undefined> | ToolActor | undefined;

export function createConversationChannelHandler(
	service: ConversationService,
	resolveActor: ChannelActorResolver,
): ChannelMessageHandler {
	const conversations = new Map<string, string>();
	return async (message): Promise<OutboundChannelMessage | undefined> => {
		const actor = await resolveActor(message.sender);
		if (!actor) return undefined;
		const bindingKey = `${message.channel}:${message.externalConversationId}`;
		const result = await service.handle({
			...(conversations.has(bindingKey) ? { conversationId: conversations.get(bindingKey) } : {}),
			message: message.text,
			actor,
		});
		conversations.set(bindingKey, result.conversationId);
		return {
			channel: message.channel,
			externalConversationId: message.externalConversationId,
			text: result.text,
			replyToExternalMessageId: message.externalMessageId,
		};
	};
}

export function createPiTekServer(service: ConversationService, resolveActor: ActorResolver): Server {
	return createNodeServer(async (request, response) => {
		try {
			if (request.method === "GET" && request.url === "/health") return json(response, 200, { status: "ok" });
			if (request.method !== "POST" || request.url !== "/v1/conversations/messages")
				return json(response, 404, { error: { code: "not_found", message: "Route not found." } });
			const actor = await resolveActor(request);
			if (!actor)
				return json(response, 401, {
					error: { code: "unauthenticated", message: "Authenticated actor is required." },
				});
			const body = await readJson(request);
			if (!isMessageRequest(body))
				return json(response, 400, {
					error: { code: "invalid_request", message: "Expected message and optional conversationId strings." },
				});
			const controller = new AbortController();
			request.once("aborted", () => controller.abort());
			const result = await service.handle({ ...body, actor, signal: controller.signal });
			return json(response, 200, result);
		} catch (error) {
			if (error instanceof ConversationInputError || error instanceof SyntaxError)
				return json(response, 400, { error: { code: "invalid_request", message: error.message } });
			return json(response, 500, {
				error: { code: "internal_error", message: "The request could not be completed." },
			});
		}
	});
}

function isMessageRequest(value: unknown): value is { conversationId?: string; message: string } {
	if (typeof value !== "object" || value === null || Array.isArray(value)) return false;
	const record = value as Record<string, unknown>;
	return (
		typeof record.message === "string" &&
		(record.conversationId === undefined || typeof record.conversationId === "string") &&
		Object.keys(record).every((key) => key === "message" || key === "conversationId")
	);
}

async function readJson(request: IncomingMessage): Promise<unknown> {
	const chunks: Buffer[] = [];
	let size = 0;
	for await (const chunk of request) {
		const buffer = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
		size += buffer.length;
		if (size > 64 * 1024) throw new ConversationInputError("Request body exceeds 64 KiB.");
		chunks.push(buffer);
	}
	return JSON.parse(Buffer.concat(chunks).toString("utf8"));
}

function json(response: ServerResponse, status: number, body: unknown): void {
	response.writeHead(status, { "content-type": "application/json; charset=utf-8" });
	response.end(JSON.stringify(body));
}
