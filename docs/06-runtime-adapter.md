# Pi-Tek Runtime Adapter

**Status:** Draft

## Purpose

The runtime contract allows Pi-Tek to use Pi initially and replace it later without changing conversations, policies, plugins, or application APIs.

## Ownership

Pi-Tek prepares normalized messages, context, available capability descriptors, limits, and correlation metadata. The runtime performs model interaction and returns runtime-neutral events and tool proposals.

## Contract

A runtime adapter supports:

- capability discovery;
- start, continue, steer, cancel, and observe;
- streaming normalized events;
- structured tool proposals;
- model and provider selection;
- token and cost usage;
- time, turn, and tool-call limits;
- portable error classification.

## Event Vocabulary

~~~text
run.started
turn.started
content.delta
tool.proposed
tool.result.accepted
turn.completed
run.completed
run.failed
run.cancelled
~~~

Provider-specific events remain adapter internals.

## Tool Boundary

The runtime never executes enterprise tools directly. A proposal is validated by Pi-Tek, evaluated by policy, executed through the plugin runtime, normalized, and then returned to the runtime.

## Pi Adapter

The first adapter may use Pi's agent core, model abstraction, streaming events, context transformation, tool preflight hooks, cancellation, and telemetry. Pi messages and tool types are translated at the adapter boundary and do not leak into Pi-Tek domain packages.

The Phase 1 implementation lives in `@pi-tek/runtime-pi`. Model resolution, provider streaming, and key resolution are injected by trusted composition code. Pi executes only adapter-local proxy tools: each proxy publishes a runtime-neutral proposal and waits for the policy-governed Pi-Tek tool result before Pi may continue.

## Portability Requirements

- Conversation state is stored in Pi-Tek format.
- Runtime transcripts are diagnostic artifacts, not canonical state.
- Tool names and schemas come from the Plugin SDK.
- Policy and approval remain outside the adapter.
- Model credentials are resolved by trusted infrastructure.
- Switching runtime does not migrate plugin code.

## Failure and Limits

Adapters map provider and runtime failures to portable codes such as unavailable, rate-limited, invalid-context, invalid-tool-proposal, timeout, cancelled, and exhausted-budget. All runs enforce bounded turns, duration, token use, and tool proposals.

## Conformance

Each adapter passes tests for event ordering, streaming, cancellation, tool round trips, invalid proposals, limit enforcement, state continuation, and secret redaction.
