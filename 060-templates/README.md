# Diagram Template Library (`060-templates/`)

## Purpose

Holds reusable, verified diagram templates and a handbook atlas compiled into a standalone offline viewer (`dist-templates/index.html`), separate from `dist/index.html` and the public demo site.

## Start Here

Run these commands from the repository root to lay out, verify, and open the template library:

```bash
npm run layout:templates
npm run verify:templates
```

Then double-click `dist-templates/index.html`. It opens **Diagram Template Handbook** first, with links (`Open`) to every template below.

## Contents

- [AGENTS.md](AGENTS.md): Local scope guard and rules for templates.
- [020-template-handbook.json](020-template-handbook.json): Catalog atlas (`opensDiagram` links to `030`–`070`), universal diagram quality drivers, constraints, and declined anti-patterns.
- [030-c4-container.json](030-c4-container.json): C4 Level 2 Container template (`labeledGroup` system boundary, external actors/systems, internal containers, explicit protocol labels).
- [040-cross-functional-swimlane.json](040-cross-functional-swimlane.json): Cross-functional swimlane workflow (4 horizontal `labeledGroup` lanes, decision cards with distinct-side handles, rework loop, zero-crossing rejection corridor).
- [050-multi-az-vpc.json](050-multi-az-vpc.json): Multi-AZ High-Availability VPC topology (outer `VPC` group, inner `AZ 1` / `AZ 2` groups, subnet tiers via `tag`, live ingress, failover rule button edge, sync replication).
- [060-multi-plane-cloud-app.json](060-multi-plane-cloud-app.json): Multi-plane cloud web app separating CI/CD build/deploy, synchronous user requests, and async telemetry enrichment into 3 `labeledGroup` bands with plane-isolation slides.
- [070-release-promotion-policy.json](070-release-promotion-policy.json): Git branching and release promotion policy (gates with `edgeWithButton`, step-by-step normal vs. hotfix reveal, dashed backport return path).

## Declined Reference Patterns

- **Literal Git commit graph (20+ unnamed commit dots):** Cards have a 256 px width floor, which shrinks overview zoom below readable size. Use [070-release-promotion-policy.json](070-release-promotion-policy.json) for policy rules or Mermaid `gitGraph` for commit history.
- **Vertical alternating linear timeline:** Produces a narrow single-column ribbon with no branching or containment. Use a Markdown table or a `textCard` slide deck for dated milestones.
- **Numbered pill lists and vertical chevrons:** Pure ornament without graph structure. Use a single `textCard` or plain Markdown bullets.

## Navigation

- Parent: [../README.md](../README.md)
- Authoring contract: [../030-diagrams/AGENTS.md](../030-diagrams/AGENTS.md)
- Decisions: [../010-docs/020-decisions.md](../010-docs/020-decisions.md#adr-140---separate-offline-template-library-bundle-in-dist-templates)
- Verification suite: [../090-tests/README.md](../090-tests/README.md)
