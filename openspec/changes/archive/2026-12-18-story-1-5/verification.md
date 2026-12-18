# Story 1.5 verification

## Migration exercise

Ran `node --test test/integration/migration.test.ts` in a disposable project with Node.js 26.3.0, OpenSpec 2.1.1 and the BMAD 7.2.1 planning profile. The default Python lacked PyYAML. A temporary environment provided Python 3.13.13 and PyYAML 6.0.5. The test reused the pinned installation through `BMAD7_TEST_ROOT`.

The development CLI connected a BMAD 6.12.4 backlog, created two changes, closed the prerequisite and left the dependent change partially complete. The test simulated the owner-approved document moves and created representative initiative, index and plan files. BMAD's installed `tickets.py` provided the real status and lookup results.

Both links retained their change IDs, input hashes, phases, archive paths and receipts. Both targeted checks agreed after accounting for the explicit empty epic gate list in BMAD 7. The active checklist matched exactly. Repeating the older close preserved the archived marker's modification time. Completing the active checklist and closing updated the selected plan, preserved its note and produced two verified completions.

## Recovery

Isolated fixtures compared file contents and modification times across previews and repeated success. They interrupted publication after each managed write and retried partial registry and connection updates. Conflicting edits and damaged journals blocked recovery without being overwritten. After an interrupted document move, abort rejected missing or mismatched sources and a leftover Method installation. Restoring the original files allowed abort and subsequent checks. Registered story records required a matching backup.

## Scope

The interactive BMAD document migration and the release rehearsal on a copy of this repository remain outside this exercise. This checkout kept its installed MadOpenSpec 0.4.0 CLI and BMAD 6.12.4 connection.

## Project checks

| Command | Result |
| --- | --- |
| `npm run typecheck` | Passed |
| `npm test` | 181 passed |
| `node --test test/integration/migration.test.ts` | 1 passed |
| `npm run build` | Passed |
| `npm run test:smoke` | 15 passed, including the packed CLI |
| `openspec validate story-1-5 --strict` | Passed |
| `openspec validate --all --strict` | 9 passed, including eight main specifications |
| `git diff --check` | Passed |

The package defines no separate lint command.
