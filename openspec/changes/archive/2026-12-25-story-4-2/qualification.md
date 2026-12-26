# Story 4.2 qualification evidence

## Tested candidate

The isolated 0.7.1 candidate ran on macOS 27.2.1 (26B131), Darwin 27.2.0, arm64, local APFS, Node 26.3.0 and npm 11.16.0. The installed reader had mode 0755 and an ad hoc signature. Strict codesign verification and a separate digest comparison passed.

| Artifact | SHA-256 |
| --- | --- |
| Candidate tarball | `0426fb95498c8916b8ec2f09d4a5e6a9a667124d3f023fabd34f35569a56c326` |
| Installed reader | `010fcd53183b08707fd25c3c6c33b122112cc85fbb941edcd83d5e3217cc63d8` |

## Results

- The [qualification harness](../../../scripts/inspection/README.md) installed the tarball offline outside disposable projects. All 35 CLI runs passed their expected outcome and exit checks. All four reference objects matched, including a real partial report from a denied plan. After index corruption, the next call returned unavailable with no rows. The competing initiative's title never appeared.
- The harness checked both output streams and before/after manifests. It verified the denied file digest separately after restoring access. It exercised first-pass and verification-time plan substitution, identical-byte replacement, late insertion and moves during a bound ticket listing. Interrupted session and legacy guard cases also passed.
- A separate isolated copy of this initiative's ticket tree, saved connection and registry produced 15 stories without diagnostics. For each story, ID, epic, title, raw status, ticket evidence, direct prerequisites and inherited gates matched the installed workflow's status report. Workflow and ownership checks remain outside this comparison.
- A trusted synthetic copy matched the pinned Method 7.2.1 resolver for titles, raw states and both prerequisite lists. Only the passive reader processed damaged inputs.

## File Activity

Xcode Instruments recorded the installed Node entry for a populated report and the installed native reader separately. The reader replay used the 46 ordered requests from each of two sessions, including listing acknowledgments. The second fixture substituted an external symlink for the plan. The audit compared FsSyscall paths, BSD kdebug events, syscall names and the request sequence.

- Node spawned once and showed no target project file opens. Recorded JavaScript paths were inside the external consumer installation.
- Each reader replay attempted 36 confined file lookups and eight directory lookups with read-only flags. The two plan lookups on the substituted fixture both failed with errno 62. The following leaf lookups succeeded on both passes. The external sentinel was absent from recorded paths.
- The reader had no spawn and wrote only to descriptor 1. No attempted project writes were observed. The tracing device accounted for the read/write open.

These observations apply to the recorded executions. Rechecking cannot prove an atomic snapshot. A different build or platform requires its own qualification.

## Regression checks

Type checking, build, 188 main tests, 11 smoke tests and strict validation of all nine OpenSpec items passed. There is no separate lint script. Ordinary status, discovery and version refusal matched the normal package on trusted copies. Normal builds still reject inspection. Enablement remains a separate decision in story 4.5.
