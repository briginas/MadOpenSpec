# BMAD 6 compatibility check

Compared the installed MadOpenSpec 0.4.0 CLI with the build from this change on Node.js 26.3.0. Each run started from the same fixture in a temporary project, with BMAD 6.12.4 manifest data, a CRLF backlog, a sprint file with comments, a registered story file and a local OpenSpec 2.1.1 root.

## Walkthrough

1. Connect using explicit paths. Include two stories, a dependency on the second story and an empty epic. Read status in default, summary, epic and JSON forms. Extract dependencies and check both stories. Try an invalid story argument.
2. Create the second story's change using the repository's example input from `test/fixtures/change-input.json`. Inspect the active link and task progress.
3. Repeat reads with an unsupported dependency, a cycle, an ambiguous sprint key, malformed YAML, a duplicate story ID and an unknown status. Restore the original documents.
4. Add the design, finish tasks and close twice. Inspect the closed epic entry, dependencies and readiness of the first story.

## Observations

All 76 pairs had identical stdout, stderr and exit codes. There were 37 successful commands, 38 commands with exit code 1 and one with exit code 2 per CLI. The two project trees had identical file paths and bytes at the active and closed checkpoints (14 and 16 files respectively), including the registry and archive evidence. Read-only command groups preserved all file contents. Repeating close left the closed project unchanged.

The automated tests cover concurrent source changes, uncertain archive outcomes and interrupted BMAD writes separately.
