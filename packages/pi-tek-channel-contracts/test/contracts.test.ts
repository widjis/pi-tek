import assert from "node:assert/strict";
import test from "node:test";
import { assertOutboundMessage, ChannelValidationError } from "../src/index.ts";

test("accepts a valid outbound message for its adapter", () => {
	assert.doesNotThrow(() =>
		assertOutboundMessage({ channel: "telegram", externalConversationId: "42", text: "hello" }, "telegram"),
	);
});

test("rejects cross-channel and empty outbound delivery", () => {
	assert.throws(
		() => assertOutboundMessage({ channel: "whatsapp", externalConversationId: "42", text: "hello" }, "telegram"),
		ChannelValidationError,
	);
	assert.throws(
		() => assertOutboundMessage({ channel: "telegram", externalConversationId: "", text: "hello" }, "telegram"),
		ChannelValidationError,
	);
});
