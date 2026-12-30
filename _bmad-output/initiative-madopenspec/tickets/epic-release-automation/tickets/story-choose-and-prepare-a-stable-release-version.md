---
id: 1
type: story
title: "Choose and prepare a stable release version"
parent: epic-release-automation
covers: [R23, R26, R39, R40, R48, R49, R50, R51, R58]
invariants: [C1, C2, C3]
context: [_bmad-output/initiative-madopenspec/release-automation.md, openspec/specs/cli-distribution/spec.md, openspec/specs/project-integration/spec.md, openspec/specs/agent-workflow/spec.md]
after: ['5.2', '6.1']
refined: true
hitl: false
risk: medium
---

# Choose and prepare a stable release version

## Description

A maintainer can review changes since the last reachable stable tag and authorize the skill to commit only the reviewed version edits for qualification. The repository skill preserves local work and stays out of consumer installations.

## Requirements

- **R49** — WHEN invoked without arguments, the skill shall recommend a stable version from user-visible changes since the last reachable stable tag.
- **R49** — The skill shall show the baseline tag, commit range and uncommitted changes separately.
- **R49** — For each version choice, the skill shall summarize the committed changes since the baseline.
- **R49** — WHEN given a bump or stable version, the skill shall show the resolved target before editing.
- **R49** — IF the baseline is ambiguous or the target is invalid, conflicting or already released, THEN the skill shall stop before editing.
- **R23** — The skill shall localize version and commit questions while preserving literal commands and identifiers.
- **R58** — In ordinary chat, the skill shall present explicit text choices without calling `request_user_input_async`.
- **R39** — WHEN asking for a decision, the skill shall end its turn.
- **R40** — IF the maintainer has not chosen a version, THEN the skill shall leave release files untouched.
- **R51** — The skill shall show the intended file changes before applying version edits.
- **R51** — IF existing work overlaps the proposed edits or ownership is uncertain, THEN the scripts shall stop before writing.
- **R50** — The scripts shall synchronize the package manifest and both root lockfile version fields with the selected version.
- **R50** — The scripts shall retain every supported upgrade source including the outgoing version.
- **R26** — The update checks shall distinguish released managed skills from locally edited copies.
- **R50** — The scripts shall update the qualification baseline to the previous public release.
- **R50** — The scripts shall set the explicit inspection pin independently of the workflow upgrade list.
- **R50** — The scripts shall reject disagreement between the independent inspection pin and selected version before packaging.
- **R23** — The skill shall draft English release notes from the reviewed changes.
- **R50** — The scripts shall align version references across tests, setup instructions, inspection guidance and the changelog.
- **R48** — The package checks shall reject any release skill or local release orchestration script in consumer assets.
- **R40** — The skill shall request explicit permission to commit the exact reviewed diff separately from version selection.
- **R51** — IF the base commit or proposed diff changes after review, THEN the skill shall require renewed approval before committing.
- **R51** — WHEN authorized, the skill shall commit only the reviewed version edits.
- **R51** — IF the resulting commit differs from the approved diff, THEN the skill shall block qualification.
- **R51** — The scripts shall preserve unrelated staged, unstaged and untracked work.
- **R50** — The skill shall identify the verified source commit for qualification.

## Invariants & Boundaries

- C1 — Upgrade compatibility and independent inspection pin
- C2 — Local edits and exact approval scope
- C3 — Evidence checks on recovery
- Keep the skill local to the repository. Stop at the source commit without tagging, pushing or publishing.

## Verification

| Case | Input | Expected result | Check |
| --- | --- | --- | --- |
| R49, R39, R40 | Stable tag v0.8.1, later changes, local edits, no argument | Show committed changes and a reasoned recommendation separately from local edits. Wait without writing. | Compare Git history, transcript and working tree. |
| R49 | Independent runs from v0.8.1 with `patch`, `minor`, `major`, `1.2.3` | Resolve 0.8.2, 0.9.0, 1.0.0 and 1.2.3 respectively. Reject prereleases, occupied targets and an ambiguous baseline before edits. | Disposable repository matrix |
| R50, R23, C1 | First successor to 0.8.1 | Manifest, both lockfile fields, CLI expectations, tests, README, usage and inspection guides agree. Changelog has a nonempty English entry. Previous baseline is 0.8.1. A stale inspection pin blocks packaging. | Inspect diff and run a negative packaging rehearsal. |
| R26, R48, R50 | Supported sources from the companion, including original 0.6.0 and 0.8.1 skills | All supported sources remain explicit. Setup and upgrade deliver only the four managed MadOpenSpec skills. Local edits block replacement. | Compare package inventory and isolated native and migrated fixtures. |
| R23, R39, R40, R58 | Localized chat with and without a choice tool | Both questions offer text alternatives and end the turn. No tool call, timeout, suggestion or ambiguous reply authorizes the commit. | Transcript and command log |
| R40, R51, C2, C3 | Unrelated work, overlap, changed base or changed diff after approval | Overlap stops edits. Drift requires review again. Only the approved diff appears in the commit. Unrelated files and staging remain intact. A mismatched commit cannot advance. | Compare parent, commit tree, index and working files before and after each run. |

Verify: In a disposable repository, compare the proposed version and edits for discovery, each bump and an explicit version. Check upgrade sources, the independent inspection pin, tests, guides, changelog and four installed skills. Reject invalid targets and overlapping edits before writing. Compare the authorized commit against the reviewed diff and confirm unrelated staged, unstaged and untracked work is intact.

## References

- parent — _bmad-output/initiative-madopenspec/tickets/epic-release-automation/epic-release-automation.md, Requirements and Constraints
- verification — _bmad-output/initiative-madopenspec/release-automation.md, Choose and prepare a version · R48–R51
- specification — openspec/specs/cli-distribution/spec.md, Verify the packaged upgrade route
- specification — openspec/specs/project-integration/spec.md, Pin and explicitly update the project CLI version
- specification — openspec/specs/project-integration/spec.md, Qualify inspection pins independently of workflow versions
- specification — openspec/specs/agent-workflow/spec.md, Select the next workflow step in chat

## Notes

- Decision: 2026-12-30 — The maintainer authorized this design for a separate commit decision. Each future release still requires its own approval.
- Risk is medium because a version edit can drop a supported upgrade path or include unrelated work.
