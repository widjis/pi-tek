# Pi-Tek Coding Standards

**Status:** Draft

## Language and Runtime

- TypeScript first, strict mode.
- Use Node.js versions declared by the repository.
- Prefer erasable TypeScript syntax.
- Public contracts use explicit types and schemas.
- Avoid any; justify unavoidable use locally.
- Use top-level static imports.

## Architecture

- Dependencies point toward domain contracts.
- Channels, databases, providers, and Pi are adapters.
- Plugin code cannot import runtime internals.
- Policy enforcement cannot live only in prompts.
- Shared packages contain genuinely shared contracts, not miscellaneous helpers.

## Naming

Use Pi-Tek for the product and pi-tek for package or path prefixes. Names describe business capability rather than implementation technology. Tool names are stable, unique, and action-oriented.

## Validation and Errors

Validate all boundary input. Use typed error classes or discriminated results. Preserve safe causal context without leaking credentials or protected data. Never return a failure as successful tool content.

## Async Work

Every external call accepts cancellation and has a timeout. Writes are idempotent or explicitly non-retryable. Parallel work requires a documented safety guarantee.

## Security

- No secrets in source, prompts, logs, tests, or fixtures.
- Actor identity comes from trusted context.
- Deny on missing policy.
- Redact sensitive tool output.
- Treat model output, plugin packages, retrieved content, and media as untrusted.

## Testing

Tests cover contracts, state transitions, policy denial, tenant isolation, cancellation, timeout, idempotency, redaction, and failure paths. Model behavior tests use deterministic fake providers unless a separate evaluation explicitly requires a live model.

## Observability

Emit structured, correlated events. Telemetry remains passive and must not alter business behavior. Avoid raw prompts, completions, files, tool payloads, and high-cardinality personal data.

## Documentation

Public contracts and architectural decisions change with their implementation. Major decisions receive an ADR. Diagrams describe stable relationships rather than incidental class layouts.

## Change Discipline

Keep changes narrow, review diffs, preserve unrelated work, and avoid compatibility layers unless they are an explicit requirement. Database and protocol changes require migrations or versioned contracts.
