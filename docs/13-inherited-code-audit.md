# Pi-Tek Inherited Code Audit

**Status:** Complete for Phase 0
**Audit date:** 2026-08-07
**Scope:** Packages and root workflows inherited from Earendil Works Pi

## 1. Purpose

This audit determines which inherited Pi components Pi-Tek should reuse, wrap, replace, or retire from its active product architecture.

The classification controls Phase 1 dependencies. It does not authorize immediate deletion or renaming of inherited code.

## 2. Classification Vocabulary

| Classification | Meaning |
| --- | --- |
| REUSE | Use the implementation temporarily through a narrow Pi-Tek-owned boundary |
| WRAP | Integrate only through a dedicated adapter because its native contract must not leak |
| REPLACE | Do not use as the Pi-Tek implementation; build a Pi-Tek-owned replacement |
| RETIRE | Exclude from active Pi-Tek architecture and remove or archive only after dependencies allow |

REUSE does not mean permanent ownership or permanent package naming. Every reused Pi component remains replaceable.

## 3. Evidence Reviewed

The audit reviewed:

- root workspace scripts and package topology;
- package manifests, exports, dependencies, and engine requirements;
- package README files;
- public source entry points;
- internal imports between inherited packages;
- source-file counts and module layouts;
- existing tests and generated-file rules;
- root MIT license and upstream repository attribution.

No implementation or package tests were changed or executed because this audit is read-only documentation work.

## 4. Current Dependency Shape

~~~text
pi-telemetry
    ↑
pi-ai
    ↑
pi-agent-core
    ↑
pi-session-backend-sqlite-node

pi-protocol
    ├── pi-client
    └── pi-server ──→ pi-ai

pi-coding-agent
    ├── pi-agent-core
    ├── pi-ai
    ├── pi-client
    ├── pi-protocol
    └── pi-tui

pi-evals
    ├── pi-ai
    └── pi-coding-agent
~~~

The model/runtime stack and remote-session stack are separate:

- model/runtime: telemetry → AI → agent;
- remote Pi sessions: protocol → client/server;
- terminal coding product: coding-agent + TUI + both stacks.

Pi-Tek Phase 1 needs only the model/runtime stack behind owned ports.

## 5. Package Classification Summary

| Package | Classification | Phase 1 | Long-term direction |
| --- | --- | --- | --- |
| packages/telemetry | REUSE | Optional implementation behind Pi-Tek telemetry port | Rebrand, fork, or replace if Pi vocabulary becomes limiting |
| packages/ai | REUSE | Initial model-provider implementation behind Model Gateway | Keep replaceable; expose no provider-native types to domain |
| packages/agent | WRAP | Pi runtime implementation behind Runtime Adapter | Replaceable by native or alternative runtime |
| packages/session-backends/sqlite-node | REPLACE | Not used for Pi-Tek application state | Build Pi-Tek conversation/task persistence |
| packages/protocol | RETIRE | Excluded | Define Pi-Tek HTTP/event contracts separately |
| packages/client | RETIRE | Excluded | Build a Pi-Tek client only after public API stabilizes |
| packages/server | RETIRE | Excluded | Build Pi-Tek API/application service; do not extend experimental Pi server |
| packages/coding-agent | RETIRE | Excluded | Preserve for reference; reassess selected concepts in Phase 5 |
| packages/tui | RETIRE | Excluded | Reassess only if a Pi-Tek operator CLI requires a TUI |
| packages/evals | REPLACE | Excluded | Build Pi-Tek contract, policy, and workflow evaluations |

RETIRE means retired from Pi-Tek active architecture, not deleted immediately.

## 6. Detailed Findings

### 6.1 packages/telemetry — REUSE

#### Observed responsibility

The package provides a small vendor-neutral callback-based telemetry context, no-op and in-memory implementations, typed schemas, and adapter conformance utilities.

#### Strengths

- No production dependency on another Pi package.
- Small public surface.
- Explicit context propagation.
- Passive behavior and backend failure suppression.
- Useful conformance tests.
- Suitable for Node, browser, worker, and Bun environments.

