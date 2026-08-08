# Pi-Tek Implementation Roadmap

**Status:** Active
**Current phase:** Phase 2 — Platform Foundations
**Last reviewed:** 2026-08-08

## Purpose

This roadmap converts the Pi-Tek vision and architecture into bounded implementation phases. It is the execution index for non-trivial product work, not a substitute for subsystem specifications.

Each phase defines its objective, source documents, dependencies, checklist, expected output, challenge and verification requirements, evidence, and exit criteria.

## Status Vocabulary

| Status | Meaning |
| --- | --- |
| Not started | No implementation work is authorized by this phase yet |
| In progress | At least one checklist item is active |
| Blocked | A recorded dependency or decision prevents progress |
| Complete | Every checklist item and exit criterion has evidence |

Individual checklist items use:

- [ ] not started;
- [~] in progress;
- [x] complete;
- [!] blocked, with a linked explanation.

## Roadmap Rules

1. Work from the earliest incomplete dependency.
2. Read all phase source documents before implementation.
3. Complete only the checklist items in the agreed task scope.
4. Record verification evidence beneath the relevant checklist item or in the phase evidence section.
5. Do not mark a phase complete while a required challenge fails.
6. Update specifications and contracts in the same work item as behavior.
7. Create an ADR when implementation requires changing an accepted architectural decision.
8. Security, correctness, and maintenance work may occur outside a product phase, but must not silently expand phase scope.

## Phase Summary

| Phase | Name | Status | Depends on |
| --- | --- | --- | --- |
| 0 | Independence Baseline | Complete | None |
| 1 | Core Vertical Slice | Complete | Phase 0 |
| 2 | Platform Foundations | In progress | Phase 1 |
| 3 | ICT Helpdesk Pilot | Not started | Phase 2 |
| 4 | Multimodal and Knowledge | Not started | Phase 2 |
| 5 | Coding Agent | Not started | Phases 1 and 2 |
| 6 | Enterprise Ecosystem | Not started | Validated domain pilots |

---

## Phase 0 — Independence Baseline

**Status:** Complete

### Objective

Create a coherent Pi-Tek product boundary so new Pi-Tek code can be added without embedding product behavior in inherited Pi internals.

### Source Documents

- [Vision](00-vision.md)
- [System Overview](01-system-overview.md)
- [Architecture](02-architecture.md)
- [Runtime Adapter](06-runtime-adapter.md)
- [Project Integration](12-project-integration.md)
- [Inherited Code Audit](13-inherited-code-audit.md)
- [Upstream Adoption and Attribution](14-upstream-adoption.md)
- [Coding Standards](11-coding-standards.md)
- [ADR-0001: Runtime Abstraction](ADR/0001-runtime-abstraction.md)
- [ADR-0004: Independent Product](ADR/0004-independent-product.md)
- [ADR-0005: Centralized Project Integration](ADR/0005-centralized-project-integration.md)
- [ADR-0006: Package Naming and Contract Ownership](ADR/0006-package-naming-and-contract-ownership.md)
- [ADR-0007: Phase 1 HTTP and State Strategy](ADR/0007-phase-one-http-and-state.md)

### Dependencies and Open Questions

- Production persistence, queue, and deployment technologies remain Phase 2 decisions.
- Public npm publishing for the internal @pi-tek scope is not configured.
- Removal timing for inherited Pi packages remains dependency-driven.

### Checklist

- [x] Approve the Pi-Tek vision and guiding principles.
- [x] Establish Pi-Tek as an independent product.
- [x] Define Pi as the first replaceable runtime adapter.
- [x] Define the target high-level architecture.
- [x] Define documentation and agent working rules.
- [x] Audit every inherited Pi package and classify it as reuse, wrap, replace, or retire.
- [x] Define package ownership and dependency boundaries for Phase 1.
- [x] Define the minimum runtime-neutral TypeScript contracts.
- [x] Define the minimum project manifest and capability-registration contracts.
- [x] Define upstream adoption, attribution, and license-preservation checks.
- [x] Replace remaining upstream product identity in active development entry points and configuration where safe.
- [x] Record unresolved implementation decisions required by Phase 1.

