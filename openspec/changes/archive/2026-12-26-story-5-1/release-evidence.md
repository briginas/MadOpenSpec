# MadOpenSpec 0.8.0 release and installation evidence

## Approval and publication

The maintainer confirmed the consumer review and approved the archive, build
provenance, compatibility, resource limits and project pin before the tag was
created. The approval is recorded with the archive and qualification report
in candidate commit `bd03b47b528b98451fee08339b71d19b5478ff7a`.
The annotated tag `v0.8.0` is object
`0000706e3669c426ae725ad67265ae56c9f4feea` and resolves to the qualified source
`38e48a090a5e961774f99e9849b7b3d13e0df20b`.

The [tag-triggered run](https://github.com/briginas/MadOpenSpec/actions/runs/51917213999)
passed CI and the package checks. It stopped before npm publication because
artifact extraction by ID created a subdirectory. Workflow commit
`5f71c75131160614cd1fd404e9d8ddd2680a2901` made both downloads extract to the
expected path and enabled dispatch against an existing approved tag. Lint and
shell syntax checks passed before the retry.

The [successful dispatch](https://github.com/briginas/MadOpenSpec/actions/runs/51917985104)
ran CI against the tag and checked out the resulting source commit for
packaging checks, publication and release. It extracted the same approved
archive, installed it on Ubuntu, checked both BMAD profiles and the inspection
refusal, and published it using npm trusted publishing. No package rebuild
was involved.

The [public npm version](https://www.npmjs.com/package/mad-openspec/v/0.8.0)
was marked `latest`. The downloaded tarball matched the approved archive
byte for byte and npm reported the approved SHA-512 SRI. The npm provenance
statement identifies the dispatch from `main` and the successful workflow
invocation. Its subject digest equals the approved archive SHA-512. The
[GitHub Release](https://github.com/briginas/MadOpenSpec/releases/tag/v0.8.0)
was created after the registry match and serves the exact qualification
report covered by approval.

## Active-profile verification

Installed the exact public version with npm in the active Homebrew profile.
`/opt/homebrew/bin/mad-openspec --version` reported `0.8.0`. The installed
reader had mode `0755`, passed the ad hoc signature verification and had
SHA-256 `48e90785cb6521190352d86e822104eb58cd5703f560538121e522d48204b10d`.
The separately provisioned 0.7.1 trial was preserved.

On a fresh isolated copy of the release source, update preview preserved the
0.7.1 config. Applying update set the 0.8.0 pin and a second run returned no
changes. The installed launcher returned a complete read-only inspection in
307 ms with exit 0, empty stderr and no issues. All 16 story IDs matched
trusted status. The report confirmed 15 closures and dependency readiness on
story 5.1. Content digests, modes, modification times and link counts
matched for all 825 manifest entries before and after the call.
