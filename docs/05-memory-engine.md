# Pi-Tek Memory Engine

**Status:** Draft

## Purpose

Memory supplies relevant retained information without inserting all history into every prompt. It is governed knowledge, not an unrestricted transcript archive.

## Classes

| Class | Scope | Lifetime |
| --- | --- | --- |
| Short-term | Current conversation window | Session |
| Working | Active task progress and decisions | Task |
| Episodic | Prior events and outcomes | Policy-defined |
| Semantic | Durable verified facts | Policy-defined |

## Record

Each record contains a stable ID, tenant, subject, class, structured content, provenance, confidence, verification state, sensitivity, access attributes, timestamps, retention, and supersession state.

## Write Flow

~~~text
Candidate → Classify → Policy and Retention Check
→ Deduplicate or Resolve Conflict → Persist
→ Update Derived Index
~~~

The model proposes candidates; application rules decide what is stored.

## Retrieval Flow

1. Receive actor, task, purpose, and query.
2. Apply tenant and access filters before ranking.
3. Retrieve and rank by relevance, freshness, confidence, and source.
4. Remove revoked, expired, or superseded records.
5. Fit authorized records into the context budget.
6. Return them with provenance.

Authorization cannot be a post-filter after unrestricted vector search.

## Rules

- Conflicts are linked and resolved, not silently overwritten.
- Identity and permissions come from systems of record.
- Search and vector indexes are rebuildable derived data.
- Users can inspect, correct, or delete personal memory where policy permits.
- Deletion propagates to indexes and caches.

## Never Retain

- credentials or one-time passwords;
- model chain-of-thought;
- unrestricted tool output;
- sensitive media without a justified purpose;
- authorization artifacts beyond required retention.

## Evaluation

Measure relevant recall, unauthorized recall, stale facts, token efficiency, provenance completeness, deletion propagation, and cross-tenant isolation. Security failures outweigh recall gains.
