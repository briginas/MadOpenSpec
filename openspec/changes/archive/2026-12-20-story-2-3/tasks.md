# Tasks

## 1. Install one BMAD version (R14, R18)

- [x] 1.1 Pin `bmad-method` directly to 7.2.1, remove the alias and regenerate the lockfile. Update executable resolution and installer tests. Verify a clean install resolves one installer and requests both tagged modules for Codex.
- [x] 1.2 Remove core/BMM setup, profile conversion, catalogs and obsolete type branches. Port shared installer tests to BMAD 7. Verify explicit 6.12.4, live legacy metadata and pending backups stop before installer calls or writes with the correct recovery guidance.
- [x] 1.3 Exercise implicit and explicit 7.2.1, planning and full, English defaults and each language override. Compare text and JSON previews with actual settings. Assert no network or writes in preview and no implicit backlog connection.
- [x] 1.4 Test damaged assets, unsafe paths, a locked project and partial installation. Verify conflicts preserve files and a retry skips verified components without rewriting compatible files or timestamps.

## 2. Preserve planning settings (R18)

- [x] 2.1 Remove workflow customization and the legacy source template. Keep the project rule path and BMAD 7 template. Verify one effective rule per PM and PO in both profiles after setup, update and repeat runs.
- [x] 2.2 Test team, personal and cross-skill settings, edited rules, conflicting skills and duplicate attachments. Compare contents, timestamps, language preferences and unrelated OpenSpec settings before and after each operation.

## 3. Verify the shipped package (R19, R20)

- [x] 3.1 Align current help, workflow skills, README, usage and 0.6.0 release notes with repository tickets and both setup profiles. Check the packaged 0.5.1 migration link, originating-CLI recovery and direct BMAD 7 update route. Preserve earlier notes and verify managed upgrade hashes for any changed skills.
- [x] 3.2 Extend `scripts/check-package.ts` and its fixtures to check the consumer dependency tree and shipped files. Demonstrate rejection of an extra installer, a retired asset and a missing required file.
- [x] 3.3 Exercise the installed binary in separate fresh planning and full projects. Check matching previews, module versions, languages, repeat setup and read-only legacy refusal. Retain the blocked-to-ready ticket journey and verify archive, main spec, plan and retry evidence.
- [x] 3.4 Align CI and release checks with the BMAD 7 package. Simulate a failing supported scenario locally and verify job dependencies block publication. Check stable tag matching, release note extraction, reuse of the tested archive and the integrity check before GitHub release creation.

## 4. Rehearse without publishing (R19)

- [x] 4.1 Run `npm run typecheck`, `npm run build`, `npm test`, `npm run test:smoke` and local `openspec validate --all --strict`. Record outcomes and resolve failures.
- [x] 4.2 Pack once, inspect the archive and install it in a clean consumer outside the checkout. Run `node scripts/check-package.ts <consumer>` against that installation and record the tested archive digest. Do not publish or tag.
- [x] 4.3 Preview, apply and repeat the candidate update on a disposable repository copy. Compare all six migrated links, receipts, settings, ticket tree and active change edits. Verify the live project and installed management CLI remain unchanged.

## Verification record

- `npm ci`, type checking and build passed on Node.js 26.3.0 with Python 3.11.15 and PyYAML. All 162 tests in `npm test`, 11 smoke tests and both live profile integration tests passed. Local OpenSpec 2.1.1 strict validation passed for the change and all eight main specs.
- The clean consumer installed `mad-openspec-0.6.0.tgz` with one `bmad-method@7.2.1`. Both profile checks passed. The installed CLI completed the two-ticket scenario and a second close preserved the archive.
- Tested archive integrity was `sha512-5G8tFJSwVeFQVTvlmYXjCP+GBaXboK9FQHYBtc74CssNW1adim8B4KCgrP78K9ncYovoTc7aNHYAg0S+4JEWng==`.
- A simulated Git prerequisite failure in the full profile stopped the package check. Local workflow checks verified job dependencies, matching and mismatched tags, release note extraction and simulated registry integrity responses. No tag, npm publication or GitHub release was created.
- On a disposable copy, the 0.5.0 to 0.6.0 preview and update matched. All six migrated receipts, ticket files, preferences and active change edits survived. A second update changed no files. The live connection and installed CLI stayed on 0.5.0.
