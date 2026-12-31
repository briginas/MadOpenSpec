# Publish the approved tag and verify the installed release

Use the original attempt directory, independently retained attempt ID and exact qualification report SHA-256 after the handoff reports `tag-ready`. Run from the release checkout with the same verified origin and npm registry. The GitHub CLI must already have repository push access to see draft releases, read access to Actions evidence and permission to dispatch the Release workflow for authorized retries. Use the qualified Mac with the pinned Node runtime and compatible Python and PyYAML for installed verification.

~~~sh
publication=.agents/skills/mad-openspec-release/scripts/release-publication.ts
node "$publication" resume <attempt-dir> <attempt-id> <report-sha256>
~~~

Resume verifies the approved candidate, archive, report, source branches and annotated tag. It then reads the matching GitHub workflow, runs and attempts, npm package and GitHub Release. Use its last verified step and returned job and step states when reporting progress. If an observation fails, report the missing evidence and retry the observation after it is available.

## Tag push

When resume offers `push-tag`, name the version, exact source and candidate commits, approval and report digests, archive integrity, origin URL, tag ref and object, and the Release workflow. Explain in the maintainer's language that pushing this tag automatically starts Actions and can publish the approved archive to npm and create the GitHub Release.

If the offer includes `priorRefusal`, identify the refused attempt and explain that Git refused the exact ref update and the tag is still absent on origin. Name the new `attemptId`. The two decisions for a prior attempt have already been spent.

Ask first for explicit authorization of those effects. Use localized text choices such as **Authorize publication of this exact candidate** or **Keep the tag local**. End the turn. After an explicit publication decision, offer a separate choice to **Push this exact tag to the named origin and trigger Release** or **Keep the tag local**, then end that turn. In ordinary chat use plain text even when a choice tool is available. Silence, ambiguous replies, questions, suggestions, approval of the candidate and resume leave the pending decision open. A push decision alone leaves publication pending.

Keep both decisions and the two IDs for the exact offer. Run the operation once both decisions are explicit and a fresh resume returns the same attempt and IDs. Each ID identifies the choice presented in chat. Obtain fresh decisions whenever the attempt, evidence or effects change.

~~~sh
node "$publication" push-tag <attempt-dir> <attempt-id> <report-sha256> <effects-id> <trigger-id>
~~~

## Monitor or recover an interrupted release

Resume after the push, including when its response was lost. When the exact tag is present on origin, move on to the matching tag event. For `await-tag-push`, `await-push-run` and `await-dispatch-run`, report the last verified step and the missing ref or run evidence. An absent tag or empty run list only shows what is visible at the time of the lookup. A timeout, generic failure or legacy intent with an unknown outcome calls for read-only observation. Report any returned accepted run ID while waiting for it to appear. For `monitor`, report the exact run link, attempt, affected job or step and next safe action. A skipped publication job leaves verification incomplete.

When resume offers `dispatch`, present the failed run, attempt and affected step, the original tag and archive, the Release workflow revision on main, and the outstanding effects from the current offer.

If the offer includes `priorRefusal`, explain that GitHub rejected the previous dispatch during validation and no matching run is visible. Name the refused and proposed attempt IDs. A request accepted by GitHub stays pending until its matching run appears. A run that subsequently fails can produce a new recovery offer.

- With verified release absence, the offer identifies whether the run can publish to npm or requires the approved version already to exist. It can create the GitHub Release.
- For a verified draft, name the exact draft ID, originating run and attempt, and whether `qualification.md` is missing or already verified. With a missing report, ask permission to upload the approved report once and publish that draft. With a verified report, ask permission to publish that same draft using the existing attachment. In either case npm publication is disabled.

The published lookup, paginated releases, direct release lookup, and attachments determine whether a release is absent, a verified draft, a verified publication or unresolved. If draft access, page coverage, provenance or report state is uncertain, report the missing evidence and withhold dispatch. A changed ID or report state invalidates the current offer.

Before dispatch, verify that the attempt that created the draft passed CI, the package job, the installed BMAD 7 checks and the archive recheck before handoff. The workflow reads that attempt again before uploading the report and before publishing the draft. A failed final release step can leave a recoverable draft. If the original checks cannot be verified, report the run, attempt and affected evidence. Preserve the draft and any uploaded report. Once the evidence is available again, resume and request fresh decisions for the remaining work.

Obtain the effects decision and the specific retry decision in two separate turns. Use the maintainer's language and the ordinary-chat choices and stops described above. A previous publication or retry decision, or permission to look at the failure, leaves the new decisions pending. Recheck the attempt and both IDs after explicit authorization.

For a draft, present localized choices equivalent to **Authorize these remaining actions on draft ID ...** or **Keep the draft unpublished** and end the turn. After explicit authorization, offer **Dispatch this exact recovery attempt for draft ID ...** or **Keep the draft unpublished** and end that turn. A refused dispatch requires a fresh pair of decisions for its replacement request.

~~~sh
node "$publication" dispatch <attempt-dir> <attempt-id> <report-sha256> <effects-id> <trigger-id>
~~~

A dispatch uses the existing tag and tagged source. Its unique request ID appears in the run title and ties the run to the saved intent if its response is lost. Wait for live evidence of that run before taking another release action. A different digest, missing saved run or unexpected tag, candidate ref, workflow, run or attempt blocks further release writes. Report the observed conflict. Retain the original archive and report.

## Verify the published installation

The publication check compares npm metadata and downloaded bytes with approval. It verifies the GitHub Release ID, stable tag, matching title and version-specific changelog, and downloads the report to check its SHA-256. Recovery follows the same draft ID through publication. A successful package job must include installed BMAD 7 checks. Publication stays recorded when isolated installation verification is pending.

Resume checks the publication digest, CLI version and approved reader SHA-256 before reusing a record. Require exactly one archive result, one combined CLI, BMAD 7 profiles and signed reader result, and one result for each of the four project variants. Report the reason in `nextAction` if evidence is missing or invalid. A complete matching record skips installation. If the remote artifacts conflict with approval, stop and investigate.

When resume offers `verify-install`, run the check with the same exact identities on the approved Mac.

~~~sh
node "$publication" verify-install <attempt-dir> <attempt-id> <report-sha256>
~~~

The check installs the downloaded bytes in a temporary npm consumer with isolated configuration and cache. It verifies the CLI and reader digest, signature and mode. It exercises native and migrated BMAD 7 fixture copies with and without setup receipts, using original 0.6.0 skills and a local edit to check conflict handling. It verifies the old inspection pin refusal, update preview, explicit update, repeat and inspection parity with trusted status and targeted checks. Fixture manifests protect settings, language preferences, links, history and recovery evidence. Keep the current installation and live projects outside the check.

A successful repeat retains the previous installation directory under `installation-backup-*/release-installed` in the attempt directory. Report the returned `preserved` path for investigation. Keep the publication and backups intact. An interrupted repeat cannot supply a missing result. Resume in a fresh session to check the saved evidence.

On failure, report the failed step and the disposable evidence path. Resume to verify publication again and repeat only the installed check. Report completion once resume shows `complete` with the exact publication and installed verification evidence. A delayed failure on an earlier run does not override completion.
