# Pi-Tek Policy Engine

**Status:** Draft

## Purpose

The Policy Engine is the sole authority deciding whether a proposed capability may execute. Its outcomes are ALLOW, DENY, or REQUIRE_APPROVAL.

## Decision Input

- authenticated actor and roles;
- tenant and environment;
- plugin, tool, version, and risk level;
- validated arguments and target resources;
- conversation and task purpose;
- data classification;
- current approval;
- time, network, and organizational constraints.

Model text is not trusted identity or authorization evidence.

## Risk Levels

| Level | Default posture |
| --- | --- |
| READ | Automatic only when scope and data policy allow |
| WRITE | Authorization required; approval may be required |
| SENSITIVE | Strong authentication, audit, and usually approval |
| CRITICAL | Explicit human approval and strict safeguards |

## Evaluation

~~~text
Tool Proposal → Schema Validation → Identity and Scope
→ Resource Policy → Risk Policy → Approval Check
→ ALLOW / DENY / REQUIRE_APPROVAL
~~~

Missing or failed policy evaluation denies execution.

## Approval Binding

Approval binds actor, approver, tool version, normalized argument digest, target resource, environment, expiry, and allowed execution count. Parameter or target changes invalidate it.

## Enforcement

Policy is enforced immediately before execution, not only during planning. Workers revalidate signed decision references and current expiry. External service APIs should independently enforce actor scope for defense in depth.

## Sensitive Output

Authorization to invoke a tool does not automatically authorize all output. Results pass through field-level filtering and redaction before reaching the model, user, logs, or memory.

## Audit

Record proposal, decision, policy version, reasons, approval lifecycle, execution correlation, and final outcome. Never record secrets or unrestricted payloads.

## Testing

Use decision tables and default-deny tests. Cover role boundaries, self-versus-other access, tenant isolation, expiry, parameter mutation, replay, output redaction, and unavailable policy infrastructure.
