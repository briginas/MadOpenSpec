# Tasks

## 1. Select and preview the toolchain

- [x] 1.1 Add the setup version selector, help, settings and receipt handling. Document the option and test invalid arguments, fresh defaults, legacy receipts and reuse of installed versions and profiles.
- [x] 1.2 Add version-specific probes and text and JSON plans. Test both profiles, explicit pins, missing prerequisites and offline preview with no installers, locks, caches, backlog reads or writes.
- [x] 1.3 Check all components and destinations before installation and repeat checks under the lock. Test mixed versions, damaged installations, conflicting settings and skills, unsupported stores, unsafe paths and concurrent changes.

## 2. Install and verify BMAD 7 for Codex

- [x] 2.1 Pin the second installer in package metadata and lockfile. Verify binary resolution, explicit module refs, Codex-only arguments, isolated environment and failure reporting with an injected runner.
- [x] 2.2 Stage the two profiles and initialize the project runtime. Document prerequisites and profile contents. Test the required inventory, assets and module versions, omitted delivery skills and incomplete results after a successful subprocess exit.
- [x] 2.3 Publish and verify the selected files through setup. Test partial failure and retry, unchanged contents and timestamps on repeat runs, preserved unrelated skills and OpenSpec files, and zero connection, migration or registry changes.

## 3. Configure planning

- [x] 3.1 Deliver version-specific planning guidance through setup and update. Test PM and PO attachments, team and personal overrides, cross-skill rules, duplicate prevention, conflicting edits, preview and repeat runs alongside BMAD 6.
- [x] 3.2 Implement and document independent language settings and the PM handoff. Verify Russian conversation with English documents and a second language combination without changing existing OpenSpec preferences.
- [x] 3.3 Add and check PM and PO guidance for new and revised requirements, validation, decomposition and replanning. Use a stale source fixture to verify accepted behavior, remaining work, constraints, ambiguity and pre-connection root selection.

## 4. Integration checks

- [x] 4.1 Exercise preview, actual setup and repeat runs for both profiles in isolated projects with the pinned installer and modules. Record the resolved PM facts, rendered PO workflow, ticket runtime checks, file comparisons and sample planning review in verification.md.
- [x] 4.2 Run npm run typecheck, npm run build, npm test, npm run test:smoke, git diff --check and strict OpenSpec validation. Record results, BMAD 6 regression coverage and limitations in verification.md.
