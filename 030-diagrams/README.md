# Example Diagrams (`030-diagrams/`)

## Purpose

Holds the example diagrams bundled into `dist/index.html`, the closed schema, and the drawing rules.

## Start Here

Read [120-authoring-rules.md](120-authoring-rules.md) and [010-schema.json](010-schema.json) before you create or change a diagram file.

## Contents

- [AGENTS.md](AGENTS.md): Conventions for the examples, and the workflow in this repository.
- [120-authoring-rules.md](120-authoring-rules.md): How to choose an outcome and write each field. The package prints it to a user's assistant.
- [010-schema.json](010-schema.json): Closed JSON Schema validating every diagram file.
- [020-start-here-hub.json](020-start-here-hub.json): Example: interactive landing hub. Slide 1 draws an everyday pizza order, Slide 2 links all 10 example and reference files (`030`–`990`), and Slide 3 shows how to draw your own diagram. The viewer opens it first.
- [030-c4-container.json](030-c4-container.json): Example: C4 Level 2 Container diagram (`labeledGroup` system boundary, external actors/systems, internal containers, protocol labels, and `About this example` slide).
- [040-multi-az-vpc.json](040-multi-az-vpc.json): Example: Multi-AZ High-Availability VPC topology (`VPC -> AZ 1/2`, subnet tiers via card tags, `edgeWithButton` failover rule, sync DB replication, and `About this example` slide).
- [050-multi-plane-cloud-app.json](050-multi-plane-cloud-app.json): Example: multi-plane cloud web app separating CI/CD, synchronous API traffic, and async telemetry enrichment into 3 horizontal bands with per-plane slides.
- [060-microservices-event-driven.json](060-microservices-event-driven.json): Example: event-driven microservices with `Service Bus` queue (`retry / DLQ` button handle), database-per-service fan-out, and a side `Platform & Observability` group.
- [070-dual-path-rag-pipeline.json](070-dual-path-rag-pipeline.json): Example: dual-path RAG and multimodal retrieval comparing managed vs. custom ingestion converging on a shared Knowledge Base and Asset Blob Store.
- [080-orders-data-model.json](080-orders-data-model.json): Example: entity-relationship schema (`customers`, `orders`, `order_items`, `payments`) with field-to-field PK/FK links, `cascade rule` button edge, and `to confirm` field marker.
- [090-cross-functional-swimlane.json](090-cross-functional-swimlane.json): Example: cross-functional swimlane workflow with 4 horizontal team lanes, zero-crossing rejection/report corridors, decision gates, and a rework loop.
- [100-release-promotion-policy.json](100-release-promotion-policy.json): Example: Git branching and release promotion policy with `edgeWithButton` gates, normal vs. hotfix reveal steps, and dashed cherry-pick backport return path.
- [110-presentation-slide-layouts.json](110-presentation-slide-layouts.json): Example: five Google-Slides-inspired deck layouts (summary, two-column comparison, stacked split diagram+text, progressive reveal, and roadmap grid).
- [990-building-blocks.json](990-building-blocks.json): Reference file for AI agents with one of every node, port, and edge kind, and a group that opens the hub. `present-my-diagrams example` prints any of these files.

## Navigation

- Parent: [../README.md](../README.md)
- Viewer components: [../020-app/README.md](../020-app/README.md)
- Offline layout script: [../040-scripts/README.md](../040-scripts/README.md)
- Verification suite: [../090-tests/README.md](../090-tests/README.md)
