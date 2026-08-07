# ADR-0006: Package Naming and Contract Ownership

**Status:** Accepted
**Date:** 2026-08-07

## Context

Pi-Tek needs owned TypeScript contracts before implementing its first vertical slice. The repository still contains published Pi packages under the Earendil Works scope. Pi-Tek does not yet have a confirmed public npm publishing scope.

Using inherited package names for Pi-Tek contracts would confuse ownership. Assuming immediate public availability of an npm scope would create an unnecessary external dependency.

## Decision

New Pi-Tek packages use the @pi-tek scope and descriptive package names:

- @pi-tek/runtime-contracts;
- @pi-tek/plugin-sdk;
- @pi-tek/project-contracts;
- future packages following the same ownership vocabulary.

All new Pi-Tek packages remain private during the foundation phase. The scope is an internal workspace namespace, not a claim that public npm publishing is configured.

Contract packages are dependency-light and implementation-free:

- runtime-contracts owns the portable runtime boundary;
- plugin-sdk owns plugin, tool, execution-context, and result contracts;
- project-contracts owns project manifest versions and deterministic structural validation.

Pi, providers, channels, policy implementation, databases, and transport code cannot appear in these packages.

## Consequences

- Ownership is visible from imports and package names.
- Contract packages can be tested without model providers or network access.
- A later npm organization decision may require publishing configuration but not domain redesign.
- Contract packages must avoid becoming general utility collections.
- Cross-package concepts require deliberate ownership rather than circular dependencies.

## Alternatives Considered

### Continue using the Earendil Works scope

Rejected because those names identify inherited Pi packages and upstream ownership.

### Use unscoped package names

Rejected because they are more collision-prone and provide weaker ownership signals.

### Put all contracts in Pi-Tek Core

Rejected because plugins and runtime adapters must depend on portable contracts without importing application orchestration.
