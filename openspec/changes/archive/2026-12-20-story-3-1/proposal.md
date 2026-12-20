# Use MadOpenSpec in English

## Why

Developers can read the English guide but currently need Russian to interpret command results and recover from failures. They should be able to complete a story in English while keeping their own project language choices.

## What Changes

- **BREAKING** for consumers matching Russian messages. MadOpenSpec will write its own CLI output and the explanatory text in JSON reports in English. Automation should use structured fields and codes.
- Align the README, usage guide, release notes, examples and workflow instructions with the CLI. Keep agent questions in the user's language.
- Support updates from 0.6.0 with the same protection for local edits as earlier supported releases.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `cli-distribution` defines English output and documentation for the installed package.
- `agent-workflow` changes the progress heading and keeps the checklist format.
- `project-integration` extends explicit updates to projects pinned to 0.6.0.

## Impact

The change affects CLI messages, the packaged skills, upgrade recognition, documentation and tests. Command syntax, JSON structure, machine values, exit codes and project data remain stable. Existing language preferences and the BMAD 6 migration procedure still apply. No new runtime dependency or release publication is required.

## Sources

- [Story 3.1 and verification cases](../../../_bmad-output/initiative-madopenspec/tickets/epic-english-interface/tickets/story-use-madopenspec-in-english.md)
- [Epic requirements R21–R26](../../../_bmad-output/initiative-madopenspec/tickets/epic-english-interface/epic-english-interface.md#requirements)
- [BMAD ticket index](../../../_bmad-output/initiative-madopenspec/tickets/epic-english-interface/tickets/tickets.toml)
