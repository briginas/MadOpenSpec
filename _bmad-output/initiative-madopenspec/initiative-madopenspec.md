---
type: initiative
title: MadOpenSpec
sources: ["_bmad-output/initiative-madopenspec/prd-MadOpenSpec-2026-12-16/prd-MadOpenSpec-2026-12-16.md", "_bmad-output/initiative-madopenspec/brief-rework-after-all-done/brief-rework-after-all-done.md"]
companions: ["_bmad-output/initiative-madopenspec/architecture-MadOpenSpec-2026-12-16/architecture-MadOpenSpec-2026-12-16.md", "_bmad-output/initiative-madopenspec/solution-design-safe-initiative-report/solution-design-safe-initiative-report.md", "_bmad-output/initiative-madopenspec/release-automation.md"]
status: in-progress
risk: high
---

# MadOpenSpec

## Description

MadOpenSpec links each selected BMAD story to one OpenSpec change. BMAD records planned work and OpenSpec tracks proposals through acceptance.

## Outcome

Developers can see which work can start and maintainers can verify which changes reached the accepted specifications.

## Requirements

R1–R13 record the delivered scope through 0.5.x. R14–R20 define 0.6.0 and supersede the earlier BMAD 6 commitments.

- R1 (FR-101): A maintainer can install the published CLI, preview setup, and reuse compatible tools and local settings. Conflicts stop installation before it changes the project.
- R2 (FR-102): A maintainer can connect an existing BMAD 6.12.4 backlog to a local OpenSpec 2.1.1 project using the `spec-driven` schema. Setup and connection are separate actions. Connecting preserves the planning documents and existing specifications.
- R3 (FR-103): During BMAD planning, the agent compares the request and available product documents with relevant main specifications, including changes made directly through OpenSpec. It identifies remaining work, carries forward constraints and asks the user to resolve conflicts that would change the plan.
- R4 (FR-104): A developer can inspect progress and trace blockers separately. A developer can prepare a blocked story. Implementation can start only after MadOpenSpec verifies completion of all direct and indirect prerequisites.
- R5 (FR-105): A developer can prepare one change with requirement references, proposed behavior and tasks. Repeating preparation preserves manual edits. A change to an approved outcome requires renewed review of the same linked change.
- R6 (FR-106): Before starting or resuming implementation, the agent confirms approval and checks current dependencies. It tracks tasks in OpenSpec and runs the applicable project checks during implementation.
- R7 (FR-107): A maintainer can close the change once all required artifacts are present, the task list contains at least one task, all tasks are complete, and strict validation passes. After OpenSpec confirms the archive and synchronization of the main specs, MadOpenSpec marks the selected story `done`. Other stories and the epic keep their statuses.
- R8 (FR1): Expose story identity, source evidence, dependencies, current status and completion writes through a shared adapter. Keep approval, readiness policy and archive verification in MadOpenSpec.
- R9 (FR2): Connect an existing BMAD 7.2.1 repository store and resolve its stories, plans and structured prerequisites through the versioned ticket interface.
- R10 (FR3): Link one local ticket to one OpenSpec change and update its plan only after verified archiving.
- R11 (FR4): Support explicit BMAD 7 setup for Codex with pinned installer and module versions, planning and full profiles, and project-local customization.
- R12 (FR5): Coordinate the BMAD 6 to 7 migration with MadOpenSpec's registry, source paths and closure evidence.
- R13 (FR6): Switch fresh installations to the BMAD 7 planning profile and document supported versions, selection, migration and recovery.

- R14: IF a project uses BMAD 6, THEN MadOpenSpec shall refuse project operations with migration guidance for MadOpenSpec 0.5.1.
- R15: IF a BMAD migration remains pending, THEN MadOpenSpec shall block writes and positive readiness decisions until recovery with the originating CLI.
- R16: WHEN upgrading a BMAD 7 project from 0.5.0 or 0.5.1, MadOpenSpec shall preserve verifiable ownership of active and closed changes.
- R17: MadOpenSpec shall use local BMAD 7.2.1 tickets exclusively for connection, inspection, readiness, change creation and completion.
- R18: MadOpenSpec shall install only BMAD 7.2.1 with the selected Codex profile and language settings.
- R19: The release pipeline shall verify the packaged BMAD 7 workflow without installing or exercising BMAD 6.
- R20: The usage guide shall direct BMAD 6 maintainers through MadOpenSpec 0.5.1 before upgrading to 0.6.0.

