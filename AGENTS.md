# PresentMyDiagrams: Repository Instructions

## Where Things Live

| Path                                                   | Role                                                                |
| :----------------------------------------------------- | :------------------------------------------------------------------ |
| [README.md](README.md)                                 | Project overview, scope boundaries, map, and setup/run entrypoints. |
| [010-docs/010-plan.md](010-docs/010-plan.md)           | Active milestone, observable acceptance checks, and next action.    |
| [010-docs/020-decisions.md](010-docs/020-decisions.md) | Project baseline context and active architectural decisions.        |
| [030-diagrams/120-authoring-rules.md](030-diagrams/120-authoring-rules.md) | Drawing rules for every diagram. The package prints them to users. |
| [090-tests/README.md](090-tests/README.md)             | Every check, what it proves, and when to run it.                    |

## Instruction Hierarchy

- This root `AGENTS.md` defines repository-wide agreements only.
- Every directory and subdirectory carries its own `README.md` (index) and `AGENTS.md` (local scope guard and rules). Directories that a tool owns, such as `.github/`, and ignored output are exempt.
- Before editing inside any directory, read this root file **plus** every `AGENTS.md` along the path to the target file. Local `AGENTS.md` files refine parent rules and never repeat them.

## Drawing Requests

When a user asks for a diagram, slides, or a presentation, start with [Choose the Outcome](030-diagrams/120-authoring-rules.md#choose-the-outcome). It maps everyday words to a diagram, a deck, a step-by-step reveal, or linked diagrams.

## Working Agreements

- **Start of turn:** Read [010-docs/010-plan.md](010-docs/010-plan.md), [010-docs/020-decisions.md](010-docs/020-decisions.md) (checking every `Revisit when` trigger against current state), recent `git log`, and every `AGENTS.md` along the target path. Fix stale state before adding new content.
- **Stay in this repository:** Read files outside this folder only when the user names them. When a request lacks facts, ask the user or mark the detail "to confirm".
- **Numbering and layout:** Number directories, Markdown files, diagrams, scripts, tests, and images in increments of ten (`010-`, `020-`, `030-`) with lowercase kebab-case names. Viewer source files keep their component names, and the [demo video scripts](040-scripts/120-demo-video/README.md) keep their upstream names. `README.md`, `AGENTS.md`, and root configuration files stay unnumbered. Keep other files out of the root.
- **Living present-tense prose (zero changelogs):** Write all docs, plans, and decisions in active present tense describing the current state only. Never write past-tense origin stories, manual `Last verified:` headers, or superseded-decision logs inside living files. For example, write "the viewer uses X", never "previously X, now Y". Git history holds change rationale and verification dates.
- **One home per fact:** Store each boundary, rule, contract, or specification in one canonical file and link to it with portable relative Markdown links.
- **Consequential choices:** Record or update enduring scope, architectural, or policy decisions in [010-docs/020-decisions.md](010-docs/020-decisions.md) before implementing dependent changes.
- **After an increment:** Keep [010-docs/010-plan.md](010-docs/010-plan.md) strictly forward-looking, update affected `README.md` indexes, and pass every check in [090-tests/README.md](090-tests/README.md).
- **Website:** A push to `main` publishes [presentmydiagrams.com](https://presentmydiagrams.com). Show the owner a [local preview](050-site/README.md#start-here), and push only after their yes.
- **Notes-only push:** A push can change only files that neither the website nor the npm package reads, such as the plan, decisions, test notes, and this file. End the newest commit subject of that push with `[skip ci]`. GitHub then runs no test, publish, or deploy job, so run `npm run verify` yourself first.
- **End of turn:** Leave `Next action` in [010-docs/010-plan.md](010-docs/010-plan.md) concrete and runnable with zero prior context. Then commit verified changes locally, unless the active request explicitly defers commits or forbids pushing.

## Demo videos

After a visible change:

1. Run `node 040-scripts/120-demo-video/record.mjs`.
2. Open every `exports/videos/*-sheet-*.png`.
3. Run `node 040-scripts/120-demo-video/publish.mjs`. It previews and uploads nothing.
4. After the owner approves the upload, run `node 040-scripts/120-demo-video/publish.mjs --yes`.

After the videos are recorded, run `node 040-scripts/140-copy-video-posters.mjs` so the website stills match them.

What each video shows is in `demo-video.config.mjs`. Never edit a video address by hand.

## Writing & Articulation Standard

- Write plain, direct engineering English. Aim near Gunning Fog 10 as an informal guide.
- Put one main idea in each active, present-tense sentence. Start with the actor and the action, and use imperative verbs for instructions.
- Keep causal links explicit. Keep most sentences under 25 words, and vary their length. Split a tangled sentence instead of dropping a qualifier.
- Break noun stacks longer than three words ("rotation policy for API keys", not "API key rotation configuration policy"). Prefer verbs to nouns ("verify the key", not "perform verification of the key").
- Choose concrete verbs and measurable claims. Write `use`, not `utilize`, and `to`, not `in order to`. State the exact guarantee instead of praise such as `robust` or `seamless`. Keep words that have an exact technical meaning.
- State points directly. Cut setup sentences, "not just X, but Y" formulas, ornamental metaphors, and em dashes. Keep negation for real limits.
- Use American English spelling (`organization`, `behavior`, `labeled`, `canceled`, `minimize`) unless quoting a verbatim legal or external source.
- Define unfamiliar acronyms at first use and keep technical terms exact.

## Code Comments

- Start each module with a header that states its purpose, and its approach or invariants when they are not obvious.
- Document every exported function, and any other function whose behavior is not obvious from its name.
- Explain why, never what the next line does. Give a reason for each spacing or timing constant.

## Verification

Run the full suite before you complete any change. [090-tests/README.md](090-tests/README.md) lists the parts and the faster checks to use while you work:

```bash
npm run verify
```
