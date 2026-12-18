# Tasks

## 1. BMAD 6 adapter

- [x] 1.1 Define the shared interface and isolate discovery, story identity, source evidence, dependency fields, status lookup and completion. Add focused adapter tests for evidence and malformed input.
- [x] 1.2 Route project validation, status and dependency reads through the adapter. Verify connected and disconnected reports, graph decisions and read-only source checks with the relevant suites.

## 2. Change lifecycle

- [x] 2.1 Route input validation, link creation and closure through the adapter. Verify exact registry keys, write protection and interrupted completion with creation and close tests, adding coverage for any gaps.

## 3. Integration checks

- [x] 3.1 Compare text, JSON and exit codes with the installed 0.4.0 CLI in isolated BMAD 6 projects, including invalid sources.
- [x] 3.2 Run npm run typecheck, npm run build, npm test, npm run test:smoke and strict OpenSpec validation. Confirm unchanged project pins and installer defaults.
