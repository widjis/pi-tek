# Pi-Tek Plugin SDK

**Status:** Draft

## Purpose

The Plugin SDK is the stable extension boundary for business capabilities. Plugins are independent of the active model and runtime.

## Layout

~~~text
my-plugin/
├── package.json
├── pi-tek.plugin.json
├── src/
│   ├── index.ts
│   ├── tools
│   ├── skills
│   └── hooks
└── test
~~~

## Manifest

The manifest declares plugin identity, semantic version, Pi-Tek compatibility, tools, skills, hooks, configuration schema, requested permissions, secret references, data classifications, dependencies, and health-check support.

Unknown fields are rejected unless a versioned extension mechanism permits them.

## Tool Contract

Every tool declares:

- globally unique name and purpose;
- versioned input and output schemas;
- risk level: READ, WRITE, SENSITIVE, or CRITICAL;
- required permissions and resource types;
- timeout, retry, and idempotency behavior;
- parallel-safe or sequential execution;
- input and output data classification.

Trusted execution context is supplied separately from model arguments and includes actor, tenant, task, policy decision, approval, trace correlation, cancellation, and scoped service clients. The model cannot override it.

## Results and Errors

Results separate structured data, safe model context, safe user details, internal diagnostics, artifacts, and side-effect status. Failures use a typed error channel and cannot masquerade as successful natural language.

## Skills and Hooks

Skills provide domain instructions and workflows but cannot grant permissions. Hooks are declared, bounded extension points with deterministic ordering, timeouts, and explicit failure semantics.

## Lifecycle

~~~text
Discover → Validate → Resolve → Configure → Initialize
→ Health Check → Enable → Execute → Disable → Dispose
~~~

Initialization cannot perform irreversible external actions.

## Configuration and Secrets

Configuration is schema-validated and environment-scoped. Manifests reference secret names; values are resolved only for the narrow execution context. Secret values never appear in listings, logs, prompts, or audit payloads.

## Isolation

Trusted plugins may initially run in-process. Untrusted, high-risk, or resource-heavy plugins require process, container, or remote-service isolation without changing their public capability contract.

## Compatibility and Testing

- SDK and capability schemas use semantic versioning.
- Breaking SDK changes require a major version.
- Runtime adapter versions do not determine plugin compatibility.
- Plugins test manifest validation, policy denial, success, failure, cancellation, idempotency, and redaction.
