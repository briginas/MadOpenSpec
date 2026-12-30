# Tasks

## 1. Ordinary chat decisions

- [ ] 1.1 Capture the four original managed skills from the 0.7.1 and 0.8.0 tags for update tests. Verify identical contents across the two tags.
- [ ] 1.2 Update guide and prepare in both skill trees. In `test/bmad7-write.test.ts`, check localized explicit choices, story selection without execution, exact commands, plan revisions and fresh approval.
- [ ] 1.3 Update apply and close in both skill trees. Test closure eligibility, project-wide continuation and question placement before the verbatim CLI block or diagnostic.
- [ ] 1.4 Check all four skills for the ordinary chat rule, explicit replies, turn completion and preserved card behavior in other modes. Compare both skill trees and document the choices in `docs/usage.md`.

## 2. Managed updates

- [ ] 2.1 Register the prior skill digests in `src/update.ts`. Verify preview, replacement and a clean repeat using the original files in isolated `test/update.test.ts` projects.
- [ ] 2.2 Verify local edits block all writes, incompatible pins still fail, and a clean installation delivers the four packaged skills using update and setup tests.

## 3. Integrated verification

- [ ] 3.1 Walk through all four skills in ordinary chat with asynchronous input available and unavailable. Verify no tool call or same-turn action, no implied consent after silence or suggestions, clarification of ambiguous replies and execution only of explicit choices.
- [ ] 3.2 Check a multilingual transcript for exact IDs, renewed approval, blocked resume, failed checks, final report ordering and the absence of a guide offer when no unfinished work is confirmed.
- [ ] 3.3 Run `npm test`, `npm run typecheck`, `npm run build` and `openspec validate story-6-1 --strict`. Record results and any unavailable checks.
