# Diagrams Instructions (`030-diagrams/`)

Extends [../AGENTS.md](../AGENTS.md) for files inside `030-diagrams/`. This file is the authoring contract for every diagram.

## Scope Guard

- Keep only diagram files (`NNN-<kebab-name>.json`), [010-schema.json](010-schema.json), and this folder's `README.md` and `AGENTS.md` here. Components belong in [../020-app/README.md](../020-app/README.md). Never add code, icons, or styles for one diagram.

## How to Design Readable Diagrams

- **Target compact `1.4:1–1.9:1` aspect ratio and `>= 75%` overview zoom:** Do not stretch more than 3–4 cards in one horizontal row. Wrap medium diagrams into balanced 2-row grids (pinning top-level row positions when needed) and tuck `placeholder` or tertiary nodes into an unused row or quadrant instead of extending the right edge into a wide ribbon.
- **Never open a revealing slide with a lonely 1-card void:** Put at least 2 connected nodes in `steps[0].show` so the opening frame reads immediately as an active flow. Put delayed replies in a final `showEdges`-only step.
- **Spread multi-branch outputs across distinct sides:** Give each outgoing branch its own `sourceHandle` on a separate edge (`left`/`bottom`/`right` for `"TB"` diagrams; `top`/`right`/`bottom` for `"LR"` diagrams), and give each incoming branch its own `targetHandle` so routed lines never stack or cross another label.
- **Open the hub on an everyday example:** Slide 1 shows a short process that a reader outside software understands, such as a pizza order. Slide 2 is the gallery. Arrange its linked cards in a balanced 3-column grid, so every bundled template and reference (`030`–`990`) stays readable (`>= 75%` zoom) beside a short welcome `textCard`. Link deeper subsystems via `opensDiagram` rather than cramming internal architecture onto one canvas.
- **Match the visual pattern to the subject:**
  - *Process or request flow:* `baseCard` flow with `animatedSvg` traffic and top or bottom return paths.
  - *Cloud, VPC, or zone topology:* Nested `labeledGroup` regions and zones with policy `edgeWithButton` rules.
  - *Entity-relationship or data model:* `databaseSchema` tables connected field-to-field (`"handle": "source"`, `"target"`, or `"both"`).
  - *Walkthrough presentation:* `slides` with `textCard` summaries and `steps` reveal.
- **Restrain status indicators:** Leave `status` off non-runtime, prose, and planned cards, and keep pulsing statuses (`active`, `warning`, `error`) below half of all cards.
- **Template Guide slide convention:** For reusable templates (`030`–`110`), keep Slide 1 free of authoring notes and put drivers, constraints, color/layout rationale, and adaptation instructions on a final `Template Guide` slide. Its `textCard` has `id: "template-guide"`, `tag: "NEXT STEP"`, and a title that names the diagram type, such as `Draw your own cloud diagram`. When adapting a template into a real diagram, rewrite or remove that slide so zero template boilerplate remains.

## Landing Hub and Help Links

- **One standalone diagram:** Open directly on that diagram. The viewer's built-in **`i`** button provides the website, how-to videos, GitHub repository, and licenses, and **`?`** lists shortcuts.
- **Two or more diagrams:** Keep [020-start-here-hub.json](020-start-here-hub.json) (lowest number opens first) with a welcome `textCard` pointing readers to **`?`** for shortcuts and **`i`** for how-to videos, docs, and licenses, plus one `opensDiagram` card per diagram.

## Starting a Clean User Workspace

Offer this once, when a user has their first own diagram beside the bundled samples. [README.md](README.md) marks each **bundled sample**.