R21–R26 cover the English interface after 0.6.0.

- R21: MadOpenSpec shall present its CLI help, reports, progress and operational logs in English.
- R22: IF a command fails, THEN MadOpenSpec shall provide its diagnostics and recovery guidance in English, including prose in JSON reports.
- R23: MadOpenSpec shall ship English public documentation, examples and workflow instructions while keeping agent prompts responsive to the user's language.
- R24: MadOpenSpec shall preserve command syntax, exit codes, error codes, JSON structure and machine-readable values across the language change.
- R25: MadOpenSpec shall preserve project language settings, user data and external tool output in their original languages.
- R26: WHEN upgrading a supported BMAD 7 project from 0.6.0, MadOpenSpec shall refresh unmodified managed skills without overwriting local edits.

R27–R37 cover external inspection for AI Agent Dashboard v0.1, story 1.3 (Refresh and recover).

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

R38–R40 govern decisions in ordinary Codex chat.

- R38: In ordinary chat, guide, prepare, apply and close shall ask plain-text questions with explicit choices without calling `request_user_input_async`, even when available.
- R39: WHEN Codex asks for a decision, Codex shall end its turn to await the next user message.
- R40: IF the user has not explicitly chosen an action, THEN Codex shall keep that action pending.

R41–R47 cover repairs after OpenSpec reports `all_done`.

- R41: WHEN a requested repair after `all_done` maps to one task under an unchanged criterion, apply shall reopen only that task.
- R42: IF the criterion or task match is unclear, THEN apply shall ask for clarification before editing.
- R43: WHEN OpenSpec confirms the reopened task as the sole pending task, apply shall resume the same linked change through upstream apply.
- R44: WHEN reporting a repair, apply shall include the result of checking the original failure against the approved criterion.
- R45: WHERE independent review applies, apply shall withhold the closure offer until a passing recheck followed by explicit user acceptance.
- R46: WHEN the user returns work for repair, apply shall cancel the previous closure offer.
- R47: WHEN the repair meets all closure offer conditions, apply shall offer closure once for that repair.

R48–R62 record the release process delivered in epic 8.

- R48: The npm package shall exclude the repository's maintainer release skill and its local orchestration scripts.
- R49: WHEN preparing a release, the skill shall summarize changes since the previous stable tag to support the maintainer's version choice.
- R50: The release scripts shall check the chosen stable version against package metadata, upgrade paths, inspection configuration, tests and English release documentation.
- R51: The release scripts shall preserve unrelated user changes throughout preparation and recovery.
- R52: The release scripts shall qualify one archive from a clean source commit on both macOS and Ubuntu.
- R53: The qualification report shall identify the tested source, archive, reader, environments, results and missing evidence.
- R54: IF required evidence is missing, inconsistent or failed, THEN the release skill shall block approval and publication.
- R55: WHEN a candidate passes qualification, the skill shall offer a stopping point before approval or remote changes.
- R56: WHEN resuming, the skill shall reconcile saved evidence with the current source, artifact and remote state before proposing the next unfinished action.
- R57: The release skill shall require consumer review before requesting maintainer approval of the exact source, archive and qualification report.
- R58: In ordinary chat, the release skill shall request explicit choices in plain text without calling `request_user_input_async`.
- R59: The release skill shall require explicit permission for tag creation, each push and publication before triggering the corresponding action.
- R60: WHEN publication starts, the skill shall track the matching GitHub Actions run through CI, package verification, npm publication and GitHub Release creation.
- R61: The release skill shall verify the published npm integrity and GitHub Release against the approved candidate.
- R62: The release skill shall verify explicit project update and inspection with the published CLI on isolated project copies.

R63–R75 govern new releases. They supersede the release gates in R19, R49–R50 and R52–R62. R23, R48 and R51 still apply.

- R63: WHEN a maintainer invokes the release skill, the skill shall run preparation, validation, publication and completion without requesting further decisions.
- R64: WHEN no version is supplied, the skill shall choose the SemVer increment from committed changes since the last reachable stable tag.
- R65: WHEN given patch, minor, major or an explicit stable version, the skill shall use the requested target.
- R66: The skill shall prepare matching version references and an English changelog entry for the release.
- R67: IF the target is invalid, ambiguous or already published, THEN preparation shall stop before changing release files.
- R68: The release process shall limit validation to one package build and one unit test run.
- R69: IF either validation fails, THEN the skill shall stop before committing release edits.
- R70: WHEN validation succeeds, the skill shall push the release commit and its version tag without a separate candidate.
- R71: WHEN the release tag reaches the repository, GitHub Actions shall publish the built package to npm.
- R72: WHEN npm publication succeeds, GitHub Actions shall create the corresponding GitHub Release.
- R73: The skill shall limit final verification to the presence of the target npm version and the published GitHub Release for its tag.
- R74: IF a stage fails, THEN the skill shall report the failed stage and cause without asking for input.
- R75: The release process shall preserve packaged CLI functionality, including the native inspection reader.

