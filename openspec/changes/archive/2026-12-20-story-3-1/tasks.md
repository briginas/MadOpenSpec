# Tasks

## 1. English CLI output

- [x] 1.1 Translate help, argument errors and command results in the CLI entry points. Update CLI tests for valid invocations, unknown commands, exit codes and stdout versus stderr.
- [x] 1.2 Translate status, summary, epic and progress views. Check exact headings, counts, task markers, colors, empty states and multilingual titles in status and smoke tests.
- [x] 1.3 Translate setup, update, connection, installation and migration diagnostics. Test English recovery advice, including missing PyYAML, incompatible versions and the 0.5.1 migration route.
- [x] 1.4 Translate ticket, dependency, validation, creation, closure and recovery messages. Verify codes, states, exit statuses, JSON-only stdout, original paths, task text and quoted external errors in success and failure tests.
- [x] 1.5 Explain the CLI language and separate BMAD settings in README and the usage guide. Check command examples and terminology against help and status output.

## 2. Package and upgrade compatibility

- [x] 2.1 Capture verified 0.6.0 managed skill digests before editing. Extend source-version and skill recognition, retain both 0.5.x routes and test refusal of unsupported pins and local modifications without writes.
- [x] 2.2 Replace Russian prompt examples in prepare, apply and close. Check all four skills for localized prose choices, exact invocations, resolved identifiers and approval behavior.
- [x] 2.3 Prepare 0.7.0 package metadata, lockfile and English release notes. Verify version checks and packaged usage instructions retain historical migration guidance and explain the text compatibility change.
- [x] 2.4 Exercise native and migrated 0.6.0 projects with and without setup receipts. Compare preview, installed skill bytes, pins, settings, links, archived evidence and a second no-op update.
- [x] 2.5 Add an automated check for Cyrillic in product-owned messages and shipped prose. Verify it rejects a seeded regression while Unicode fixtures, non-English change input and external output remain valid.

## 3. Integrated verification

- [x] 3.1 Run type checking, build, unit and smoke tests with the required Python environment. Run strict OpenSpec validation and check the diff for unintended changes to historical or installed files.
- [x] 3.2 Install the candidate tarball in isolation and run the repository package checks for both profiles. Verify English help, error recovery, multilingual story progress, closure and a retry that preserves the archive and plan.

## Workflow follow-up

- After approval to close, use MadOpenSpec to archive the change, verify the accepted specifications and confirm story 3.1 is closed.
