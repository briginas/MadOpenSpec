# Tasks

## 1. Source preview and handoff

- [x] 1.1 Add migration argument handling, help and text/JSON reports. Test invalid combinations and verify ordinary setup, update and status preserve connected BMAD 6 projects.
- [x] 1.2 Implement the source inventory and begin preview. Test custom paths, exact keys, registered files, pending operations, unverifiable links and unknown dependencies. Compare files and timestamps before and after preview.
- [x] 1.3 Save a versioned baseline under lock and guard ordinary operations while pending. Test repeat begin, competing writes, stale reads and corrupt journals. Document the backup and BMAD handoff in docs/usage.md.

## 2. Converted ticket verification

- [x] 2.1 Validate the local runtime, chosen initiative, retained sources and one-to-one v6_key mapping. Test missing, duplicate, swapped and cross-initiative keys, renamed titles, conflicting statuses and escaping paths.
- [x] 2.2 Build candidate links with original marker provenance and current ticket identity. Verify edited active changes and closed receipts, including changed main specs. Test mismatched markers, tampered archives and incomplete task counts.
- [x] 2.3 Compare the candidate graph and every targeted decision. Test dropped edges, inherited gates, transitive blockers, review status and unlinked stories. Document and exercise the finish preview with no persistent writes.

## 3. Publication and recovery

- [x] 3.1 Publish verified registry, setup state when present and connection under lock. Verify compatible settings, scoped ownership, status and progress after switching, including projects without a setup receipt.
- [x] 3.2 Implement restartable finish and verified abort. Interrupt each write boundary and the external conversion in fixtures. Confirm safe retries, restored originals, preserved conflicting edits and unchanged timestamps on repeated success.
- [x] 3.3 Document finish, retry and restore in docs/usage.md. Exercise each documented recovery path in an isolated project, including an unavailable old runtime and a conflicting target file.

## 4. Integration checks

- [x] 4.1 Run an isolated CLI migration with representative BMAD 7.2.1 output and its real ticket interface. Compare all links and checks, resume and close an active change, and retry an older close without rearchiving.
- [x] 4.2 Run npm run typecheck, npm test, npm run build, npm run test:smoke and strict OpenSpec validation. Record results and any limitations in the change.
