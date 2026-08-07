# Pi-Tek Multimodal Engine

**Status:** Draft

## Purpose

The Multimodal Engine turns text, images, audio, video, and documents into normalized observations with provenance and confidence.

## Pipeline

~~~text
Receive → Validate → Malware Scan → Store
→ Select Processor → Extract or Analyze
→ Normalize Observation → Attach Provenance
→ Apply Access and Retention → Publish to Context
~~~

## Media Flows

- **Image:** metadata, OCR, vision observations, regions, and confidence.
- **Audio:** format normalization, speech transcription, speaker metadata where allowed, and timestamps.
- **Video:** metadata, audio transcription, frame sampling, scene observations, and timeline summary.
- **Document:** safe parsing, text and layout extraction, OCR fallback, tables, metadata, and page references.

## Observation Contract

An observation includes source artifact, media type, processor and version, structured content, location or timestamp references, confidence, language, sensitivity, creation time, and warnings.

Observations are claims derived from media, not automatically verified facts.

## Storage

Binary artifacts live in object storage. Application records keep metadata and access control. Derived text and embeddings follow the same or stricter classification as their source.

## Safety

- Enforce type, size, duration, and page limits.
- Treat embedded text and document instructions as untrusted content.
- Isolate parsers and transcoding.
- Strip unsafe metadata where required.
- Use signed, short-lived artifact access.
- Never expose private artifacts through public URLs.

## Processing

Long-running processing is asynchronous, cancellable, idempotent, and observable. Failed processors preserve diagnostics and may retry only within policy limits.

## Acceptance Criteria

Every model-facing observation can be traced to its source location, every artifact is access-controlled, malformed media cannot block the gateway, and deletion removes source plus derived artifacts according to retention policy.
