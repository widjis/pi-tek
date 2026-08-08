# ADR-0008: Channel Extension Boundary

**Status:** Accepted
**Date:** 2026-08-08

## Context

Pi commonly adds external integrations through coding-agent extensions. A social messaging channel in Pi-Tek has a different trust boundary from a model-callable business capability: it authenticates inbound transport, binds an external sender, deduplicates delivery, and delivers responses.

Using the Plugin SDK for channels would mix model-callable capability permissions with gateway identity and delivery privileges.

## Decision

Pi-Tek channels are installable packages implementing `@pi-tek/channel-contracts`. They do not implement `@pi-tek/plugin-sdk` and are never presented to the model as tools.

The first adapters are CLI, Telegram, and WhatsApp. They may run in-process during development but retain lifecycle and message contracts that allow later worker or service isolation.

Transport verification establishes an external sender binding only. Trusted identity composition separately resolves that binding to a Pi-Tek actor, tenant, roles, and authentication level.

## Consequences

- Channel implementations remain replaceable and independently testable.
- Business plugins cannot receive gateway privileges by default.
- Channel packages can be distributed and discovered without becoming model-callable.
- Production use requires durable identity binding, deduplication, retry, secrets, and operational controls.
- Pi Chat is a reference implementation only and is not a Pi-Tek dependency.