### Expected Output

- Approved foundational documentation and ADRs.
- An inherited-code ownership matrix.
- A Phase 1 package and dependency map.
- Runtime-neutral contract boundaries.
- A reviewed upstream-adoption procedure.

### Challenge and Verification

- Confirm a proposed Pi-Tek plugin can be described without importing a Pi type.
- Confirm policy, conversation, and plugin packages do not need Pi internals.
- Trace a sample message from HTTP input to a proposed tool and back using only Pi-Tek boundaries.
- Verify existing inherited build and test workflows remain identifiable and usable during migration.
- Review license and attribution preservation for reused code.

### Evidence

- 2026-08-07: Vision, architecture specifications, documentation index, and ADR-0001 through ADR-0005 created.
- 2026-08-07: README and AGENTS entry points rewritten for Pi-Tek; local documentation links validated.
- 2026-08-07: Centralized project registration, OpenAPI discovery, progressive activation, and contract synchronization specified.
- 2026-08-07: Inherited Pi packages audited and Phase 1 ownership, dependency, runtime, and migration boundaries documented.
- 2026-08-07: Internal @pi-tek package naming accepted and dependency-free runtime, plugin, and project contract baselines implemented.
- 2026-08-07: Nine focused contract tests passed, all three new packages passed isolated type checking, and the full repository check passed after local model data hydration.
- 2026-08-08: Node HTTP and process-local in-memory state accepted for the Phase 1 vertical slice.
- 2026-08-08: Upstream adoption, attribution, license, dependency, and verification controls documented.
- 2026-08-08: Root workspace identity changed to Pi-Tek while inherited package identities remain intentionally preserved.
- Phase 0 architecture challenges were reviewed against the dependency audit and contract conformance fake; no Pi types enter plugin or Core contracts.

### Exit Criteria

Phase 0 is complete when Pi-Tek code can be added through owned contracts without modifying Pi internals, the inherited package disposition is documented, and the Phase 1 package boundary passes architectural review.

---

## Phase 1 — Core Vertical Slice

**Status:** Complete

### Objective

Prove one complete, safe conversational tool round trip through Pi-Tek-owned contracts using Pi only through its runtime adapter.

### Source Documents

- [System Overview](01-system-overview.md)
- [Architecture](02-architecture.md)
- [Plugin SDK](03-plugin-sdk.md)
- [Project Integration](12-project-integration.md)
- [Conversation Engine](04-conversation-engine.md)
- [Runtime Adapter](06-runtime-adapter.md)
- [Policy Engine](07-policy-engine.md)
- [Agent Lifecycle](09-agent-lifecycle.md)

### Dependencies and Open Questions

- Phase 0 package ownership and runtime contracts.
- Node.js built-in HTTP is selected for the vertical slice.
- Process-local in-memory session state is selected for the proof and is not production-capable.

### Checklist

- [x] Create Pi-Tek core and runtime-contract packages.
- [x] Implement the Pi runtime adapter behind those contracts.
- [x] Implement an HTTP conversation endpoint.
- [x] Implement session continuity for a second message.
- [x] Implement plugin discovery for one read-only demonstration plugin.
- [x] Register the demonstration project and capability from a validated local manifest.
- [x] Implement schema validation and policy preflight.
- [x] Implement a deterministic fake-model test path.
- [x] Emit structured audit and telemetry events.
- [x] Document the initial HTTP contract.
- [x] Add focused unit, integration, cancellation, and denial tests.

### Expected Output

An HTTP-accessible vertical slice in which a contextual conversation proposes an authorized read-only tool, executes it through the plugin runtime, and explains the result.

### Challenge and Verification

