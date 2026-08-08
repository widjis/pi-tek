import assert from "node:assert/strict";
import { PassThrough } from "node:stream";
import test from "node:test";
import { CliChannelAdapter } from "../src/index.ts";

test("normalizes CLI input and renders the handler response", async () => {
	const input = new PassThrough();
	const output = new PassThrough();
	let rendered = "";
	output.on("data", (chunk) => {
		rendered += chunk.toString();
	});
	const adapter = new CliChannelAdapter({ input, output });
	await adapter.start(async (message) => ({
		channel: "cli",
		externalConversationId: message.externalConversationId,
		text: `echo:${message.text}`,
	}));
	await adapter.receive("hello");
	assert.match(rendered, /Pi-Tek > echo:hello/);
	await adapter.stop();
});
