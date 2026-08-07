# Pi-Tek System Overview

**Status:** Draft
**Depends on:** [Vision](00-vision.md)

## Purpose

Pi-Tek is an independent enterprise AI agent platform. It receives conversations, builds authorized context, plans work, executes plugin capabilities, and returns traceable results.

Pi is the first agent runtime. It is accessed through an adapter and is not Pi-Tek's product boundary, public API, policy authority, or plugin contract.

## Product Boundary

Pi-Tek owns:

- channel-neutral conversations and tasks;
- identity, session, context, and memory coordination;
- planning, policy, and approval;
- plugin discovery and execution;
- multimodal normalization;
- audit and observability;
- runtime-neutral contracts.

It integrates with model providers, channels, identity providers, systems of record, storage, queues, telemetry backends, and agent runtimes.

## Primary Actors

| Actor | Responsibility |
| --- | --- |
| End user | Requests information or action |
| Operator | Monitors sessions and service health |
| Approver | Authorizes policy-gated actions |
| Administrator | Configures identities, plugins, and policies |
| Plugin developer | Implements bounded business capabilities |
| External system | Supplies data or performs an authorized operation |

## Major Subsystems

~~~text
Channels → Gateway → Conversation → Context and Memory
                                      ↓
                                  Planning
                                      ↓
                              Policy and Approval
                                      ↓
                               Runtime Adapter
                                      ↓
                                Plugin Runtime
                                      ↓
                              External Systems
~~~

Audit and telemetry span the complete request path.

## Core Concepts

- **Conversation:** ordered interaction between participants.
- **Session:** channel and authentication context.
- **Task:** goal-oriented work spanning one or more messages.
- **Turn:** one input and its processing cycle.
- **Observation:** normalized information from input, media, or tools.
- **Plan:** proposed steps and required capabilities.
- **Policy decision:** allow, deny, or require approval.
- **Memory record:** retained information with provenance and access metadata.
- **Audit event:** evidence of a significant decision or action.

## Initial Deployment

The first release may be a modular monolith with API, worker, relational database, object storage, queue, secret manager, and telemetry adapter. Explicit subsystem contracts preserve a future path to separate services.

## First Vertical Slice

1. Receive a message through HTTP.
2. Restore its session and conversation.
3. Invoke Pi through the runtime adapter.
4. Let the runtime propose a read-only demonstration tool.
5. Enforce policy before execution.
6. Return the result and generate a natural response.
7. Retain task continuity and emit audit records.

## Independence

Pi-Tek may reuse selected Pi packages during bootstrap. Pi-Tek behavior must not be added to Pi internals. Upstream changes are reviewed and adopted selectively. See [ADR-0004](ADR/0004-independent-product.md).
