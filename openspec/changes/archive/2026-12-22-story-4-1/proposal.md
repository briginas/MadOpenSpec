# Inspect the saved connection safely on macOS

## Why

AI Agent Dashboard needs to distinguish an empty saved initiative from a disconnected project or a failed refresh before trusting project code. Ordinary status may discover a different initiative and invoke local tools.

## What Changes

- Add `mad-openspec inspect --root <absolute-project-directory> --json` to an isolated qualification package. Keep it disabled in ordinary builds through final qualification in story 4.5.
- Use a trusted launch environment and one packaged macOS reader for all project access. Reject unsafe paths and unsupported configurations without executing project code or modifying the target.
- Define four reference reports. Exercise an empty selected index, verified disconnection and failed inspection against installed fixtures. Story 4.2 introduces populated indexes and real partial reports.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `workflow-status` adds a distinct inspection report and failure contract.
- `project-integration` defines inspection-only compatibility checks and stable selection.
- `cli-distribution` adds trusted startup, native packaging, confined reads and bounded sessions.

## Impact

The change touches CLI dispatch, the candidate build, data parsing and installed-package tests. Existing workflow commands, version checks, project files and recovery procedures stay intact. The candidate requires Mac qualification. Dashboard integration, release publication and changes to other platform readers are outside this story.

## Sources

- [Story 4.1 and verification cases](../../../_bmad-output/initiative-madopenspec/tickets/epic-safe-initiative-inspection/tickets/story-inspect-the-saved-connection-safely-on-macos.md)
- [Ticket index](../../../_bmad-output/initiative-madopenspec/tickets/epic-safe-initiative-inspection/tickets/tickets.toml)
- [Initiative requirements R27–R32 and R36](../../../_bmad-output/initiative-madopenspec/initiative-madopenspec.md#requirements)
- [Epic scope and sequence](../../../_bmad-output/initiative-madopenspec/tickets/epic-safe-initiative-inspection/epic-safe-initiative-inspection.md)
- [Solution design, AD-11, AD-12 and AD-14](../../../_bmad-output/initiative-madopenspec/solution-design-safe-initiative-report/solution-design-safe-initiative-report.md)
