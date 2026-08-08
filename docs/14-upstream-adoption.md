# Pi-Tek Upstream Adoption and Attribution

**Status:** Active
**Applies to:** Changes inherited or selectively adopted from Earendil Works Pi

## Purpose

This document defines the review controls for adopting upstream Pi changes without turning Pi-Tek back into a continuously synchronized fork.

## Principles

- Upstream is a reviewed source, not Pi-Tek's release branch.
- Adoption is selective and justified by Pi-Tek needs.
- Pi-Tek contracts take precedence over upstream implementation convenience.
- Existing copyright, license, and attribution notices are preserved.
- Security and provider-compatibility changes receive priority review.
- Upstream changes never bypass Pi-Tek verification.

## Classification

Every candidate change is classified as:

| Class | Examples | Default action |
| --- | --- | --- |
| Security | vulnerability, credential exposure, unsafe parsing | Review immediately |
| Correctness | runtime, cancellation, accounting, protocol bug | Adopt when affected |
| Provider compatibility | API or model-provider change | Adopt when provider is supported |
| Feature | new runtime or coding capability | Evaluate against roadmap |
| Maintenance | refactor, formatting, release tooling | Usually defer |
| Product-specific | Pi CLI, TUI, website, publishing | Do not adopt into Pi-Tek Core |

## Adoption Workflow

1. Fetch upstream without changing the active worktree.
2. Identify the exact commits and affected packages.
3. Read the complete patch and relevant upstream release notes.
4. Classify the change and document why Pi-Tek needs it.
5. Check whether the change crosses a Pi-Tek adapter boundary.
6. Choose cherry-pick, manual port, independent reimplementation, or rejection.
7. Preserve attribution and license notices.
8. Run focused inherited-package tests.
9. Run affected Pi-Tek contract and adapter conformance tests.
10. Run the repository check.
11. Record architectural consequences in an ADR when material.

## License-Preservation Checklist

Before committing adopted code:

- [ ] Root LICENSE remains present and unchanged unless reviewed by counsel or the owner.
- [ ] Existing source headers and author notices are preserved.
- [ ] Copied third-party assets retain their license files and attribution.
- [ ] New dependencies have compatible licenses and reviewed lifecycle scripts.
- [ ] The commit or review notes identify the upstream commit.
- [ ] Manual ports distinguish upstream-derived code from independent Pi-Tek code.
- [ ] Generated files are updated through their generators.
- [ ] No upstream trademark or product identity is presented as Pi-Tek ownership.

## Dependency Review

An upstream dependency change is treated as reviewed code:

- read target release notes;
- inspect new transitive dependencies;
- verify exact-version and lockfile policy;
- review lifecycle scripts;
- check runtime and platform requirements;
- run security and signature checks available in the repository;
- do not downgrade functionality merely to avoid incompatibility.

## Verification Matrix

| Affected area | Minimum verification |
| --- | --- |
| pi-ai provider/model | model-data check, focused provider tests, repository check |
| pi-agent-core | focused loop/tool/cancellation tests, adapter conformance, repository check |
| pi-telemetry | telemetry conformance, Pi-Tek telemetry tests |
| coding-agent/TUI only | inherited package tests; no automatic Pi-Tek Core adoption |
| generated model data | run official generator and review generated diff |
| dependency or lockfile | install without scripts, lock checks, repository check |

## Rejection Criteria

Reject or defer a change when it:

- requires Pi types to leak into Pi-Tek contracts;
- weakens policy, approval, tenant, secret, or audit boundaries;
- introduces a product capability outside the roadmap;
- depends on rewriting Pi-Tek architecture for upstream compatibility;
- lacks sufficient license provenance;
- cannot pass focused verification;
- changes release or publishing behavior without explicit authorization.

## Recording Adopted Changes

The commit or pull request records:

- upstream repository and commit;
- affected inherited package;
- adoption method;
- Pi-Tek reason;
- license and attribution review;
- tests and checks executed;
- deviations from the upstream patch.

## Removal and Replacement

When a Pi component is replaced:

1. prove that no active Pi-Tek package depends on it;
2. preserve required license history and attribution;
3. migrate stored or protocol state explicitly;
4. remove inherited release hooks only after replacement workflows exist;
5. document the removal in the audit and roadmap.

