---
name: mad-openspec-release
description: Publish one stable MadOpenSpec version without prompts. Use only for an explicit release invocation in the briginas/MadOpenSpec repository.
---

# Publish one stable release

An explicit `$mad-openspec-release` invocation authorizes one release through npm and GitHub, including the release commit, source push, draft upload and annotated tag push. A request to develop, explain or rehearse this skill grants no publication authority. Never ask follow-up questions or start a second release.

Use a complete checkout with the public repository as origin, a trusted Mac with Xcode command line tools, Node.js 22.20.0 or later, npm, Git, and Python 3.11+ with PyYAML. Activate the project environment. Git push credentials and GitHub CLI authentication (or GH_TOKEN) must work without prompts. The account needs push access, release writes and Actions read access. Use the intended source branch. Keep local release tools identical to HEAD.

## 1. Preparation

From the repository root, run the read-only inspection. Append the supplied override if present.

~~~sh
node .agents/skills/mad-openspec-release/scripts/release-preparation.ts inspect
~~~

Read the reported committed range since the last reachable stable tag. Inspect committed diffs with `git diff <range>` to determine actual impact. Ignore uncommitted changes. Without an override, use the largest applicable bump, major for breaking changes, minor for compatible features, patch for compatible fixes. Check the suggested bump against the diff, including commits without conventional labels. Honor an explicit `patch`, `minor`, `major` or newer stable `X.Y.Z` even if it differs from the suggestion. Stop on ambiguous impact, no releasable changes, invalid input or conflicts.

Draft concise English Markdown notes from those changes without a release heading. The script adds the date, upgrade instructions and inspection link. Pass the chosen increment or exact version and both full object IDs from inspection. Run this command once, feeding the notes on standard input with a quoted here-document.

~~~sh
node .agents/skills/mad-openspec-release/scripts/release-preparation.ts run <choice> <base> <baseline.object> <<'NOTES'
<English release notes>
NOTES
~~~

## 2. Validation

The command prepares the version in a temporary snapshot, builds the full Mac package once and runs the unit suite once. It preserves unrelated staging and local files. Leave independent smoke, upgrade and inspection exercises outside the release.

## 3. Publication

The same command commits only the validated edits, pushes the source, stages the archive on a new draft and pushes its annotated tag. Follow the command while it observes the matching Release run. Actions publishes those bytes through npm trusted publishing, removes the temporary asset and publishes the draft using the tagged changelog.

## 4. Completion

Report the selected version, reason and both links in the maintainer's language after the command confirms the npm version and public GitHub Release. These records make no claim of an inspection audit.

On any failure, including a failed inspection or inability to select a version, stop. Report the stage, cause, completed writes, uncertain outcomes and available draft or run IDs. Never repeat an uncertain write, dispatch another run, change versions or request a decision. A rerun of the same Actions run can finish GitHub publication after npm succeeds.
