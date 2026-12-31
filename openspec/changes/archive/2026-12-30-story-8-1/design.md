# Design

## Context

The qualification builder already checks the selected inspection pin, and the installed package checker exercises setup and ticket closure. The existing update command recognizes known managed skill contents. Release preparation reuses those mechanisms.

## Release evidence

Use a repository-only skill and Node scripts under its directory. Read Git tags and origin refs without fetching or changing refs. Determine the unique last reachable stable tag by ancestry. Confirm the baseline on origin and in the npm version inventory. Reject occupied release tags, candidate refs and registry versions. Record the base commit and show committed context separately from the index and working tree.

Use deterministic edits based on tracked files at the base commit. Advance both lockfile fields and the manifest, retain explicit upgrade sources, and record the outgoing managed skill hashes from the release tag. Keep the explicit inspection pin and previous public baseline separate. Update current documentation and add the reviewed English changelog entry. Preserve historical notes and pin the checkout's existing project connection independently.

## Approval and Git writes

Preview the exact patch and affected paths before installing the edits in the working tree. Bind a review file outside the checkout to the base, branch, baseline, target, result tree and full patch. Require a separate chat reply approving the displayed diff and its review ID. Recompute the expected edits and require the prepared worktree and index paths to match before committing.

Use a temporary Git index to assemble the reviewed tree. Hold the checkout index lock during the source commit operation and carry over unrelated staged entries. Check the commit tree, parent and patch before moving the branch with an expected-old-value check. Verify the resulting source and release paths before providing a qualification handoff. A read-only verification can recheck an interrupted handoff without creating another commit.

## Verification

Rehearse release writes only in disposable repositories. Simulate read-only remote and registry evidence. Test release evidence drift, conflicts and package leaks alongside the existing update and inspection checks. Leave qualification, publication and deployment to their existing procedures.
