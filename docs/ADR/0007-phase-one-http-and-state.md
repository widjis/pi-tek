# ADR-0007: Phase 1 HTTP and State Strategy

**Status:** Accepted
**Date:** 2026-08-08

## Context

Phase 1 must prove a single conversational tool round trip without committing Pi-Tek to production infrastructure prematurely.

The repository does not currently include a stable Pi-Tek HTTP framework. The inherited Pi server is an experimental remote-session server and does not implement Pi-Tek conversations, projects, policy, or plugins.

Durable persistence is a Phase 2 concern. Reusing the inherited SQLite session backend would couple Pi-Tek state to Pi session semantics.

## Decision

The Phase 1 API uses the Node.js built-in HTTP server behind a small Pi-Tek transport interface. No external HTTP framework is added for the vertical slice.

Phase 1 conversation and task state is held in an explicit in-memory repository implementing a Pi-Tek-owned state port.

The following constraints apply:

- the HTTP layer performs only transport parsing, validation, delivery, and health;
- application behavior remains in Pi-Tek Core;
- in-memory state is process-local, non-durable, and clearly identified as development-only;
- tests can create isolated repositories without global state;
- no persistence behavior or migration guarantee is inferred from the in-memory adapter;
- Phase 2 may replace the HTTP or state adapter without changing Core contracts.

## Consequences

- The first vertical slice adds no external runtime dependency.
- Startup and contract tests remain fast and deterministic.
- Process restart loses Phase 1 conversation state by design.
- Horizontal scaling and production deployment are not supported in Phase 1.
- The API and state ports must be designed before their adapters.
- Framework and database selection remain evidence-based Phase 2 decisions.

## Alternatives Considered

### Extend the inherited Pi server

Rejected because its public model is remote Pi sessions over an experimental CBOR protocol.

### Add Fastify immediately

Deferred because Phase 1 needs only a narrow endpoint and health check. Fastify remains a candidate when routing, plugins, validation integration, and operational requirements justify it.

### Reuse the inherited SQLite session backend

Rejected because its schema owns Pi branches, entries, and session statistics rather than Pi-Tek conversations, tasks, projects, approvals, and tenants.

### Select PostgreSQL immediately

Deferred to Phase 2 because the vertical slice should first validate Pi-Tek-owned persistence boundaries.

