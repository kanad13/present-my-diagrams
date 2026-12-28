# Edge Components Instructions (`020-app/020-edges/`)

Extends [../AGENTS.md](../AGENTS.md) for files inside `020-app/020-edges/`.

## Scope Guard

- Keep only components that draw a line here. Cards and ports belong in [../010-nodes/README.md](../010-nodes/README.md).

## Local Rules

- **Route:** Take every path and label position from [edgeRoute.ts](edgeRoute.ts), so all line kinds branch the same way.
- **Pause:** Draw a moving dot only while `animationsEnabled` from `useInteraction()` is true.
- **Colors:** Take line and arrow colors from [../tones.ts](../tones.ts).
- **Faded by a slide:** Treat an opacity of `0.25` or less as faded by a slide. Only then remove the dot, ignore the pointer, and leave the Tab order. Hover softening uses a higher opacity and must keep all three.
- **Test hooks:** Mark each label, button, badge, and dot with its `data-pmd-*` attribute, so the visual check can count them.
- **Articulation:** Write comments for maintainers who know React but not SVG routing.
