# Spec Delta

## ADDED Requirements

### Requirement: Verify the packaged upgrade route

The installed candidate SHALL exercise the BMAD 7 ticket journey and legacy refusal. The README and packaged guide MUST distinguish new, pending and completed migrations.

#### Scenario: Packaged workflow
- **WHEN** release checks install the tarball in isolation
- **THEN** default planning setup, connection, preparation, readiness and verified ticket closure must pass and minimal BMAD 6 metadata must fail safely before publication

#### Scenario: Upgrade instructions
- **WHEN** a maintainer follows the guide
- **THEN** the tagged 0.5.1 procedure covers backup, pin update, begin and finish previews, BMAD conversion and verification before 0.6.0 update and rechecking. Pending recovery stays with the originating CLI.

## REMOVED Requirements

### Requirement: Verify both BMAD versions in the release package

**Reason**: The 0.6.0 CLI refuses legacy projects and no longer converts documents or publishes migration state.

**Migration**: Use 0.5.1 for new migrations. Recover pending work with its originating CLI and verify the resulting local initiative before upgrading.
