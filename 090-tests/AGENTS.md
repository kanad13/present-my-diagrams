# Verification Instructions (`090-tests/`)

Extends [../AGENTS.md](../AGENTS.md) for files inside `090-tests/`.

## Scope Guard

- Keep only checks and tests here. Helpers that scripts also use belong in [../040-scripts/README.md](../040-scripts/README.md).

## Local Rules

- **Fix the cause:** Never finish a change while a check fails, and never loosen a check to make it pass.
- **Prove the test:** Break the behavior once and confirm that the new test fails. A test that has never failed proves nothing.
- **Expected values:** Take them from the diagram JSON or from a file that the test builds. Never count on the text of an example, except in [050-navigation-verify.mjs](050-navigation-verify.mjs), which lists the examples it needs.
- **No silent skip:** Print what a check skipped. Fail when there is nothing to check.
- **One place per rule:** Update the table in [README.md](README.md) when a check covers something new.
- **Articulation:** Write each failure message for an agent that has only the message: name the file, the element, and the fix.
