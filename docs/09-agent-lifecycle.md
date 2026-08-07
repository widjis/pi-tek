# Pi-Tek Agent Lifecycle

**Status:** Draft

## Lifecycle

~~~text
RECEIVED → AUTHENTICATED → UNDERSTANDING
→ WAITING_FOR_CONTEXT or WAITING_FOR_USER
→ PLANNING → WAITING_FOR_APPROVAL
→ EXECUTING → EVALUATING → RESPONDING
→ COMPLETED

Any active state → CANCELLED or FAILED
~~~

## Phases

### Receive and Authenticate

Normalize input, deduplicate delivery, resolve actor, establish tenant scope, and reject invalid transport data before model use.

### Understand

Identify the goal, entities, constraints, ambiguity, and whether the request is informational or actionable.

### Gather Context

Retrieve only authorized conversation state, working memory, knowledge, media observations, capabilities, and policies within a context budget.

### Plan

Create a bounded plan, identify missing information, order dependencies, classify risk, and select capabilities. Plans are proposals and may be revised after new results.

### Approve

Pause when policy requires approval. Approval must bind to the exact action and expire safely.

### Execute

Validate tool arguments, enforce policy again, execute through the Plugin Runtime, and observe timeouts, cancellation, idempotency, and concurrency rules.

### Evaluate

Check whether results satisfy the goal, require clarification, justify a bounded retry, or demand safe failure. Never loop indefinitely.

### Respond and Persist

Explain the outcome in the user's language, distinguish completed and proposed actions, persist canonical state, and emit audit and telemetry events.

## Limits

Every run has maximum turns, elapsed time, token budget, tool proposals, retries, and parallel calls. Reaching a limit produces an explicit partial or failed outcome.

## Recovery

Retries are allowed only for classified transient failures and idempotent operations. Partial writes are reported and reconciled; they are never silently repeated.

## Human Control

Users can clarify, steer, cancel, approve, reject, and inspect outcomes. Cancellation does not claim to reverse already completed external side effects.
