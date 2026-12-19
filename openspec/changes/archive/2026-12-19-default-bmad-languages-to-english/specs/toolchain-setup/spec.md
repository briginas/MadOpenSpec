## ADDED Requirements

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
