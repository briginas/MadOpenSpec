# Story 8.7 verification

The rehearsal used disposable Git repositories and local simulations of GitHub Actions, GitHub Releases and npm. The tests executed the Release workflow commands for archive extraction, release notes, npm publication, registry verification and GitHub Release completion. Actions job results came from the simulator. No production service received a write.

## Reproduction and recovery

| Check | Observation |
| --- | --- |
| Original failure | Removing the installed-package check from run 100, attempt 1 after dispatch previously allowed an upload of asset 31 and publication of draft 30. The same probe now names that attempt and the missing step. Its write log after evidence loss is empty. |
| Before dispatch | A missing installed check or a failed CI or package job withheld dispatch. An additional probe removed the installed check on the last read just before claiming the attempt. The dispatch count remained zero. |
| Before each write | The workflow blocked failed CI and package jobs even when both package steps succeeded. It also rejected missing, failed, skipped, unfinished and duplicate steps, duplicate jobs, a different attempt, run or head revision, and HTTP 503. Each diagnostic identified the affected run and attempt. |
| Between writes | The workflow left the original draft unpublished with its exact report when the archive check disappeared immediately after upload. An additional isolated probe repeated all 13 fault cases at this boundary, restoring the simulation snapshot for each case. Each log contained just the upload. |
| Earlier dispatch | An earlier authorized dispatch created the draft. Removing its installed check blocked both upload and publication even with a successful unrelated run for the same tag. |
| Recovery | The failed final release step allowed recovery once the original package checks were restored. Spent decisions and mixed pairs were refused. Three distinct recovery requests covered the interrupted attempts and completion. Draft 30 retained asset 31. There was one upload, one publication and no npm write during recovery. |
| Repeated resume | Two resumes reported the verified release ready for isolated installation. The tag, notes, report digest, candidate evidence and local edit were preserved. The interrupted upload response rehearsal also verified reuse of the original report. |

## Project checks

- The isolated TypeScript check and development build passed.
- Both new recovery tests passed on Node.js 22.20.0.
- All 268 regular tests and 11 smoke tests passed on Node.js 26.3.0, including the packed CLI check.
- Strict OpenSpec validation passed for the active change and 12 main specifications.
- The Release workflow YAML parsed, all nine shell blocks passed Bash syntax checks, and the sparse checkout included the pinned shared reader. Git and file whitespace checks passed.
