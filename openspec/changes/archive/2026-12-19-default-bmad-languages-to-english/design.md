# Design

## Context

BMAD 6 accepts installer flags. BMAD 7 reads generated instructions for the PM and PO. Setup resolves settings before it checks the planning rule, and a compatible BMAD 6 configuration can supply existing values.

## Goals / Non-Goals

Keep fresh setup and generated instructions consistent. Leave CLI localization, OpenSpec artifact language and changes to existing preferences outside this change.

## Decisions

- Use one shared English default in setup and the BMAD 7 fallback. Retain the current precedence and conflict checks for saved settings.
- Keep the two flags. A single language shortcut would need precedence rules, and a prompt would break unattended setup.
- Include both effective values on the BMAD step after inspecting the installed configuration. Use the same values for text and JSON.

## Risks / Trade-offs

Scripts that rely on implicit Russian defaults will create English projects. Document the explicit flags for restoring the previous behavior.
