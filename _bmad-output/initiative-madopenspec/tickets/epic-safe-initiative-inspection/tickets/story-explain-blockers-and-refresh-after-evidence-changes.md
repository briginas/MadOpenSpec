---
id: 5
type: story
title: "Explain blockers and refresh after evidence changes"
parent: epic-safe-initiative-inspection
covers: [R27, R28, R29, R30, R31, R32, R34, R35, R36, R37]
invariants: [C1, C2, C3]
context: [_bmad-output/initiative-madopenspec/solution-design-safe-initiative-report/solution-design-safe-initiative-report.md, openspec/specs/story-dependencies/spec.md, openspec/specs/cli-distribution/spec.md, openspec/specs/workflow-status/spec.md, openspec/specs/project-integration/spec.md]
after: [4]
refined: true
hitl: true
risk: high
---

# Explain blockers and refresh after evidence changes

## Description

A client gets a fresh report with shortest blocker chains based on declared prerequisites and verified closure, including after repair. The maintainer approves only proven environments, limits and project versions for the documented package.

## Requirements

- **R34** — The report shall evaluate all reachable prerequisites, including completed intermediates and inherited epic gates.
- **R34** — The report shall show each proven blocker with its shortest chain and verified status details.
- **R34** — WHEN the selected evidence is consistent and every reachable requirement is satisfied, inspect shall report `ready`.
- **R34** — IF the verified graph contains an unfinished prerequisite without invalid or unknown evidence, THEN inspect shall report `blocked`.
- **R35** — IF a target is provably missing, self-referential or cyclic, THEN inspect shall report `invalid`.
- **R35** — IF required evidence remains uncertain without a proven graph error, THEN inspect shall report `unknown`.
- **R35** — IF the selected story is creating, archiving or awaiting recovery, THEN inspect shall withhold positive readiness.
- **R35** — IF a source changes, THEN inspect shall recompute affected dependents while retaining independent facts.
- **R27** — WHEN the client retries, inspect shall derive a fresh report solely from the current saved selection.
- **R32** — WHEN known blockers are the only obstacles, inspect shall return `complete` with exit 0.
- **R32** — IF selection or session integrity fails during recheck, THEN inspect shall discard all current rows.
- **R28** — The distributed package shall use only the qualified native reader for inspection.
- **R29** — The installed reader shall confine verification reads to the original root.
- **R30** — The installed CLI shall leave inspected projects unchanged across repeated refreshes.
- **R31** — IF inspection fails, THEN the installed CLI shall return diagnostics without invoking ordinary status or discovery.
- **R36** — Existing workflow commands shall retain their version policy, machine values and project records.
- **R37** — The packaged English guide shall document trusted launch, supported configurations, report interpretation and recovery.

## Invariants & Boundaries

C1 — Compatibility, C2 — Integrity, C3 — Recovery. Verify client behavior with contract examples. Dashboard implementation and publication remain outside this story.

## Verification

| Requirement | Input | Expected result | Check |
| --- | --- | --- | --- |
| R34, R32 | 1.2 requires open 1.1 with one of three tasks complete | Complete, exit 0, blocked with chain 1.2 → 1.1. A verified completion removes this blocker. | Compare before and after fixtures. |
| R34, R35 | Completed intermediate, whole epic with an unfinished member, open epic and duplicate paths | Traverse all members and their prerequisites. Require the epic itself to be done. Report shortest blocker chains. | Compare with trusted targeted checks. |
| R34, R35 | Cycle, missing target, disputed declarations, independent branch | Apply invalid before unknown before blocked before ready. Preserve the cycle chain and independent progress. Surviving identities yield partial, exit 1. | Compare branches and lifecycle fields. |
| R35 | No prerequisites, but uncertain ownership or an unreadable plan | Readiness is unknown despite empty blocker and prerequisite lists. | Compare with an independent, consistent story that reports ready. |
| R35 | Selected story in creating, archiving or recovery-required | Workflow state is attention. Readiness cannot be ready. | Repeat each phase with an empty prerequisite list. |
| R27, R32, R35 | Change a plan, listing, registry or guard during refresh, then repair externally | SOURCE_CHANGED reaches all affected consumers. Selection loss yields unavailable, exit 1. Retry reflects current facts only. | Repeat with absent files appearing during recheck. |
| R28, R29, R30, R31 | Installed Mac package, concurrent substitutions, malformed reader frames, limits and timeouts | No escape, write, target execution, disclosure or fallback. Handled session failures produce unavailable. | Repeat the design safety matrix and audit operations. |
| R36, R37 | Same tarball on qualified Macs and Ubuntu | Supported fixtures match trusted results. Ubuntu refuses inspection safely. Existing commands, pins, status schema 1 and project languages remain intact. | Follow the English guide from clean installations. |
| R27, R36, R37 | Candidate project version 0.7.1, missing pin and unlisted version | Only tested combinations enter the inspection list. Missing or unlisted pins on connected projects yield VERSION_MISMATCH with recovery guidance. | Compare ticket, graph, progress and closure results on trusted reference copies before admission. |
| R31, R37 | Ordinary status JSON, malformed output, unknown kind or version, mismatched exit, launch failure | Guide examples reject invalid responses and distinguish transport failures. A prior snapshot stays visibly stale for that project. | Exercise contract examples with a test client. |

Verify: Inspect a blocked story, change its evidence during refresh and retry after correction. Follow the English guide against the same package on macOS and Ubuntu.

## References

- parent — _bmad-output/initiative-madopenspec/tickets/epic-safe-initiative-inspection/epic-safe-initiative-inspection.md, Requirements and Constraints
- architecture — _bmad-output/initiative-madopenspec/solution-design-safe-initiative-report/solution-design-safe-initiative-report.md, AD-11 through AD-14, Rollout and risks
- specification — openspec/specs/story-dependencies/spec.md, Verify BMAD 7 completion from current sources
- specification — openspec/specs/cli-distribution/spec.md, Verify the packaged upgrade route
- specification — openspec/specs/workflow-status/spec.md, Text and JSON interfaces
- specification — openspec/specs/project-integration/spec.md, Pin and explicitly update the project CLI version

## Notes

- Risk is high because false readiness can misdirect implementation. Cross-check a mixed graph containing simultaneous invalid, uncertain and blocked paths in different orders.
- Open question: Which exact project pins pass parity? The maintainer starts with 0.7.1 as a candidate and approves each supported combination only after the installed fixtures pass.
- The maintainer reviews the recorded Mac build provenance, platform matrix and measured limits with the consumer before enablement. Any failed safety or compatibility check keeps inspection disabled.
