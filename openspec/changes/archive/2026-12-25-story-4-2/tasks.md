# Tasks

## 1. Confined access and evidence

- [x] 1.1 Extend the native reader and TypeScript collector with narrowly scoped ticket file and listing roles. Test valid saved paths, unauthorized roles, traversal, aliases, links and unrelated initiatives. Verify no external bytes are consumed.
- [x] 1.2 Distinguish recoverable ticket read failures from fatal session errors. Test a denied plan followed by a successful independent read and final root check. Verify root loss, malformed frames, cancellation and limit exhaustion discard every row.
- [x] 1.3 Record identities, digests, membership, absence and local failures per source. Exercise both passes against the shared deadline, byte, listing and request limits. Confirm exhaustion reports `LIMIT_EXCEEDED` without retry.
- [x] 1.4 Add bounded front matter decoding to the parser worker. Verify malformed delimiters, duplicate keys, unsafe IDs, aliases, custom tags and parser exhaustion against controlled diagnostics.

## 2. Ticket identity and state

- [x] 2.1 Replace the populated-index refusal with scoped epic and entry lookups. Test numeric ordering including 2 and 10, shared IDs and swapped titles across two initiatives, a missing epic folder, duplicate IDs and ambiguous slugs. Check exact keys, paths and membership.
- [x] 2.2 Match leaves and plans by local metadata. Compare bare entries, leaves without plans, numeric and stem targets, `in-review` and `built` with trusted Method 7.2.1 copies. Verify raw status, title, source paths and no created files.
- [x] 2.3 Isolate conflicting leaves, duplicate plans, unknown targets and unreadable candidates. Test null disputed values, retained independent fields and unchanged rows in a separate epic against hand-checked fixtures.

## 3. Structured prerequisites

- [x] 3.1 Resolve sibling IDs, filenames, stems, cross-epic references, whole epics and inherited gates in memory. Compare both lists with the pinned resolver on trusted copies and verify narrative text and index ordering add no edges.
- [x] 3.2 Compare resolved entry and leaf targets before merging inherited gates. Test equivalent spellings, conflicting targets, duplicates, unsupported forms and missing evidence. Check `[]` versus null for each list, scoped issues and the graph budget.

## 4. Verified report

- [x] 4.1 Recheck each observation and invalidate dependent fields and references. Replace a plan with identical bytes, insert a previously absent plan and change a target or gate before verification. Assert `SOURCE_CHANGED`, retained identities and unaffected branches.
- [x] 4.2 Assemble the version 1 response and update the partial example and decoder tests. Verify populated success, a real `partial` after plan damage, then `unavailable` after index corruption. Check exits, required nulls, unknown unassessed states, issue scope and fatal precedence.
- [x] 4.3 Update the qualification README and harness to cover populated indexes. Replace obsolete `UNSUPPORTED_INDEX` expectations with distinct malformed and valid cases. Check existing empty, disconnected and unavailable examples still match.

## 5. Installed candidate and compatibility

- [x] 5.1 Build with `node scripts/inspection/build.ts` on a trusted Mac and run `node scripts/inspection/qualify.ts <absolute-tarball-path>` outside disposable targets. Record host, signatures, digests, exits and report comparisons for the selected and competing initiatives.
- [x] 5.2 Repeat installed substitution tests at lookup, listing and recheck for the new roles. Audit process and file activity, both streams and before/after manifests. Verify no project execution, attempted writes or external reads and record the evidence.
- [x] 5.3 Run `npm run typecheck`, `npm test`, `npm run build` and `npm run test:smoke`. Verify ordinary commands retain their contracts on trusted copies and the normal build still rejects inspection.
