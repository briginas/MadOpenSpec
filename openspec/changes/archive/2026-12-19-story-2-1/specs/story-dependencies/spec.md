# Spec Delta

## REMOVED Requirements

### Requirement: Preserve dependency decisions across BMAD migration

**Reason**: The 0.6.0 CLI refuses legacy projects and no longer converts documents or publishes migration state.

**Migration**: Use 0.5.1 for new migrations. Recover pending work with its originating CLI and verify the resulting local initiative before upgrading.
