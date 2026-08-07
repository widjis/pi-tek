# Pi-Tek Project Integration Specification

**Status:** Draft
**Depends on:** [Architecture](02-architecture.md), [Plugin SDK](03-plugin-sdk.md), [Policy Engine](07-policy-engine.md), [ADR-0005](ADR/0005-centralized-project-integration.md)

## 1. Purpose

This specification defines how an external application, service, or source repository is registered with Pi-Tek and exposed as controlled agent capabilities.

Pi-Tek runs as a centralized platform. External projects retain ownership of their business logic and data. They integrate through versioned APIs, webhooks, queues, plugins, or repository connectors rather than embedding Pi-Tek Core.

## 2. Design Goals

- Register projects without changing Pi-Tek Core.
- Discover API capabilities without automatically enabling them.
- Separate technical API shape from business meaning and authorization.
- Keep credentials environment-specific and outside source control.
- Activate read and write capabilities progressively.
- Detect contract drift and block incompatible operations safely.
- Preserve project ownership and defense-in-depth authorization.
- Support future UI, CLI, and API onboarding through the same domain workflow.

## 3. Non-Goals

Project registration does not:

- make every OpenAPI operation available to a model;
- transfer business logic or source-of-record ownership to Pi-Tek;
- allow Pi-Tek policy to replace authorization in the project API;
- grant repository write, deployment, or production access automatically;
- treat documentation as executable permission;
- require every project to import Pi-Tek Core.

## 4. Integration Package

The preferred integration package contains:

~~~text
project-repository/
├── pi-tek.project.yaml
├── AGENTS.md
├── README.md
└── docs/
    ├── openapi.yaml
    ├── functional-specification.md
    ├── workflow-specification.md
    ├── status-definitions.md
    └── integration-guide.md
~~~

Only the manifest and an integration contract are required for registration. Other documents become required when the related behavior exists.

## 5. Project Manifest

The file pi-tek.project.yaml declares integration intent. It is versioned, schema-validated, and contains no secret values.

Example:

~~~yaml
schemaVersion: 1

project:
  id: preventive-pilot
  name: Preventive Pilot
  description: PRF and preventive-maintenance proposal platform

ownership:
  team: engineering
  contact: preventive-pilot-owner

integration:
  openapi:
    path: docs/openapi.yaml

documentation:
  businessRules:
    - docs/functional-specification.md
    - docs/workflow-specification.md
    - docs/status-definitions.md

capabilities:
  - operationId: getProposalByPrf
    enabled: true
    risk: READ

  - operationId: updateProposal
    enabled: false
    risk: WRITE
    approval: required

  - operationId: submitProposal
    enabled: false
    risk: SENSITIVE
    approval: required

dataPolicy:
  modelVisible:
    - proposalNumber
    - title
    - description
    - projectArea
    - status
    - validationErrors

  restricted:
    - internalCost
    - approverNotes
    - employeePersonalData
~~~

The final schema is published as a versioned Pi-Tek protocol contract before implementation.

## 6. Registration Inputs

A registration request may supply:

- project identity and owner;
- one or more environments;
- manifest location or uploaded manifest;
- OpenAPI document or URL;
- repository location and branch;
- documentation roots;
- webhook callback;
- event queue binding;
- plugin package;
- desired activation mode.

Repository access is optional for ordinary business API integration. It is required only for repository documentation synchronization or coding-agent work.

## 7. Environment Model

One logical project can have multiple isolated environments:

~~~text
preventive-pilot
├── development
├── staging
└── production
~~~

Each environment owns separate:

- base URLs;
- credential references;
- capability activation;
- policy bindings;
- webhook secrets;
- contract versions;
- health and verification status;
- rate and resource limits.

Production credentials cannot be reused automatically in development or staging.

## 8. Registration Lifecycle

~~~text
DRAFT
  ↓
VALIDATING
  ├── failure → INVALID
  ↓
REVIEW_REQUIRED
  ↓
