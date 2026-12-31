# Story 8.8 verification

## Recovered publication

The regular test extends the story 8.7 recovery in `test/release-draft.test.ts` with `checkInstallationRecovery`. Every resume starts a new process. The workflow runs against a disposable bare Git origin and simulated GitHub and npm endpoints. The regular suite supplies the six original installation labels independently of the validator.

A separate macOS rehearsal used the same recovery with a packed 0.8.2 fixture candidate. The temporary harness supplied the built archive and reader configuration to the simulated services and called the real installer on the downloaded bytes. Qualification, approvals and remote publication were simulated. No live release was requested or performed.

| Evidence | Observed value |
| --- | --- |
| Run / attempt / release / report asset | 103 / 1 / 30 / 31 |
| Qualification report SHA-256 | `e29b12da04d6b0a00dd43989f5495097661ccddc03891f6008493814e0d903aa` |
| Archive SHA-256 | `9a6a5791e6b696e541a5efd92591bfaf3637dffae72d3fd95f0d13b2d879fa3b` |
| Signed reader SHA-256 | `48e90785cb6521190352d86e822104eb58cd5703f560538121e522d48204b10d` |
| Installation platform | macOS arm64, Darwin 27.2.0, Node.js 26.3.0 |

## Results

- R19, R26, R62 — The installed CLI matched the version. Archive integrity, reader digest, mode and ad hoc signature passed. The package checks exercised both BMAD 7.2.1 profiles, legacy refusal and closure. All four native and migrated copies with and without setup receipts rejected inspection on the old pin. Local 0.6.0 skill edits blocked preview and update before writes. Clean preview and repeat preserved snapshots. Explicit update matched the preview and retained settings, links, history and recovery data. Read-only inspection agreed with status and the targeted dependency check.
- R56, R61 — Missing files, malformed JSON, nulls, empty and partial lists, each individual omission, duplicates, unknown results and substitutions of the publication, CLI version or reader digest left installation pending with a diagnostic. Changed remote report bytes or npm bytes blocked both resume and verification even with complete local results.
- R51, R56 — The original verifier from `18050b7` returned the same six results for the same archive. The new reader accepted that output on Node.js 22.20.0 and 26.3.0, including a reordered list. Separate local probes rejected an unexpected field, a symlink and an edit during verification. Moving a conflicting record to backup and stopping before the new save left verification pending.
- R56, R62 — A simulated failure and a partial fresh result saved no success. The next verification installed the downloaded package. An interrupted repeat exited before saving and the truncated JSON remained pending. A second real installation succeeded and retained the original damaged bytes under the returned backup path. Two more resumes and an explicit verification reused the result without installing again.
- R51, R61 — The counters for tag pushes, dispatches, npm publications and GitHub Release writes were `[1, 3, 1, 3]` both before and after the installation sequence. The verified publication record remained byte-identical. The candidate digests and local fixture edit matched. Before closure, snapshots of the active CLI and package tree, project configuration, BMAD installation, distributed skills, ticket tree, HEAD and tag refs matched.

## Project checks

The isolated clean dependency installation, type check and build passed. All 268 regular tests and 11 smoke tests passed on Node.js 26.3.0. The targeted recovery test also passed on Node.js 22.20.0. Strict OpenSpec validation passed for the change and all 12 main specifications. Git and new-file whitespace checks passed.
