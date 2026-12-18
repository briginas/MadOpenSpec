# Spec Delta

## MODIFIED Requirements

### Requirement: Explicit noninteractive installation

Setup SHALL install missing components noninteractively for Codex on Node.js 22.20.0 or later. It SHALL accept `--bmad-version 6.12.4|7.2.1`, reuse compatible installed or recorded selections and default fresh projects to BMAD 7.2.1 when omitted. Both versions SHALL use local OpenSpec 2.1.1 with the built-in `spec-driven` schema, six project-local OpenSpec core skills and the MadOpenSpec skills. Defaults MUST be independent of the operating system username and locale.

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

#### Scenario: Default preview and installation agree
- **GIVEN** an empty project with the required runtimes
- **WHEN** the operator previews setup and then installs without specifying a version or profile
- **THEN** both reports identify BMAD 7.2.1, the planning profile and the pinned core-tools and method modules
- **AND** the preview leaves the directory empty and setup verifies the installed components before reporting readiness
- **AND** setup leaves backlog connection to a separate command

#### Scenario: Explicit BMAD 6 selection survives a repeat
- **GIVEN** a fresh project
- **WHEN** the operator installs with `--bmad-version 6.12.4` and then repeats setup without a version
- **THEN** setup installs BMAD 6.12.4 with core and BMM and reuses that installation on the second run
- **AND** the project stays on BMAD 6 even without a backlog connection

### Requirement: Select a BMAD planning profile

Setup SHALL accept `--bmad-profile planning|full`, default to planning on fresh projects and report the effective profile in text and JSON previews. BMAD 6 planning SHALL install the brief, SPEC, PRD, architecture, UX, brainstorming, epics, sprint planning and correct-course skills plus the help, review, advanced elicitation and party mode helpers with matching manifests and catalogs. Setup MUST preserve unrelated skills and existing project output.

#### Scenario: Fresh planning project
- **WHEN** the operator runs `setup --bmad-version 6.12.4` in a fresh project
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
- **WHEN** setup selects BMAD 7 in a fresh project by default or through `--bmad-version 7.2.1`
- **THEN** planning includes the analyst, PM, PO, architect and UX agents, facilitation, support skills, module records and runtime, excluding delivery workflows such as build and code review
- **AND** explicit full installs both complete modules with the same planning guidance

#### Scenario: Repeat compatible BMAD 7 setup
- **WHEN** the operator repeats a completed setup with matching or omitted selection flags
- **THEN** setup reuses the verified version and profile and skips installation
- **AND** all persistent contents and modification times remain unchanged, including customizations, unrelated skills, OpenSpec content and setup records
