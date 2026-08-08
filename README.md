# Pi-Tek

Pi-Tek is an independent, modular, multimodal, plugin-based AI agent platform for building secure enterprise assistants.

It is designed for conversation-first interaction: understand the request, collect authorized context, identify missing information, plan, evaluate policy, obtain approval when required, execute through plugins, and explain the result.

## Status

Pi-Tek is in its architecture and foundation phase. The repository began from the Pi codebase, which supplies the initial model and agent-runtime foundation. Pi is accessed as a replaceable runtime adapter; it does not define Pi-Tek's product boundary.

See [ADR-0004](docs/ADR/0004-independent-product.md) for the independence decision.

## Start Here

1. Read the [Project Blueprint](docs/00-vision.md).
2. Read the [System Overview](docs/01-system-overview.md).
3. Review the [Architecture](docs/02-architecture.md).
4. Use the [Documentation Index](docs/README.md) to find subsystem specifications.
5. Follow [AGENTS.md](AGENTS.md) before making changes.

## Platform Direction

~~~text
Channels
   ↓
Gateway and Conversation
   ↓
Context, Memory, and Planning
   ↓
Policy and Approval
   ↓
Runtime Adapter
   ↓
Plugin Runtime
   ↓
Enterprise Systems
~~~

Pi-Tek owns the conversation, policy, plugin, memory, multimodal, and platform contracts. Models, channels, databases, infrastructure systems, and Pi are replaceable integrations.

## Documentation

The docs directory is the source of truth for product scope and architecture.

- [Vision](docs/00-vision.md)
- [System overview](docs/01-system-overview.md)
- [Architecture](docs/02-architecture.md)
- [Plugin SDK](docs/03-plugin-sdk.md)
- [Conversation engine](docs/04-conversation-engine.md)
- [Memory engine](docs/05-memory-engine.md)
- [Runtime adapter](docs/06-runtime-adapter.md)
- [Policy engine](docs/07-policy-engine.md)
- [Multimodal engine](docs/08-multimodal-engine.md)
- [Agent lifecycle](docs/09-agent-lifecycle.md)
- [Implementation roadmap](docs/10-implementation-roadmap.md)
- [Coding standards](docs/11-coding-standards.md)
- [Project integration](docs/12-project-integration.md)
- [Inherited code audit](docs/13-inherited-code-audit.md)
- [Upstream adoption and attribution](docs/14-upstream-adoption.md)
- [Development API contract](docs/openapi.yaml)
- [Channel adapters](docs/15-channel-adapters.md)
- [Identity, approval, and execution foundations](docs/16-identity-approval-execution.md)

## Repository State

The current repository still contains inherited Pi packages:

| Package area | Current role |
| --- | --- |
| AI provider abstraction | Initial model integration foundation |
| Agent core | Initial Pi runtime implementation |
| Telemetry | Reusable observability foundation |
| Protocol, client, and server | Candidates for review and selective reuse |
| Coding agent and TUI | Inherited capabilities, not Pi-Tek's product architecture |

The target Pi-Tek package topology is documented in [Architecture](docs/02-architecture.md). Migration is incremental; inherited code is not removed until Pi-Tek-owned replacements or adapters exist.

## Development

The inherited workspace currently uses Node.js and npm:

~~~bash
npm install --ignore-scripts
npm run check
./test.sh
~~~

Do not assume every inherited build, release, or publishing workflow is a Pi-Tek workflow. Use the active roadmap phase and relevant package instructions.

## Upstream Policy

The upstream Pi remote is retained for selective review. Pi-Tek does not continuously merge upstream main. Useful security, correctness, and provider-compatibility changes may be cherry-picked or ported after review and verification.

## License and Attribution

The repository contains software inherited from Pi under the MIT License. Preserve applicable copyright, license, and attribution notices as Pi-Tek evolves.

See [LICENSE](LICENSE).
