# Pi-Tek

## Project Blueprint and Vision

**Version:** 0.1 (Draft)  
**Status:** Foundational project document

Pi-Tek is a modular, multimodal, plugin-based AI agent platform for building enterprise assistants. This document defines the project's purpose, boundaries, architectural direction, and guiding principles. Detailed implementation specifications belong in subsequent documents under `docs/`.

---

## 1. Vision

Pi-Tek is a reusable foundation for intelligent agents that understand conversations, gather context, reason, use tools, and perform meaningful actions across enterprise systems.

Pi-Tek is not merely a chatbot. It is a platform for building specialized agents such as:

- ICT Helpdesk
- Service Desk Assistant
- AI Coding Agent
- Document and Knowledge Agent
- Monitoring Agent
- Camera and Vision Agent
- Workflow Agent
- CMMS Assistant
- Personal AI Assistant
- Future domain-specific agents delivered through plugins

All agents should share the same core runtime, conversation model, policy framework, and plugin ecosystem.

## 2. Mission

Build a secure, observable, and extensible AI platform that allows multiple intelligent assistants to operate across different business domains without duplicating their foundational infrastructure.

Pi-Tek should:

- provide natural, context-aware conversations;
- separate platform capabilities from business-specific behavior;
- support multiple models, runtimes, and communication channels;
- make enterprise actions permission-aware and auditable;
- support text, images, audio, video, and documents;
- enable new agents through reusable plugins rather than core modifications;
- remain suitable for self-hosted and controlled enterprise environments.

## 3. Philosophy

### 3.1 Conversation First

Pi-Tek should understand before it acts. A tool call is one possible outcome of a conversation, not the starting point.

```text
Understand
    ↓
Collect Context
    ↓
Identify Missing Information
    ↓
Reason
    ↓
Plan
    ↓
Request Approval When Required
    ↓
Execute Tool(s)
    ↓
Evaluate Result
    ↓
Respond
```

### 3.2 Human-like Interaction

An agent should be able to:

- understand user intent;
- infer relevant context without making unsafe assumptions;
- recognize missing information;
- ask only necessary questions;
- avoid repeatedly requesting information already provided;
- maintain continuity across a task or conversation;
- incorporate observations from media and documents;
- determine when sufficient information exists to act;
- explain outcomes in language appropriate to the user.

### 3.3 Enterprise Ready

Every consequential action should be:

- authenticated;
- authorized;
- permission-aware;
- auditable;
- observable;
- explainable;
- recoverable where practical;
- secure by default.

The language model may propose an action, but it must never be the authority that grants permission for that action.

## 4. Design Principles

### 4.1 Plugin First

Capabilities and domain-specific behavior should be implemented as plugins. The core must not accumulate business-specific logic.

Example plugins include:

- Active Directory
- Microsoft 365
- ServiceDesk Plus
- VMware
- Zabbix
- SharePoint
- WhatsApp
- Telegram
- Vision
- OCR
- Coding
- Database

### 4.2 Runtime Independent

Pi is the initial runtime implementation, not a permanent platform dependency. Pi-Tek should define a stable runtime interface and access Pi through an adapter.

```text
Pi-Tek Core
    ↓
Agent Runtime Interface
    ↓
Pi Adapter
```

Future runtimes may include a native Pi-Tek runtime or adapters for other agent runtimes. Replacing a runtime should not require rewriting plugins.

### 4.3 Model Independent

The platform should support configurable model providers, including:

- OpenAI
- Anthropic
- Gemini
- Azure OpenAI
- OpenRouter
- Ollama

Model selection should be based on task needs, policy, cost, latency, privacy, and deployment constraints.

### 4.4 Channel Independent

Agent behavior should remain consistent across channels such as web chat, WhatsApp, REST API, CLI, Telegram, or Discord. Channel adapters normalize input and output; they do not own agent reasoning.

### 4.5 Modular and Replaceable

Core subsystems should communicate through explicit contracts. Conversation, context, memory, planning, runtime, policy, media processing, and storage should be independently testable and replaceable.

### 4.6 Safe by Default

Read-only and low-risk operations may be automated according to policy. Mutating, sensitive, or critical operations require stronger controls and, where appropriate, explicit human approval.

## 5. Platform Architecture

```text
Users and External Channels
             │
             ▼
        Gateway Layer
             │
             ▼
    Conversation Engine
             │
             ▼
       Context Engine
             │
             ▼
        Memory Engine
             │
             ▼
       Planning Engine
             │
             ▼
       Policy / Approval
             │
             ▼
        Agent Runtime
             │
             ▼
        Plugin Runtime
             │
             ▼
      External Systems
```

Cross-cutting concerns include identity, security, configuration, telemetry, audit logging, error handling, and data governance.