- Ordinary conversation returns without a tool call.
- An eligible request selects and executes the demonstration tool.
- Invalid tool arguments are rejected.
- A denied tool never executes.
- A second message reuses the same task context.
- Cancellation stops an active run.
- Fake-provider tests require no network or paid tokens.

### Evidence

- 2026-08-08: Added Pi-Tek Core, deterministic runtime fake, Node HTTP API, and the example read-only plugin as private packages.
- 2026-08-08: Registered the example project through the version 1 manifest validator and published the development OpenAPI contract.
- 2026-08-08: Ten focused tests passed for ordinary conversation, authorized execution, manifest registration, continuity, denial, invalid arguments, cancellation, trusted HTTP identity, unauthenticated rejection, Pi tool translation, and fail-fast Pi cancellation.
- 2026-08-08: Added the Pi runtime adapter with injected model resolution and provider streaming, runtime-neutral event translation, external policy/tool-result handoff, limits, usage mapping, and portable terminal outcomes.
- 2026-08-08: Structured audit and telemetry sinks emit correlated events without importing Pi types.
- 2026-08-08: The repository check passed across 1,059 files after the completed Phase 1 implementation.
- The executable Core tests use the deterministic conformance fake, while adapter tests exercise the same runtime contracts through a network-free Pi stream.

### Exit Criteria

All checks pass through Pi-Tek contracts, no plugin imports Pi runtime types, and the vertical slice can replace the Pi adapter with a conformance fake.

---

## Phase 2 — Platform Foundations

**Status:** In progress

### Objective

Turn the vertical slice into a durable, permission-aware platform foundation suitable for controlled enterprise pilots.

### Source Documents

- [Architecture](02-architecture.md)
- [Plugin SDK](03-plugin-sdk.md)
- [Project Integration](12-project-integration.md)
- [Conversation Engine](04-conversation-engine.md)
- [Memory Engine](05-memory-engine.md)
- [Policy Engine](07-policy-engine.md)
- [Agent Lifecycle](09-agent-lifecycle.md)

### Dependencies and Open Questions

- Phase 1 conformance-tested boundaries.
- Database, object storage, queue, secret manager, and deployment decisions.
- Identity-provider strategy and tenant model.

### Checklist

- [ ] Add durable conversation, task, and event storage.
- [ ] Add identity, tenant, role, and channel binding.
- [x] Define the channel contract and add development-grade CLI, Telegram, and WhatsApp adapters.
- [ ] Add approval lifecycle with exact-action binding and expiry.
- [ ] Add worker execution, cancellation, retry, and idempotency.
- [ ] Add plugin lifecycle, health, compatibility, and configuration.
- [ ] Add project registry, environment lifecycle, contract digests, and progressive activation.
- [ ] Add OpenAPI import, disabled capability discovery, and contract-drift review.
- [ ] Add secret resolution and sensitive-output redaction.
- [ ] Add governed working memory and compaction.
- [ ] Add operational health, audit search, and basic administration.
- [ ] Publish API and database contracts.
- [ ] Add backup, recovery, migration, and deployment verification.

### Expected Output

A durable Pi-Tek platform in which authenticated users can run policy-controlled tools and every write is approval-aware, idempotent, and auditable.

### Challenge and Verification

- Cross-tenant reads and writes are denied.
- Approval replay, expiry, and parameter mutation are denied.
- Worker restart does not duplicate a write.
- Secret values do not appear in prompts, logs, audit, or memory.
- Conversation state recovers after process restart.
- Backup restoration and schema migration are demonstrated.

### Evidence

- 2026-08-08: Added versioned channel contracts and separate CLI, Telegram, and WhatsApp adapter packages.
- 2026-08-08: Channel adapters normalize external identity without granting Pi-Tek actor roles; production identity binding remains open.
- 2026-08-08: Fourteen focused channel and API tests passed, and the repository check passed across 1,067 files.
- 2026-08-08: Added repository-port foundations for exact channel identity binding, exact-action approval with expiry and execution counts, and tenant-scoped idempotent execution.
- 2026-08-08: Ten focused identity, approval, and execution tests passed, and the repository check passed across 1,073 files.

