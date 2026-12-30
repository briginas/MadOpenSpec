# Design

## Context

The four skills currently choose the question format by tool availability. The [chat requirement](specs/agent-workflow/spec.md) gives ordinary chat its own rule. The CLI supplies status and progress. Only the conversation can establish user intent.

## Goals / Non-Goals

Keep decisions visible in the transcript. Preserve the existing command strings, approval checks, progress reports and behavior outside ordinary chat. No new CLI flag, persistent consent record, release or change to the host is needed.

## Decisions

### Choose the format before checking tool availability

Put the ordinary chat rule in each independently installed skill. A normal message exchange uses a plain-text question even if the host exposes a question tool. Reserve the existing card flow for other modes. A shared file outside the four skill directories would require changes to packaging and installation.

Ask in the user's language. Show concrete alternatives, preserve the exact command and substitute the actual IDs. End the turn after any required report output. Do not poll, schedule a timeout or run the suggested command in that turn.

### Interpret a reply in the context of its question

An explicit reply may select a listed option or state the same choice unambiguously. A question about the recommendation or an unrelated message leaves the action pending. Clarify ambiguity with a new question and end that turn. A direct request already made by the user retains its scope and all existing prerequisites.

| Skill | Decision | What the reply permits |
| --- | --- | --- |
| Guide | Choose among eligible stories by ID and title, then consider a specific command or stop | A story choice sets the focus. Only a separate action choice authorizes the command. Guide itself stays read-only. |
| Prepare | Approve the validated plan and invoke apply, or request revisions | Approval covers the presented plan. Revisions require validation and a new decision. Apply checks current readiness on every start or resume. |
| Apply | Close the linked change or leave it open | Offer closure once after all tasks and checks pass. Only the close choice invokes close. |
| Close | Choose another story or stop | Offer guide only after successful closure and confirmed remaining work. Guide starts with a fresh project overview. |

For apply and close, report the outcome first, include any eligible question and choices, then end with the verbatim progress or epic block or its read diagnostic. Closure failure ends with its diagnostic. A separate message after the block would break the existing report contract.

### Preserve update recognition

Keep the packaged files in `skills/` aligned with the project copies in `.agents/skills/`. Capture the original four files from the 0.7.1 and 0.8.0 tags before editing. The tags share the same contents. Register the exact prior digests in `src/update.ts` so eligible projects accept these replacements. Keep the existing conflict check for local edits and preserve older fixtures.

## Risks / Trade-offs

- A test of instruction wording cannot demonstrate that the host ended the turn. Pair automated checks with transcript review in a disposable project, including tool availability, silence, ambiguous replies and explicit choices.
- The four copies of the rule can diverge. Check the same decision behavior across the four packaged skills and compare the installed files.
- A missed managed file could block an update. Exercise preview, update, repeat and local conflicts against the original release files.

## Migration Plan

Use existing setup and explicit update paths. No stored workflow data changes. Before distribution, a rollback restores the four original skills together with their update recognition and tests. Leave ticket and archive evidence intact.
