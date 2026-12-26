# Story 4.3 qualification evidence

## Installed candidate

The [qualification harness](../../../scripts/inspection/README.md) installed the isolated 0.7.1 tarball offline in a private consumer directory outside the disposable targets. The host ran macOS 27.2.1 (26B131), Darwin 27.2.0, arm64, local APFS, Node 26.3.0 and npm 11.16.0. The installed reader had mode 0755, matched the build digest and passed strict verification of its ad hoc signature.

| Artifact | SHA-256 |
| --- | --- |
| Candidate tarball | `8444e2963815d38a55b384c190fd520575fcb471b74d8c91d9e1544f1722f030` |
| Native reader | `8f3c57a18a1322205a1ba4bb1d693a87c44ccca41191c364c3ce3ba3e698f32f` |

## Report checks

- All 41 installed inspection runs matched the expected outcomes and exits. The harness compared both streams and project manifests. All five JSON examples matched, covering the four availability outcomes and a populated active change.
- Native and migrated links each reported one of three tasks complete, two remaining, open closure and ongoing work. An empty checklist yielded three zeros and `EMPTY_TASKS`. Missing and unsafe checklists yielded null counts. A corrupt registry retained ticket identity and made ownership unknown. Each damaged case returned `partial` and exit 1.
- The harness substituted the registry, active and archive directories, marker, layout and checklist on each pass. It moved directories between binding and enumeration. The reports withheld unverified counts, retained raw ticket status and never disclosed the external sentinel. Fixture manifests matched after accounting for the harness substitutions.
- A separate isolated copy of the saved initiative, links and changes yielded 15 rows without diagnostics. Identity, title, source, raw status, declarations, change ID, phase and archive location matched installed status for every row. Active and unlinked lifecycle and counts also matched. Archive receipt validation and readiness decisions remain outside this comparison.

## File Activity

Xcode Instruments recorded the installed Node entry and separate reader replays for the active checklist and an external symlink in its place. Each replay used 56 ordered requests, including acquisition and release, with acknowledgments for bound listings. The audit compared FsSyscall paths and timestamps, BSD kdebug arguments, syscall names and the request sequences.

- Node spawned once and had no recorded target file opens. All 238 recorded JavaScript paths were inside the consumer installation, including the pinned OpenSpec task parser.
- Each reader attempted 42 project file lookups and 12 directory lookups with read-only flags. The two checklist lookups succeeded on the intact fixture. Both returned errno 62 after substitution. The external sentinel never appeared in recorded paths.
- The reader spawned no processes and wrote only to descriptor 1. The read/write open in each trace matched the tracing device at the same timestamp. The traces showed no attempted project writes, execution of target code or recovery operations.

These observations apply to the tested build, host and scenarios. Rechecking detects observed drift without guaranteeing an atomic snapshot. Normal builds keep inspection disabled pending the later enablement decision.

## Regression checks

Type checking, build, 200 main tests, 11 smoke tests and strict validation of all nine OpenSpec items passed. There is no separate lint script. The installed candidate matched ordinary status, discovery and version refusal on trusted copies. The normal build rejected inspection.

The truncated-frame transport test hit its two-second fixture deadline during one concurrent run and the first isolated retry. It then passed three isolated runs and the full suite without changes to the test or deadline. The timing failure remains intermittent.
