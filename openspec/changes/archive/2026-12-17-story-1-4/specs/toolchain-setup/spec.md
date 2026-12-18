# Spec Delta

## MODIFIED Requirements

### Requirement: Explicit noninteractive installation

Setup SHALL install missing project components noninteractively for Codex on Node.js 22.20.0 or later. It SHALL accept `--bmad-version 6.12.4|7.2.1`, use BMAD 6.12.4 with BMM on a fresh project by default and reuse a compatible installed selection when omitted. Both versions SHALL use local OpenSpec 2.1.1 with the built-in `spec-driven` schema, six project-local OpenSpec core skills and the MadOpenSpec skills. Defaults MUST be independent of the operating system username and locale.

#### Scenario: New project
- **WHEN** the user runs `setup` in an existing project directory without BMAD or OpenSpec
- **THEN** the command installs the pinned components and project skills
- **AND** it reports each step's result and suggests running `connect` separately once the BMAD documents are ready

#### Scenario: Missing prerequisite
- **WHEN** the environment lacks a prerequisite for running an installer
- **THEN** setup identifies the missing prerequisite before installing any component
- **AND** it leaves installation of system runtimes and package managers to the user

#### Scenario: Explicit BMAD 7 preview
- **WHEN** the operator runs `setup --bmad-version 7.2.1 --dry-run` in an empty project with or without `--json`
- **THEN** the plan identifies the installer, both module versions, the effective profile, local actions and prerequisite diagnostics
- **AND** it performs no network access, installation, backlog discovery or writes

#### Scenario: Unsupported version argument
- **WHEN** the operator supplies an unsupported BMAD version
- **THEN** setup exits with code 2 before writing or running installers

### Requirement: Reproducible component selection

Setup MUST resolve installers from pinned MadOpenSpec dependencies and its lockfile. BMAD 6 SHALL use only core/BMM. BMAD 7 SHALL use `bmad-method` 7.2.1 and explicitly select both `core-tools` and `method` at v7.2.1 for Codex. Global installations, default branches, optional modules and npm dist-tags MUST NOT determine the installed components.

#### Scenario: Different OpenSpec version on PATH
- **WHEN** the global `openspec` has a different version and MadOpenSpec bundles OpenSpec 2.1.1
- **THEN** setup uses the bundled OpenSpec
- **AND** it preserves the global installation

#### Scenario: Verify BMAD 7 before success
- **WHEN** the pinned installer reports success
- **THEN** setup verifies both module identities and versions, the selected skills and their assets, local configuration and the working customization and ticket runtimes
- **AND** a missing or incorrect result stops subsequent steps and prevents a ready report even after exit code 0

### Requirement: Stop on conflict

Setup MUST fail its preliminary checks before installing any component if it detects an incompatible version, damaged installation, unsupported store or schema, or conflicting skills or settings. A matching filename or directory name MUST NOT establish compatibility. The command SHALL preserve user files and explain the conflict.

#### Scenario: Incompatible BMAD version
- **WHEN** the installed BMAD version is unsupported or differs from the requested or recorded version
- **THEN** setup reports a conflict before installing any missing components

#### Scenario: Modified MadOpenSpec skill
- **WHEN** the target skill directory exists and its contents differ from the bundled skill
- **THEN** setup reports a conflict and preserves the existing directory

#### Scenario: Incomplete installation
- **WHEN** `_bmad/` exists without the required manifest, module, runtime or Codex files for its version and profile
- **THEN** setup reports an incomplete installation without skipping it as compatible or silently reinstalling it

#### Scenario: Cross-version request
- **WHEN** a BMAD 6 project requests BMAD 7 setup or the reverse
- **THEN** setup reports the installed and requested versions before invoking any installer
- **AND** it leaves all files, planning data, connection and story links untouched

#### Scenario: Conflicting BMAD 7 project
- **WHEN** setup finds inconsistent module records, a damaged runtime, conflicting explicit settings, an incompatible profile or an unsafe destination
- **THEN** it identifies the conflicting component or path and stops before installation or persistent writes

### Requirement: Deliver planning guidance through BMAD customization

Setup and update SHALL deliver the OpenSpec reconciliation rule through project-local BMAD customization. For BMAD 6 this covers bmad-spec, bmad-prd, bmad-correct-course and bmad-create-epics-and-stories. For BMAD 7 this covers bmad-agent-pm and bmad-agent-po in both profiles. Both operations SHALL preserve other settings, support read-only preview and leave one effective rule attachment per target on repeat runs.

#### Scenario: New or previously configured project
- **WHEN** the user runs setup on a new project or update on an existing installation
- **THEN** all four BMAD 6 workflows or both BMAD 7 agents load the guidance before backlog connection is needed
- **AND** team and personal settings remain effective

#### Scenario: Repeat delivery
- **WHEN** the user repeats a successful setup or update
- **THEN** the workflows still load the rule once each and persistent files retain their contents and modification times

#### Scenario: Independent language settings
- **WHEN** the operator selects `--communication-language Russian --document-output-language English` during BMAD 7 setup
- **THEN** the effective planning guidance requests Russian conversation and English documents, including delegated document creation
- **AND** changing either selection on a fresh installation leaves the other independent and existing OpenSpec language settings survive

### Requirement: Select a BMAD planning profile

Setup SHALL accept `--bmad-profile planning|full`, default to planning on fresh projects and report the effective profile in text and JSON previews. BMAD 6 planning SHALL install the brief, SPEC, PRD, architecture, UX, brainstorming, epics, sprint planning and correct-course skills plus the help, review, advanced elicitation and party mode helpers with matching manifests and catalogs. Setup MUST preserve unrelated skills and existing project output.

#### Scenario: Fresh planning project
- **WHEN** ordinary setup runs in a fresh BMAD 6 project
- **THEN** only the thirteen selected BMAD skills are installed for Codex, with their assets and the shared BMAD runtime
- **AND** explicitly selecting full installs the complete core/BMM skill set

#### Scenario: Invalid profile
- **WHEN** setup receives an unsupported profile value
- **THEN** it exits with code 2 before writing files

#### Scenario: Repeat and verify
- **WHEN** setup runs again without a profile argument after a planning installation
- **THEN** it uses the saved profile and skips a complete installation without persistent writes
- **AND** missing required skills or assets cause a conflict even if a skill is missing from its manifest

#### Scenario: Preserve existing profiles
- **WHEN** setup encounters an existing full installation, including one from before profiles existed
- **THEN** an ordinary setup reuses it

#### Scenario: Migrate to planning
- **WHEN** the user explicitly selects planning on a compatible BMAD 6 full installation
- **THEN** preview lists the skills to remove and the modifying run removes only verified upstream skill directories, filters the catalogs and records planning
- **AND** retained skills, unrelated skills, BMAD settings, backlog and story links are preserved
- **AND** local changes or extra files in a removal candidate block setup before writes, a failed migration restores the previous installation, and repeat setup skips a completed migration

#### Scenario: Select BMAD 7 planning or full
- **WHEN** the operator explicitly requests BMAD 7 in a fresh project
- **THEN** planning includes the analyst, PM, PO, architect and UX agents, facilitation, support skills, module records and runtime, excluding delivery workflows such as build and code review
- **AND** explicit full installs both complete modules with the same planning guidance

#### Scenario: Repeat compatible BMAD 7 setup
- **WHEN** the operator repeats a completed setup with matching or omitted selection flags
- **THEN** setup reuses the verified version and profile and skips installation
- **AND** all persistent contents and modification times remain unchanged, including customizations, unrelated skills, OpenSpec content and setup records
