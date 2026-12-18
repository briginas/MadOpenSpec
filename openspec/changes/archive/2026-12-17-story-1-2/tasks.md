# Tasks

## 1. Connect the selected initiative

- [x] 1.1 Select the adapter per project and validate the installed BMAD 7.2.1 method, repository store and read interface. Test compatible installations, missing runtime, malformed responses, unsupported versions and external trackers without installer calls.
- [x] 1.2 Implement `connect --initiative <path>`, configured and sole-candidate discovery, versioned configuration loading and guarded persistence. Document selection in CLI help and the usage guide. Test ambiguity, conflicting flags, escaped paths, version pins, repeat connection and preservation of BMAD 6 configuration.
- [x] 1.3 Bind lookups to initiative, epic and entry identity. Test two initiatives with the same story number, mismatched link evidence and unsupported BMAD 7 writes. Verify that no link or ticket changes.

## 2. Inspect ticket evidence

- [x] 2.1 Read validated `status` and `find` responses into the shared adapter. Cover bare entries, optional leaves, absent plans, colliding filenames, mismatched plan owners and each supported raw status with contract fixtures.
- [x] 2.2 Track source bytes, paths, directory membership and absence across inspection. Test changes during a read, including a new plan, and assert that successful and failed inspection create no files or locks.
- [x] 2.3 Render scoped identities, source and plan evidence and lifecycle states in connected and disconnected reports. Document the BMAD 7 fields. Check text views, JSON, partial diagnostics and exit codes against the same fixtures.

## 3. Check prerequisites

- [x] 3.1 Normalize structured references and inherited gates for extraction, status and targeted checks. Test sibling, cross-epic and whole-epic chains, known empty lists, missing targets, cycles, conflicting declarations and a verifiable independent branch.
- [x] 3.2 Traverse reachable tickets and epics and verify scoped closure evidence. Test incomplete epic members, open epics, transitive blockers through done stories, review and built plans, missing or tampered receipts and a fully verified ready branch. Document the stricter completion rule and compare status with targeted checks.

## 4. Verify integration

- [x] 4.1 Exercise the development CLI in isolated projects against the BMAD 7.2.1 ticket reader and BMAD 6.12.4 baseline. Compare source trees before and after inspection, confirm the expected connection-only write and verify unchanged BMAD 6 behavior.
- [x] 4.2 Run `npm run typecheck`, `npm run build`, `npm test`, `npm run test:smoke` and local OpenSpec strict validation for `story-1-2`. Record outcomes and confirm unchanged installation defaults.