1. Ask whether to work on a new Git branch, so `main` stays ready for updates from the original repository.
2. Ask whether to delete the samples. Keep [990-building-blocks.json](990-building-blocks.json), because it is the working reference for agents.
3. For each deleted sample, remove its line in [README.md](README.md), every sentence in this file that links to it, and every `opensDiagram` that names it, also in the building blocks reference. Replace its ID in the example commands of this file and of the [user guide](../010-docs/030-user-guide.md).
4. If the landing hub is gone, renumber the user's main diagram to `020-`, because the viewer opens the lowest number first. Change the file name, the `id`, and the links to it.
5. In the root [README.md](../README.md), update the opening step and remove or replace any sample tour video blocks that show deleted samples.
6. Run `npm run verify`. The navigation check skips scenarios whose sample is missing, and the docs check skips the screenshots. Do not run `npm run capture:docs`, because it needs every sample.

## Choose the Outcome

Decide what to build from the user's own words before you write any JSON. Users describe a goal and rarely name a feature.

| The user says something like | Build | JSON to write |
| :--- | :--- | :--- |
| "draw", "map", "document", "reference", "how it fits together" | **Diagram** | No `slides` |
| "a diagram I can also present", "for the wiki and the meeting" | **Diagram plus deck** | `slides`, and leave out `initialView` |
| "present", "slides", "deck", "walk them through" | **Deck** | `slides` and `"initialView": "slides"` |
| "one piece at a time", "build it up", "step by step", "don't show it all at once" | **Revealing deck** | A deck whose slides use [`steps`](#reveal-steps) |
| "click for detail", "zoom into", "start simple, then go deeper" | **Linked diagrams** | One file per level, joined by [`opensDiagram`](#links-between-diagrams) |

- **Do not add extras:** Use `steps` or `opensDiagram` only when the user's words ask for them. An ordinary deck shows each slide complete.
- **Default:** Without a hint, build a **Diagram** and offer a deck in your closing message. Edit this line to change the default for your repository.
- **Decide, then say so:** State the choice and the reason in one line before you build. For example: "Building a revealing deck, because you said 'one piece at a time'."
- **Ask only when it matters:** Ask one question when the words fit two outcomes that look clearly different. Otherwise decide, because the user can redirect you after your one-line statement.
- **Combine outcomes:** A request can need several rows. For example, "present it step by step and let people click into payments" needs a revealing deck and a linked diagram.
- **Same subject, new outcome:** When a diagram of the subject exists, add the slides to that file and leave out `initialView`. The diagram then still opens as the user knows it.
- **PDF requests:** Build the diagram or deck first. Then run `npm run export:pdf -- <diagram-id>` and give the user the path `exports/<diagram-id>.pdf`. Each PDF holds one diagram file, so export every linked diagram too. Tell the user that reveal steps print complete.
- **Follow the strongest words:** An explicit request, such as "no slides", overrides every row.

## Deterministic Authoring Workflow

Choose the outcome above, then follow these steps in order for every new or changed diagram:

1. Create or edit `<NNN>-<kebab-name>.json` in this folder. Give a new file the next free multiple of ten.
2. Add or update its one-line entry in [README.md](README.md).
3. Run `npm run layout -- <diagram-id>`, for example `npm run layout -- 020-start-here-hub`. It sizes and places every card in that file.
4. Run `npm run verify`. Fix each reported problem in the JSON, then repeat step 3.
5. Open every picture of the diagram in `.verify-artifacts/`: `<diagram-id>-overview.png`, and `<diagram-id>-slide-<n>.png` for each slide. A slide picture shows the last reveal step.
6. In each picture, confirm that every label clearly belongs to one line. Confirm that no line runs behind an unrelated card, and that the text is large enough to read. The checks cannot judge these points.

## Identifiers and Top-Level Fields

- **Document `id`:** Required. It equals the file name without `.json`, in the form `030-order-checkout`.
- **Document `madeWith`:** Optional credit for the tool. `npm run layout` writes it. Never type or edit it.
- **Document `title`:** Required.
- **Document `subtitle`:** Optional. The top bar shows it on wide windows.
- **Document `direction`:** Required. Use `"LR"` for flows from left to right, or `"TB"` for hierarchies from top to bottom.
- **Document `initialView`:** Optional. Use `"overview"` (the default) or `"slides"`, which opens slide 1 and needs `slides`.
- **Document `slides`:** Optional list of `{ id, title, targetIds, caption?, steps? }`. Each entry in `targetIds` names a node. A targeted `labeledGroup` includes every card inside it. All other cards fade.
- **Slide `steps`:** Optional list of two or more `{ show?, showEdges?, caption? }` entries. Each entry needs `show` or `showEdges`. See [Reveal Steps](#reveal-steps).
- **Other IDs:** Node, edge, and slide IDs use lowercase kebab-case. Each kind of ID is unique inside the file.

## Node Selection Matrix

| Node `kind` | Use When | Required Fields | Do Not Use For |
| :--- | :--- | :--- | :--- |
| `baseCard` | Concrete system, service, team step, queue, gateway, or decision point. | `id`, `kind`, `title` | Data table schemas, unbuilt future items, or outer containers. |
| `databaseSchema` | Table, record, or message whose fields are known. Write `to confirm` for a field type that the user did not give. | `id`, `kind`, `title`, `fields` (`[{ name, type, handle? }]`) | A table whose fields the user did not give. Use a `baseCard` instead of inventing fields. |
| `placeholder` | Planned, deferred, or future TBD capability (dashed border, muted style). | `id`, `kind`, `title` | Active production steps. |
| `labeledGroup` | Outer boundary grouping related nodes (cloud region, VPC, team lane, plane). | `id`, `kind`, `title` | Leaf steps or cards that carry edges directly. |
| `textCard` | Plain-text bulleted card for slide decks or concise contextual notes. | `id`, `kind`, `title`, `items` (`1–6` strings, `≤120` chars each) | Prose essays, Markdown tables, or code blocks. |

### Group Rules (`labeledGroup`)

- Assign child nodes using `"parentId": "<group-id>"`.
- Maximum **2 nested group levels**: `outerGroup -> innerGroup -> leaf` is valid; a third nested group (`g3 -> g2 -> g1`) or any cycle fails the schema check.
- Never connect an edge directly to a `labeledGroup`; always connect to concrete child nodes inside the group.
- Optional `"labelPosition"`: `"top-left"` (default), `"top-right"`, `"bottom-left"`, or `"bottom-right"`.

### Fields by Node Kind

The schema check rejects a field that has no effect on its node kind.

| Field | `baseCard` | `databaseSchema` | `placeholder` | `labeledGroup` | `textCard` |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `subtitle`, `tag`, `tone` | Card | Card | Card | Label | Card |
| `details`, `opensDiagram` | Yes | Yes | Yes | Yes | Yes |
| `tooltip` | Hover and drawer | Hover and drawer | Hover and drawer | Drawer only | Hover and drawer |
| `status` | Card | Card | Drawer only | Rejected | Card |
| `metric` | Card | Drawer only | Drawer only | Rejected | Drawer only |
| `appendix` | Outside the card | Outside the card | Outside the card | Rejected | Outside the card |
| `handles` | Yes | Yes, beside field ports | Yes | Rejected | Yes |
| `fields` | Rejected | Required | Rejected | Rejected | Rejected |
| `items` | Rejected | Rejected | Rejected | Rejected | Required |
| `labelPosition` | Rejected | Rejected | Rejected | Yes | Rejected |

- An `edgeWithNodeData` line repeats the `metric` of each of its two cards, or the `status` or `tag` when a card has none. It does so even where the card itself shows neither.
- A `placeholder` without a `tag` shows `Planned`.

## Copy Guidelines and Schema Hard Caps

Aim for the **recommended target**. The schema check rejects values beyond the **hard cap** and rejects blank text.

| Field | Recommended Target | Hard Cap |
| :--- | :--- | :--- |
| `doc.title` | 2–5 words | 2–64 chars |
| `doc.subtitle` | ≤12 words | ≤120 chars |
| `node.title` | ≤5 words | 1–64 chars; ≤8 words on non-group nodes |
| `node.subtitle` | ≤8 words | ≤80 chars |
| `node.tag` | 1–2 uppercase words (`AWS`, `API`) | ≤16 chars |
| `appendix.text` | ≤3 words (`SLA 15m`, `RPO < 1m`) | 1–40 chars |
| `tooltip` | 1 short sentence | ≤160 chars |
| `metric` | 1 short value (`p99 42ms`, `SLA 4h`) | ≤24 chars |
| `handle.id` | Short slug (`ok`, `breach`) | 1–40 chars, unique per node |
| `handle.label` | ≤12 chars, because the card widens for longer labels | ≤18 chars (required on `labeled` handles) |
| `handle.actionNote` | 1–2 sentences | ≤400 chars (required on `button` handles) |
| `schemaField.name` / `type` | Snake-case column / short type | `name` 1–32 chars (unique per node); `type` 1–24 chars |
| `edge.label` | 1–3 words | ≤28 chars |
| `edge.buttonLabel` | ≤18 chars | ≤24 chars (`edgeWithButton` requires `buttonLabel` or `label`, plus `details`) |
| `edge.durationSec` | `1.6`–`4.0` | `0.6`–`10` |
| `textCard.items` | 2–4 concise bullets | 1–6 items, each 1–120 chars |
| `slide.title` / `slide.caption` | Short title / 1 sentence | `title` 1–64 chars; `caption` 1–180 chars |
| `step.caption` | 1 sentence on what the new nodes add | 1–180 chars |

## Reveal Steps

Add `steps` to a slide to build its picture one part at a time:

```json
{
  "id": "request-path",
  "title": "Request Path",
  "targetIds": ["web-app", "api", "orders-db"],
  "steps": [
    { "show": ["web-app"], "caption": "A customer submits an order." },
    { "show": ["api"], "caption": "The API checks and prices the order." },
    { "show": ["orders-db"], "caption": "The database stores the order." }
  ]
}
```

- **Opening state:** The slide opens on step 1. A target that no step lists shows from the start.
- **List each node once:** Revealed nodes stay visible, so each step names only the nodes it adds.
- **Targets first:** Every node in `show` must also be in the slide's `targetIds`, directly or through a targeted group.
- **Lines follow cards:** An edge appears when both of its nodes are visible. List only the edges that must wait.
- **Late lines:** Add `showEdges` with edge IDs when a line must appear after its cards, such as a reply. A step can hold only `showEdges`: `{ "showEdges": ["reply"], "caption": "The bank approves the payment." }`.
- **Groups:** Listing a `labeledGroup` reveals its cards too. Never list a card in an earlier step than its group. To show an empty frame first, list the group in an early step and its cards in later steps.
- **Captions:** A step caption replaces the slide caption during that step.
- **Size:** Target about 6 nodes or fewer per slide, because the view frames all targets from the first step.
- **Shape:** Keep a single row to 3 or 4 cards. A longer row shrinks the text, so pin the cards in two rows or split the slide. The visual check rejects a slide whose text is too small.

[110-presentation-slide-layouts.json](110-presentation-slide-layouts.json) uses `steps` and `showEdges` on slides 3 and 4.

## Links Between Diagrams

Set `opensDiagram` on a node to open another diagram file when a reader wants more detail:

```json
{ "id": "payments", "kind": "baseCard", "title": "Payments", "opensDiagram": "040-payments-detail" }
```

- **Target:** Use the `id` of another file in this folder. Create that file in the same change, because the schema check rejects a missing target.
- **Every node kind** accepts `opensDiagram`, including `labeledGroup`.
- **No return link needed:** The viewer shows a `Back to` button and restores the reader's slide and step.
- **Overview first:** Keep the parent diagram readable on its own. Move extra detail into the linked file instead of repeating it.
- **When to use `details` instead:** Put a few sentences about one node in `details`. Use `opensDiagram` when the detail needs its own nodes and lines.

[020-start-here-hub.json](020-start-here-hub.json) links to every template pattern (`030`–`110`), including [080-orders-data-model.json](080-orders-data-model.json), [040-multi-az-vpc.json](040-multi-az-vpc.json), [060-microservices-event-driven.json](060-microservices-event-driven.json), [070-dual-path-rag-pipeline.json](070-dual-path-rag-pipeline.json), and [110-presentation-slide-layouts.json](110-presentation-slide-layouts.json).

## Utility Guidance

- **`status`:** `none`, `idle`, `active`, `loading`, `success`, `warning`, or `error`. Use it only when a card shows the state of a running system, because the card prints words such as `Idle` and `Healthy`. Leave it out on business slides, process steps, and plans. Keep pulsing states (`active`, `warning`, `error`) to fewer than half of the cards.
- **`appendix`:** A small label outside the card, `{ position, text }`. Prefer `"bottom"` inside a group, because the group label is usually at the top. Choose a side without a port, because a line must not run behind the note. Prefer `"top"` or `"bottom"` in an `LR` diagram, because lines use the sides.
- **`tooltip`:** One short sentence that appears on hover.
- **`details`:** Text or a list of texts for the detail drawer. Put owners, limits, and instructions here instead of on the card. Expand each abbreviation once.

## Semantic Tone Palette

Choose a tone by its meaning. In a diagram that shows no system state, such as a tour, use one or two tones to group related cards.

| Tone | Meaning |
| :--- | :--- |
| `neutral` | Default, supporting infra, placeholders, or metadata records. |
| `blue` | Primary ingress, active compute, API/gateway, or core workflow path. |
| `emerald` | Healthy, resolved, standby-ready, or successful completion states. |
| `amber` | Queued, degraded, warning, SLA-risk, or retry/handoff states. |
| `rose` | Critical failure, P1 escalation, breach, or failover trigger. |
| `violet` | Data schemas, state stores, or governance/policy nodes. |

## Handle Rules

Each entry in `handles` is an object:

```json
{ "id": "ok", "type": "source", "position": "right", "kind": "labeled", "label": "resolved" }
```

- Required keys: `id` (unique per node), `type` (`"source"` | `"target"`), `position` (`"left"` | `"right"` | `"top"` | `"bottom"`).
- Optional keys: `kind` (`"base"` default | `"labeled"` | `"button"`), `label`, `actionNote`.
- If a `baseCard`, `placeholder`, or `textCard` omits `handles`, the viewer creates `in` and `out` ports that match `direction` (`LR`: left and right; `TB`: top and bottom).

| Handle `kind` | Use When | Mandatory Rule |
| :--- | :--- | :--- |
| `base` | Single linear input or output port. | Default choice for pass-through links. |
| `labeled` | Node has 2+ outgoing or incoming branches (`ok`/`breach`, `read`/`write`). | `label` required; rendered inside the card edge. |
| `button` | Port triggers a notable policy, handoff, or escalation worth inspecting directly. | `actionNote` required; optional short `label` (defaults to `+`). |

### Matching Edges to Ports

- An edge names its ports with `sourceHandle` and `targetHandle`. Each must be the `id` of a port of that type on that node.
- A field with `"handle": "source"` has the port `<field.name>-out`. A field with `"handle": "target"` has `<field.name>-in`. `"both"` gives both.
- A card without `handles` has the ports `in` and `out`. A `databaseSchema` has no default ports.
- An edge without a port name uses the first matching port, in the order left, right, top, bottom. Field ports come before the others. Name the port when a node has more than one.

### Branches

- **Give each branch its own port:** Lines that leave one port share a path at first, so their labels are hard to assign.
- **Give a labeled line its own target port too:** Lines that end at one port share the last part of their path.
- **Spread the ports:** Use `"right"` for the main path, and `"top"` and `"bottom"` for the other branches of an `LR` card.
- **Avoid a shared path:** The visual check rejects lines from different ports that run on top of each other. It also rejects a line that runs through the label of another.

### Replies and Return Paths

An `LR` line that runs back to an earlier card starts on the right and crosses other lines. Give each reply its own ports on the bottom of both cards:

```json
{
  "nodes": [
    {
      "id": "shop",
      "kind": "baseCard",
      "title": "Shop",
      "handles": [
        { "id": "out", "type": "source", "position": "right" },
        { "id": "reply-in", "type": "target", "position": "bottom" }
      ]
    },
    {
      "id": "bank",
      "kind": "baseCard",
      "title": "Bank",
      "handles": [
        { "id": "in", "type": "target", "position": "left" },
        { "id": "reply-out", "type": "source", "position": "bottom" }
      ]
    }
  ],
  "edges": [
    { "id": "ask", "source": "shop", "sourceHandle": "out", "target": "bank", "targetHandle": "in", "label": "charge card" },
    { "id": "reply", "source": "bank", "sourceHandle": "reply-out", "target": "shop", "targetHandle": "reply-in", "label": "approved", "dashed": true }
  ]
}
```

- **Order nodes as people read them:** The layout keeps the order of `nodes` when a reply forms a loop.
- **List every port you use:** `handles` replaces the default `in` and `out` ports.
- **Use `"left"` and `"right"` in `TB` diagrams** for replies instead of `"bottom"`.
- **One line per pair of ports:** The schema check rejects a second edge between the same two ports, because one line would hide the other.

## Edge Selection Matrix

All edges accept `tone`, `dashed`, `label`, and `details`. Selecting any line opens its `details` in the drawer. An edge joins two different cards, never a group.

| Edge `kind` | Use When | Restraint & Enforced Rule |
| :--- | :--- | :--- |
| `standard` | Static dependency, ownership, fallback, or simple progression. | Default choice. Add a `label` when the direction alone is unclear. |
| `animatedSvg` | Live runtime traffic, active replication, or active escalation path. | Keep roughly 20–45% of edges animated so motion stays meaningful; never animate every edge. |
| `edgeWithButton` | Connection carries an important rule, protocol, SLA, or failover policy. | **Enforced:** requires `details` and at least one of `buttonLabel` or `label`. |
| `edgeWithNodeData` | Reader benefits from seeing live endpoint handoff values (`metric` or `status`). | **Enforced:** both `source` and `target` nodes must define `metric` or non-`none` `status`. |

## Layout and Pinning Rules

- Leave out `position`, `width`, and `height` on a new node. `npm run layout` writes them, and the schema check rejects a file without them.
- Pin a node (`"pinned": true` with a `position`) when the automatic order reads badly, such as multi-row grids or stacked swimlanes. Pin a top-level card or group first. Pin a card inside a group only when the order inside reads badly.
- A pinned node never moves. It grows when its content no longer fits, and a pinned group grows when a card leaves it on the right or at the bottom. Unpinned nodes make room for it. The layout removes a pin that has no `position`.
- To apply positions from Edit Layout, copy `position` and `pinned` from each entry into the node with the same `id`. Then run the layout.
- When a line would pass behind other cards, start it at the `"bottom"` or `"top"` of its card.

## Reference Example

[990-building-blocks.json](990-building-blocks.json) shows every node, port, and edge kind in one small file. [020-start-here-hub.json](020-start-here-hub.json) is the landing hub linking every diagram and slide template.

## Articulation

- Write titles, labels, and details in plain words for the people who will read the diagram. Use the past tense only for events that happened, such as an incident.
- **Multilingual support:** Users may prompt and request diagram titles, labels, slides, and details in any language (English, German, French, Spanish, Japanese, Chinese, Korean, and more), or ask to translate an existing diagram. Keep machine identifiers (`id`, `sourceHandle`, `targetHandle`, slide `id`, filename) lowercase ASCII kebab-case; write all reader-facing text in the requested language.
