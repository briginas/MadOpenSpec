# Tasks

## 1. Prepare one scoped change

- [x] 1.1 Expose ticket identity, optional leaf, existing plan and candidate destination through the adapter. Test bare entries, leaves, existing plans, conflicting identities and unsafe paths against isolated fixtures.
- [x] 1.2 Validate the selected index and requirement references, render the source links and enable BMAD 7 creation. Test valid inputs and invalid sources, mismatched references and BMAD 6-only flags without ticket writes.
- [x] 1.3 Reuse the registry and marker protocol for retries. Test identical and changed input, preserved edits, interrupted creation, occupied directories, stale snapshots and same-number tickets from other initiatives. Document and exercise the create example in the usage guide.

## 2. Review and apply

- [x] 2.1 Update the packaged MadOpenSpec skills to resolve ticket evidence and require approval and a fresh targeted check on start and resume. Verify skill guidance for incomplete criteria, blocked work, revised approval and exact change selection.
- [x] 2.2 Document and test progress for a linked ticket through the existing OpenSpec checklist. Verify that progress and readiness checks leave the ticket tree unchanged and that a newly unfinished prerequisite stops resumption.

## 3. Complete and recover

- [x] 3.1 Implement guarded plan completion in the BMAD 7 adapter. Verify minimal creation, status-only replacement, unchanged metadata and line endings, no-op completion, concurrent edits and destination conflicts.
- [x] 3.2 Enable BMAD 7 close through shared preflight and receipt verification. Test failed tasks, strict validation, uncertain archive results and successful synchronization. Confirm only the selected plan changes and a linked dependent observes verified closure.
- [x] 3.3 Test interruptions before and after the plan write, changed evidence and repeated close. Assert a single archive and no duplicate plan write. Update CLI help and usage guidance and verify pending recovery and uncertain archive instructions against these cases.

## 4. Integration checks

- [x] 4.1 Exercise create, refinement, retry, progress and close with the development CLI, BMAD 7.2.1 ticket reader and OpenSpec 2.1.1 in an isolated project. Record the resulting plan, archive, registry and dependency checks for both existing and missing plans.
- [x] 4.2 Run npm run typecheck, npm run build, npm test, npm run test:smoke, git diff --check and strict OpenSpec validation. Confirm BMAD 6 compatibility and record results and limitations in verification.md.
