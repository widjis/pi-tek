# Pi-Tek Channel Adapters

**Status:** Active
**Contract version:** 1

## Purpose

Channel adapters connect user-facing communication systems to the channel-neutral Conversation Core. They are installable packages with a dedicated contract and are not model-callable business plugins.

## Package Boundary

| Package | Responsibility |
| --- | --- |
| `@pi-tek/channel-contracts` | Versioned inbound, outbound, attachment, sender-binding, delivery, and lifecycle contracts |
| `@pi-tek/channel-cli` | Local interactive development channel |
| `@pi-tek/channel-telegram` | Telegram update normalization, webhook-secret verification, deduplication, and Bot API delivery |
| `@pi-tek/channel-whatsapp` | WhatsApp Cloud API normalization, HMAC verification, challenge verification, deduplication, and delivery |

`@pi-tek/api` provides the temporary process-local bridge from normalized channel messages to Conversation Core. Durable channel-to-conversation and channel-to-actor bindings remain Phase 2 work.

## Trust Boundary

An adapter verifies transport authenticity before its normalized message reaches the handler. A normalized sender binding proves only which external identity supplied the message. It does not create a Pi-Tek actor or grant roles.

Trusted composition code resolves the sender binding to an authenticated Pi-Tek actor. Unknown bindings fail closed before runtime invocation.

## Inbound Flow

~~~text
Provider webhook or CLI input
→ transport verification
→ provider payload validation
→ deduplication
→ InboundChannelMessage v1
→ actor and tenant binding
→ Conversation Core
~~~

Attachments initially retain provider file identifiers and safe metadata. Download, malware scanning, object storage, content normalization, and model visibility are separate governed stages.

## Outbound Flow

~~~text
Conversation response
→ OutboundChannelMessage
→ channel-specific validation
→ provider delivery API
→ ChannelDeliveryResult
~~~

Access tokens, bot tokens, app secrets, and verify tokens are injected at runtime. They never belong in manifests, prompts, logs, audit payloads, or source control.

## Current Limitations

- Deduplication is process-local and resets on restart.
- Channel-to-conversation mapping is process-local.
- Production identity, tenant, and role binding is not implemented.
- Telegram webhook HTTP routing and WhatsApp webhook HTTP routing must be composed by the host application.
- Media download and outbound media delivery are not implemented.
- Rate limiting, retry queues, delivery receipts, and operational health are not durable.

These limitations make the packages suitable for development and adapter conformance testing, not production rollout.

## Verification Requirements

Every channel adapter tests:

- valid normalization;
- malformed payload rejection;
- authentication or signature failure;
- duplicate delivery suppression;
- outbound request shape;
- provider delivery failure;
- cancellation where the provider API supports it;
- absence of secret values from returned errors.
