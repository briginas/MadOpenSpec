# Design

## Context

The publication script retains a tag push intent and one dispatch intent per failed run and attempt. Resume uses those records to reconcile the exact remote tag and the Actions run. A recorded intent with no matching remote evidence currently waits indefinitely. The approval, candidate, annotated tag and Release workflow verified by Story 8.4 remain the basis for recovery.

## Decisions

- Extend the existing append-only records with ordered attempts for each tag push or failed run and attempt. Retain the identity, exact operation, decision IDs and start time before sending the trigger. Keep the existing intent and receipt formats readable, including the legacy dispatch request derived from the recorded operation. Use the existing exclusive record installation to claim the next slot. A concurrent claimant stops at the record collision. An interruption after claiming a slot leaves an unresolved intent.
- Tie a no-write outcome to its recorded intent. For Git, inspect the porcelain status for the single approved refspec. Require a conclusive refusal of that ref update. A remote failure, malformed status, transport error or missing response leaves the outcome pending. For Actions, retain a confirmed HTTP 422 validation refusal from the exact dispatch request. A generic HTTP error or a 422 without evidence of validation rejection leaves the outcome pending. Verify the absent tag or absent correlated run on resume before offering a retry. [Git push output](https://git-scm.com/docs/git-push#_output) · [GitHub workflow dispatch](https://docs.github.com/en/rest/actions/workflows?apiVersion=2026-03-10#create-a-workflow-dispatch-event)
- Derive the offer from the next attempt slot, its predecessor evidence and the reconciled operation and publication effects. The effects and trigger IDs use separate decision purposes and identify the same offer. Recheck approval, archive, report, origin refs, workflow, runs, npm and the GitHub Release before claiming the current offer. Keep the tag creation lease and the workflow's main revision check at the remote boundaries. When npm already holds the approved bytes, dispatch with `publish-if-missing: false`.
- Use the new dispatch attempt identity to derive the request ID passed to the existing Release workflow run title. Follow the run only when its correlation, workflow, source and attempt match. An accepted response awaiting visibility stays pending, including when a returned run ID is available but its listing is delayed. Observe queued or running work and keep the existing dispatch path for eligible job failures. Stop on duplicate runs, an unexpected run for the release or evidence that contradicts a recorded refusal.
- Report the recorded refusal and remaining effects in the maintainer's language. Ask for the effects decision and the exact trigger decision in separate ordinary-chat turns. For pending outcomes, report the last verified step and the missing observation. Exercise the exported publication entry point with disposable Git and simulated service responses so Git ref changes and request counts are observable.

## Risks and trade-offs

- The process can stop after sending a request and before saving its outcome. Resume keeps the intent pending until live evidence identifies the matching tag or run. An empty lookup alone cannot justify a repeat.
- Service observations can change between the local recheck and the remote trigger. The tag lease guards against a concurrent ref update. The dispatch pins the verified main revision, and the workflow checks the approved tag and npm state before publication.
- Two sessions can compute the same offer. They share the same attempt slot, which can be claimed once. Repeating the operation after a confirmed refusal uses a later slot and new decisions.

## Compatibility

Existing approval, archive, report and installed verification data remain readable. Preserve legacy intents with missing outcomes as pending and reconcile any matching live evidence with their original identities. Story 8.6 covers recovery of an interrupted GitHub Release draft.