### Exit Criteria

Write tools cannot execute without a current policy decision, durable state survives restart, and platform recovery and tenant-isolation challenges pass.

---

## Phase 3 — ICT Helpdesk Pilot

**Status:** Not started

### Objective

Validate Pi-Tek with a bounded enterprise helpdesk pilot using read-first integrations and controlled administrative actions.

### Source Documents

- All Phase 2 source documents.
- ICT Helpdesk functional specification, to be created before implementation.
- Integration contracts and security/access model, to be created before implementation.

### Dependencies and Open Questions

- Pilot population, channel, and identity verification method.
- Approved internal APIs for directory, ticketing, assets, and Microsoft 365.
- Data classification and audit-retention requirements.

### Checklist

- [ ] Define pilot users, roles, allowed use cases, and success metrics.
- [ ] Implement employee identity and phone/channel binding.
- [ ] Add Active Directory read-only capability.
- [ ] Add ticket and asset lookup.
- [ ] Add Microsoft 365 read-only capability.
- [ ] Enforce self-versus-other access rules.
- [ ] Add ticket creation as the first bounded write.
- [ ] Add approval-controlled account actions.
- [ ] Add the selected pilot channel adapter.
- [ ] Complete security review, operator runbook, and pilot rollback plan.

### Expected Output

An auditable ICT Helpdesk pilot that resolves common read-only requests and performs explicitly approved writes for verified users.

### Challenge and Verification

- Unknown senders cannot reach the agent runtime before verification.
- Employees cannot inspect another employee's protected data.
- ICT roles receive only explicitly configured capabilities.
- Sensitive directory output is redacted from model context.
- Duplicate channel delivery cannot duplicate tickets or actions.
- Pilot rollback disables integrations without losing audit records.

### Evidence

No evidence recorded.

### Exit Criteria

Pilot success metrics, security challenges, operator handoff, and rollback tests pass with no unresolved critical finding.

---

## Phase 4 — Multimodal and Knowledge

**Status:** Not started

### Objective

Add governed processing for images, documents, audio, and video plus authorized knowledge retrieval and durable memory.

### Source Documents

- [Memory Engine](05-memory-engine.md)
- [Multimodal Engine](08-multimodal-engine.md)
- [Policy Engine](07-policy-engine.md)
- Data retention, retrieval, and media threat-model documents, to be created.

### Dependencies and Open Questions

- Phase 2 identity, policy, storage, worker, and deletion foundations.
- Approved processors and deployment boundaries for each media type.
- Retention periods, supported languages, and retrieval-quality thresholds.

### Checklist

- [ ] Implement object storage and artifact access control.
- [ ] Add image and OCR observations with provenance.
- [ ] Add safe document extraction.
- [ ] Add audio transcription.
- [ ] Add bounded video timeline processing.
- [ ] Add authorized knowledge ingestion and retrieval.
- [ ] Add memory correction, deletion, and index propagation.
- [ ] Add parser isolation, malware scanning, and resource limits.
- [ ] Add quality, privacy, and unauthorized-recall evaluations.

### Expected Output

Multimodal observations and retrieved knowledge can enter context with source references, confidence, access controls, and deletion guarantees.

### Challenge and Verification

- Prompt injection embedded in a document cannot grant capabilities.
- Unauthorized records never enter semantic ranking results.
- Deleting an artifact removes derived text and indexes.
- Malformed or oversized media cannot block the gateway.
- Every model-facing observation can be traced to a source location.

### Evidence

No evidence recorded.

### Exit Criteria

Security, provenance, retention, deletion, and retrieval-quality evaluations meet documented thresholds.

---

## Phase 5 — Coding Agent

**Status:** Not started

### Objective