## 6. Core Components

### 6.1 Gateway Layer

Receives and normalizes communication from supported channels.

Responsibilities:

- channel adapters;
- message normalization;
- delivery and streaming;
- attachments and media references;
- channel-specific identity mapping;
- rate limiting and transport-level validation.

### 6.2 Conversation Engine

Maintains the interaction between a user and an agent.

Responsibilities:

- sessions and conversation history;
- participant identity;
- conversation state;
- response generation and streaming;
- channel abstraction;
- task continuity.

### 6.3 Context Engine

Constructs the information required for the current reasoning step.

Responsibilities:

- intent and entity extraction;
- relevant-context selection;
- structured task state;
- missing-information detection;
- context summarization and compaction;
- provenance tracking.

### 6.4 Memory Engine

Provides distinct forms of memory with explicit retention and access policies:

- **Short-term memory:** the active conversation window;
- **Working memory:** current task state, decisions, plans, and intermediate results;
- **Long-term memory:** durable facts and organizational knowledge;
- **Episodic memory:** relevant prior conversations, actions, and outcomes.

Memory must not silently become authorization. Stored information remains subject to identity, access, retention, and privacy rules.

### 6.5 Planning Engine

Transforms an understood goal into a safe execution strategy.

Responsibilities:

- task decomposition;
- execution and tool planning;
- dependency ordering;
- missing-information checks;
- risk identification;
- approval planning;
- result evaluation and recovery planning.

### 6.6 Policy and Approval Engine

Evaluates whether an operation is permitted and whether human confirmation is required.

Responsibilities:

- identity- and role-based decisions;
- tool and resource policies;
- risk classification;
- approval requests and records;
- enforcement before execution;
- audit evidence.

### 6.7 Agent Runtime

Runs the reasoning loop and coordinates model interaction.

Responsibilities:

- model invocation;
- reasoning and tool-selection loop;
- structured tool calls;
- streaming;
- retries and self-correction;
- runtime event emission.

Phase 1 uses Pi through a runtime adapter. A native Pi-Tek runtime may be introduced later without changing the platform contracts.

### 6.8 Plugin Runtime

Discovers, validates, loads, configures, and executes plugins.

Responsibilities:

- plugin lifecycle;
- tools and skills registration;
- configuration and secrets references;
- permissions declaration;
- hooks and events;
- dependency and compatibility checks;
- execution isolation where required.

### 6.9 Observability and Audit

Provides operational visibility without exposing protected reasoning or sensitive data.

Responsibilities:

- structured logs and traces;
- metrics and health signals;
- tool execution records;
- approval history;
- failure diagnostics;
- data redaction and retention controls.

## 7. Conversation Lifecycle

```text
Receive Message
    ↓
Authenticate and Normalize
    ↓
Understand Intent
    ↓
Collect Context and Memory
    ↓
Update Structured Task State
    ↓
Is Information Missing?
    ├── Yes → Ask a Focused Question → Await Response
    └── No
         ↓
Is an Action Required?
    ├── No → Generate Response
    └── Yes
         ↓
Plan Tool Execution
         ↓
Evaluate Policy and Approval
    ├── Denied → Explain Safely
    ├── Approval Required → Request Approval
    └── Allowed
         ↓
Execute Tool(s)
         ↓
Validate and Interpret Results
         ↓
Update Context, Memory, and Audit Record
         ↓
Generate Response
```

The lifecycle may loop when a tool result introduces new information, an operation fails, or the agent needs a clarification. Each loop must remain bounded by policy, time, and resource limits.

## 8. Multimodal Pipeline

Pi-Tek should accept:

- text;
- images;
- audio;
- video;
- documents.

All input is normalized into structured observations before it enters conversation context.

```text
Incoming Content
       ↓
Validate and Store
       ↓
Select Media Processor
       ↓
Analyze / Transcribe / Extract
       ↓
Create Structured Observation
       ↓
Attach Provenance and Confidence
       ↓
Add to Conversation Context
```

For video, processing may combine audio transcription, frame extraction, vision analysis, and timeline summarization. For documents, processing may combine text extraction, OCR, layout understanding, and metadata parsing.

Media-derived observations should preserve source references and uncertainty. They should not be treated as verified facts without appropriate validation.

## 9. Plugin System

Every plugin should declare a predictable contract.

```text
plugin/
├── manifest
├── tools
├── skills
├── configuration
├── permissions
├── hooks
└── tests
```

A plugin manifest should identify at least:

- plugin name, version, and description;
- compatible platform and runtime versions;
- provided tools and skills;
- required configuration;
- requested permissions;
- secrets references;
- emitted and consumed events;
- health-check capabilities.

