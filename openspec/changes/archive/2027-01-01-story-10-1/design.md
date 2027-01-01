# Design

## Context

The four skills each carry an “Ask for a decision” section. Guide already shows a numbered example. The usage guide accepts numeric replies, but the skills leave formatting and interpretation implicit. The CLI supplies story identifiers and progress reports. It does not receive chat replies.

## Goals / Non-Goals

Make every ordinary chat choice addressable by its displayed position. Keep the existing conversational context, explicit consent rules and checks. Exclude new CLI input, stored conversation state, changes to other interaction modes and changes to upstream skills.

## Decisions

1. **Keep the rule in each skill.** Use the same short instruction in each distributed skill and its project copy. Each skill can run independently. A shared file would add an installation dependency. Extend the existing checks in `test/bmad7-write.test.ts` to detect missing rules or divergent copies.
2. **Number each question independently.** Display one alternative per line. Start at 1 even when choices contain identifiers such as `3.2` and `5.1`. A reply of `2` picks the latter story. Guide then asks separately whether to run its recommendation. Using identifiers as list numbers would make the meaning of short replies depend on the kind of choice.
3. **Resolve the reply before applying normal checks.** Map a single displayed number to the pending option once. Preserve explicit commands, story IDs and clear text replies. Do not extract numbers from questions or ambiguous prose. For an invalid selection, repeat the numbered question and wait. Ignore a bare number as consent when the offer has been answered or cancelled. A repair clarification still requires fresh checks before any edits.
4. **Preserve report boundaries.** Put options before the final CLI block or diagnostic for apply and close. Treat numbers inside that block as report content. Leave card submission and text fallback outside ordinary chat unchanged.

## Risks / Trade-offs

- A misplaced reply could trigger an unintended action → Exercise consecutive questions, cancellation, invalid choices and story selection separately. Never carry a selection over to the next offer.
- Text assertions alone cannot prove a chat client's behavior → Review scripted conversations alongside automated checks and label simulated results.
- Managed updates could mistake an older skill for a local edit → Check all four original files against the updater in disposable projects. Verify that edited copies remain protected.

## Migration Plan

Ship the skills through normal installation and explicit managed updates. Verify the previous versions are recognized before changing any updater data. No records need conversion. To roll back, restore the previous skill copies, documentation and tests together.
