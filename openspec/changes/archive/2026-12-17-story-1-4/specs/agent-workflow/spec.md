# Spec Delta

## ADDED Requirements

### Requirement: Reconcile BMAD 7 requirements and tickets with accepted behavior

The BMAD 7 product manager and product owner SHALL compare the request and current PRD or ticket with relevant main OpenSpec requirements and scenarios before creating or revising requirements, decomposing tickets or replanning. They MUST identify accepted behavior, remaining work and constraints, refresh stale comparisons and pause for a user decision on material ambiguity. Validation alone MUST leave source documents unchanged.

#### Scenario: Create or revise a PRD
- **WHEN** the PM receives a request that overlaps an accepted OpenSpec change
- **THEN** the PM cites the relevant requirements and carries only the outstanding delta and retained constraints into the proposed revision
- **AND** the same comparison informs any handoff to document facilitation

#### Scenario: Split or refine a ticket directly
- **WHEN** the PO receives an older ticket or PRD that omits an already accepted feature
- **THEN** the PO reconciles stale input through its owner before drafting or revising affected stories
- **AND** the resulting work excludes reimplementation and preserves applicable constraints in acceptance criteria

#### Scenario: Review or replan
- **WHEN** either agent finds conflicting product intent during validation or replanning
- **THEN** validation reports the discrepancy without edits and replanning pauses for clarification when the conflict changes the proposed work

#### Scenario: Plan before connection
- **WHEN** the team starts planning without a connected backlog
- **THEN** the agents use the setup OpenSpec root and continue ordinary planning when there are no relevant main specifications
