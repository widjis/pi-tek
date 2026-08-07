# ADR-0005: Centralized Project Integration

**Status:** Accepted
**Date:** 2026-08-07

## Context

Pi-Tek is intended to support multiple business applications and source repositories. Copying Pi-Tek Core into every project would duplicate conversation, runtime, policy, memory, audit, and upgrade responsibilities. It would also produce inconsistent permissions and divergent platform versions.

OpenAPI can describe how an application API is called, but it does not fully describe business intent, risk, authorization, model-visible data, or approval requirements.

## Decision

Pi-Tek runs as a centralized platform. External projects retain their business logic and systems of record and connect through versioned APIs, webhooks, queues, plugins, or repository connectors.

Projects register through a controlled lifecycle using a Pi-Tek project manifest, integration contracts, policy bindings, environment-specific secret references, sandbox verification, human review, and progressive activation.

OpenAPI operations are imported as disabled capability candidates. No discovered operation becomes available to a runtime until activation, actor authorization, task relevance, and output-policy checks pass.

Small shared SDK packages may be used for manifests, clients, webhook verification, and protocol types. External projects do not import Pi-Tek Core, Conversation Engine, Memory Engine, Policy Engine, or runtime implementation.

## Consequences

- Pi-Tek platform behavior and upgrades remain centralized.
- External projects preserve business ownership and independent authorization.
- Integration requires a registry, manifest schema, capability lifecycle, contract testing, and drift detection.
- OpenAPI-based onboarding can automate discovery without automating authorization.
- Platform availability and scaling become shared infrastructure concerns.
- Project environments and credentials require strict isolation.
- Coding-agent repository access remains separate from business API access.

## Alternatives Considered

### Embed Pi-Tek source in every project

Rejected because it duplicates infrastructure, spreads secrets and policy, and creates incompatible platform versions.

### Give the model unrestricted OpenAPI access

Rejected because API shape does not establish business authority, risk, data exposure, or safe workflow semantics.

### Require every integration to be hand-coded into Pi-Tek Core

Rejected because it couples platform releases to domain systems and prevents an independent plugin ecosystem.
