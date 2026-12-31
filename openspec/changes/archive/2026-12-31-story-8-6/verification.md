# Story 8.6 verification

The rehearsal used the maintainer publication entry point, a disposable Git origin, and simulated GitHub Actions, GitHub Releases and npm endpoints. The fixture executed the Release workflow's archive extraction, notes, npm publication, npm verification and GitHub release steps. It supplied synthetic Actions job results and an isolated-installation result for the synthetic package. The project smoke suite separately checks installation from a packed CLI.

| Criterion | Rehearsal result |
| --- | --- |
| Draft discovery and origin | The published lookup returned 404 after the real create step lost its response. The draft appeared on page two. Its original ID and provenance were recovered from the response-independent draft body and the correlated Actions attempt. Both observers refused missing access, incomplete pagination, multiple results and altered provenance, stable identity or notes. |
| Separate decisions | Active runs returned monitor. Partial, ambiguous, spent and mixed decisions caused zero additional dispatches. A simulated HTTP 422 refusal produced a distinct offer. Changing the draft ID invalidated permission. Moving from a missing report to a verified one produced a new publication-only offer. |
| Release-only workflow | The workflow blocked a vanished draft, a substituted ID with identical metadata and changed report evidence. The npm path refused publication in recovery even with a contradictory publish input. Missing, unavailable, mismatched and substituted registry data blocked release writes. When npm lost the approved version after upload, the uploaded report remained on the original unpublished draft. |
| Attachment verification | A starter asset, duplicate report, unexpected name, altered report bytes and failed download blocked both observers. After the upload response was lost, recovery verified the downloaded report and reused the same asset ID without an upload. |
| Publication and installed checks | When the publish response was lost, a fresh process verified the published ID, stable tag, matching title, tagged notes and downloaded report. Missing installed package job evidence blocked verification. Restoring that evidence allowed the isolated-installation step. Repeat resume and workflow reconciliation performed zero additional publication writes. |
| Local work and earlier recovery | The resume path preserved staged, unstaged and untracked edits and the approved artifact digests. Story 8.5 tests exercised refused and unknown trigger outcomes, unique dispatch IDs, late matching runs and exclusive attempts. |

The full interrupted rehearsal counted one tag push to the disposable origin, three dispatch requests including one confirmed refusal, one npm write, one release creation, one report upload and one publication. The release retained ID 30 and report asset ID 31. The workflow extracted the same checked archive from the candidate handoff and performed zero rebuilds. No production service received a write.

## Project checks

- TypeScript type checking and the development build passed.
- All 266 regular tests and 11 smoke tests passed. The interrupted release rehearsal also passed separately on Node.js 22.20.0.
- Strict OpenSpec validation passed for 12 main specifications and the active change. Release workflow YAML, all nine shell blocks and whitespace checks passed.
