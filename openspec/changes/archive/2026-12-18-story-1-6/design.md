# Design

## Context

`selectBmadVersion` in `src/setup.ts` already compares installed modules, the connection, saved setup settings and step results, and the CLI flag. Its final fallback is 6.12.4. The existing profile logic selects planning on a fresh install. Stories 1.4 and 1.5 already provide explicit BMAD 7 setup and an opt-in migration.

The current smoke suite unpacks a local build and links checkout dependencies. The release job creates a separate archive and checks its version and setup preview. Neither check demonstrates that a consumer can complete a local ticket with the published dependencies.

## Goals / Non-Goals

Use the same selection logic for preview, installation and retries. Verify the workflows using the archive destined for publication. Keep the existing pins, status formats, migration journal and approval rules. This change excludes publishing, changing this repository's toolchain and converting its backlog.

## Decisions

### Resolve the default only after examining the project

Change the empty selection fallback to the existing `version7` constant. Setting a default in the argument parser would turn an omitted option into an explicit conflict for BMAD 6. Keep the checks for mixed installations, conflicting receipts and damaged runtimes. Missing BMAD 7 prerequisites must produce a diagnostic without falling back to 6.

| Project evidence | Request | Expected result |
| --- | --- | --- |
| None | No flags | 7.2.1 planning |
| None | Profile only | 7.2.1 with the requested profile |
| None | Explicit 6.12.4 or 7.2.1 | Requested version with planning or explicit full |
| Compatible installation or saved selection | Version omitted | Reuse that version and preserve any existing profile |
| Mixed or conflicting versions | Any | Stop before installers or persistent writes |

Keep the existing explicit BMAD 6 full-to-planning operation separate from version migration. Update BMAD 6 test fixtures to request 6.12.4 for first installation and omit the flag on retries.

### Check one installed candidate in two disposable projects

Run a reusable check from the release package job after installing its tarball in a clean consumer directory and before uploading it. Resolve the executable from that installation. Use separate empty project roots outside the checkout and consumer tree. Repacking or linking checkout dependencies could conceal missing runtime assets. Keep the fast local tests and make the network-dependent check runnable separately with the same archive input.

Provision Git, uv and Python 3.11+ with PyYAML importable under `python3 -I`. Run the default preview without writes, install the pinned BMAD 7 modules, compare the effective version and profile and verify repeat setup. Create a minimal repository initiative using the installed ticket runtime. In a separate root install BMAD 6 explicitly, repeat without flags and use a local epic and sprint file. Confirm an incompatible request leaves each project unchanged.

For each project connect explicitly, prepare a sample change and supply a small design and testable task. Model the agent's apply step with a pre-approved fixture. Require a fresh targeted `ready` result, make and verify a sample edit, then mark the task complete. Close through the installed CLI and check the synchronized main spec, archive, registry receipt and selected plan or sprint entry. A test fixture cannot grant approval for real work.

### Document the choice at the point of installation

Lead with the BMAD 7 prerequisites, local initiative and verification of the BMAD step in preview and actual JSON. Keep a working BMAD 6 path with explicit initial selection. Link the existing migration instructions from setup and verify that they distinguish retrying finish from restoring a backup and aborting. Preserve the existing publication sequence and integrity check.

## Risks / Trade-offs

- Module downloads can fail or take longer than local tests. Use bounded installer timeouts, identify the failing version and stop publication on failure. Keep preview offline.
- Old examples may direct new users to BMAD 6 skills. Check the README, CLI help and packaged guide against the installed profiles.

## Migration Plan

No automatic data migration is required. Users who need BMAD 6 on a fresh project can pin 6.12.4. Reverting the fallback for a future build would leave existing selections intact. After all six stories close, rehearse migration on a copy before release as specified in the epic.
