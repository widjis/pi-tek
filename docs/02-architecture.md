# Pi-Tek Architecture

**Status:** Draft

## Style

Pi-Tek begins as a TypeScript modular monolith using ports and adapters. Domain and application packages must not depend on concrete channels, databases, model providers, or agent runtimes.

~~~text
Interfaces: HTTP, WebSocket, CLI, channel adapters
                         ↓
Application: conversation, tasks, approvals
                         ↓
Domain: identity, plans, policies, plugin contracts
                         ↓
Ports: runtime, persistence, queue, object store, telemetry
                         ↓
Adapters: Pi, database, queue, storage, channels
~~~

## Target Topology

~~~text
apps/
├── api
├── worker
└── web

packages/
├── pi-tek-core
├── conversation
├── context
├── memory
├── planning
├── policy
├── identity
├── approval
├── execution
├── plugin-sdk
├── project-contracts
├── plugin-runtime
├── runtime-contracts
├── runtime-pi
├── channel-contracts
├── channel-cli
├── channel-telegram
├── channel-whatsapp
├── multimodal
├── protocol
└── telemetry

plugins/
└── example-readonly
~~~

This is a target, not authorization to rename existing packages immediately.

## Request Path

1. Validate transport input and resolve channel identity.
2. Resolve actor and authentication status.
3. Load conversation and task state.
4. Select authorized context and memory.
5. Invoke planning and the configured runtime adapter.
6. Pass proposed tool calls through policy.
7. Execute allowed calls through the plugin runtime.
8. Validate, redact, audit, and return results.
9. Persist final output and deliver it to the channel.

## Trust Boundaries

| Boundary | Rule |
| --- | --- |
| Channel to gateway | Treat content and metadata as untrusted |
| Model to tool | Treat intent and arguments as proposals |
| Policy to executor | Only a verified decision authorizes execution |
| Plugin to external system | Use scoped credentials and server actor context |
| External result to model | Validate and redact before exposure |
| Memory to context | Re-evaluate access on retrieval |

## Execution Rules

- Bounded reads may execute inline.
- Slow or retryable work runs in workers.
- Writes require idempotency keys.
- Every call has timeout and cancellation.
- Concurrency requires an explicit parallel-safe declaration.
- Critical actions execute sequentially.

## Security Invariants

- The model never grants permission.
- Plugin installation does not grant execution rights.
- Actor identity never comes from model arguments.
- Missing policy decisions fail closed.
- Secrets do not enter prompts unless data policy explicitly permits it.
- Search indexes are derived data, never authorization truth.

## Evolution

Extract a component into a service only for demonstrated scaling, isolation, availability, or ownership needs.
