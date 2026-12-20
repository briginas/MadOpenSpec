# Spec Delta

## ADDED Requirements

### Requirement: Preserve interrupted profile changes

Setup MUST refuse an unfinished BMAD 6 profile change before running installers.

#### Scenario: Profile backup
- **WHEN** the previous CLI left a pending profile change
- **THEN** setup preserves the backup and gives separate recovery instructions for the prior CLI

## REMOVED Requirements

### Requirement: Keep connected BMAD 6 projects on their selected version

**Reason**: The 0.6.0 CLI refuses legacy projects and no longer converts documents or publishes migration state.

**Migration**: Use 0.5.1 for new migrations. Recover pending work with its originating CLI and verify the resulting local initiative before upgrading.
