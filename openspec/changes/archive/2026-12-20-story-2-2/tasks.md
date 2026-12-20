# Tasks

## 1. Isolate the ticket workflow

- [x] 1.1 Port shared creation, status, dependency, progress and recovery fixtures to local tickets. Run the affected tests before retiring document cases and retain the legacy refusal and migrated-link fixtures.
- [x] 1.2 Route connection and project loading through the pinned repository interface. Test automatic and explicit selection, a custom local root, duplicate IDs across initiatives, external stores and escaping paths with before-and-after snapshots.
- [x] 1.3 Remove the four document flags from parsing, help and current examples. Verify exit 2 and unchanged project files for each flag, including mixed calls with valid arguments.

## 2. Inspect tickets and prerequisites

- [x] 2.1 Use ticket snapshots for disconnected and connected status. Compare text, summary, JSON and epic views for bare entries, leaves, existing plans and damaged sources. Assert raw states, counts, the inert sprint placeholder and no writes or sprint advice.
- [x] 2.2 Replace Markdown extraction with structured references and inherited gates. Test empty and uncertain lists, sibling and cross-epic chains, whole epics, cycles, duplicate or missing targets, completed intermediates and independent branches. Compare extraction and targeted exit codes.
- [x] 2.3 Recheck ticket, registry, migration and archive evidence before readiness. Simulate concurrent edits and an appearing plan and verify the affected check withholds readiness with a diagnostic.

## 3. Preserve ownership through closure

- [x] 3.1 Bind schema 1 input to the owning index, resolved leaf and scoped key. Test blocked preparation twice, edited artifacts, different input, interrupted creation and conflicting native or migrated owners. Verify one link and no ticket writes.
- [x] 3.2 Remove sprint completion. Exercise failed validation, uncertain archive, concurrent plan edits and interruption before and after the plan write. Verify receipt order, a single archive on verified retry, minimal plan creation and unchanged notes, siblings, index and epic.
- [x] 3.3 Check a migrated active link and a native ticket through closure. Retry close and check a dependent after later main spec edits, then substitute the marker or initiative and verify refusal without writes.
- [x] 3.4 Move shared types and ID ordering to remaining owners and remove unused document discovery, parser and adapter code. Run type checking and focused tests for YAML plans, Markdown references, REMOVED migration text and legacy refusal.

## 4. Align the shipped workflow

- [x] 4.1 Update guide, prepare, apply, close and usage examples for local tickets. Review PM and PO handoffs, missing or outdated approval, fresh targeted checks on resume and pending receipt recovery. Test managed skill hashes on both supported upgrades and preserve local edits.
- [x] 4.2 Extend the installed consumer journey in scripts/check-package.ts. Verify a blocked ticket can be prepared, becomes ready after its prerequisite finishes and closes once with a verifiable receipt on repeat.

## 5. Verify the integrated change

- [x] 5.1 Run npm run typecheck, npm run build, npm test, the BMAD 7 integration tests, npm run test:smoke and strict OpenSpec validation with the pinned tools. Record any failures in the implementation report.
- [x] 5.2 Rehearse the candidate update on a disposable repository copy. Compare all six original migrated links, archive bytes and receipts and verify the live project connection and installed CLI remain unchanged.
