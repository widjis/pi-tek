# Pi-Tek Identity, Approval, and Execution Foundations

**Status:** Active development

## Purpose

This document records the Phase 2 domain boundaries introduced before durable infrastructure is selected. Repository ports are authoritative; current in-memory repositories exist only for conformance and development tests.

## Identity

`@pi-tek/identity` owns tenants, actors, and exact channel bindings.

A channel binding includes channel, external user, external conversation, tenant, actor, status, and verification timestamp. Resolution succeeds only when the binding, actor, and tenant are all active and tenant ownership agrees. Channel payloads cannot provide roles or Pi-Tek actor identity.

## Approval

`@pi-tek/approval` binds approval to a canonical SHA-256 digest containing:

- tenant and actor;
- project and environment;
- capability and version;
- normalized arguments;
- target resource when present.

Approvals have explicit pending, approved, rejected, and exhausted states, an expiry, approver identity, and a bounded execution count. Parameter mutation, cross-tenant reuse, expiry, rejection, and replay fail closed.

The current service does not yet implement approver authorization or signed worker decision references. Those require the Phase 2 policy-administration and worker trust model.

## Idempotent Execution

`@pi-tek/execution` scopes an idempotency key by tenant, project, environment, and capability. The request digest is canonical and prevents reuse of a key with different parameters.

An exact completed replay returns its recorded structured result. An active identical request reports in-progress. A mutated request reports conflict. Failed records are retained for an explicit retry policy rather than silently retried.

## Durability Boundary

The repository interfaces will receive durable adapters after database and queue decisions are accepted. In-memory implementations do not satisfy restart recovery, distributed locking, transactional approval consumption, or multi-worker idempotency.

Production completion requires:

- transactional compare-and-set semantics;
- durable unique constraints;
- signed or otherwise authenticated worker decisions;
- auditable identity and approval administration;
- encrypted storage and retention;
- migrations, backup, restoration, and recovery tests.