SANDBOX
  ↓
ACTIVE_READ_ONLY
  ↓
ACTIVE_CONTROLLED

Any active state → SUSPENDED → active state
Any nonterminal state → ARCHIVED
Contract incompatibility → REVIEW_REQUIRED or SUSPENDED
~~~

State transitions are application decisions. The model cannot activate, suspend, or archive a project.

## 9. Registration Workflow

### 9.1 Create Project

An administrator creates the logical project, assigns ownership, and declares its environments. Project IDs are stable, globally unique within the Pi-Tek deployment, and cannot be silently reassigned.

### 9.2 Register Sources

Pi-Tek records integration source references. Content from repositories, OpenAPI descriptions, and documentation is untrusted until validated and authorized.

### 9.3 Validate Contracts

Validation checks:

- manifest schema and version;
- OpenAPI syntax and supported version;
- unique and stable operationId values;
- input and output schemas;
- authentication declarations;
- TLS and endpoint restrictions;
- documentation references;
- capability-to-operation matches;
- unsupported write or streaming behavior;
- idempotency metadata for writes;
- policy requirements for sensitive operations.

Critical validation errors prevent review and activation.

### 9.4 Discover Capabilities

Each eligible OpenAPI operation becomes a disabled capability candidate.

~~~text
OpenAPI operation
  ↓
Normalized operation contract
  ↓
Capability candidate: DISCOVERED and DISABLED
~~~

Discovery does not grant the runtime access to the operation.

### 9.5 Classify Risk

The project owner proposes risk classification. Pi-Tek policy administration reviews it.

| Risk | Typical operation | Initial posture |
| --- | --- | --- |
| READ | Retrieve or search authorized information | Disabled until reviewed |
| WRITE | Create or update recoverable state | Disabled; approval policy reviewed |
| SENSITIVE | Protected data or high-impact change | Disabled; strong controls required |
| CRITICAL | Privileged, destructive, or production-wide action | Disabled by default |

Pi-Tek may raise a declared risk level. Lowering it requires an explicit reviewed decision.

### 9.6 Configure Identity and Credentials

Manifests reference authentication schemes, not values. Environment credentials are resolved from a secret manager.

Supported patterns may include:

- service account;
- OAuth client credentials;
- short-lived delegated token;
- signed request;
- mutual TLS.

Pi-Tek passes trusted actor context separately from model-controlled arguments. The project API independently validates the service identity and actor authorization.

### 9.7 Configure Policy and Output Filtering

Policy binds actor roles, tenant, purpose, capability, operation version, target resource, environment, risk, and approval requirements.

Output policy determines which fields may enter:

- model context;
- user response;
- logs and telemetry;
- audit evidence;
- memory.

Permission to invoke an operation does not grant unrestricted access to its response.

### 9.8 Sandbox and Contract Tests

Before activation, Pi-Tek verifies:

- authentication and connectivity;
- response conformance;
- unauthorized access rejection;
- missing-resource behavior;
- timeout and cancellation;
- output redaction;
- idempotency for writes;
- webhook signature verification;
- health and failure reporting.

Write tests run in development or staging unless an explicitly reviewed production-safe test exists.

### 9.9 Human Review

The review package includes:

- discovered, enabled, and disabled capabilities;
- risk classifications;
- policy bindings;
- credential health without credential values;
- data exposure and redaction;
- contract-test evidence;
- remaining warnings;
- owner and administrator approvals.

### 9.10 Progressive Activation

The first activation mode is normally ACTIVE_READ_ONLY. Write capabilities are activated individually after write, approval, idempotency, audit, and recovery challenges pass.

Activation is scoped by project and environment.

## 10. Runtime Capability Selection

Pi-Tek applies four filters before exposing capabilities to a runtime:

~~~text
Discovered project capabilities
        ↓ activation filter
Enabled environment capabilities
        ↓ actor and policy filter
