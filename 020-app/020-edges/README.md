# Custom Edges (`020-app/020-edges/`)

## Purpose

Draws the lines that need more than React Flow's standard edge, including lines that share a port.

## Start Here

Read [index.ts](index.ts) for the registered edge kinds.

## Contents

- [AGENTS.md](AGENTS.md): Scope guard and rules for edge components.
- [index.ts](index.ts): Maps each edge kind to its component.
- [AnimatedSvgEdge.tsx](AnimatedSvgEdge.tsx): Line with a moving dot.
- [EdgeWithButton.tsx](EdgeWithButton.tsx): Line with a button that opens its details.
- [EdgeWithNodeData.tsx](EdgeWithNodeData.tsx): Line with a value from each of its two cards.
- [BranchEdge.tsx](BranchEdge.tsx): Standard line that shares a port with another line.
- [edgeRoute.ts](edgeRoute.ts): Path and label position that every line kind uses.

## Navigation

- Parent: [../README.md](../README.md)
- Nodes: [../010-nodes/README.md](../010-nodes/README.md)
