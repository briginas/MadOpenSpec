# Tasks

## 1. Version and explicit update

- [x] 1.1 Bump the package and both root lockfile fields to 0.8.1. Verify the development version in an isolated directory and check that all four story 6.1 skills are included.
- [x] 1.2 Register 0.8.0 as an update source. Exercise the supported native and migrated sources in existing tests, including 0.8.0 with and without receipts. Check read-only preview, preserved project evidence, no writes on repeat and refusal of edited skills.
- [x] 1.3 Update the English upgrade instructions and add the 0.8.1 changelog entry. Verify the documented source versions, commands and story 6.1 changes against the candidate behavior.

## 2. Inspection and installed parity

- [x] 2.1 Align the selector and inspection fixtures with explicit pin 0.8.1. Verify current connections and receipts, `VERSION_MISMATCH` for missing and older pins, and the existing diagnostic for conflicting receipts.
- [x] 2.2 Gate inspection packaging on agreement between the package version and explicit inspection pin. Verify on a disposable snapshot that a mismatch stops packing, and exercise the release-candidate checks with 0.8.1 metadata.
- [x] 2.3 Update the installed qualification harness to validate the candidate version and use released 0.8.0 as its parity baseline. Synchronize the README and inspection guides, including candidate installation and earlier pin refusal. Check the command arguments and documented version against the harness.

## 3. Candidate verification

- [x] 3.1 Run type checking, the portable build, unit and smoke tests, strict OpenSpec validation and whitespace checks. Run development CLI workflow checks only in isolated projects.
- [x] 3.2 Build one archive in a clean disposable Git snapshot on macOS. Verify the staged metadata, reader digest, signature and mode, then run the installed Mac qualification and native and migrated parity checks.
- [x] 3.3 Install the same archive on isolated Ubuntu and verify both BMAD 7 profiles, legacy refusal, closure and inspection refusal before reader launch. Record source and archive identity, platform and runtime, parity, read-only and resource checks, and any unverified evidence.

## Workflow follow-up

- Offer closure after all applicable checks pass and include the candidate verification results. Follow the established archive approval process for any later public release.