R76–R78 extend ordinary chat decisions in R38–R40.

- R76: In ordinary chat, guide, prepare, apply and close shall list each choice on its own line with consecutive numbers starting at 1.
- R77: WHEN a developer replies with one listed number, Codex shall select only the corresponding option of the current unanswered question.
- R78: IF a numeric reply does not identify one current option, THEN Codex shall leave all offered actions pending.

## Constraints

- C1 (NFR-1): Compatibility. A project with an incompatible CLI version receives an explicit update instruction before story work proceeds.
- C2 (NFR-2): Integrity. An ambiguous story, an unverifiable linked prerequisite or a conflicting write stops the affected operation. Read-only inspection leaves project files intact.
- C3 (NFR-3): Recovery. After a confirmed archive, a retry verifies the evidence and finishes pending writes without applying the delta twice. An uncertain archive outcome requires investigation.

## Done when

- Developers can identify prerequisites and start an approved change only after a successful check.
- Maintainers can recover interrupted operations without applying accepted changes twice.
- A second developer can trace each closed story to its archive even after later changes to the same specification.
- The packaged CLI completes a BMAD 7 ticket and preserves migrated history on upgrade.
- A rejected BMAD 6 operation leaves the project intact and identifies the migration version.
- A developer can follow the packaged guide through setup, error recovery and story closure in English while retaining non-English project content.
- A trusted installation reports expected values for complete, disconnected, damaged and inaccessible fixtures without executing target code, changing files or reading outside the root.
- A maintainer can install the approved 0.8.0 package from npm and inspect a project explicitly updated to 0.8.0 on the qualified configuration.
- In ordinary chat, each of the four skills ends its turn after asking for a decision. Silence and suggested answers leave the corresponding action pending.
- In a completed active checklist, a requested repair reopens exactly one task. Independent review, acceptance and close remain separate decisions.
- A single release invocation completes with zero questions, one package build, one unit test run and both public version records. A failed stage reports its cause without proceeding.
- In each of the four skills, answer by number and by text. Verify the same choice takes effect. An invalid number triggers clarification without action.

### Unattended release acceptance

Run the following checks during development against disposable Git repositories and simulated npm and GitHub services. Keep the rehearsals outside the release itself.

| Stage | Rehearsal | Expected result |
| --- | --- | --- |
| Preparation | Invoke `$mad-openspec-release` with fixes, compatible features or breaking changes since the stable tag. Repeat with `patch`, `minor`, `major` and `X.Y.Z`. | Choose the corresponding SemVer bump or honor the override. Update version references and English release notes. No prompt or approval record appears. |
| Preparation | Use an ambiguous baseline, existing version, conflicting tag or overlapping user edit. | Report the cause without overwriting local work, moving a tag or publishing. Preserve unrelated staged, unstaged and untracked work on success too. |
| Validation | Count builds and unit runs across the entire release. Fail each in turn. | Success requires exactly one build and one unit run. A failure prevents a release commit, push and publication. Keep the packaged inspector and exclude the maintainer skill. |
| Publication | Follow one successful run from the release commit through the pushed version tag. | Only release edits enter the commit. Actions publishes the built package once and creates the matching GitHub Release. No candidate commit, branch, report or manual review is required. |
| Completion | Simulate either missing public record, a draft, the wrong version and both correct records. | Report success only when the target version exists on npm and its GitHub Release is public. Otherwise report the failed stage and cause. Never ask for a decision. |

Exclude syscall and privacy audits, consumer review, two-host qualification, separate reader verification, installed package tests and project upgrade exercises from all four stages. Publishing a package makes no claim that an independent inspection audit took place.

## Boundaries

Numbered replies reuse ordinary chat decisions from epic 6 and repair clarifications from epic 7. Preserve other modes, exact commands, identifiers and final CLI reports.

Epic 6 changes how the four skills ask for decisions in ordinary chat. Other interaction modes and existing approval, readiness and recovery rules remain unchanged.

