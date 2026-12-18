# Story 1.3 verification

## Isolated BMAD 7 lifecycle

Ran the development build in a temporary project with Node.js 26.3.0, OpenSpec 2.1.1 and the [BMAD Method 7.2.1 manifest and ticket scripts](https://github.com/bmad-code-org/BMAD-METHOD/tree/v7.2.1/skills/method/bmod-method). The Python environment provided PyYAML 6.0.3. This repository stayed on the separately installed MadOpenSpec 0.4.0 CLI and BMAD 6.12.4. All story IDs below describe the isolated fixture.

Connected `_bmad-output/initiative-shop` with four ordered entries in one epic. Used the usage guide's create example with the ticket index, refined each proposal, repeated creation and simulated completed implementation tasks. The first proposal's hash stayed identical after retry. Queried progress, closed each change twice, inspected status and checked the next dependent.

| Fixture | Result | Registry and dependent |
| --- | --- | --- |
| 1.2 with a story file and existing plan | A byte comparison found only the replacement of `built` with `done` in `story-invite-plan.md`. The comment, assignee and review notes survived. | `_bmad-output/initiative-shop#1.2`, closed, 6/6 tasks, archive `2026-12-17-story-1-2`. Check for 1.3 returned ready. |
| 1.3 with an index entry alone | Created `story-accept-plan.md` containing only frontmatter with `ticket: 3` and `status: done`. | `_bmad-output/initiative-shop#1.3`, closed, 2/2 tasks, archive `2026-12-17-story-1-3`. Check for 1.4 returned ready. |

Recomputed every archived file and main spec SHA-256 hash in both receipts. Both sets matched. Both main specs passed strict validation. The epic stayed in progress and 1.4 remained planned without a plan.

## Fault and regression checks

The offline suite simulates stale sources, a conflicting plan, failed validation, uncertain archive results and interruptions before and after the plan write. It checks archive call counts, unchanged plan timestamps on retry, receipt verification, scope conflicts and the readiness decision after a prerequisite reopens. Approval remains a user decision. The automated skill checks inspect the distributed guidance.

- Type checking and build passed.
- All 155 unit and integration tests passed.
- All 15 smoke tests passed, including BMAD 6 closure, repeat operations and execution from the packed CLI.
- Strict validation passed for the change and all eight main specifications.
- The package has no separate lint command. The Git whitespace check passed.
