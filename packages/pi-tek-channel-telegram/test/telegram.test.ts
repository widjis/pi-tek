import assert from "node:assert/strict";
import test from "node:test";
import { parseTelegramUpdate, TelegramChannelAdapter } from "../src/index.ts";

const update = {
	update_id: 99,
	message: {
		message_id: 7,
		date: 1_786_147_200,
		text: "hello",
		chat: { id: 42 },
		from: { id: 5, first_name: "Ada", username: "ada" },
	},
};

test("normalizes and deduplicates a verified Telegram update", async () => {
	const requests: string[] = [];
	const adapter = new TelegramChannelAdapter({
		botToken: "token",
		webhookSecret: "secret",
		fetch: async (_url, init) => {
			requests.push(String(init?.body));
			return new Response(JSON.stringify({ ok: true, result: { message_id: 8 } }), { status: 200 });
		},
	});
	assert.equal(adapter.verifyWebhookSecret("secret"), true);
	await adapter.start(async (message) => ({
		channel: "telegram",
		externalConversationId: message.externalConversationId,
		replyToExternalMessageId: message.externalMessageId,
		text: "world",
	}));
	const first = await adapter.handleWebhookUpdate(update, "secret");
	const duplicate = await adapter.handleWebhookUpdate(update, "secret");
	assert.equal(first?.sender.externalUserId, "5");
	assert.equal(duplicate, undefined);
	assert.equal(requests.length, 1);
});

test("rejects a Telegram update before handling when the webhook secret is invalid", async () => {
	const adapter = new TelegramChannelAdapter({ botToken: "token", webhookSecret: "secret" });
	let handled = false;
	await adapter.start(async () => {
		handled = true;
		return undefined;
	});
	await assert.rejects(() => adapter.handleWebhookUpdate(update, "wrong"), /authentication failed/);
	assert.equal(handled, false);
});

test("rejects unsupported Telegram update shapes", () => {
	assert.equal(parseTelegramUpdate({ update_id: 1 }), undefined);
});

test("surfaces Telegram provider delivery failure", async () => {
	const adapter = new TelegramChannelAdapter({
		botToken: "token",
		webhookSecret: "secret",
		fetch: async () => new Response("unavailable", { status: 503 }),
	});
	await assert.rejects(
		() => adapter.send({ channel: "telegram", externalConversationId: "42", text: "hello" }),
		/HTTP 503/,
	);
});
