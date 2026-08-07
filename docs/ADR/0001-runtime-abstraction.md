# ADR-0001: Runtime Abstraction

**Status:** Accepted
**Date:** 2026-08-07

## Context

Pi-Tek needs an agent loop, model integration, tool proposals, streaming, cancellation, and state handling. Pi already provides useful implementations, but Pi-Tek's long-term product contracts must not be constrained by one runtime.

## Decision

Pi-Tek defines a runtime-neutral contract and integrates Pi through a dedicated adapter. Conversation state, policy, plugins, and canonical application events use Pi-Tek types.

No Pi type may appear in a Pi-Tek plugin contract or public application API.

## Consequences

- Pi enables a faster first vertical slice.
- Runtime-specific translation and conformance tests are required.
- Pi-Tek can add or replace runtimes without rewriting plugins.
- Not every runtime feature must be exposed; only portable platform needs enter the contract.

## Alternatives Considered

### Depend directly on Pi everywhere

Rejected because it makes Pi-Tek an extension of Pi and spreads migration cost across the platform.

### Build a native runtime immediately

Deferred because it increases initial scope before Pi-Tek has validated its core workflows.
