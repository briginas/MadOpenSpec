# Design

## Context

The local handoff checks one qualified archive, approval, candidate ref and annotated tag. The Release workflow already checks the tagged source and installs the approved archive before attempting publication. Publication can leave persistent evidence even if Actions or the client reports an interruption.

## Decisions

- Extend the existing handoff reconciliation with a publication mode that accepts only the expected remote tag and validates the original approval before reading progress. Bind each trigger to separate explicit decision IDs and persist its intent before the remote write. Use one refspec and a creation lease for the tag.
- Reconcile against the exact repository and Release workflow. Match the tag push by tag and source, and correlate dispatches from main through an input recorded in the run title. Follow the run's current attempt through attempt-specific job and step data. Record observed run IDs to detect disappearing or substituted attempts.
- Bind retry decisions to the failed run and its effects. Dispatch for the approved tag and object. When npm already holds the approved bytes, dispatch with publication disabled and verify npm again inside the workflow. Treat uncertain responses as pending observations. Reconcile before any further trigger.
- Run handoff verification tooling from the selected workflow revision. Keep CI and the installed package checks on the tagged source. This lets a recovery dispatch verify an existing archive with the current workflow tooling and preserves the tagged check context.
- Verify npm metadata and tarball bytes, tagged changelog notes and the attached qualification report. Retain the published identities separately from the isolated installation check. Reuse the installed consumer and inspection tooling for upgrade parity, without adding anything to the public CLI or managed skills.
- Use disposable repositories, synthetic decisions and simulated services for release triggers. Use the retained archive from a past qualification to exercise real installed verification on disposable project fixtures.

## Risks and trade-offs

- GitHub and npm may take time to report an accepted write. Poll live evidence on resume and withhold duplicate operations while the outcome is uncertain.
- A different attempt or workflow ref can select different work. Stop on unrecognized run identities, drift or incomplete service reads. A release-only retry also refuses to publish if npm no longer returns the approved bytes.
- Verification after publication can fail independently of Actions. Keep its failure visible and retry the isolated checks without repeating remote writes.
