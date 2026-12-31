# Picture Export Instructions (`020-app/060-export/`)

Extends [../AGENTS.md](../AGENTS.md) for files inside `020-app/060-export/`.

## Scope Guard

- Keep only the code that turns the diagram on the screen into a picture file.

## Local Rules

- **Read only:** Never change the page, a class, or the view during an export.
- **Safe output:** Write every value with `tag` or `escapeXml`. Never copy markup or an unread attribute from the page. Never write `script`, `foreignObject`, `image`, `use`, or a link.
- **No library:** Add no capture or conversion package.
- **New look:** When a card, line, or label gets a new visual effect, teach the painters and run `npm run check:image-export`. It compares each picture with the screen.
