# Spec Delta

## ADDED Requirements

### Requirement: English CLI messages

MadOpenSpec SHALL use English for its own help, reports, labels, logs, diagnostics and recovery guidance, including human-readable JSON strings. It MUST preserve command syntax, exit statuses, diagnostic codes, JSON fields and machine-readable values. It MUST retain supplied project text and quoted external output in the original language.

#### Scenario: Use the installed CLI with different project languages
- **GIVEN** BMAD conversation and document settings differ from English
- **WHEN** a developer requests help, previews setup or update, connects a project, inspects dependencies or completes a story
- **THEN** MadOpenSpec prints its instructions, results and next steps in English regardless of the BMAD settings
- **AND** the configured conversation and document languages retain their independent effects

#### Scenario: Read a multilingual backlog
- **WHEN** a maintainer inspects status, summary, epic progress or task progress for non-English tickets
- **THEN** English labels surround the original titles, paths and task descriptions
- **AND** the available JSON reports retain the same data, schema version and state identifiers

#### Scenario: Recover from a failed operation
- **WHEN** a supported command reports an operational error in text or JSON mode
- **THEN** MadOpenSpec explains the error and any recovery steps in English with the existing error code and exit status
- **AND** JSON stdout contains one report without logs
- **AND** quoted diagnostics from child processes retain their original wording

#### Scenario: Reject an invalid invocation
- **WHEN** a developer supplies an unknown command
- **THEN** the CLI exits with 2 and provides English usage guidance without mutating project files

### Requirement: English public documentation and skill instructions

The distributed MadOpenSpec README, usage guide, release notes, examples and workflow skill instructions SHALL use English. The skills MUST direct agents to localize questions and prose choices to the user while retaining exact invocations.

#### Scenario: Follow the packaged instructions
- **WHEN** a developer follows the published guide from setup through closure
- **THEN** the documentation and examples use English terminology consistent with the installed help and reports
- **AND** the guide distinguishes CLI output from the BMAD conversation and document language settings

#### Scenario: Request a decision in another language
- **WHEN** a user working in a different language reviews a plan, chooses closure or selects the next step
- **THEN** the agent adapts questions and prose choices to that language while keeping the exact command and resolved identifiers

## MODIFIED Requirements

### Requirement: Verify the packaged upgrade route

Release checks SHALL run the installed CLI in isolated projects without installing BMAD 6. The packaged README and guide MUST distinguish new, pending and completed migrations. Current help, skills, examples and release notes SHALL describe the repository ticket workflow.

#### Scenario: Packaged workflow
- **WHEN** release checks install the tarball in isolation
- **THEN** the installed CLI previews, installs and repeats default planning and explicit full setup with matching settings
- **AND** a blocked ticket can be prepared, becomes ready after its prerequisite closes and reaches verified closure with a matching archive receipt, main spec and completed plan
- **AND** retrying close preserves the same archive and plan
- **AND** minimal BMAD 6 metadata triggers read-only refusal with 0.5.1 guidance

#### Scenario: Upgrade instructions
- **WHEN** a maintainer follows the guide
- **THEN** the guide links the tagged 0.5.1 procedure for new BMAD 6 migrations, including backup, pin update, begin and finish previews, conversion and verification before updating to the current release
- **AND** pending recovery stays with the originating CLI and completed BMAD 7 projects proceed directly to update and rechecking
