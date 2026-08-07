# Pi-Tek Agent Working Rules

## Purpose

This file defines how AI agents work in the Pi-Tek repository. It keeps planning, implementation, verification, documentation, and Git operations consistent across sessions.

Pi-Tek is an independent product. The repository currently contains code inherited from Pi, but Pi is only the first runtime foundation and must remain behind Pi-Tek-owned contracts.

## Repository Entry Points

Read these before non-trivial work:

1. [README.md](README.md) for repository orientation.
2. [docs/README.md](docs/README.md) for the documentation map.
3. [docs/00-vision.md](docs/00-vision.md) for product scope and principles.
4. [docs/10-implementation-roadmap.md](docs/10-implementation-roadmap.md) for active delivery phases.
5. The subsystem specifications and ADRs relevant to the task.

The docs directory is the source of truth for product scope, workflow, architecture, platform contracts, and major decisions. Do not implement from assumptions when a documented source exists.

## Instruction Precedence

When instructions conflict, use this order:

1. Explicit user direction.
2. Accepted ADRs.
3. Numbered Pi-Tek specifications under docs.
4. The development roadmap.
5. This file.
6. Existing implementation details.

If two authoritative documents conflict, stop implementation, identify the conflict, propose the smallest clarification, and wait for direction or update the documents first.

## Standard Work Sequence

For non-trivial feature, architecture, or product work:

1. Identify the relevant roadmap phase.
2. Read the source documents referenced by that phase.
3. Inspect the affected implementation and tests in full.
4. Confirm scope, constraints, trust boundaries, and open questions.
5. Implement only the agreed scope.
6. Run focused verification, including an important failure path.
7. Update affected specifications, ADRs, API contracts, and roadmap evidence.
8. Review the complete diff and report the result.

Small fixes, security patches, maintenance, and documentation corrections do not require an artificial roadmap phase, but they still require relevant source review and proportionate verification.

## Response Behavior

When starting substantial work:

- state the relevant phase or explain why no phase applies;
- name the source documents being used;
- identify material ambiguity before implementation.

When finishing:

- summarize changed implementation and documentation;
- state verification performed and its result;
- state whether API contracts, data contracts, or roadmap status changed;
- identify remaining risks or open questions;
- never claim completion when required verification did not run.

Keep responses concise, direct, and technical. Answer a user's question before running implementation commands. When responding to feedback or analysis, explicitly state agreement or disagreement before describing changes.

## Documentation Control

- Documentation is written in English.
- README.md is the repository entry point, not the detailed product specification.
- Numbered documents under docs are authoritative platform specifications.
- Major architectural decisions require an ADR under docs/ADR.
- Do not duplicate an existing source of truth under a different filename.
- Update workflow, approval, state, user-visible behavior, or security documentation in the same work item as the change.
- Record unresolved material ambiguity in the relevant specification or a future open-questions register.

## API and Data Contracts

- Every backend change requires an explicit API-contract impact review.
- When docs/openapi.yaml exists, changes to routes, payloads, headers, authentication, validation, status codes, or integration behavior update it in the same work item.
- Until an OpenAPI document exists, do not invent one for work that does not define an HTTP contract.
- Database schema changes require a versioned migration and synchronized schema documentation once persistence implementation begins.
- Runtime events, plugin schemas, and persisted records are versioned contracts.
- Do not defer known contract documentation to an unspecified cleanup task.

## Definition of Done

A task is complete only when:

- the agreed implementation or document change is complete;
- relevant source-of-truth documents are synchronized;
- applicable API and data contracts are synchronized;
- focused verification and a meaningful failure path have passed;
- verification evidence is reported;
- roadmap status reflects reality when the task belongs to a roadmap phase;
- unresolved risks are explicitly recorded.

## Architecture Invariants

- Pi-Tek domain and application code depend on Pi-Tek contracts.
- Pi, model providers, channels, databases, and telemetry backends are adapters.
- Plugin contracts never expose Pi-specific types.
- The model may propose an action but never authorizes it.
- Trusted actor identity comes from server context, not model arguments.
- Missing policy decisions fail closed.
- Search indexes and embeddings are derived data, never authorization truth.
- Secrets do not enter prompts, logs, fixtures, or audit payloads.

## Code Quality