#### Risks

- Documentation and schema vocabulary use Pi naming.
- It is diagnostics infrastructure, not Pi-Tek audit or business state.
- Typed Pi agent schemas must not become Pi-Tek platform schemas.

#### Decision

Reuse the generic implementation temporarily behind a Pi-Tek telemetry port. Pi-Tek owns span names and data policy. Do not use telemetry as audit storage.

### 6.2 packages/ai — REUSE

#### Observed responsibility

The package supplies unified model/provider access, streaming, model discovery, authentication helpers, tool-capable model metadata, image support, retries, usage and cost data, faux providers, and provider-specific adapters.

#### Strengths

- Broad provider coverage.
- Existing streaming and tool-call support.
- Faux provider for deterministic tests.
- Model/provider registry and authentication abstractions.
- Abort, retry, validation, and telemetry support.

#### Risks

- Large provider surface with many third-party dependencies.
- Generated provider and model catalogs require upstream maintenance.
- Provider, credential, message, and tool types are Pi contracts.
- Some compatibility exports are explicitly legacy.
- Provider-specific options can leak upward if not contained.

#### Decision

Reuse as the initial implementation of a Pi-Tek Model Gateway. Pi-Tek domain packages consume normalized model requests, events, usage, and errors. Only the adapter imports pi-ai.

### 6.3 packages/agent — WRAP

#### Observed responsibility

The package supplies agent loops, streaming events, state, messages, tools, tool preflight and post-processing, cancellation, steering, follow-up, compaction and session harnesses.

#### Strengths

- Mature model/tool execution loop.
- Tool validation and before-tool-call interception.
- Cancellation and streaming.
- Deterministic faux-provider test path through pi-ai.
- Session and compaction concepts useful for adapter implementation.

#### Risks

- Public state and message types directly depend on pi-ai.
- Tools use Pi-specific AgentTool and result types.
- Session harness semantics are not the Pi-Tek conversation/task model.
- Runtime hooks cannot be treated as the sole policy enforcement layer.
- Direct use would make plugins and application state depend on Pi.

#### Decision

Wrap behind packages/pi-tek-runtime-pi. Translate all messages, events, tools, results, usage, and errors at the boundary. Pi-Tek policy evaluates tool proposals before the plugin executor runs.

### 6.4 packages/session-backends/sqlite-node — REPLACE

#### Observed responsibility

The package implements a Node SQLite repository, migrations, projections, search, branching, lanes, and session statistics for pi-agent-core sessions.

#### Strengths

- Transactional SQLite implementation.
- Migrations and derived search.
- Useful reference for session persistence and conformance.

#### Risks

- Schema and repository types depend directly on pi-agent-core and pi-ai.
- The model represents Pi session branches and entries, not Pi-Tek conversations, tasks, approvals, identities, audit, or tenant boundaries.
- Node SQLite is not automatically appropriate for a centralized multi-instance platform.

#### Decision

Do not use it as Pi-Tek application persistence. Use it as a reference only. Phase 1 may keep state in memory; Phase 2 defines and implements Pi-Tek-owned durable schemas.

### 6.5 packages/protocol — RETIRE

#### Observed responsibility

The package defines an experimental version-1 CBOR framing protocol for remote Pi sessions, including session snapshots, commands, events, strict schemas, and transport limits.

#### Strengths

- Strict validation and framing limits.
- Transport-neutral byte protocol.
- Clear distinction between authoritative snapshots and transient progress.

#### Risks

- Protocol semantics describe remote Pi sessions, models, thinking levels, and attachments.
- It has no compatibility guarantee.
- It does not represent Pi-Tek projects, actors, conversations, tasks, policies, approvals, plugins, or audit.

#### Decision

Exclude from Phase 1. Pi-Tek defines its HTTP and event contracts from its domain model. Individual codec or validation ideas may be reused later without adopting the Pi wire protocol.

### 6.6 packages/client — RETIRE

