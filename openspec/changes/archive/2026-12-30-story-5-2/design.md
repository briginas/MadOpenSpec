# Design

## Context

The CLI reads its version from `package.json`. The update route recognizes 0.8.0 through that current version, so the bump needs an explicit 0.8.0 source entry. The inspection selector uses one separate pin to validate the connection and the optional setup receipt. The installed qualification harness currently uses 0.7.1 as its previous-version baseline.

## Decisions

### Update older projects explicitly

Set the package and both root lockfile version fields to 0.8.1. Add 0.8.0 to the supported sources in `src/version.ts`. Reuse the released skill digests and update guards from story 6.1. Extend the existing native and migrated fixture matrices to cover 0.8.0 with and without setup receipts and retain coverage for earlier sources, including 0.7.0. Compare preview, apply and repeat outcomes and verify that a local skill edit still stops the update.

Use the installed 0.8.0 CLI to manage this checkout throughout candidate preparation. Apply the 0.8.1 development update only to disposable projects.

### Keep the inspection pin explicit

Define 0.8.1 as the inspection pin in trusted release code and reuse that value for the connection and receipt checks. The release builder compares the package version with the declared pin before building the archive. A future version bump therefore requires a deliberate pin change and fresh qualification. Qualification and tests should compare the pin with the installed or expected package version to catch stale fixtures as well.

Use the installed 0.8.0 package as the trusted baseline for the native and migrated parity runs. Verify that inspection refuses the 0.8.0 fixture before preview and accepts it after explicit update. Retain tests for missing, historical and unlisted pins, and verify that the optional receipt matches the admitted version. Preserve schema 1, the platform matrix, the native reader, and archived release evidence.

### Verify the same installed archive on both hosts

Use the existing macOS release builder with a clean, disposable Git snapshot containing the candidate source and the story 6.1 implementation. Keep the candidate archive and build provenance outside the working copy. Verify the archive and installed reader identity, run the macOS qualification harness and compare fixture manifests. Install the same bytes in an isolated Ubuntu environment and run the installed profile, closure, legacy and inspection-refusal checks.

Record the snapshot revision, archive and reader digests, configuration, observed results and any missing audit evidence in the change. The snapshot identifies the tested source for local qualification. The existing public release process requires a matching source revision and separate approval of the exact archive after consumer review.

### Align the release instructions

Update the current README, packaged usage guide and inspection qualification guide. Document the 0.8.0 update path, the 0.8.1 inspection pin, the earlier pin refusal and the archive qualification requirements. Add the 0.8.1 changelog entry with the ordinary chat fixes. Treat installed-candidate instructions as applicable when a maintainer has the candidate archive and qualify all claims against the recorded evidence.

## Risks

- An inspector left on 0.8.0 would reject a successfully updated project. The build check and installed upgrade parity runs cover the mismatch at both entry points.
- A renamed archive could obscure which bytes were tested. Record and compare the same digest on both hosts.
- A local candidate could be mistaken for an approved public release. Keep its provenance and qualification results with the exact tested bytes and follow the existing approval gate for any later public release.
