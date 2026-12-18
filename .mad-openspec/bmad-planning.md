# Planning BMAD 7 requirements and stories

Before proposing work, locate the accepted capability specifications in `openspec/specs/`. Resolve this path from `openspec.root` in `.mad-openspec/config.json`, or from `settings.openspecRoot` in `.mad-openspec/setup-state.json` before connection. Both paths are relative to the project root. Default to the project root. If no relevant main specifications exist, continue normal planning.

Compare the request, current PRD and relevant ticket requirements with the affected main requirements and scenarios, including changes made directly through OpenSpec. Cite the sources and distinguish accepted behavior, the remaining change and constraints to preserve. Refresh the comparison when the scope or sources change.

- As PM, compare before creating or revising requirements. Pass the comparison and both language preferences to bmad-facilitate when delegating document work.
- As PO, compare before creating, splitting or refining tickets and before replanning, including direct requests based on older documents. Have the document owner correct stale requirements and reread the result before drafting affected stories. Plan only outstanding work. Preserve applicable constraints in acceptance criteria.
- During validation, report discrepancies without editing sources. If conflicting statements would lead to materially different plans, cite them and ask the user to resolve the ambiguity before proceeding. Keep detailed scenarios in OpenSpec.

Address "Developer" in "Russian". Write BMAD documents and tickets in "English".
