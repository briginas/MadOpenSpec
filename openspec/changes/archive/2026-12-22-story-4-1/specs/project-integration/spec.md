# Spec Delta

## ADDED Requirements

### Requirement: Verify the saved selection for inspection

Inspection SHALL check live migration and setup evidence and use only the saved local initiative. It MUST require stable, repeated confirmation of missing configuration without a registry, conflicting metadata or pending recovery before reporting `not-connected`. It MUST recheck all observations, including absences, before reporting success.

#### Scenario: Disconnected project with discoverable tickets
- **WHEN** the absence checks succeed even though local tickets exist
- **THEN** inspection returns `not-connected`, exit 0, missing connection and empty row and issue arrays without searching for initiatives

#### Scenario: Lost or invalid connection
- **WHEN** a registry survives a missing config, the config is malformed or access is denied
- **THEN** inspection returns `unavailable` with the applicable configuration or access diagnostic and no rows

#### Scenario: Live and historical guards
- **WHEN** a pending migration or live BMAD 6 installation is detected
- **THEN** inspection returns `unavailable` with `MIGRATION_PENDING` or `BMAD6_UNSUPPORTED` respectively
- **AND** historical migration documents alone do not block inspection

#### Scenario: Selection changes during the session
- **WHEN** the root binding, guards, saved selection or empty index changes between observations
- **THEN** inspection discards the result and reports `unavailable` with `SOURCE_CHANGED` for drift without consuming replacement data outside the acquired root

### Requirement: Restrict inspection to tested project configurations

For a saved connection the reader and CLI SHALL admit only tested combinations of CLI pin, schema 3 connection, schema 1 registry when present, local BMAD Method 7.2.1 repository store and local OpenSpec 2.1.1 built-in `spec-driven` layout. They MUST check saved paths, manifests, store settings and any setup receipt before reading tickets. This list MUST NOT relax workflow version checks.

#### Scenario: Missing or unlisted project pin
- **WHEN** a connected project lacks a CLI pin or its pin has not passed qualification
- **THEN** the result is `unavailable` with `VERSION_MISMATCH`, recovery guidance and no rows

#### Scenario: Incompatible evidence under a candidate pin
- **WHEN** a fixture uses an external store, redirected schema, contradictory setup receipt or unsupported metadata version
- **THEN** inspection rejects the selection before reporting tickets or following redirects
