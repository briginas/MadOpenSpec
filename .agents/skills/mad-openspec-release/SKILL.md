---
name: mad-openspec-release
description: Prepare, qualify, approve and publish one stable MadOpenSpec release, then verify the installed package. Use from the MadOpenSpec repository.
---

# Prepare, qualify and approve a stable release

Run the scripts from the root of the MadOpenSpec repository with Node.js 22.20.0 or later. Use Git history from a complete checkout, the public release repository as Git origin and the public npm registry. Review any alternate endpoints before use. Use alternate endpoints and release writes in disposable repositories for rehearsals. Store notes, review files and any package check outputs outside the checkout.

## Ask for explicit decisions

Use the maintainer's language for explanations, questions and prose choices. Preserve literal commands, IDs and versions. In ordinary chat, present choices in plain text and never call request_user_input_async, including when it is available. End the turn with the choices and wait for the next message. Only an explicit reply that clearly selects an option authorizes its action. Silence, timeouts, suggestions, preselected options, questions, unrelated messages and ambiguous replies leave the action pending. Clarify ambiguity in a new text choice and end that turn again.

Keep version selection, exact-diff commit permission, audit coverage confirmation, beginning consumer review, confirming consumer review, and candidate approval separate. Qualification ends with a local candidate for consumer review. Candidate approval covers the local approval record and candidate commit. Obtain individual decisions for privacy review, each branch push and the local tag.

## Choose a version

Use this read-only command with no argument to discover the baseline, or append the supplied patch, minor, major or X.Y.Z choice to resolve it.

~~~sh
node .agents/skills/mad-openspec-release/scripts/release-preparation.ts inspect
~~~

Show the baseline tag and commit, the exact commit range, the committed user-visible changes and a separate summary of staged, unstaged and untracked work. Read the relevant committed diffs if the log alone cannot support a version recommendation. With no version, recommend a patch for compatible fixes, a minor bump for compatible features or a major bump for incompatible changes. Explain the recommendation from changes in the range. If there are no releasable changes, say so. Offer explicit text alternatives with the available resolved versions, an explicit stable version and the option to stop. Use the actual command such as **$mad-openspec-release patch** for each available bump. Wait before writing release files. For an invalid target, ambiguous baseline, conflicting evidence or unavailable release inventory, report the failure before any edit and offer only applicable choices.

## Plan, apply and review

After a version is explicitly selected, show the resolved target and summarize the committed changes since the baseline. Draft the English changelog text from those changes without a release heading. The script adds the dated heading, upgrade instructions and inspection link. Pass the selected choice, exact base commit and baseline tag object from the inspection output to the plan command.

~~~sh
node .agents/skills/mad-openspec-release/scripts/release-preparation.ts plan <choice> <base> <tag-object> <notes-file> <new-review-file>
node .agents/skills/mad-openspec-release/scripts/release-preparation.ts apply <review-file> <review-id>
~~~

Run the commands in order. Between them present the intended file changes and their purpose before applying any version edits. Stop on overlap or unclear ownership. After applying, present the exact diff from the prepared output, inline or as a complete, unchanged patch in a linked file. Identify the source base, target, affected files and review ID. Ask separately for permission to commit this exact diff. Offer a localized approval choice that names the full review ID and alternatives to request revisions or stop. End the turn while approval is pending.

## Commit the approved diff

Use the review ID from the accepted offer only after the maintainer explicitly approves that exact diff.

~~~sh
node .agents/skills/mad-openspec-release/scripts/release-preparation.ts commit <review-file> <review-id>
~~~

The script checks the reviewed base, tag, patch, worktree release files and index before recording a commit. If the base, branch, diff or release evidence changes, invalidate the old offer. Inspect the new evidence and present a fresh exact diff for explicit approval. Preserve overlapping edits and any pending version work while reconciling. If a command is interrupted after committing may have begun, use the read-only **verify** command with the original review file and approved ID to reconcile the source. Never assume a commit succeeded or rerun it blindly.

Report the version and full source commit for qualification only when commit or verify returns **verified**. Include any check that could not be completed. Withhold the handoff on a mismatch.

## Qualify one archive

For **$mad-openspec-release qualify**, use the original review file, its approved ID and the verified full commit. Run [the qualification procedure](qualification.md) in disposable environments. Keep the attempt directory and evidence local to the hosts involved. Transfer the exact archive, provenance and attempt manifest to the Ubuntu host, and verify against the attempt ID retained independently from the transfer.

Report the source, paths, digests, environments, limits and check results. If a check fails or evidence is incomplete, report each gap and which stage or observation is needed. Withhold qualification. Keep any archive from an incomplete attempt local and disabled.

Use the audit procedure to review separate installed CLI and reader syscall evidence for successful and refused opens, including the ordered reader requests and replies. Check attribution, code origins, child launches, attempted writes, failed opens and sampling limits. Review the volume and cancellation checks and disclose the limits of the observations. Passing automation, a historical report, matching archive bytes and a request to continue cannot establish audit coverage.

Once the evidence is ready, show the findings and exact audit digest. Ask the maintainer to explicitly confirm coverage for that digest, or to request further checks or stop. End the turn. Use **confirm** only with an explicit confirmation of that audit and the maintainer's identity. If the report qualifies, preserve its SHA-256 and the attempt directory and ID in the local stop record and conversation. Present two localized text choices, **Stop with the local candidate** or **Continue to consumer review**, then end the turn. Keep consumer review pending after a stop, silence or an ambiguous reply. Neither a qualification request nor audit confirmation approves the candidate or grants authority for remote writes.

## Resume a local candidate

For **$mad-openspec-release resume**, use the saved attempt directory and ID. During qualification, use the qualification procedure to finish any interrupted local report save with the same verified audit confirmation. Use the [handoff procedure](handoff.md) through verification of the local annotated tag. Once the local tag is verified, use the [publication procedure](publication.md) for subsequent resumes. Show the last verified step and the next pending action. If consumer review has yet to begin, offer the stop and continue choices again and end the turn.

If evidence drifted or cannot be verified, identify the files, source or remote observations that prevent reuse. A changed source, archive or report requires fresh qualification and approval. Resume reads the saved decisions and live refs. When an exact push already succeeded, skip it even if the earlier response was lost. Ask for explicit permission for any unresolved push or tag.

## Approve and prepare the local tag

Follow [the candidate handoff](handoff.md) after the maintainer chooses to begin consumer review. Present one localized decision at a time with the exact identity or operation and a stop choice. Retain the offered decision ID and its parameters across turns. After a clear reply, reconcile again and use the accepted ID only if the offer still matches. If it changed, show the current evidence and obtain a fresh decision.

Once both branches and the annotated tag are verified, report the full source, candidate commit, archive integrity, remote branches, tag and local tag object. Keep the tag local pending explicit release authorization.

## Publish and verify the release

Follow the [publication procedure](publication.md) for exact publication and tag-push decisions, monitoring the matching Actions run, authorized recovery and isolated installation checks. A request to resume only reconciles evidence. An earlier publication decision leaves any new dispatch and its effects pending.
