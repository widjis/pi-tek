# ADR-0002: Runtime-Independent Plugin System

**Status:** Accepted
**Date:** 2026-08-07

## Context

Pi-Tek must support unrelated domains such as ICT helpdesk, knowledge, monitoring, vision, coding, and future enterprise systems. Embedding these capabilities in the core would create tight coupling and an unsafe permission model.

## Decision

All domain capabilities are delivered through a versioned Pi-Tek Plugin SDK. Plugins declare tools, skills, hooks, configuration, compatibility, data classification, and requested permissions.

Plugin installation and capability discovery do not grant permission to execute. Policy is evaluated for every proposed action.

## Consequences

- The core remains domain-neutral.
- Capabilities can be released and tested independently.
- Manifest, schema, compatibility, and lifecycle infrastructure are required.
- High-risk plugins can move to isolated execution without changing their public contract.

## Alternatives Considered

### Add integrations directly to the core

Rejected because it couples platform releases to business systems and expands the trusted computing base.

### Use runtime-native tools as the plugin API

Rejected because plugins would become dependent on Pi or another runtime.
