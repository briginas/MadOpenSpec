# Spec Delta

## ADDED Requirements

### Requirement: Resolve structured BMAD 7 prerequisites

For BMAD 7, extraction, status and targeted checks SHALL use the versioned interface's structured `after` references and inherited epic gates. They MUST resolve sibling, cross-epic and whole-epic references within the selected initiative and evaluate all reachable prerequisites. The Markdown dependency grammar applies only to BMAD 6.

#### Scenario: Sibling and cross-epic chain
- **GIVEN** 2.2 depends on sibling 1 and 2.1 depends on 1.3 in another epic
- **WHEN** the developer extracts dependencies and checks 2.2
- **THEN** extraction reports 2.1 as the direct dependency of 2.2
- **AND** an unfinished 1.3 blocks 2.2 with the chain 2.2 → 2.1 → 1.3 even if 2.1 is done

#### Scenario: Whole epic and inherited gate
- **GIVEN** a ticket or its enclosing epic requires a whole upstream epic
- **WHEN** the developer checks the ticket
- **THEN** the check requires the upstream epic to be done and traverses its members and their prerequisites
- **AND** an unfinished member or an open epic appears in the blocking chain

#### Scenario: Known empty list
- **GIVEN** the ticket interface resolves no direct prerequisites or inherited gates
- **WHEN** the developer extracts the ticket's dependencies
- **THEN** the list is known and empty regardless of ticket order or narrative mentions

#### Scenario: Invalid graph
- **GIVEN** an `after` reference cannot be resolved or forms a cycle through tickets or epic gates
- **WHEN** the developer checks an affected story
- **THEN** the CLI reports the unresolved reference or closed cycle chain, returns `invalid` and exits with 1
- **AND** a separately verifiable branch retains its own result

### Requirement: Verify BMAD 7 completion from current sources

MadOpenSpec SHALL require `done` for every prerequisite and verify the scoped link, closed phase, marker, archive, receipt and completed task counts for each linked prerequisite. It MUST deny readiness when the selected ticket or reachable evidence is inconsistent, unavailable or changes during inspection.

#### Scenario: Upstream review is insufficient
- **GIVEN** the BMAD ready list accepts a prerequisite at `in-review` or `built`
- **WHEN** the developer checks the dependent story
- **THEN** MadOpenSpec reports `blocked` with the prerequisite's ID, raw status and chain and exits with 1

#### Scenario: Linked completion
- **GIVEN** a prerequisite has a `done` plan and a matching link
- **WHEN** the developer checks the dependent story
- **THEN** an open link still blocks and unverifiable closure yields `unknown` with a diagnostic
- **AND** when closure is verified and all other prerequisites are satisfied the result is `ready`

#### Scenario: Conflicting dependency data
- **GIVEN** a ticket file and its entry disagree on `after` or the interface reports unreliable plan data
- **WHEN** a developer checks a story that depends on the affected record
- **THEN** the check identifies the conflict and exits with 1 without treating uncertain dependencies as an empty list

#### Scenario: Concurrent edit
- **GIVEN** the CLI has read the ticket tree
- **WHEN** a source changes or a previously absent plan appears before the check finishes
- **THEN** the check returns `unknown` with `SOURCE_CHANGED` and exits with 1
- **AND** the read creates no lock, plan, cache or change

## MODIFIED Requirements

### Requirement: Extract dependencies from each story's field

For BMAD 6, the `dependencies extract [--json]` command SHALL read the configured backlog and extract the `Dependencies` or `Зависимости` field from each `Story N.M` section. The CLI MUST ignore frontmatter, epic fields, fenced code blocks, and mentions outside the field. The report SHALL include the story ID, title, `extractionState`, `dependsOn`, and diagnostics with the source field and line number.

#### Scenario: Story fields in the worked example
- **WHEN** story 1.1 declares `только существующий движок и интерфейс; Story 1.2 для завершения этой story не требуется.` and story 1.2 declares `Story 1.1; будущих stories нет.`
- **THEN** extraction returns `known` and `[]` for 1.1, and `known` and `["1.1"]` for 1.2

#### Scenario: Fields outside a story and references in acceptance criteria
- **WHEN** a document contains an epic-level Dependencies field, frontmatter with `dependencies: pass`, a fenced example, or a reference to Story 1.2 in acceptance criteria
- **THEN** none of these supplies a story's dependency field or creates an edge

#### Scenario: Supported field formatting
- **WHEN** a field uses `**Dependencies:**`, `**Dependencies**:`, or either form with the Russian label `Зависимости`
- **THEN** the CLI matches the label case-insensitively and reads the field value to the end of its paragraph
