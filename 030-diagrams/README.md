# Diagrams & Template Library (`030-diagrams/`)

## Purpose

Holds every diagram and reusable presentation template bundled into `dist/index.html`, plus the closed schema and authoring contract.

## Start Here

Read [AGENTS.md](AGENTS.md) and [010-schema.json](010-schema.json) before creating or modifying any diagram JSON file.

## Contents

- [AGENTS.md](AGENTS.md): How to choose an outcome, write each field, maintain `Template Guide` slides, and check the result.
- [010-schema.json](010-schema.json): Closed JSON Schema validating every diagram file.
- [020-start-here-hub.json](020-start-here-hub.json): Bundled sample: interactive landing hub whose Slide 1 shows an orientation card and links all 10 template and reference files (`030`–`990`), with Slides 2 and 3 covering quality drivers and scope boundaries. The viewer opens it first.
- [030-c4-container.json](030-c4-container.json): Bundled sample: C4 Level 2 Container template (`labeledGroup` system boundary, external actors/systems, internal containers, protocol labels, and `Template Guide` slide).
- [040-multi-az-vpc.json](040-multi-az-vpc.json): Bundled sample: Multi-AZ High-Availability VPC topology (`VPC -> AZ 1/2`, subnet tiers via card tags, `edgeWithButton` failover rule, sync DB replication, and `Template Guide` slide).
- [050-multi-plane-cloud-app.json](050-multi-plane-cloud-app.json): Bundled sample: multi-plane cloud web app separating CI/CD, synchronous API traffic, and async telemetry enrichment into 3 horizontal bands with per-plane slides.
- [060-microservices-event-driven.json](060-microservices-event-driven.json): Bundled sample: event-driven microservices with `Service Bus` queue (`retry / DLQ` button handle), database-per-service fan-out, and a side `Platform & Observability` group.
- [070-dual-path-rag-pipeline.json](070-dual-path-rag-pipeline.json): Bundled sample: dual-path RAG and multimodal retrieval comparing managed vs. custom ingestion converging on a shared Knowledge Base and Asset Blob Store.
- [080-orders-data-model.json](080-orders-data-model.json): Bundled sample: entity-relationship schema (`customers`, `orders`, `order_items`, `payments`) with field-to-field PK/FK links, `cascade rule` button edge, and `to confirm` field marker.
- [090-cross-functional-swimlane.json](090-cross-functional-swimlane.json): Bundled sample: cross-functional swimlane workflow with 4 horizontal team lanes, zero-crossing rejection/report corridors, decision gates, and a rework loop.
- [100-release-promotion-policy.json](100-release-promotion-policy.json): Bundled sample: Git branching and release promotion policy with `edgeWithButton` gates, normal vs. hotfix reveal steps, and dashed cherry-pick backport return path.
- [110-presentation-slide-layouts.json](110-presentation-slide-layouts.json): Bundled sample: five Google-Slides-inspired deck layouts (summary, two-column comparison, stacked split diagram+text, progressive reveal, and roadmap grid).
- [990-building-blocks.json](990-building-blocks.json): Reference file for AI agents with one of every node, port, and edge kind, and a group that opens the hub. Keep it when you delete the samples.

To delete the samples, follow [Starting a Clean User Workspace](AGENTS.md#starting-a-clean-user-workspace).

## Navigation

- Parent: [../README.md](../README.md)
- Viewer components: [../020-app/README.md](../020-app/README.md)
- Offline layout script: [../040-scripts/README.md](../040-scripts/README.md)
- Verification suite: [../090-tests/README.md](../090-tests/README.md)
