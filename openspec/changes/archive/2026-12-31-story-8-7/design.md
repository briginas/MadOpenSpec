# Design

## Context

The draft marker binds the approved handoff to an Actions run and attempt. The skill correlates that run with saved push and dispatch decisions. The workflow currently validates run metadata during recovery but never reads its jobs.

## Goals and boundaries

Apply the same job and step criteria on both sides of dispatch. Keep the existing draft marker, offer format, normal release path and installation procedure. A failure in the final release step can leave a valid draft.

## Decisions

- Share a reader for the paginated jobs of one run and attempt. Validate each job against the run, attempt endpoint and head revision. Reject duplicate stages and IDs. Require exactly one completed successful result for each named package check. A successful overall conclusion alone cannot establish these facts.
- Keep ordinary run monitoring and failure summaries. When assessing a draft, use the evidence for its authorized creator, including earlier dispatches. Identify the affected attempt and failing job or step when withholding the trigger.
- Read the original run and jobs independently at each recovery write. Caching the dispatch result would miss changes after dispatch or upload. Preserve the existing checks of the live draft, attachment bytes, refs and npm archive. Keep the shared code in the pinned workflow checkout and include it in the dispatch comparison.
- Exercise the actual workflow commands against local Git remotes and simulated services. Change the original jobs while leaving the retry healthy. Observe write counts, identities and digests before and after fresh decisions.

## Risks and trade-offs

Each read can fail or race another remote change. Stop on uncertain evidence and recheck on a newly authorized attempt. GitHub provides no transaction across Actions and Releases. Keep an existing report in place so recovery can verify and reuse it.
