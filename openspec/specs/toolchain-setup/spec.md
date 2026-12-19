# toolchain-setup Specification

## Purpose

Install MadOpenSpec tools and project skills reproducibly with one command. Reuse compatible components and report conflicts or incomplete setup.

## Requirements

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

### Requirement: Skip compatible components

Setup SHALL first inspect every component and classify it as compatible, missing, or conflicting. For compatible components, it SHALL skip the installer and preserve existing files. Repeating a completed setup with the same parameters MUST preserve the contents and modification times of persistent project files.

#### Scenario: Partially configured project
- **WHEN** the correct BMAD version and BMM are installed but OpenSpec is missing
- **THEN** setup skips BMAD and installs the missing OpenSpec and skills

#### Scenario: Repeat setup
- **WHEN** all components and configuration match a previous successful setup
- **THEN** the command reports the skipped components without reinstalling them or writing persistent files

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

### Requirement: Preview and machine-readable report

Setup SHALL support `--dry-run` to perform checks and display the plan without modifying files, running installers, or making network requests. With `--json`, it SHALL emit one JSON document with `schemaVersion: 1`, components, actions, tool readiness, and diagnostics. Subprocess logs MUST stay out of JSON stdout. The exit code SHALL be 0 on success, 1 for an operational error, and 2 for invalid arguments.

#### Scenario: Preview installation
- **WHEN** the user runs `setup --dry-run --json` in an empty project
- **THEN** setup reports its installation plan without searching for or evaluating a backlog
- **AND** it creates no files, locks, or internal records and makes no network requests

#### Scenario: Installer fails in JSON mode
- **WHEN** a subprocess fails during `setup --json`
- **THEN** stdout contains one valid report with the error and the results of preceding steps
- **AND** the command exits with 1

### Requirement: Verify results and report partial completion

Setup MUST verify the expected result of each step independently of the subprocess exit code. On failure, it SHALL stop subsequent steps, retain confirmed results, and report the incomplete installation. A retry SHALL skip verified compatible components. An ambiguous or damaged result MUST NOT trigger an automatic reinstall or a success report.

#### Scenario: Installer omits expected files
- **WHEN** an installer exits with 0 but verification cannot confirm that the required component is present
- **THEN** setup returns an error without marking the component as installed

#### Scenario: Failure after installing one component
- **WHEN** BMAD installs successfully and a subsequent step fails
- **THEN** the report retains the confirmed BMAD result and explains why setup stopped
- **AND** on retry, setup skips the BMAD installer after verifying the installation

### Requirement: Separate tool setup from backlog connection

Setup SHALL install and verify only tools and skills, independently of planning documents. It MUST NOT search for or validate a backlog, run connect, or create or modify integration configuration or story links. Connecting the backlog SHALL require a separate explicit user action. The setup result SHALL report tool readiness and omit the integration states `pending` and `ready`.

#### Scenario: Planning documents do not yet exist
- **WHEN** the user runs setup before creating epics and sprint status
- **THEN** setup installs missing tools and reports the result
- **AND** it creates no `.mad-openspec/config.json`, stories, or changes

#### Scenario: Backlog is ready
- **WHEN** the user runs setup in a project with valid epics and sprint status
- **THEN** the command only verifies and installs tools
- **AND** the user can connect the backlog in a separate command

#### Scenario: Invalid or ambiguous backlog
- **WHEN** a project has multiple backlogs or invalid epics or sprint status
- **THEN** the setup plan and result are independent of those documents
- **AND** setup does not read them

#### Scenario: Project already connected
- **WHEN** the user runs setup in a project with an existing integration configuration
- **THEN** setup preserves that configuration and the registry

### Requirement: Project boundaries and concurrent modifications

Setup MUST restrict installation destinations to the physical project root and reject symlinks that resolve outside it before running installers. A modifying run SHALL acquire the shared MadOpenSpec exclusive lock and recheck its plan under that lock. Setup MUST NOT modify global configurations or other projects. Permitted side effects of the official installers SHALL be verified and documented.

#### Scenario: Destination outside the project
- **WHEN** `_bmad/`, `openspec/`, or a target skill directory resolves through a symlink outside the project root
- **THEN** setup reports an error before installation and preserves the external files

#### Scenario: Project locked
- **WHEN** another modifying MadOpenSpec process holds the project lock
- **THEN** setup returns `PROJECT_LOCKED` without running installers

### Requirement: Select BMAD languages during setup

Fresh BMAD 6 and 7 installations SHALL default conversation and document languages independently to English. Setup SHALL accept `--communication-language` and `--document-output-language` without prompting and report both effective languages in text and JSON previews and installation results. Repeated setup MUST preserve compatible settings when flags are omitted.

#### Scenario: No language flags
- **WHEN** an operator previews and installs either version in a new project without language flags
- **THEN** both reports and the resulting BMAD configuration or planning instructions specify English for conversations and documents

#### Scenario: Override only the conversation language
- **WHEN** the operator supplies only `--communication-language Russian` in a new project
- **THEN** BMAD uses Russian for conversation and English for documents

#### Scenario: Override only the document language
- **WHEN** the operator supplies only `--document-output-language German` in a new project
- **THEN** BMAD uses English for conversation and German for documents

#### Scenario: Preserve previous preferences
- **GIVEN** an existing installation with Russian selected for both languages
- **WHEN** setup runs again without language flags
- **THEN** setup reports and preserves both Russian settings

### Requirement: English artifact language on fresh OpenSpec setup

Setup SHALL configure a new OpenSpec installation to produce English artifacts independently of the BMAD communication language.

#### Scenario: Install OpenSpec in a new project
- **WHEN** setup initializes OpenSpec for a project with Russian as its communication language
- **THEN** the resulting OpenSpec project context requests English artifacts

#### Scenario: Existing OpenSpec configuration
- **WHEN** setup encounters an existing compatible OpenSpec configuration with a language preference
- **THEN** it preserves that configuration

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

### Requirement: Keep connected BMAD 6 projects on their selected version

An existing BMAD 6.12.4 connection MUST stay on BMAD 6 until the owner explicitly completes migration. Setup, update and status MUST NOT start conversion or switch the connected backlog.

#### Scenario: Ordinary maintenance
- **GIVEN** a connected BMAD 6 project with existing links
- **WHEN** the operator runs setup, updates the CLI or inspects status
- **THEN** the connection keeps its BMAD version, backlog paths and links
- **AND** a conflicting setup version request stops without conversion
