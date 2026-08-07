# ADR-0004: Pi-Tek as an Independent Product

**Status:** Accepted
**Date:** 2026-08-07

## Context

The repository began from the Pi codebase and retains an upstream remote. Pi-Tek's vision includes conversation, memory, policy, plugins, multimodal processing, enterprise channels, and domain agents beyond Pi's scope.

Continuously merging all upstream changes would allow Pi's internal architecture and priorities to dictate Pi-Tek's product design.

## Decision

Pi-Tek is an independent product. Pi is a bootstrap dependency and the first runtime adapter, not the permanent upstream product architecture.

The repository may selectively adopt upstream Pi fixes or features after review. Pi-Tek-specific capabilities are implemented in owned packages behind explicit contracts and are not added to Pi internals.

The upstream remote is retained as a source of reviewed changes, not as a branch that Pi-Tek must merge continuously.

## Consequences

- Pi-Tek controls its roadmap, naming, architecture, and release process.
- Upstream changes are cherry-picked, ported, or ignored deliberately.
- Existing Pi-derived code needs an ownership and extraction audit.
- Divergence is expected and is not treated as a defect.
- License notices and attribution for inherited code must be preserved.
- Pi-derived packages may later be replaced, archived, or moved behind adapters.

## Upstream Adoption Process

1. Fetch upstream without changing the Pi-Tek worktree.
2. Review the exact change and its dependencies.
3. Classify it as security, correctness, provider compatibility, feature, or maintenance.
4. Adopt by cherry-pick or manual port only when it supports Pi-Tek.
5. Run Pi-Tek checks and adapter conformance tests.
6. Record material architectural effects in an ADR.

## Alternatives Considered

### Remain a continuously synchronized fork

Rejected because merge compatibility would compete with Pi-Tek's independent architecture.

### Remove all Pi code immediately

Rejected because it discards a useful bootstrap foundation before replacement components exist.
