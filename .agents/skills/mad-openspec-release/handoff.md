# Approve a candidate and prepare its annotated tag

Run from the original reviewed source branch. Keep the original review and attempt directory, the attempt ID and the report SHA-256 retained independently from the attempt. Use the same Git origin and npm inventory as qualification. The origin must resolve to one identical address for reads and pushes.

~~~sh
handoff=.agents/skills/mad-openspec-release/scripts/release-approval.ts
node "$handoff" resume <attempt-dir> <attempt-id> <report-sha256>
~~~

The response identifies the next decision and its ID, where applicable. Compare the live response with the offer accepted in chat before running a decision command. Use the exact parameters from that offer. An ID identifies the reviewed evidence or operation. It does not record a human decision by itself.

## Consumer review and maintainer approval

Before requesting consumer confirmation, review the report and its evidence with the consumer. Present the exact version, source, archive path, SHA-512 SRI and SHA-256, provenance and report paths and digests, reader identity, supported project pin and Mac configuration, Ubuntu refusal coverage, measured limits and any sampling limits. Review locally. If qualification is incomplete, report the missing evidence and withhold the confirmation and approval requests.

When the response shows `confirm-consumer`, ask for explicit confirmation that the consumer reviewed those exact inputs. Offer to continue reviewing or stop. Choosing to start the review leaves confirmation pending. Record the reviewer only after the confirmation.

~~~sh
node "$handoff" confirm-consumer <attempt-dir> <attempt-id> <report-sha256> <decision-id> <reviewer>
~~~

When the response shows `approve`, present the reviewed inputs and recorded consumer confirmation. Offer explicit approval of that exact candidate or a stop. A consumer confirmation leaves maintainer approval pending.

~~~sh
node "$handoff" approve <attempt-dir> <attempt-id> <report-sha256> <decision-id> <maintainer>
~~~

Approval records the maintainer and approval time and creates a parentless commit in a separate bare Git repository. The commit root contains exactly `mad-openspec-X.Y.Z.tgz`, `provenance.json`, `qualification.md` and `approval.json`. The latter retains the handoff fields from the inspection guide. Any unrelated source work stays in the source checkout.

## Privacy and branch pushes

Inspect the committed four files for private data, including the archive contents, report metadata and reviewer information in the approval. Ask for confirmation of privacy review for the exact candidate commit. Keep the candidate local if the content cannot be cleared. Editing the report or rebuilding the package changes the candidate and requires fresh qualification and approval.

~~~sh
node "$handoff" confirm-privacy <attempt-dir> <attempt-id> <report-sha256> <candidate-commit> <reviewer>
~~~

For each pending push, present the exact remote name and address, destination ref, full commit and current remote tip. Offer a choice to push only that commit to that ref or stop. Repeat for the candidate branch after verifying the source branch. The candidate destination is `refs/heads/release-candidates/vX.Y.Z`.

~~~sh
node "$handoff" push-source <attempt-dir> <attempt-id> <report-sha256> <decision-id>
node "$handoff" push-candidate <attempt-dir> <attempt-id> <report-sha256> <decision-id>
~~~

A previously verified matching branch needs no push. An interrupted or failed write requires a fresh resume. If the branch matches the saved operation, record the verification locally and skip the push. If the original tip remains and the write is still pending, present the exact operation and obtain explicit permission before retrying. Report conflicting or unavailable refs and stop. A completed branch or tag that later disappears is a conflict.

## Local annotated tag

After verifying both exact remote branches, present the offered `refs/tags/vX.Y.Z`, its source and the two annotation lines using the full candidate commit and SRI.

~~~text
Candidate-Commit: <full candidate commit>
Archive-Integrity: <archive SHA-512 SRI>
~~~

Offer creation of that exact local tag or a stop. After separate authorization, run the command with the accepted decision ID.

~~~sh
node "$handoff" create-tag <attempt-dir> <attempt-id> <report-sha256> <decision-id>
~~~

Check for `tag-ready` and report the full local tag object. If a tag write was interrupted, resume verifies the saved intent and the existing object or reports that creation remains pending. Continue through the separate [publication decisions](publication.md) once the local tag is ready.