Plugins must be independently testable. Installation does not automatically grant execution authority; permissions are evaluated at runtime against the current user, resource, environment, and action.

## 10. Permission Model

Tools and operations should be classified by risk:

| Level | Meaning | Typical behavior |
| --- | --- | --- |
| `READ` | Retrieves non-sensitive information without changing state | May be automatic when policy permits |
| `WRITE` | Creates or changes recoverable state | Requires explicit authorization; approval may be required |
| `SENSITIVE` | Accesses protected data or performs high-impact changes | Strong authorization, audit, and usually approval required |
| `CRITICAL` | May cause destructive, irreversible, privileged, or production-wide impact | Explicit human approval and strict safeguards required |

Authorization decisions should consider:

- authenticated user and role;
- target resource and environment;
- plugin and tool identity;
- requested operation and parameters;
- data sensitivity;
- action reversibility;
- organizational policy;
- approval state.

The Policy Engine makes the final decision. Prompts and model outputs cannot bypass enforcement.

## 11. Knowledge Flow

Pi-Tek combines relevant sources into a bounded, traceable context rather than placing all available information into every prompt.

```text
Current Conversation
        +
User and Organization Context
        +
Working and Relevant Long-Term Memory
        +
Authorized Knowledge Sources
        +
Media Observations
        +
Available Tools and Policies
        ↓
Context Selection and Compaction
        ↓
Reasoning and Planning
        ↓
Response or Authorized Action
        ↓
Outcome, Provenance, and Memory Update
```

Knowledge retrieval must respect access control at query time. Responses should distinguish sourced facts, inferred conclusions, and uncertain observations when that distinction matters.

## 12. Development Philosophy

Pi-Tek development follows these priorities:

1. **Conversation first** — understand the user and context before acting.
2. **Plugin first** — keep domain capabilities outside the core.
3. **Build small** — prove narrow end-to-end flows before expanding.
4. **Runtime independent** — depend on contracts, not a single runtime implementation.
5. **Model independent** — choose providers through configuration and policy.
6. **Enterprise ready** — design identity, authorization, audit, and governance from the beginning.
7. **Human centered** — make interactions natural, transparent, and controllable.
8. **Self-hostable** — support controlled deployment and data boundaries.
9. **Observable** — make behavior and failures diagnosable.
10. **Testable** — test components, contracts, policies, plugins, and complete workflows.
11. **TypeScript first** — use strong types and explicit interfaces for the initial platform implementation.
12. **Secure by default** — grant the minimum capability required for each task.

## 13. Roadmap

### Phase 1 — Pi-Tek Core

Establish the smallest end-to-end platform foundation:

- conversation engine;
- plugin runtime;
- Pi runtime adapter;
- HTTP API;
- a read-only demonstration plugin;
- session continuity;
- basic policy checks, telemetry, and tests.

**Success criterion:** a user can hold a contextual conversation, the model can select an allowed plugin tool, the tool can execute safely, and its result can be explained to the user.

### Phase 2 — ICT Helpdesk

Build the first domain agent using plugins:

- ticket lookup and creation;
- Active Directory read operations;
- Microsoft 365 integration;
- asset information;
- approval-controlled write operations.

### Phase 3 — Multimodal Engine

Add normalized processing for:

- images and vision;
- documents and OCR;
- audio transcription;
- video timeline analysis;
- provenance-aware structured observations.

### Phase 4 — AI Coding Platform

Build a controlled software-engineering agent with:

- repository understanding;
- implementation planning;
- isolated workspaces;
- code editing;
- test and build execution;
- Git diff and review;
- approval-controlled pull-request workflows.

### Phase 5 — Enterprise Ecosystem

Expand reusable capabilities for:

- knowledge bases;
- monitoring and incident response;
- workflow assistance;
- CMMS;
- camera sampling;
- organizational automation;
- additional channels and runtimes.

Roadmap phases describe direction, not a promise to build every integration into the core. Each domain capability should remain a plugin or a product built on Pi-Tek.

## 14. Non-Goals

Pi-Tek is not intended to be:

- an LLM or model-training platform;
- a database;
- a ticketing system;
- a general-purpose workflow engine;
- an RPA platform;
- a replacement for systems of record;
- an unrestricted shell or automation environment;
- a system in which the model grants its own permissions;
- a collection of business-specific features embedded in the core.

Pi-Tek orchestrates intelligent conversations, contextual reasoning, plugins, policies, and enterprise actions. It integrates with specialized systems rather than replacing them.

## 15. Guiding Principle

> Pi-Tek should think before it acts.

Every action should follow understanding, relevant context gathering, reasoning, planning, policy evaluation, and—when required—human approval.

The objective is not to build the smartest chatbot. The objective is to build a natural, context-aware, secure, and extensible enterprise AI agent platform.
