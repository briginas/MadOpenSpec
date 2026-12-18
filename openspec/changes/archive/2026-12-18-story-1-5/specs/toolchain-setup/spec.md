# Spec Delta

## ADDED Requirements

### Requirement: Keep connected BMAD 6 projects on their selected version

An existing BMAD 6.12.4 connection MUST stay on BMAD 6 until the owner explicitly completes migration. Setup, update and status MUST NOT start conversion or switch the connected backlog.

#### Scenario: Ordinary maintenance
- **GIVEN** a connected BMAD 6 project with existing links
- **WHEN** the operator runs setup, updates the CLI or inspects status
- **THEN** the connection keeps its BMAD version, backlog paths and links
- **AND** a conflicting setup version request stops without conversion