Capabilities allowed for the actor
        ↓ task relevance filter
Capabilities presented to the runtime
~~~

The runtime receives only the minimum relevant schemas. It never receives credentials or administrative registration operations.

## 11. OpenAPI Import Rules

OpenAPI explains how an API is called. It does not independently define when an operation is appropriate or authorized.

Import requirements:

- stable operationId for every exposed operation;
- explicit request and response schemas;
- declared authentication;
- bounded payload sizes;
- documented error responses;
- idempotency contract for retryable writes;
- no automatic activation;
- no direct credential generation;
- no assumption that GET is always non-sensitive or side-effect free.

Generated clients and tool descriptors are derived artifacts. The reviewed capability record is authoritative.

## 12. Webhooks and Events

Projects may notify Pi-Tek through signed webhooks or an event queue.

Each event binding declares:

- versioned event type;
- producer project and environment;
- schema;
- signature or transport identity;
- replay window and deduplication key;
- data classification;
- permitted downstream effects.

Inbound events do not bypass policy. An event may create context or a task but cannot directly authorize a sensitive action.

## 13. Repository Connector

A repository connector supports:

- documentation synchronization;
- contract discovery;
- version and digest tracking;
- coding-agent isolated workspaces.

Repository registration does not grant write access. Read, branch, commit, push, pull request, and deployment are separately declared and authorized capabilities.

## 14. Contract Synchronization

Pi-Tek records a version and digest for every imported manifest and OpenAPI document.

~~~text
New digest detected
  ↓
Generate semantic contract diff
  ↓
Classify compatible or incompatible
  ↓
Disable or suspend affected incompatible capabilities
  ↓
Request review
  ↓
Run contract and policy tests
  ↓
Activate reviewed version
~~~

Removed operations, changed authentication, narrowed responses, new required fields, and changed side effects are treated as potentially breaking.

## 15. Suspension and Archival

A project or environment may be suspended for:

- contract incompatibility;
- authentication failure;
- owner request;
- security incident;
- repeated policy or conformance failure;
- unavailable dependency;
- expired ownership or review.

Suspension prevents new capability execution but preserves required configuration, audit, and investigation records. Archival removes the project from active selection and follows retention policy.

## 16. Registration Interfaces

Dashboard, CLI, and API clients use the same application workflow.

Possible CLI shape:

~~~bash
pi-tek project register ./pi-tek.project.yaml
pi-tek project validate preventive-pilot --environment development
pi-tek project capabilities preventive-pilot
pi-tek project activate preventive-pilot --environment development --mode read-only
pi-tek project suspend preventive-pilot --environment development
~~~

This command shape is illustrative and does not freeze the implementation API.

## 17. Audit Requirements

Audit records cover:

- registration and ownership changes;
- source and contract digests;
- validation results;
- capability classification and activation;
- credential-reference changes without values;
- policy and output-filter changes;
- sandbox evidence;
- approval and reviewer identity;
- suspension, reactivation, and archival;
- synchronization and compatibility decisions.

## 18. Minimum Viable Registration

The first implementation requires:

1. local manifest input;
2. local or URL-based OpenAPI input;
3. schema and operation validation;
4. capability discovery in disabled state;
5. manual risk and output review;
6. secret reference configuration;
7. read-only contract tests;
8. manual activation;
9. contract digest tracking;
10. audit events.

A complete graphical dashboard, automatic write activation, plugin marketplace, and arbitrary event brokers are deferred.

## 19. Acceptance Criteria

- Importing an OpenAPI document activates no operation automatically.
- A capability unavailable to the actor never reaches the runtime.
- Credential values never enter project manifests, prompts, logs, or audit records.
- Production and non-production environments remain isolated.
- Project API authorization independently rejects an unauthorized actor.
- Contract drift suspends or returns affected operations to review safely.
- Read-only activation cannot execute write, sensitive, or critical operations.
- Every active capability has owner, contract version, risk, policy, and verification evidence.
