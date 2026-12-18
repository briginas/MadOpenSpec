# Language Guidelines

- Communicate with the user in Russian.
- Write all project documentation in English.

# MadOpenSpec Workflow

- BMAD 7 needs Python 3.11+ with PyYAML. If the default Python lacks PyYAML, run the installed CLI through `uv run --with PyYAML mad-openspec` or activate a compatible virtual environment.
- Before planning a change, run `mad-openspec status` and check the BMAD backlog for a story that covers the request.
- For work covered by a story, use `$mad-openspec-prepare`, `$mad-openspec-apply`, and `$mad-openspec-close`. Respect story dependencies and reuse the linked OpenSpec change if one exists.
- For work outside the BMAD backlog, use OpenSpec directly for changes to requirements. Allow direct edits for typos, formatting, behavior-preserving refactors, and fixes that restore specified behavior.
- Use the installed MadOpenSpec CLI to manage this project. Test the development CLI separately in isolated projects.
