# Tasks

## 1. Number ordinary chat choices

- [x] 1.1 Update guide, prepare, apply and close in `skills/` and `.agents/skills/`. Extend `test/bmad7-write.test.ts` to verify matching copies, consecutive options from 1, one per line, selection by number or text, numbered clarification and unchanged behavior outside ordinary chat.
- [x] 1.2 Check skill-specific prompts and examples. Test separate story and action selections, renewed plan approval, repair checks, cancelled offers and placement before the final CLI block or diagnostic.
- [x] 1.3 Update `docs/usage.md` with a numbered example and invalid reply handling. Check that the example distinguishes option numbers from story IDs and preserves exact commands.

## 2. Verify delivery and conversations

- [x] 2.1 Exercise clean setup and managed updates in isolated projects using the four pre-change skills. Verify preview, replacement, a clean repeat and protection of local edits with setup and update tests.
- [x] 2.2 Review the seven verification cases from story 10.1 in scripted conversations. Include Russian prompts with and without card support, a readiness failure after clarification and a bare number without a pending question. Record the observed results and simulation limits.
- [x] 2.3 Run `npm test`, `npm run typecheck`, `npm run build`, `npm run test:smoke`, `openspec validate story-10-1 --strict` and `git diff --check`. Record outcomes and any unavailable checks.
