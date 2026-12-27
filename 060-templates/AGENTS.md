# Template Library Instructions (`060-templates/`)

Extends [../AGENTS.md](../AGENTS.md) for files inside `060-templates/`. Every template also follows the authoring contract in [../030-diagrams/AGENTS.md](../030-diagrams/AGENTS.md).

## Scope Guard

- Keep only template diagram files (`NNN-<kebab-name>.json`) plus this folder's `README.md` and `AGENTS.md` here.
- Never place user diagrams or bundled demo samples here. User diagrams belong in [../030-diagrams/README.md](../030-diagrams/README.md).
- Templates build into `dist-templates/index.html` through `npm run build:templates`. Never bundle them into `dist/index.html` or `dist-site/`.

## Template Rules

- **Open on the handbook:** [020-template-handbook.json](020-template-handbook.json) stays the lowest-numbered file so `dist-templates/index.html` opens on the catalog and universal principles.
- **Keep Slide 1 pure:** Exclude the `Template Guide` `textCard` from Slide 1 so the diagram renders cleanly for readers and blind comprehension checks.
- **Dedicated Guide slide:** Give each pattern template (`030`–`070`) a final `Template Guide` slide holding one `textCard` (`id: "template-guide"`, `tag: "TEMPLATE GUIDE"`, `tone: "neutral"`). Keep concise summary bullets on the card and place full drivers, constraints, color/layout rationale, and adaptation instructions in `details`.
- **Replace when adapting:** When copying a template into `030-diagrams/`, remove or rewrite the `Template Guide` card and slide for the target system's real context. Leave no leftover template names or boilerplate.
- **No duplicate schema limits:** Link to [../030-diagrams/AGENTS.md](../030-diagrams/AGENTS.md) instead of repeating character caps inside template notes.
- **Verify separately:** After editing any file here, run `npm run layout:templates && npm run verify:templates`, then inspect every PNG in `.verify-artifacts/templates/`.
