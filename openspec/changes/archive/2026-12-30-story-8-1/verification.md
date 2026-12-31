# Story 8.1 verification

The rehearsal used disposable repositories and installations on macOS, with a bare local Git origin and a simulated npm version inventory. The real v0.8.1 tag supplied the release baseline in the project-history rehearsal. The source written for the rehearsal was 0.8.2. The connected development checkout and its installed workflow CLI both report 0.8.1.

## Acceptance

Criteria are numbered in the order of the story's Requirements list.

| Story scenario | Criteria | Evidence |
| --- | --- | --- |
| Discover and recommend a release | 1–3, 9 | Discovery returned the reachable tag, fixed commit range and committed repair change. Staged, unstaged and untracked paths appeared separately. The simulated maintainer dialogue recommended a patch from the committed change and waited while the source and local work were unchanged. |
| Resolve the version matrix | 3–5 | Independent calls selected 0.8.2, 0.9.0, 1.0.0 and 1.2.3. Rejections covered a prerelease, build metadata, invalid and non-increasing versions, an npm version, an origin tag, a candidate ref and ambiguous baseline tags. |
| Prepare the successor | 10, 12, 15–19 | The preview listed the exact files and patch before application. Package and both lockfile versions, CLI version, guides and changelog agreed. The qualification script expected baseline 0.8.1 and the independent inspection pin was 0.8.2. A stale pin caused npm pack to exit before creating the archive. The English changelog matched the installed package checker. |
| Keep upgrade and package scope | 13, 14, 20 | The bumped suite exercised all seven sources in native and migrated fixtures with and without setup receipts. The installed rehearsal exercised the original four released skills for 0.6.0 and 0.8.1 in native and migrated projects. Preview and actual update refused local edits before writing. Clean updates installed the four managed skills, and repeating the update listed zero writes. Tar inventory and package checks confirmed the local release tooling was excluded. |
| Wait for two chat decisions | 6–9, 21 | An independent review exercised simulated Russian dialogues with and without a choice tool and captured the executed commands. Both used text alternatives, retained literal identifiers and ended at each unanswered decision. Suggestions, ambiguous replies, selecting the version and the reserved resume argument yielded no commit. An explicit approval naming the reviewed ID authorized the commit in one dialogue. |
| Preserve local work and verify the source | 11, 21–26 | Tests compared the parent and exact commit diff with the saved review. They compared staged content, unstaged content and untracked files before and after the operation. Dirty release paths and staging blocked edits, and changed source, diff, review ID or newly occupied target blocked the commit. Verification rejected a substituted commit. The project-history rehearsal separately reported the verified source for its local 0.8.2 commit. |

## Project and package checks

- The isolated 0.8.2 checkout passed clean offline dependency installation, type checking, build, 255 unit tests, 11 smoke tests and strict OpenSpec validation.
- The installable Mac archive passed the installed package checker. This covered its reader signature and identity, report examples, package contents, BMAD 7 planning and full setup and repeat, BMAD 6 refusal, and the installed ticket workflow through closure.
- Four additional installed-package upgrade checks covered native and migrated projects with the original 0.6.0 and 0.8.1 managed skills. Each check exercised local-edit refusal, read-only preview, update and empty repeat.
- The skill metadata validator and Git whitespace checks passed in the development checkout.
- Toolchain for the rehearsal included Node.js 26.3.0, npm 11.16.0, OpenSpec 2.1.1 and Python 3.11.15 with PyYAML 6.0.5.

The chat checks are scripted rehearsals with real command logs. This evidence covers source preparation and package checks on the rehearsal host. Candidate qualification across platforms is covered by Story 8.2.
