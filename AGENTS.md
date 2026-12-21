# Language Guidelines

- Communicate with the user in Russian.
- Write all project documentation in English.

# MadOpenSpec Workflow

- BMAD 7 requires Python 3.11+ with PyYAML. Prefer the project's `.venv` when compatible. Run `source .venv/bin/activate` from the project root before invoking MadOpenSpec in each new shell. If no compatible virtual environment is available, use `uv run --with PyYAML mad-openspec`.
- Before planning a change, run `mad-openspec status` and check the BMAD backlog for a story that covers the request.
- For work covered by a story, use `$mad-openspec-prepare`, `$mad-openspec-apply`, and `$mad-openspec-close`. Respect story dependencies and reuse the linked OpenSpec change if one exists.
- For work outside the BMAD backlog, use OpenSpec directly for changes to requirements. Allow direct edits for typos, formatting, behavior-preserving refactors, and fixes that restore specified behavior.
- Use the installed MadOpenSpec CLI to manage this project. Test the development CLI separately in isolated projects.
