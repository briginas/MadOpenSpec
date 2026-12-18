# Design

## Context

The [proposal](proposal.md) extends setup to the BMAD 7.2.1 installation already recognized by the repository ticket reader. BMAD 6 setup checks a YAML manifest and CSV catalogs. BMAD 7 uses two module records, Codex skills and project scripts. Their different layouts require separate verification.

## Goals / Non-Goals

Keep one setup plan for preview and execution, one project lock and the existing schema 1 report. Support both profiles before any backlog exists. Leave connections, planning documents, story links and the BMAD 6 full-to-planning operation alone. Exclude BMAD 7 profile conversion, backlog migration, external stores and a default version switch.

## Decisions

### Resolve the installation before running any installer

Add `--bmad-version 6.12.4|7.2.1` to setup. Record the selected version alongside the profile in the setup receipt. Read legacy receipts using the verified BMAD step and installed evidence. Compare explicit arguments, receipt and actual files. On disagreement, mixed layouts or incomplete evidence, report the paths and stop. Reuse an existing compatible installation when flags are omitted. Only a fresh project without a selection defaults to 6.12.4 planning.

Extend the BMAD 7 step with installer and module versions. Use the same plan for text and JSON. Check prerequisites locally, including Git, uv and the existing reader's Python 3.11+ with PyYAML. Avoid network-capable probes, runtime initialization and caches during preview. Inspect all destinations, customization layers and other components before installation. Repeat the checks under the write lock. Keep setup independent of ticket discovery, even for an existing connection.

### Pin the installer and each module separately

Keep the existing BMAD 6 dependency and add an exact npm alias for [bmad-method 7.2.1](https://registry.npmjs.org/bmad-method/7.2.1) to the lockfile. Resolve the package binary directly and verify its version. The wrapper's default module sources can move. Pass `--modules core-tools#v7.2.1,method#v7.2.1 --tools codex --yes --copy --no-telemetry` with an explicit staging directory. Isolate home and caches and clear source overrides. Never run this installer against a live BMAD 6 project.

The [core-tools](https://github.com/bmad-code-org/BMAD-METHOD/blob/v7.2.1/skills/core-tools/bmod-core-tools/bmod.toml) and [method](https://github.com/bmad-code-org/BMAD-METHOD/blob/v7.2.1/skills/method/bmod-method/bmod.toml) module records define the full inventory. Stage both modules in an empty directory. For planning retain both records, bmad, facilitate, customize, brainstorming, review, advanced elicitation, party mode and the analyst, PM, PO, architect and UX agents. Include required dependencies and assets. Keep the upstream records intact and check the installed subset against an independent pinned inventory. Exclude delivery skills from planning. Full keeps all skills in the two modules.

Initialize the local runtime using the pinned [setup script](https://github.com/bmad-code-org/BMAD-METHOD/blob/v7.2.1/skills/core-tools/bmad/scripts/setup.py) with explicit roots and local repository settings. Check the effective profile, both versioned records, configuration, scripts and skill assets before publishing. Exercise the customization runtime and ticket interface without selecting a backlog. Publish only verified project files, preserving unrelated skills, settings and OpenSpec content. Recheck installed paths and runtime before recording success. A zero exit code alone is insufficient.

### Deliver guidance at the planning entry points

Keep BMAD 6 workflow customization intact. Select targets by verified version in setup and in the existing update path, including setup-only projects. Use project-local `agent.persistent_facts` for the [PM](https://github.com/bmad-code-org/BMAD-METHOD/blob/v7.2.1/skills/method/bmad-agent-pm/SKILL.md) and [PO](https://github.com/bmad-code-org/BMAD-METHOD/blob/v7.2.1/skills/method/bmad-agent-po/workflow.md). Check team, personal and matching cross-skill rules. Preserve existing TOML formatting and unrelated entries. Reuse a single effective attachment and diagnose malformed, duplicate or locally modified managed guidance before writing.

BMAD 7 drops the old installer language flags. Carry the independent CLI settings into managed planning instructions, including PM handoffs to bmad-facilitate. Keep fresh OpenSpec output English and preserve any existing preferences. Check PM customization resolution and PO rendered activation against the real runtime. Test the resulting instructions with an accepted feature and a stale PRD or ticket. Guidance must identify the outstanding change and constraints before drafting stories, with validation remaining read-only.

## Risks / Trade-offs

- Staging alone cannot prevent an external edit during publication. Recheck each target and preserve conflicts. Record verified steps only, skip them on retry and report incomplete results for inspection.
- Script execution can create caches or contact a package registry. Use local read-only checks in preview and on no-op runs. Exercise installation and rendering in isolated test projects and compare file hashes and modification times.
- A loaded instruction cannot guarantee an agent's judgment. Record the resolved guidance separately from the outcome of reviewing a sample planning request.

## Migration Plan

Ship the new selector as an opt-in. Repeat setup on a compatible installation without changing persistent files. On failure retain confirmed steps and resolve the reported conflict before retrying. Test development builds in disposable projects. Keep this repository on the separately installed MadOpenSpec 0.4.0 and BMAD 6.12.4.