#### Observed responsibility

The package is a transport-neutral client for the Pi CBOR protocol with remote session acquisition, leases, snapshots, commands, and Unix transport.

#### Strengths

- Transport abstraction and backpressure awareness.
- Explicit lease lifecycle and authoritative snapshots.
- No Node dependency in its root export.

#### Risks

- Entire public model depends on pi-protocol session semantics.
- It would expose Pi rather than Pi-Tek domain APIs.

#### Decision

Exclude from Phase 1. Create a Pi-Tek client SDK only after the Pi-Tek HTTP and event contracts stabilize.

### 6.7 packages/server — RETIRE

#### Observed responsibility

The package is explicitly experimental and serves remote Pi sessions over listeners using pi-protocol. It bridges pi-ai messages to protocol DTOs.

#### Strengths

- Listener abstraction.
- Protocol conformance testing.
- Explicit transport authentication boundary.
- Exhaustive AI-to-wire conversion.

#### Risks

- Experimental and subject to removal.
- Service contract centers on Pi session create/open/list and model listing.
- Depends on Pi protocol and AI types.
- It is not a project registry, conversation API, policy service, or plugin runtime.

#### Decision

Do not extend it into Pi-Tek API. Build a Pi-Tek application service from owned contracts. Reuse design lessons, not the service type hierarchy.

### 6.8 packages/coding-agent — RETIRE from Core

#### Observed responsibility

The package is a complete terminal coding product with filesystem and shell tools, session management, extensions, skills, package management, auth, model selection, RPC, remote client support, and TUI integration.

#### Strengths

- Proven coding-agent behaviors and tools.
- Rich session, compaction, extension, and project-context concepts.
- Useful reference implementation for Phase 5.

#### Risks

- Largest inherited package and highly coupled to agent, AI, protocol, client, and TUI.
- Built-in broad filesystem and shell capabilities conflict with Pi-Tek's centralized policy and isolated-workspace model.
- Product configuration, branding, publishing, and trust model are Pi-specific.
- Pulling it into Core would import an entire terminal coding product.

#### Decision

Exclude from Pi-Tek Core and Phase 1. Preserve it unchanged while inherited tooling remains useful. In Phase 5, extract concepts or tools only through Pi-Tek plugin, policy, and workspace contracts.

### 6.9 packages/tui — RETIRE from Core

#### Observed responsibility

The package provides terminal rendering, editor, input, components, keybindings, images, layout, and terminal utilities.

#### Strengths

- Independent terminal UI library.
- Useful components and testable terminal abstraction.

#### Risks

- Pi-Tek's primary interfaces are centralized API, workers, channels, and web administration.
- Native terminal components increase platform-specific maintenance.
- No Phase 1 requirement needs a TUI.

#### Decision

Exclude from Pi-Tek Core. Reassess as an optional dependency if an operator CLI later needs interactive terminal UI.

### 6.10 packages/evals — REPLACE

#### Observed responsibility

The private package evaluates Pi coding-agent behavior and depends on pi-ai plus pi-coding-agent.

#### Risks

- Evaluation targets and harnesses are coding-product specific.
- Pi-Tek requires policy denial, tenant isolation, plugin conformance, conversation continuity, registration, and approval evaluations.

#### Decision

Build a Pi-Tek evaluation suite around deterministic runtime adapters and challenge scenarios. Preserve inherited evals only for inherited coding-agent maintenance.

## 7. Root Workflow Findings

The root package, release scripts, CI, changelogs, contributor gate, package names, npm publishing, binaries, website references, and versioning are Pi distribution infrastructure.

### Decision

- Keep inherited build and test commands working during migration.
- Do not use Pi release scripts to release Pi-Tek.
- Do not rename or delete inherited packages in Phase 1.
- Add Pi-Tek-specific build, test, and release workflows incrementally.
- Preserve root LICENSE and package attribution.
- Review generated model data and upstream security fixes selectively.

## 8. Phase 1 Ownership Map

### New Pi-Tek-owned components

