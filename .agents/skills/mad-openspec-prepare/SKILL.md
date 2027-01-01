---
name: mad-openspec-prepare
description: Use when a user selects a BMAD story for preparation as an OpenSpec change in a MadOpenSpec project.
---

# Prepare a selected story

Prepare one linked change for user approval. The agent interprets the story and refines the plan. The CLI validates the input and creates the files. Implementation starts after approval.

## Ask for a decision

Use the user's language for questions and prose choices. Keep commands and identifiers exact.

- **Ordinary chat:** Ask a plain-text question with explicit choices. Put one choice per line, numbered consecutively from 1 for each question. Keep the numbers separate from commands, identifiers and CLI output. Never call `request_user_input_async`, even when available. End the turn after the choices and any required report output. Wait for the next user message without polling, setting a timeout or starting the offered action.
- **Other modes:** Use `request_user_input_async` when available and wait for a submitted choice. Otherwise show the same choices in text and wait for a reply. If the reply is ambiguous, ask for clarification with explicit choices and end the turn again.

Only an explicit reply selecting an option or clearly stating the same choice authorizes the offered action. Silence, elapsed time, suggested or preselected options, questions and unrelated replies leave it pending. A separate direct request retains its scope and prerequisites.

In ordinary chat, a reply consisting of one listed number selects that option once for the current pending question. Accept exact commands and unambiguous text replies too. Never infer a selection from a number in a question or reuse an answered or cancelled offer. With no pending question, a bare number authorizes nothing. If a selection is ambiguous or out of range, take no action, ask for clarification with the numbered choices and end the turn again.

## Prepare the change

Use the installed `mad-openspec` CLI. For a local npm installation, use `npx --no-install mad-openspec`. For an explicitly supplied binary, use `node <path-to-bin>`. Ask before installing tools. Consult `--help`, `docs/usage.md` and `schemas/change-input.schema.json` in the installed package or specified checkout for command and JSON details.

For native `openspec` commands, use the OpenSpec 2.1.1 dependency bundled with MadOpenSpec. From the project root, set the path for the current shell and check the version. For a global npm installation, run

```sh
export PATH="$(npm root -g)/mad-openspec/node_modules/.bin:$PATH"
openspec --version
```

For a local installation, use `export PATH="$PWD/node_modules/.bin:$PATH"` and verify the same version. Repeat in each new shell as needed. Once connected, run native OpenSpec steps from the saved `openspec.root` in `.mad-openspec/config.json`. Run MadOpenSpec commands from the project root.

1. **Connect the selected project.** Run `mad-openspec status --json` and confirm the user's story ID (`N.M`) in the local Method 7.2.1 initiative. Check the saved selection in `.mad-openspec/config.json` when connected. If disconnected, run `mad-openspec connect` and resolve ambiguity with the user's choice of `--initiative <path>`. BMAD 7 requires Python 3.11+ with PyYAML. Use the local OpenSpec 2.1.1 root containing the spec-driven schema. If the root differs from the project directory, pass `--openspec-root <path>`. Connect assumes both tools are installed.
2. **Read the source material.** Read the selected ticket, the related BMAD requirements, PRD and architecture, the current main specs and relevant active changes. Identify capabilities and requirement operations. Resolve conflicting requirements or unclear acceptance criteria with the user before generation. Derive requirements from the source material. Match `ticket.initiative` to the saved connection and read the selected entry from `ticket.index`, its epic, `ticket.leaf` if present, and any existing `ticket.plan`. Use the leaf's current requirements or the bare entry's description and verification criteria. Follow its references. Ask the user about missing acceptance criteria before generation. Epic coverage alone cannot establish ticket scope. Use the exact project-relative `ticket.index` as `story.source`. Leave the ticket tree untouched. Route product changes to `$bmad-agent-pm` and ticket or epic corrections to `$bmad-agent-po`. Refresh the comparison against accepted specs after changes.
3. **Inspect dependencies.** Run `mad-openspec dependencies extract --json`. Read `extractionState`, `dependsOn`, `epicGates` and diagnostics for the selected ticket and its prerequisites. Use structured `after` references and inherited gates. Preserve known empty lists. Never infer edges from order or prose. For uncertain data, identify the ticket, source and diagnostic and request clarification through `$bmad-agent-po`. A chat answer cannot override the source. Rerun extraction after an authorized correction. Run `mad-openspec change check --story N.M --json` for current readiness. Preparation and refinement may continue with `blocked`, `unknown` or `invalid` dependencies. Record open questions and the restriction on implementation. Prepare only the selected story.
4. **Find or create the link.** Read `mad-openspec status --json`, validate the JSON and inspect the selected link and its diagnostics. A status exit code of 1 caused by an unrelated branch's unknown or invalid dependencies still permits preparation. Confirm the initiative, epic and entry before refining an existing active change in place. Stop on ownership conflicts or recovery diagnostics. For a new link, prepare schema version 1 JSON with the story ID and source, title, rationale, references, capabilities and requirement operations (`ADDED`, `MODIFIED`, `REMOVED` or `RENAMED`). Include Given/When/Then/And scenarios where applicable and retain every existing scenario for `MODIFIED`. The agent checks whether the requirements cover the story. Run the create command for the selected story, for example:

   ```sh
   mad-openspec change create --story 1.2 --input planning/story-1.2-change-input.json
   ```

   The CLI resolves the ticket leaf automatically. On `STORY_ALREADY_LINKED`, refine the linked change. Preserve the registry when resolving ownership conflicts.
5. **Refine and validate the plan.** Use native OpenSpec status and instructions for the exact change ID to find outstanding artifacts. Complete the specs, design and technical tasks. If a decision depends on missing context, explain what remains and ask specific questions. Verify readiness with native status and strict validation. A scaffold or MadOpenSpec's `active` phase alone cannot establish readiness.
6. **Request approval.** Present the validated plan, key decisions, open questions and check results. Ask “Do you approve the plan and want to start implementing story N.M?” Offer `$mad-openspec-apply story N.M` or “Request revisions”. Replace both occurrences of `N.M` with the selected `storyId`. In ordinary chat, list apply first and revisions second each time you present a validated plan.

   Choosing apply approves the presented plan and invokes apply for that story, including its fresh targeted dependency check. For revisions, clarify the requested changes as needed, refine the same linked change, run strict validation again and present the revised plan for fresh approval. Earlier approval does not cover the revised plan.