- Read files in full before wide-ranging changes or editing unfamiliar files.
- TypeScript uses strict, erasable syntax in code checked by the root configuration.
- Avoid any unless necessary and locally justified.
- Use top-level static imports; do not use inline or dynamic type imports.
- Check installed dependency types rather than guessing external APIs.
- Validate every boundary input.
- Use typed failures; do not disguise errors as successful tool output.
- External calls have cancellation and timeouts.
- Writes are idempotent or explicitly non-retryable.
- Ask before removing intentional functionality.
- Do not add backward compatibility unless requested.

## Verification

After code changes, run the narrowest relevant tests and then the repository check required by the affected package.

Current inherited repository commands:

- npm run check performs formatting, linting, and type checking.
- Do not run npm run build or the broad npm test command unless the user requests it or the task explicitly requires it.
- Use ./test.sh for the inherited non-e2e suite.
- Run specific Vitest files from their package when focused verification is sufficient.
- If a test file is created or changed, run it and iterate until it passes.
- Model behavior tests use fake providers unless a separate evaluation explicitly requires a live provider.

Verification evidence should identify the command or check, the covered behavior, and the result. Documentation-only changes require link, structure, and consistency checks rather than the code suite.

## Dependency and Installation Security

- Treat dependency and lockfile changes as reviewed code.
- Keep direct external dependencies pinned exactly while the inherited repository tooling requires it.
- Install with scripts disabled unless lifecycle scripts are explicitly reviewed and authorized.
- Use npm install --ignore-scripts for local hydration and npm ci --ignore-scripts for clean installation.
- Refresh package-lock.json with npm install --package-lock-only --ignore-scripts when dependency metadata changes.
- Never bypass inherited lockfile or shrinkwrap safeguards silently.
- Read release notes before updating security-sensitive or foundational dependencies.

## Git Safety

Multiple agents or sessions may share this worktree.

- Change, stage, and commit only files owned by the current task.
- Preserve unrelated staged, unstaged, and untracked changes.
- Stage explicit paths only; never stage the whole repository.
- Inspect Git status and the final diff before committing.
- Never commit unless the user asks.
- Never rewrite published history.
- Never force-push.
- Never use destructive reset, checkout, clean, stash, or no-verify operations to bypass state or checks.
- Resolve conflicts only in files changed by the current task; otherwise stop and ask.

Commit messages use:

~~~text
feat(scope): concise description
fix(scope): concise description
docs(scope): concise description
~~~

Use pi-tek or the affected Pi-Tek subsystem as scope. Existing inherited package scopes may be used while those packages remain.

## Pull Requests and Issues

- Inspect pull requests without switching the shared worktree unless explicitly requested.
- Keep comments concise and technical.
- Use explicit issue-closing keywords in commits when requested.
- Describe source documents, contract impact, verification, and migration impact in Pi-Tek pull requests.
- Do not retain inherited Pi labels, contributor gates, or AI disclaimers unless the Pi-Tek repository explicitly configures them.

## Inherited Pi Code

The existing packages for AI providers, agent runtime, coding agent, TUI, telemetry, protocol, client, server, and session backends originate from Pi.

While inherited packages remain:

- preserve their licensing and attribution;
- follow package-specific tests and generated-file rules;
- never edit packages/ai/src/models.generated.ts directly; edit its generator and regenerate;
- use the coding-agent fake-provider harness for coding-agent agent tests;
- preserve configurable keybindings rather than hardcoding key checks;
- treat upstream changes as candidates for selective adoption, not automatic merges.

Pi-specific release automation, npm publishing, package labels, contributor gates, and upstream announcement workflows are not Pi-Tek policy. Do not run them unless the user explicitly requests maintenance or release of the inherited Pi distribution.

## Upstream Adoption

The upstream remote is a reviewed source, not Pi-Tek's release branch.

1. Fetch without changing the worktree.
2. Review the exact upstream change and dependencies.
3. Classify security, correctness, compatibility, feature, and maintenance impact.
4. Cherry-pick or port only changes that support Pi-Tek.
5. Run affected inherited tests and Pi-Tek adapter conformance checks.
6. Record material architectural consequences in an ADR.

## User Override

If a user request conflicts with a repository rule, explain the conflict and request explicit confirmation before overriding it.
