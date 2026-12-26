# Tasks

## 1. Inspection contract and launch

- [x] 1.1 Define the version 1 types and four reference payloads with exit codes. Test required fields, scoped partial identity, explicit nulls, additive fields, malformed JSON, wrong kind, unknown version, incompatible types and exit mismatches.
- [x] 1.2 Isolate candidate dispatch before ordinary CLI imports. Verify relative roots, missing arguments and invalid syntax exit 2 without launching a reader or accessing the project. Check that normal builds keep inspection disabled.
- [x] 1.3 Document and exercise the trusted launch contract in the qualification harness. Confirm unsafe conditions prevent Node startup and a clean launch uses absolute pinned paths, external working directory, private pipes and an allowlisted environment.
- [x] 1.4 Add single-response serialization and controlled English diagnostics. Test fatal error precedence, privacy on both streams and a bounded failure response when output exceeds the limit.

## 2. Native reader and candidate packaging

- [x] 2.1 Build the macOS helper on a trusted Mac and package it in an isolated candidate. Verify the installed digest, executable mode and provenance. Record the signing and verification method with the maintainer and test missing, altered and unsupported installations.
- [x] 2.2 Implement one fixed-root reader session with bounded frames and typed errors. Test malformed, oversized, unexpected and truncated frames, crash, cancellation and timeout. Verify child termination, descriptor cleanup and no retry.
- [x] 2.3 Implement root acquisition, capability checks and role-restricted lookups from the pinned descriptor. Test linked roots, traversal, ambiguous components, special files, multiple links, volume changes and spelling aliases before consuming contents.
- [x] 2.4 Add checked enumeration, identity and link-count rechecks and stable negative observations. Exercise deterministic root, parent and leaf substitutions and moved directories at open, enumeration and final verification. Record the observed macOS, processor and filesystem matrix.
- [x] 2.5 Enforce limits for file and aggregate bytes, listings, depth, parser expansion, graph work, output and elapsed time. Test boundaries and exhaustion, using synthetic counters for future graph work. Record representative measurements and agree initial budgets with the maintainer and Dashboard consumer.

## 3. Saved selection and outcomes

- [x] 3.1 Parse confined metadata in memory and reject duplicate keys, unsafe IDs, YAML aliases and custom tags. Test pending or damaged migration evidence, live BMAD 6, contradictory setup, historical records and denied access against expected issue codes.
- [x] 3.2 Implement repeated absence checks before connection-specific pin checks. Verify discoverable tickets alone yield `not-connected` and that a surviving registry, unreadable config or changing selection yields `unavailable` without discovery.
- [x] 3.3 Test the 0.7.1 candidate tuple in isolation. Vary pin, connection and registry versions, Method manifest and store, OpenSpec layout, saved paths and setup receipt individually. Require `VERSION_MISMATCH` for missing or unlisted pins and reject redirects before ticket access.
- [x] 3.4 Verify only the saved index and recheck all evidence through the same session. Compare empty, absent, malformed, populated and changing indexes. Only verified emptiness may produce an empty `complete` report. Confirm drift invalidates the result.

## 4. Installed-package verification

- [x] 4.1 Run the installed candidate outside disposable roots with hostile startup files, project modules, scripts and shims. Audit module origins, processes, attempted file operations and both streams across success, refusal, failure and cancellation. Compare manifests excluding only harness edits and host-managed access times.
- [x] 4.2 Repeat the substitution cases against the installed package with external sentinels. Check before-acquisition replacement separately. Record the tarball digest, supported observations and any failed protections. Reject a candidate that executes project code, consumes external content or attempts a project write.
- [x] 4.3 Compare installed results and exits with the reference examples, keeping partial fixture-only until 4.2 of the epic. Verify ordinary discovery, schema 1 status, version gates, outputs, exits and unchanged records on trusted copies. Run `npm run typecheck`, `npm test` and `npm run build` and record results.
