# Design

## Context

The existing verifier emits two package results and one composite result per project after all its assertions pass. The release handoff stores these labels inside a record bound to the digest of the verified publication.

## Goals / Non-Goals

Keep existing successful records usable across sessions. Limit recovery to disposable installation checks. Leave qualification, publication permissions, the CLI and the published package format unchanged.

## Decisions

- Share the exact labels between the producer and a validator that runs after live reconciliation. Require each result once in any order. A count alone misses substitution and a new schema would invalidate existing evidence.
- Validate a fresh result before saving and verify the saved record before returning completion. Keep resume observational. Report the affected field or check and offer only isolated verification for damaged installation data. Conflicts in live publication evidence still stop recovery.
- Preserve the prior record separately when saving a complete retry. Stage the new record with the existing handoff writer. An interruption before the final rename leaves missing or invalid evidence pending. Retain the publication throughout.

## Risks / Trade-offs

- Composite labels attest to multiple assertions. Keep each label after its final assertion and exercise the real procedure on all four variants. This detects incomplete records but cannot authenticate a forged complete local result.
- An unsafe path could redirect evidence writes. Refuse unsafe paths and keep the original data for investigation. A retry costs a fresh disposable installation only if the existing results cannot be reused.
