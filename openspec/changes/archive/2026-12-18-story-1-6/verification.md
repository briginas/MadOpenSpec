# Story 1.6 verification

The local checks used Node.js 22.20.0, OpenSpec 2.1.1 and a temporary Python 3.11.15 environment with PyYAML 6.0.5. The checkout retained its BMAD 6.12.4 connection and separately installed MadOpenSpec 0.4.0 CLI.

## Packaged workflows

Installed one locally built `mad-openspec-0.4.0.tgz` in a clean npm consumer directory. The development archive had SHA-256 `a34d8c3203e51c21b2c2268690543add3d493961bd3d7fb6dfdbc6afafd194eb`. The package version remains unchanged pending release preparation.

Both scenarios in `scripts/check-package.ts` passed against that installation. An empty project selected BMAD 7.2.1 planning. A separate project selected 6.12.4 explicitly. Preview, installation and repeat setup agreed. Conflicting requests left both projects unchanged. Each sample connected, prepared a change, passed the targeted check, ran the sample program and closed. The checks verified archive markers, receipts, synchronized spec hashes and the selected ticket plan or sprint entry.

A separate failure exercise made uv unavailable. The BMAD 6 scenario passed, the BMAD 7 preview reported `MISSING_PREREQUISITE` and the script exited with status 1. Both workflow files parsed successfully. The release job checks the installed archive before upload and publication depends on that job.

## Project checks

| Check | Result |
| --- | --- |
| `npm run typecheck` and `npm run build` | Passed |
| `npm test` | 183 passed |
| `npm run test:smoke` | 15 passed |
| `node --test test/integration/migration.test.ts test/integration/setup7.test.ts` | 3 passed, including both BMAD 7 profiles. The migration fixture reused a temporary planning installation through `BMAD7_TEST_ROOT`. |
| `node_modules/.bin/openspec validate --all --strict` | 9 passed |
| `git diff --check` | Passed |

The package defines no separate lint command. The GitHub Actions release, publication and six-story migration rehearsal remain separate release activities.
