# Spec Delta

## ADDED Requirements

### Requirement: Report story closure independently of task progress

Inspection SHALL report story `closure` as `open`, `closed` or `unknown`. It MUST require verified ownership or verified absence of a link, preserve independently verified ticket status and progress, and diagnose uncertain or contradictory evidence.

#### Scenario: Unlinked completion
- **GIVEN** the selected tickets are unambiguously unlinked
- **WHEN** one plan reports `done` and other tickets are unfinished, including `built` and `in-review`
- **THEN** only the done ticket reports `closed` and the others report `open`
- **AND** all have null `tasks`

#### Scenario: Disputed completion
- **GIVEN** a readable plan reports `done`
- **WHEN** ownership is disputed or a verified active link has all tasks checked
- **THEN** closure is `unknown` with a scoped issue and the raw `done` survives
- **AND** only the verified active link retains its checked counts, with `attention`

#### Scenario: Plan conflicts with a verified archive
- **GIVEN** a verified closed change has matching completed counts
- **WHEN** its plan is unfinished or unreadable
- **THEN** closure is `unknown` with a diagnostic and the verified counts survive
- **AND** inspection preserves any verified raw status

#### Scenario: Unresolved archive outcome
- **GIVEN** ownership verifies the phase `archiving` or `recovery-required`
- **WHEN** inspection cannot confirm the archive outcome
- **THEN** the row reports `attention`, `RECOVERY_REQUIRED`, `unknown` closure and null tasks
- **AND** inspection leaves the plan, archive and registry untouched

### Requirement: Verify archived completion during inspection

Inspection SHALL verify the exclusive archive and marker, receipt identity, synchronization, exact file hashes and nonempty fully completed checklist against the recorded counts. It MUST use the confined reader, withhold unverified counts and never resume or repair a change.

#### Scenario: Native and migrated closures
- **GIVEN** a `done` plan matches a `closed` link and all archive checks pass, including original ownership evidence for a migrated link
- **WHEN** later changes edit the main specs
- **THEN** inspection still reports `done`, `closed` and the verified counts with zero remaining

#### Scenario: Substituted original marker
- **GIVEN** a migrated ticket matches its current index and plan
- **WHEN** the archive carries a marker belonging to a different change
- **THEN** inspection reports an ownership conflict, `unknown` closure and null tasks while retaining the ticket and plan status

#### Scenario: Verified archive awaiting final writes
- **GIVEN** an `archived` receipt and current main spec hashes verify
- **WHEN** either the plan update is pending or the plan already says `done` and only the registry update remains
- **THEN** closure stays `open` with `attention`, `BMAD_UPDATE_PENDING` and verified counts
- **AND** the report is `partial` with exit 1 and no writes

#### Scenario: Pending synchronization no longer verifies
- **GIVEN** a pending archive has a receipt
- **WHEN** a required main spec no longer matches the recorded hash or expected absence
- **THEN** closure is `unknown` with a diagnostic and inspection never repeats the archive

#### Scenario: Legacy archive without deltas
- **GIVEN** a receipt has a valid nonempty historical main spec map and all other required checks pass without archived deltas
- **WHEN** inspection compares a `closed` link with a matching done plan and a pending `archived` link
- **THEN** only the closed link qualifies for the legacy exception and the pending row reports unknown closure with a diagnostic

#### Scenario: Damaged archive or receipt
- **GIVEN** the ticket and link remain identifiable
- **WHEN** the receipt identity, synchronization record, archive file set, file digests or completed counts fail verification
- **THEN** closure is `unknown` with a scoped issue and unverified counts are null
- **AND** a checklist mismatch reports `INVALID_TASK_RECEIPT` and independent facts survive

#### Scenario: Archive evidence changes before the final observation
- **GIVEN** inspection has collected evidence for multiple stories
- **WHEN** a receipt, archive listing, file or required pending main spec changes during verification
- **THEN** each affected conclusion is invalidated with `SOURCE_CHANGED` in the report and affected surviving rows
- **AND** independently verified facts remain available and the report is `partial` with exit 1 when identities survive
