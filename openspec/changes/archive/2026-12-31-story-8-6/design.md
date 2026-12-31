# Design

## Context

The maintainer skill records trigger attempts. The Release workflow verifies the handoff and manages npm and GitHub Releases. GitHub's published tag lookup can return 404 while the same tag still has a draft. The Release job can be interrupted between creation, upload and publication.

## Decisions

- Share a read-only release observer between the skill and the workflow. Verify the credential can see drafts. Traverse all release pages, compare the tag lookup and the direct ID lookup, and confirm the complete attachment list. Ambiguity or inconsistent results stop the operation.
- Create drafts explicitly with an Actions provenance marker in the draft body. It records the repository, run, attempt and exact approved handoff. Verify the Actions author and the origin of the marker against the correlated attempt and its package checks. The draft body carries this evidence as part of the create request. Store the observed release ID with the candidate once the skill can verify it. Publish by ID and restore the exact tagged notes in the same update.
- Bind the two existing authorization IDs and the recovery dispatch input to the verified draft ID, origin and attachment state. An empty draft authorizes one upload and publication. A verified uploaded report authorizes publication. The skill restarts reconciliation before spending the attempt and reports active runs without dispatching.
- Run the workflow's release writes as discrete REST operations. A normal release may create a draft after complete absence is established. An authorized draft recovery can only proceed on its bound ID. Verify origin refs, the checked handoff, the exact npm metadata and tarball, and the current release and report before each write. Download the report for digest verification. No draft recovery invocation enters the npm publication branch.
- Recognize completed publication using the exact GitHub release and asset IDs, stable tag and title, the tagged notes, and the verified report. Continue through the existing installed verification only after the Actions package and handoff evidence passes.

## Operational boundaries

Test the production entry points in a disposable checkout against local simulations of Git, GitHub and npm. Keep the existing qualification report, legacy attempt reads, package checks and isolated installation procedure. A draft left by a workflow without provenance requires investigation. Recovery remains blocked if permissions are insufficient or any read conflicts. GitHub mutations use the observed ID, and the workflow serializes runs for a tag. GitHub provides no transaction across independent services or concurrent edits from their operators.
