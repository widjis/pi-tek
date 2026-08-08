import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import test from "node:test";
import { WhatsAppChannelAdapter } from "../src/index.ts";

const webhook = {
	object: "whatsapp_business_account",
	entry: [
		{
			changes: [
				{
					field: "messages",
					value: {
						contacts: [{ profile: { name: "Ada" } }],
						messages: [
							{ id: "wamid.1", from: "62811", timestamp: "1786147200", type: "text", text: { body: "hello" } },
						],
					},
				},
			],
		},
	],
};

test("verifies, normalizes, deduplicates, and replies to WhatsApp messages", async () => {
	let deliveries = 0;
	const adapter = new WhatsAppChannelAdapter({
		accessToken: "access",
		appSecret: "app-secret",
		verifyToken: "verify",
		phoneNumberId: "phone",
		graphApiVersion: "v-test",
		fetch: async () => {
			deliveries++;
			return new Response(JSON.stringify({ messages: [{ id: "wamid.reply" }] }), { status: 200 });
		},
	});
	const raw = Buffer.from(JSON.stringify(webhook));
	const signature = `sha256=${createHmac("sha256", "app-secret").update(raw).digest("hex")}`;
	assert.equal(adapter.verifyWebhookSignature(raw, signature), true);
	assert.equal(adapter.verifyChallenge("subscribe", "verify", "challenge"), "challenge");
	await adapter.start(async (message) => ({
		channel: "whatsapp",
		externalConversationId: message.externalConversationId,
		text: "world",
	}));
	const first = await adapter.handleWebhook(raw, signature);
	const duplicate = await adapter.handleWebhook(raw, signature);
	assert.equal(first[0]?.sender.phoneNumber, "62811");
	assert.equal(duplicate.length, 0);
	assert.equal(deliveries, 1);
});

test("rejects a WhatsApp payload before handling when its signature is invalid", async () => {
	const adapter = new WhatsAppChannelAdapter({
		accessToken: "access",
		appSecret: "secret",
		verifyToken: "verify",
		phoneNumberId: "phone",
		graphApiVersion: "v-test",
	});
	let handled = false;
	await adapter.start(async () => {
		handled = true;
		return undefined;
	});
	await assert.rejects(
		() => adapter.handleWebhook(Buffer.from(JSON.stringify(webhook)), "sha256=00"),
		/authentication failed/,
	);
	assert.equal(handled, false);
});

test("rejects an invalid WhatsApp webhook signature", () => {
	const adapter = new WhatsAppChannelAdapter({
		accessToken: "access",
		appSecret: "secret",
		verifyToken: "verify",
		phoneNumberId: "phone",
		graphApiVersion: "v-test",
	});
	assert.equal(adapter.verifyWebhookSignature(Buffer.from("payload"), "sha256=00"), false);
});

test("surfaces WhatsApp provider delivery failure", async () => {
	const adapter = new WhatsAppChannelAdapter({
		accessToken: "access",
		appSecret: "secret",
		verifyToken: "verify",
		phoneNumberId: "phone",
		graphApiVersion: "v-test",
		fetch: async () => new Response("unavailable", { status: 429 }),
	});
	await assert.rejects(
		() => adapter.send({ channel: "whatsapp", externalConversationId: "62811", text: "hello" }),
		/HTTP 429/,
	);
});