~~~text
apps/
└── pi-tek-api

packages/
├── pi-tek-core
├── pi-tek-runtime-contracts
├── pi-tek-runtime-pi
├── pi-tek-plugin-sdk
├── pi-tek-project-contracts
└── pi-tek-telemetry-contracts

plugins/
└── example-readonly
~~~

Names remain subject to the repository naming decision, but ownership and dependency direction are fixed.

### Responsibilities

| Component | Owns |
| --- | --- |
| pi-tek-api | HTTP transport, validation, delivery, health |
| pi-tek-core | Minimal conversation/task coordination, policy preflight, project registration |
| pi-tek-runtime-contracts | Runtime input, events, tool proposals, results, errors, limits |
| pi-tek-runtime-pi | Translation to pi-agent-core and pi-ai |
| pi-tek-plugin-sdk | Manifest, capability, tool, execution-context, and result contracts |
| pi-tek-project-contracts | Project manifest versions and deterministic validation |
| pi-tek-telemetry-contracts | Pi-Tek span vocabulary and data policy |
| example-readonly | Demonstration project manifest and safe read capability |

### Allowed Dependency Direction

~~~text
pi-tek-api
    ↓
pi-tek-core
    ├── pi-tek-runtime-contracts
    ├── pi-tek-plugin-sdk
    ├── pi-tek-project-contracts
    └── pi-tek-telemetry-contracts

pi-tek-runtime-pi
    ├── pi-tek-runtime-contracts
    ├── pi-agent-core
    └── pi-ai

example-readonly
    └── pi-tek-plugin-sdk
~~~

### Forbidden Dependencies

- pi-tek-core → pi-agent-core or pi-ai;
- pi-tek-plugin-sdk → any Pi package;
- plugins → pi-agent-core, pi-ai, pi-protocol, or Pi-Tek Core;
- pi-tek-api → provider-specific SDKs;
- Pi runtime adapter → policy authority or direct enterprise tool execution.

## 9. Phase 1 Runtime Boundary

The minimum boundary must normalize:

- runtime configuration and model reference;
- conversation input and authorized context;
- available capability descriptors;
- start, turn, content, tool-proposal, completion, failure, and cancellation events;
- tool result acceptance;
- usage and portable errors;
- turn, token, time, retry, and tool-call limits;
- cancellation and deterministic test behavior.

The runtime boundary does not own:

- identity;
- project registration;
- policy or approval;
- plugin discovery or execution;
- canonical conversation persistence;
- audit;
- secrets.

## 10. Open Decisions Before Phase 1

1. Whether Phase 1 API uses an inherited HTTP dependency or adds a small new one.
2. Whether Phase 1 state is process memory only or uses a disposable local adapter.
3. Whether generic pi-telemetry code is imported directly by adapters or initially forked into a Pi-Tek package.
4. Pi-Tek-specific CI commands and release/version strategy.
5. Removal timeline for inherited Pi product packages and workflows.

These decisions must be resolved only when needed for the next implementation checklist item.

## 11. Migration Sequence

1. Add Pi-Tek-owned contracts and conformance fakes.
2. Add the Pi runtime adapter.
3. Prove the HTTP conversation and read-only plugin round trip.
4. Establish Pi-Tek-specific checks.
5. Add durable platform foundations.
6. Stop active Pi-Tek dependencies on remote-session and coding-product packages.
7. Archive or remove inherited packages only after no required workflow depends on them.

## 12. Audit Conclusion

Pi-Tek should not evolve by modifying every inherited Pi package. The safe bootstrap path is narrow:

~~~text
REUSE pi-telemetry implementation selectively
REUSE pi-ai behind a Model Gateway
WRAP pi-agent-core behind the Pi Runtime Adapter
BUILD all Pi-Tek domain, policy, plugin, project, and API contracts
EXCLUDE the Pi remote-session and coding-product stacks from Core
~~~

This boundary preserves Pi's useful runtime foundation while allowing Pi-Tek to become an independent centralized platform.
