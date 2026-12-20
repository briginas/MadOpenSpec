# Design

## Context

Story 2.1 introduced early refusal and migration recovery. Story 2.2 added a two-ticket exercise to `scripts/check-package.ts`. The remaining work is to remove the second installer and verify what an npm consumer actually receives. The build copies the entire assets directory into `dist`, so changing CLI argument handling alone leaves obsolete files in the package.

## Goals / Non-Goals

Keep one install path, existing setup report and receipt formats, and separate backlog connection. Verify the same archive that the release workflow would publish. Exclude document conversion, changes to historical artifacts, registry changes, live project upgrades and publication.

## Decisions

### Resolve one installer and preserve early refusal (R14, R18)

Replace the alias and the 6.12.4 dependency with an exact direct `bmad-method` 7.2.1 pin. Resolve the packaged executable relative to the installed CLI and check its package identity. A global executable could select a different version. Keep the explicit Codex module selection for `core-tools#v7.2.1,method#v7.2.1`, local OpenSpec 2.1.1 and prerequisite checks for Node, Git, uv and Python with PyYAML.

Keep the CLI's explicit 6.12.4 conflict separate from invalid options. Preserve `guardUpgrade` and pending-operation checks before writes and under the lock. A legacy manifest, setup receipt or connection needs a diagnostic even after removing profile conversion. A completed migration and archived sources remain valid historical evidence.

### Reuse the verified profile and planning rule (R18)

Remove the core/BMM catalogs and branches from setup, update and installer types. Keep the BMAD 7 skill inventory and runtime checks. Resolve explicit flags, compatible saved settings and fresh defaults once for preview and execution. Conflicting selections stop before installation. Verify every completed step, preserve confirmed progress on failure and skip verified components on retry.

Keep `assets/bmad7-planning.md` as the shipped template. The project file `.mad-openspec/bmad-planning.md` still holds the effective rule. Renaming that file would break existing references. Count references through the BMAD resolver, including team, personal and cross-skill settings. Attach a missing reference to the agent's team customization, preserve a single effective reference and reject duplicates or local rule edits. Verify PM and PO after setup and update.

### Inspect the actual consumer installation (R19)

Check the repository lockfile and direct dependency declarations, then inspect the clean consumer's resolved tree by package identity, version and location. A top-level lookup alone can miss nested or aliased copies. Check the packed file list and installed assets for required files and retired modules. Allow the guard code, migration guidance and historical notes that intentionally mention BMAD 6.

Run the installed binary in separate disposable projects. Compare planning defaults with an explicit full installation using distinct languages. Run the existing blocked-ticket journey on planning, including prerequisite closure, a fresh check, receipt and main spec verification, plan completion and a repeat close. Running that journey once keeps the second profile check focused on installation. Use minimal metadata for legacy refusal.

### Keep the tested archive through release (R19, R20)

Keep CI upstream of packaging and require successful installed checks before artifact upload. Preserve stable tag matching, changelog extraction, the bootstrap exception and the existing download of the checked tarball. Verify the npm integrity comparison precedes GitHub release creation. Exercise failure locally with a disposable invalid candidate and inspect the workflow dependencies. Stop before any publish command.

Check installed help, skills, README, usage guide and the 0.6.0 changelog section together. Limit checks for current examples to current sections so historical instructions remain intact.

## Risks / Trade-offs

- A stale build can hide missing assets. Pack from a clean build and install outside the checkout.
- Real module installation requires network access. Keep preview and failure tests offline with installer spies, then run both live profiles against the candidate.
- Removing old fixtures can weaken safety coverage. Port shared cases before deletion and compare file contents and timestamps across refusals, retries and upgrades.

## Migration Plan

For new migrations of connected BMAD 6 projects, follow the [0.5.1 procedure](https://github.com/briginas/MadOpenSpec/blob/v0.5.1/docs/usage.md#migrate-a-connected-bmad-6-project) and verify completion before updating. Recover pending operations with the originating CLI. Native or migrated BMAD 7 projects can preview and run update directly. Rehearse on a disposable copy with all six migrated links. If verification fails, discard the candidate and keep the previous release in use.
