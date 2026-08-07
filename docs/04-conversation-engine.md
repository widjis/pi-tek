# Pi-Tek Conversation Engine

**Status:** Draft

## Responsibility

The Conversation Engine owns channel-neutral interaction state. It does not authorize tools, implement business capabilities, or use provider-specific messages as its canonical model.

## Domain Model

~~~text
Conversation
├── participants and channel bindings
├── messages
├── active tasks
└── locale and response preferences

Task
├── goal, status, and working state
├── plans
└── outcome

Turn
├── input and observations
├── runtime runs and tool calls
└── output messages
~~~

## Task State

~~~text
NEW → UNDERSTANDING → WAITING_FOR_USER → PLANNING
→ WAITING_FOR_APPROVAL → EXECUTING → COMPLETED
                         └──────────→ FAILED
Any nonterminal state → CANCELLED
~~~

Transitions are application decisions, not free-form model output.

## Message Envelope

Inbound messages include stable identifiers, channel binding, trusted sender binding, timestamp, normalized content, attachment references, thread relationship, locale hints, deduplication key, and provenance.

## Processing

1. Deduplicate and validate input.
2. Resolve participant, session, and conversation.
3. Persist normalized user content.
4. Select or create an active task.
5. Request authorized context.
6. Coordinate planning, runtime, policy, and tools.
7. Persist events and finalized output.
8. Deliver through the channel adapter.

## Behavioral Rules

- Ask focused clarification only when missing information matters.
- Preserve per-conversation ordering.
- Duplicate webhooks cannot duplicate actions.
- Streaming fragments are not authoritative history.
- Cancellation propagates to runtime and tool signals.
- Channel limitations affect presentation, not policy or task semantics.

## Compaction

A compacted snapshot preserves goal, verified facts, unresolved questions, decisions, approvals, completed actions, constraints, failures, and next action. It references the message range it summarizes.

## Acceptance Criteria

- Follow-up messages reuse known task facts.
- A blocked action cannot appear executed.
- History renders independently of provider.
- A channel change does not alter authorization.
- Duplicate delivery is idempotent.
