# Tasks

## 1. Publication state and trigger handling

- [x] 1.1 Extend the publication intent history for the tag and for dispatches from each failed run and attempt. Read legacy intents and preserve existing receipts. Claim each attempt exclusively before sending it.
- [x] 1.2 Detect exact single-ref Git refusal and GitHub dispatch validation refusal at the response boundary. Reconcile retained outcomes with remote reads and correlate each dispatch with its own request ID.
- [x] 1.3 Include the current evidence and effects in both decision IDs. Reconcile the full offer before claiming it. Keep accepted or unresolved triggers pending, follow matching active runs and check npm bytes before offering release-only recovery.
- [x] 1.4 Update the repository-local publication procedure for the refusal, retry and observation states. Keep the two localized ordinary-chat decisions and record separate turn endings.

## 2. Verification

- [x] 2.1 Exercise publication against a disposable Git origin with a rejecting hook. Reopen retained state, compare attempts and refs, count calls and accepted writes, and check unrelated staged, unstaged and untracked files.
- [x] 2.2 Simulate Actions, npm and GitHub Releases through the publication entry point. Cover repeated validation refusals, distinct dispatch requests, npm evidence changes, release-only effects, response loss, delayed visibility, active runs, conflicts and legacy or interrupted intents.
- [x] 2.3 Submit missing, ambiguous, stale and mixed decision pairs and replay one valid pair concurrently against the same directory. Check trigger counts and rehearse the ordinary-chat decisions with and without a choice tool.
- [x] 2.4 Run the targeted publication tests, full unit suite, type check and strict OpenSpec validation. Record observed results, including the number of simulated calls, accepted writes and rebuilds.
