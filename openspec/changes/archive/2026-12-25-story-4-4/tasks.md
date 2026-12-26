# Tasks

## 1. Confined archive observations

- [x] 1.1 Extend the native reader and collector for matched archive trees and delta-derived pending main files. Test default and nested roots, ancillary files, unexpected members, hostile receipt keys, aliases, links and special files. Assert refused reads return no bytes.
- [x] 1.2 Track raw digests, identities, directory membership and absence across both passes. Test shared observations, same-byte replacement and late changes to archive membership or a previously missing main spec.
- [x] 1.3 Bound the private protocol at 1,024 requests in the reader and client. Document the revised limit and read roles in the qualification guide. Test the boundary, clean shutdown and exhaustion with no rows and verify existing resource budgets still apply.

## 2. Archive and receipt verification

- [x] 2.1 Verify exclusive location, marker, receipt identity, synchronization and exact tree hashes in memory. Compare native and migrated fixtures with trusted closures. Test a valid current ticket with another change's original marker, competing locations, extra or missing files, digest mismatch and zero-operation synchronization.
- [x] 2.2 Recount archived tasks from the hashed bytes using the pinned parser. Verify exact completed counts and test missing, empty, unfinished and mismatched checklists, null unverified tasks and the applicable diagnostics.
- [x] 2.3 Validate main spec keys and hashes from archived deltas. Test nested paths, fenced headings, removal-only absence, historical edits, pending hash mismatch and the legacy no-delta exception restricted to eligible closed archives.

## 3. Report closure and interrupted operations

- [x] 3.1 Apply the closure table to unlinked and active tickets. Assert raw status, workflow, closure and counts separately for done, built, in-review, tasks-complete, disputed ownership and a done plan with an active link.
- [x] 3.2 Report verified closed and pending archives before and after the plan write. Test conflicting and unreadable plans, archiving and recovery-required phases, retained verified progress, scoped diagnostics and partial exit 1 for pending writes. Compare manifests to exclude repairs.
- [x] 3.3 Invalidate changed evidence after final observation. Replace the registry, marker, archive files, listing and shared pending main spec in separate tests. Assert SOURCE_CHANGED scope, unaffected rows, preserved independent fields and fatal error precedence.
- [x] 3.4 Update version 1 examples, decoder tests and the inspection guide. Compare closed, pending and uncertain rows with the candidate and verify readiness remains outside this story.

## 4. Installed candidate and regression checks

- [x] 4.1 Run `node scripts/inspection/build.ts` and `node scripts/inspection/qualify.ts <absolute-tarball-path>` on a trusted Mac. Record host, signatures, digests, both streams and results for native, migrated, legacy, pending and damaged cases. Measure request use and elapsed time on a populated isolated copy.
- [x] 4.2 Repeat installed substitution tests at lookup, enumeration and verification for new read roles. Audit process and file activity, module origins and manifests for external reads, attempted writes, target execution and recovery actions.
- [x] 4.3 Run `npm run typecheck`, `npm test`, `npm run build` and `npm run test:smoke`. Verify ordinary commands on trusted copies, rejection of inspection in the normal build and strict OpenSpec validation.