Epic 7 reuses the ticket workflow from epic 2 and the chat choices from epic 6. Exclude new review records, feedback tracking and changes to CLI closure.

The release supports repository-backed tickets within the project root. External trackers and cross-repository writes are outside its scope.

Inspection consumes the repository ticket and archive formats delivered by epic 2. Epic 4 covers the private inspection trial. Epic 5 covers public distribution and installation of MadOpenSpec 0.8.0 with qualified inspection. Dashboard changes remain outside the initiative.

Epic 8 records the previous release procedure. Its verification companion applies to that workflow only. Epic 9 replaces release gates without changing the four distributed skills, inspection runtime safeguards or public CLI. Keep independent inspection testing outside publication. Exercise release automation with disposable repositories and simulated services.

## References

- guide — docs/usage.md, Choosing the next step in chat
- historical verification — _bmad-output/initiative-madopenspec/release-automation.md, Release decisions and verification
- specification — openspec/specs/cli-distribution/spec.md, Tagged CLI releases and Gate inspection enablement on the installed package
- specification — openspec/specs/project-integration/spec.md, Pin and explicitly update the project CLI version and Qualify inspection pins independently of workflow versions
- brief — _bmad-output/initiative-madopenspec/brief-rework-after-all-done/brief-rework-after-all-done.md, Solution and Success criteria
- prd — _bmad-output/initiative-madopenspec/prd-MadOpenSpec-2026-12-16/prd-MadOpenSpec-2026-12-16.md, BMAD 7 only in 0.6.0
- architecture — _bmad-output/initiative-madopenspec/architecture-MadOpenSpec-2026-12-16/architecture-MadOpenSpec-2026-12-16.md, Support boundary for 0.6.0
- architecture — _bmad-output/initiative-madopenspec/solution-design-safe-initiative-report/solution-design-safe-initiative-report.md, Proposed solution and Rollout and risks
- backlog — _bmad-output/initiative-madopenspec/archive-v6/epics.md, Requirements and coverage
- specification — openspec/specs/workflow-status/spec.md, Current story status and Report ticket and change failures
- specification — openspec/specs/story-dependencies/spec.md, Verify BMAD 7 completion from current sources
- specification — openspec/specs/agent-workflow/spec.md, Select the next workflow step in chat

## Notes

- Decision: 2026-12-19 — Reopen the initiative for epic 2. Epic 1 and its archived BMAD 6 input remain historical evidence. The archive is excluded from new planning.
- Decision: 2026-12-20 — Reopen the initiative for one English interface story in epic 3. Preserve both completed epics and the 0.6.0 product baseline.
- Decision: 2026-12-22 — The maintainer declined the single-story proposal for epic 4. Review the architecture with Winston before revising the scope and story breakdown.
- Decision: 2026-12-22 — After architecture review, the maintainer approved epic 4 with five ordered stories covering safe selection, ticket identity, progress, closure and readiness. The maintainer approved the acceptance criteria for all five stories.
- Decision: 2026-12-26 — The maintainer approved epic 5 and story 5.1 for the 0.8.0 release and installation. The public release requires separate qualification and approval of its exact archive.
- Decision: 2026-12-30 — Plan one story in epic 6 for explicit chat decisions. Include guide alongside prepare, apply and close. Replace the accepted card behavior in ordinary chat through the linked change.
- Decision: 2026-12-30 — Plan epic 7 as one repair story for chat and independent review. Use the existing apply request without separate authorization or feedback tracking.
- Decision: 2026-12-30 — Reopen the initiative for epic 8. The maintainer approved R48–R62 and the release verification scope. Reuse the completed work from epics 5 and 6. Defer story planning.

- Source conflict: The accepted maintainer release and CLI distribution specifications require candidate approval, qualification and installation checks. The new release replaces those obligations.
- Decision: 2026-12-31 — The maintainer approved a four-stage, single-invocation release. Replace the approval and qualification flow for future releases. Keep the completed work in epics 2, 5 and 8 as historical evidence.
- Decision: 2026-12-31 — The maintainer approved epic 9 as one story covering the skill and GitHub Actions together. Story 9.1 replaces the completed release workflow without reopening its tickets.
- Decision: 2026-12-31 — Require numbered choices in ordinary chat so developers can select an option by number. Keep explicit text replies valid.
- Decision: 2026-12-31 — Use one story in epic 10 for all four skills. Preserve the completed work in epics 6 and 7.
