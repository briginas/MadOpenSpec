# Story 1.2 verification

## Isolated CLI checks

Used the development build on Node.js 26.3.0 with local OpenSpec 2.1.1. The repository itself stayed connected to BMAD 6.12.4 through the installed MadOpenSpec 0.4.0 CLI. The package pins and default installer are unchanged.

### BMAD 7.2.1

Used the [tagged Method module](https://github.com/bmad-code-org/BMAD-METHOD/tree/v7.2.1/skills/method/bmod-method) manifest, ticket reader and frontmatter helper with Python 3.14 and PyYAML 6.0.4 in a temporary project. The project contained a bare entry, a leaf without a plan and an entry with a build plan across two epics.

- Disconnected status reported the initiative with readiness unconfirmed. Connection added only the integration configuration. Repeated connection and inspection preserved file contents and modification times.
- A sibling dependency, a cross-epic ticket reference and an inherited whole-epic gate produced three blockers for story 2.1. They included a prerequisite at `built` and an open epic.
- Changing both prerequisites and the epic to `done` produced `ready`. Replacing a reference with a missing target produced `invalid` and exit code 1.

The automated tests use an offline reader fixture for malformed responses, concurrent changes and closure evidence. The tagged reader check exercised the local ticket interface separately. Installation and migration remain outside this story.

### BMAD 6.12.4

Compared the development build with the installed CLI in a temporary copy of the connected backlog, sprint status, configuration and manifest. All eight command pairs matched on stdout, stderr and exit code. They covered default, summary, JSON and single-epic status, text and JSON extraction, a ready check and a blocked check. The original snapshots of the temporary project matched after inspection.

## Project checks

- Type checking and build passed.
- The unit and integration suite passed all 144 tests, including 12 BMAD 7 tests.
- Strict validation passed for the change and all eight main specifications.
- The package defines no separate lint command. The Git whitespace check passed.
- All 15 CLI smoke tests passed, including the packaged CLI test.