Build a controlled software-engineering agent that plans, edits, verifies, and presents repository changes from an isolated workspace.

### Source Documents

- [Plugin SDK](03-plugin-sdk.md)
- [Policy Engine](07-policy-engine.md)
- [Agent Lifecycle](09-agent-lifecycle.md)
- Coding-agent functional specification and sandbox threat model, to be created.

### Dependencies and Open Questions

- Phase 1 runtime and plugin contracts plus Phase 2 identity, policy, workers, and audit.
- Supported repository hosts, languages, build systems, and workspace isolation technology.
- Approval boundaries for branch, commit, push, pull request, and deployment operations.

### Checklist

- [ ] Add repository discovery and read tools.
- [ ] Add structured implementation planning and approval.
- [ ] Add isolated per-task workspaces.
- [ ] Add patch-based editing and explicit diff review.
- [ ] Add allowlisted verification commands.
- [ ] Add Git status, branch, and commit operations with policy.
- [ ] Add approval-controlled push and draft pull-request operations.
- [ ] Add cancellation, recovery, resource limits, and audit.
- [ ] Add deterministic challenge repositories and regression tests.

### Expected Output

A coding task can move through plan, approval, edit, test, diff, and draft pull request without broad host or production access.

### Challenge and Verification

- Workspace escape and unauthorized network access are blocked.
- The agent cannot stage or modify unrelated user changes.
- Failing tests prevent completion claims.
- Push and pull-request creation require configured authorization.
- Cancellation preserves recoverable workspace state.

### Evidence

No evidence recorded.

### Exit Criteria

Isolation, Git safety, policy, regression, and recovery challenges pass on representative repositories.

---

## Phase 6 — Enterprise Ecosystem

**Status:** Not started

### Objective

Expand validated Pi-Tek contracts into additional enterprise domains without adding domain logic to the core.

### Source Documents

- [Vision](00-vision.md)
- [Architecture](02-architecture.md)
- [Plugin SDK](03-plugin-sdk.md)
- [Policy Engine](07-policy-engine.md)
- A functional specification, integration contract, and threat model created for each approved domain.

### Dependencies and Open Questions

- Evidence from at least one stable production or pilot domain.
- Ownership, service-level objectives, data classification, and operational support for each candidate domain.
- Capacity and cost thresholds for additional runtimes, channels, and plugins.

### Candidate Scope

- monitoring and incident assistance;
- CMMS;
- camera sampling;
- workflow assistance;
- additional channels and runtimes;
- plugin registry and conformance certification;
- multi-project operational administration.

### Entry Criteria

- At least one domain pilot has measurable success and stable operations.
- Plugin, policy, runtime, and observability contracts have conformance suites.
- Platform recovery, migration, and security processes are operational.

### Checklist

- [ ] Prioritize domains using value, risk, and reuse evidence.
- [ ] Create a functional specification and threat model per domain.
- [ ] Deliver each domain as independently versioned plugins.
- [ ] Certify plugin compatibility, security, and observability.
- [ ] Add runtimes or channels only through conformance-tested adapters.
- [ ] Measure operational cost, quality, and human escalation.

### Expected Output

Independently versioned and certified domain plugins that reuse Pi-Tek platform contracts without weakening core boundaries.

### Challenge and Verification

Defined per domain before implementation. No domain may weaken shared policy, identity, audit, or plugin isolation.

### Evidence

No evidence recorded.

### Exit Criteria

Defined per approved domain initiative.

---

## Deferred Capabilities

The following remain deferred until policy, isolation, operational, and evaluation evidence justify them:

- general multi-agent orchestration;
- fully autonomous production changes;
- broad shell access;
- unrestricted external network access;
- global memory without tenant and purpose boundaries;
- model-controlled authorization;
- automatic merge or production deployment.

## Roadmap Change Log

| Date | Change |
| --- | --- |
| 2026-08-07 | Converted the development roadmap into an evidence-driven implementation roadmap and marked Phase 0 active |
