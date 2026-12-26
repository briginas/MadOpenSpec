# Spec Delta

## ADDED Requirements

### Requirement: Version the external inspection report independently

For a valid `mad-openspec inspect --root <absolute-project-directory> --json` invocation the CLI SHALL emit one UTF-8 JSON object on stdout, including on handled failures. It MUST include `kind: "initiative-inspection"`, `schemaVersion: 1`, `availability`, `inputs`, `epics`, `stories` and `issues`. Each of `inputs.connection`, `inputs.initiative` and `inputs.backlog` MUST carry a relative path or null and a state of `present`, `missing`, `unknown`, `ambiguous` or `invalid`.

#### Scenario: Reject invalid syntax before project access
- **WHEN** the root is relative, a required argument is missing or the syntax is otherwise invalid
- **THEN** the CLI exits 2 before opening the project or starting the reader

#### Scenario: Verified empty index
- **WHEN** the saved index is valid, stable and empty with no diagnostics
- **THEN** the report has `complete`, present inputs, empty epic, story and issue arrays and exit 0

#### Scenario: Validate all four reference responses
- **WHEN** a consumer checks the version 1 examples
- **THEN** it accepts `complete` and `not-connected` with exit 0 and `partial` and `unavailable` with exit 1
- **AND** the partial example retains at least one scoped identity with a localized issue and explicit nulls for unavailable evidence
- **AND** it tolerates additive fields and rejects ordinary status, unknown versions, malformed data, incompatible types and exit mismatches

### Requirement: Report inspection failure without discovery

Inspection MUST give fatal session or selection errors precedence over all rows. It SHALL return `unavailable` with exit 1 and empty epic and story arrays for those errors or for damaged evidence without a reliable identity. It MUST use stable codes, controlled English messages and only safe relative paths. It MUST never retry through ordinary status, discovery or another reader.

#### Scenario: Failed refresh with a discoverable alternative
- **WHEN** selection fails in a project containing another readable initiative
- **THEN** the caller gets a diagnostic and no current rows from either initiative or a previous invocation
- **AND** neither stream discloses raw project snippets, external paths, stack traces or instructions from project data

#### Scenario: Preserve ordinary workflow contracts
- **WHEN** existing commands run on trusted reference projects after inspection is introduced
- **THEN** they retain their version checks, output formats, exit codes and record formats
- **AND** ordinary status still supports discovery and schema version 1
