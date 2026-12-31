# Design

## Context

Qualification binds one saved archive and report to the reviewed source and the observed release inventory. The Actions handoff already defines the approval fields and exact tag annotation.

## Decisions

- Share the qualification validator with the handoff script. Compare the attempt to the original source, report digest, baseline and registry. Permit changes to the previously observed branch or local tag only when they match the handoff records, then reconcile those refs against the actual remote. Keep the original qualification commands strict when called independently.
- Treat the skill as the human decision boundary. Bind each command to the evidence or exact operation presented in chat. Store consumer confirmation and maintainer approval separately, with the original build chronology and the report digest. Keep a separate privacy decision for the four immutable candidate files.
- Assemble the candidate in a bare repository outside the checkout. Verify its parentless commit, root entries and blob identities against the original evidence and approval. Prepare the separate source and candidate pushes to the qualification origin using one explicit refspec and a lease on the observed branch. Preserve the source index and workspace.
- Save the authorized Git operation before attempting it. On resume, compare actual destinations with the saved operation and record matching outcomes locally so later rollback is detectable. Leave pending decisions for chat. Verify the annotated tag object and use an atomic ref update for a previously absent tag. Keep the existing tag annotation and Actions validation contract.

## Risks and trade-offs

- A lost push response can leave the destination updated. Check the actual remote before a retry. A conflicting tip or failed lookup blocks writes.
- Private content can occur in any candidate file. Bind explicit privacy review to the exact candidate commit. The raw qualification evidence remains local.
- The release workflow consumes a 40-character Git object ID. Reject a repository format that cannot satisfy this contract before preparing the handoff.
