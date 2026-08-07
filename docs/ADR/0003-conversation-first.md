# ADR-0003: Conversation-First Interaction

**Status:** Accepted
**Date:** 2026-08-07

## Context

Enterprise requests are often ambiguous, contextual, and sensitive. Immediate tool execution can target the wrong resource, repeat questions, or bypass necessary clarification and approval.

## Decision

Pi-Tek follows a conversation-first lifecycle: understand, gather authorized context, identify missing information, plan, evaluate policy, obtain approval when required, execute, evaluate, and respond.

Tool invocation is an outcome of understanding, not the default response to a message.

## Consequences

- Pi-Tek can provide more natural, context-aware interactions.
- The platform requires explicit task state and clarification handling.
- Simple requests may involve more orchestration, so latency must be measured.
- Policy remains deterministic even though natural-language understanding uses a model.

## Alternatives Considered

### Direct tool routing from intent classification

Useful for narrow deterministic commands but rejected as the general platform model because it does not handle conversational ambiguity or multi-step work.

### Let each plugin manage its own conversation

Rejected because behavior, memory, identity, and safety would become inconsistent across capabilities.
