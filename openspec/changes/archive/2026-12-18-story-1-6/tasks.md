# Tasks

## 1. Setup selection and guidance

- [x] 1.1 Change the fallback in `src/setup.ts` and update CLI help. Test default text and JSON previews, explicit versions, profile-only selection and missing prerequisites without writes or downloads.
- [x] 1.2 Update BMAD 6 fixtures to select 6.12.4 on first install. Test omitted flags on compatible installations, saved selections and retries, and verify conflicts in both directions preserve files and skip installers.
- [x] 1.3 Update README and `docs/usage.md` for both setup paths, prerequisites, profiles and first-story workflows. Check the documented JSON fields, selection flags, migration preview, finish retry and restore/abort instructions against the CLI.

## 2. Release package checks

- [x] 2.1 Add a reusable smoke check for an installed candidate tarball. Verify the CLI version, packaged guide and runtime assets in a clean consumer installation without checkout dependency links.
- [x] 2.2 Exercise default BMAD 7 in an empty project. Compare preview, install and repeat results, connect a local initiative, prepare a ticket, check readiness, perform and verify the sample task, close and confirm the archive, main spec, receipt and plan status.
- [x] 2.3 Exercise explicit BMAD 6 in a separate project with the same package. Verify version reuse, the equivalent story workflow and final sprint status. Check that conflicting version requests preserve both installations.
- [x] 2.4 Provision prerequisites in the release package job and run both checks on its candidate before upload. Document the local invocation and verify a failed scenario returns a failing exit status and blocks publication without repacking.

## 3. Integration verification

- [x] 3.1 Run `npm run typecheck`, `npm test`, `npm run build`, `npm run test:smoke` and `node_modules/.bin/openspec validate --all --strict`. Resolve regressions and confirm the new checks pass on a single locally packed tarball in isolation.

## Workflow follow-up

- After review and successful checks, close `story-1-6` through MadOpenSpec.
- Before release, rehearse migration on a copy with the 0.5.0 candidate. Compare all six links, archives, receipts, statuses and dependency checks. Resolve discrepancies before publication and keep the working repository on BMAD 6 until after publication.
