# Pi-Tek Documentation

This directory is the authoritative starting point for Pi-Tek product and architecture documentation.

## Foundation

1. [Vision and Project Blueprint](00-vision.md)
2. [System Overview](01-system-overview.md)
3. [Architecture](02-architecture.md)

## Subsystem Specifications

4. [Plugin SDK](03-plugin-sdk.md)
5. [Conversation Engine](04-conversation-engine.md)
6. [Memory Engine](05-memory-engine.md)
7. [Runtime Adapter](06-runtime-adapter.md)
8. [Policy Engine](07-policy-engine.md)
9. [Multimodal Engine](08-multimodal-engine.md)
10. [Agent Lifecycle](09-agent-lifecycle.md)

## Delivery

11. [Implementation Roadmap](10-implementation-roadmap.md)
12. [Coding Standards](11-coding-standards.md)
13. [Project Integration](12-project-integration.md)
14. [Inherited Code Audit](13-inherited-code-audit.md)
15. [Upstream Adoption and Attribution](14-upstream-adoption.md)
16. [Channel Adapters](15-channel-adapters.md)
17. [Identity, Approval, and Execution Foundations](16-identity-approval-execution.md)

## Architecture Decision Records

- [ADR-0001: Runtime Abstraction](ADR/0001-runtime-abstraction.md)
- [ADR-0002: Runtime-Independent Plugin System](ADR/0002-plugin-system.md)
- [ADR-0003: Conversation-First Interaction](ADR/0003-conversation-first.md)
- [ADR-0004: Pi-Tek as an Independent Product](ADR/0004-independent-product.md)
- [ADR-0005: Centralized Project Integration](ADR/0005-centralized-project-integration.md)
- [ADR-0006: Package Naming and Contract Ownership](ADR/0006-package-naming-and-contract-ownership.md)
- [ADR-0007: Phase 1 HTTP and State Strategy](ADR/0007-phase-one-http-and-state.md)
- [ADR-0008: Channel Extension Boundary](ADR/0008-channel-extension-boundary.md)

## API Contract

- [Pi-Tek OpenAPI](openapi.yaml)

## Document Rules

- Documentation is written in English.
- Major architectural changes require an ADR.
- Specifications describe platform-owned behavior, not temporary implementation details.
- Runtime, provider, channel, and infrastructure adapters remain replaceable.
- Code and documentation changes that alter the same contract are reviewed together.
