---
type: epic
title: Safe initiative inspection
parent: initiative-madopenspec
covers: ["R27", "R28", "R29", "R30", "R31", "R32", "R33", "R34", "R35", "R36", "R37"]
sources: ["_bmad-output/initiative-madopenspec/initiative-madopenspec.md"]
companions: ["_bmad-output/initiative-madopenspec/solution-design-safe-initiative-report/solution-design-safe-initiative-report.md"]
after: []
refined: true
status: done
risk: high
---

# Safe initiative inspection

## Description

AI Agent Dashboard v0.1 needs to refresh a saved initiative before trusting a project. Ordinary status may discover a backlog or run project tools. The separate `inspect` command reads the selected project solely as data.

## Outcome

An external client can distinguish current facts, gaps in the evidence and a failed refresh for Dashboard story 1.3, Refresh and recover.

## Requirements

- R27: WHEN an external client requests inspection, MadOpenSpec shall return versioned JSON for the saved local initiative only.
- R28: MadOpenSpec shall use only code and dependencies from trusted installations outside the inspected project.
- R29: MadOpenSpec shall confine project reads to the supplied root even when path components are replaced with links.
- R30: MadOpenSpec shall leave the inspected project unchanged on every inspection outcome.
- R31: IF inspection fails, THEN MadOpenSpec shall report diagnostics without falling back to ordinary status or discovery.
- R32: MadOpenSpec shall distinguish complete, disconnected, partial and unavailable inspection results.
- R33: MadOpenSpec shall retain each identifiable story’s initiative, epic, entry and story identifiers, title, source and BMAD status.
- R34: MadOpenSpec shall report change ownership, task counts, dependency readiness, blockers, workflow state, closure and diagnostics for each story.
- R35: IF evidence is incomplete or conflicting, THEN MadOpenSpec shall preserve verified fields and mark affected conclusions unknown or invalid.
- R36: MadOpenSpec shall preserve existing command behavior, output formats, exit codes and project records.
- R37: The packaged guide shall document the trusted invocation, supported environments, result contract and error handling for external clients.

## Constraints

- C1 — Keep workflow version checks intact. Admit only tested project configurations for inspection.
- C2 — Use the trusted installation and its confined native reader on every path. Recheck evidence before reporting any conclusion.
- C3 — Preserve recovery evidence. Inspection can describe an interrupted operation but cannot resume it.

## Story Coverage Matrix

| Story | Observable result | Requirements | Constraints |
| --- | --- | --- | --- |
| 4.1 | Distinguish an empty selection, no connection and unsafe access on macOS | R27, R28, R29, R30, R31, R32, R36 | C1, C2 |
| 4.2 | Identify selected tickets despite local damage | R27, R32, R33, R34, R35 | C2 |
| 4.3 | Explain active progress and ownership | R34, R35 | C2, C3 |
| 4.4 | Verify story closure and identify pending recovery | R34, R35 | C2, C3 |
| 4.5 | Explain blockers and refresh after correction | R27, R28, R29, R30, R31, R32, R34, R35, R36, R37 | C1, C2, C3 |

## Done when

- From a clean installation, run `mad-openspec inspect --root <absolute-project-directory> --json` against the design fixtures. Compare the single UTF-8 object, issue codes and exit status with the expected results.
- Observe `complete` and `not-connected` with exit 0, `partial` and `unavailable` with exit 1, and invalid syntax with exit 2 before any project access.
- Audit processes, module origins and attempted file access on every outcome. No target code runs, no read escapes the root, and no project writes occur.
- Verify that two initiatives sharing IDs yield only the saved rows. A known blocker permits a complete report. A changed source invalidates dependent conclusions while independent facts survive.
- Verify native and migrated closures against trusted reference copies. A pending archive, damaged receipt or fully checked active change cannot satisfy a prerequisite.
- Follow the English guide against the same tarball on qualified Macs and Ubuntu. Require maintainer approval of the support matrix, resource limits and compatible pins before enabling inspection. Verify existing commands and records remain compatible.

## Boundaries

- Epic 2 supplies the repository ticket and archive formats. Epic 3 supplies English CLI conventions. Both are complete.
- The report is informational. Approval and a fresh targeted check remain separate requirements for implementation.
- Exclude Dashboard changes, external trackers, project repairs, new project metadata, readers for other platforms and release publication.
- Use the packaged native macOS reader, independent report kind and tested compatibility list for inspection.

## References

- parent — _bmad-output/initiative-madopenspec/initiative-madopenspec.md, Requirements R27–R37 and Constraints
- architecture — _bmad-output/initiative-madopenspec/solution-design-safe-initiative-report/solution-design-safe-initiative-report.md, AD-11 through AD-14, Integration and data flows, Operational and security posture, Rollout and risks
- specification — openspec/specs/workflow-status/spec.md, Document availability before connection and Deterministic story states
- specification — openspec/specs/project-integration/spec.md, Pin and explicitly update the project CLI version
- specification — openspec/specs/story-dependencies/spec.md, Verify BMAD 7 completion from current sources
- specification — openspec/specs/change-completion/spec.md, Verify migrated links against original change evidence
- specification — openspec/specs/cli-distribution/spec.md, Verify the packaged upgrade route

## Notes

- Decision: 2026-12-22 — The maintainer approved the requirements and verification cases for stories 4.1 through 4.5. Implementation requires separate approval.
- Decision: 2026-12-22 — The maintainer approved five stories in sequence. Prove confinement before reading populated indexes. Bind links to identified tickets before verifying closure. Evaluate readiness only after joining the graph with closure.
- Decision: 2026-12-22 — Establish the JSON examples in 4.1 and exercise a real partial report in 4.2. Check drift for each new source throughout the epic. Keep inspection disabled outside qualification until 4.5 passes.
- Risk is high because project code execution, escaped reads or false readiness could mislead the client. Repeat the substitution tests against the installed package after any reader change.
