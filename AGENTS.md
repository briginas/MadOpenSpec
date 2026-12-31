# Language Guidelines

- Communicate with the user in Russian.
- Write all project documentation in English.

# MadOpenSpec Workflow

- BMAD 7 requires Python 3.11+ with PyYAML. Prefer the project's `.venv` when compatible. Run `source .venv/bin/activate` from the project root before invoking MadOpenSpec in each new shell. If no compatible virtual environment is available, use `uv run --with PyYAML mad-openspec`.
- Use the installed MadOpenSpec CLI to manage this project. Test the development CLI separately in isolated projects.

## When to use the workflow

- Use the MadOpenSpec workflow by default. The user may explicitly request work outside it.
- Direct edits are also allowed for minor maintenance that preserves product requirements and behavior, such as fixing typos, formatting, correcting documentation, or refactoring without changing behavior.
- If unsure whether an exception applies, ask the user before proceeding.

## BMAD role isolation

- Use one BMAD specialist role per chat. Switch roles in the same chat only if the user explicitly requests an exception.
- Supporting workflow skills such as `bmad-facilitate` do not count as a role change.
- MadOpenSpec and OpenSpec workflow skills are not BMAD specialist roles. The prepare, apply, and close stages of the same change may run in a single chat.
- Before a handoff, save approved work in the repository. Prepare a concise handoff naming the next specialist, objective, relevant files, confirmed decisions and open questions.
- When switching specialists, automatically create a fresh chat in the same project and send the handoff if the host supports and permits it. If the host requires an explicit request to create the chat, ask for it. If chat creation is unavailable, give the user the handoff to paste into a new chat.

## Planning and implementation

- Before planning a change, run `mad-openspec status` and check this project's BMAD backlog for stories that cover the request.
- If the existing stories leave any work uncovered, use BMAD to plan that work in proportion to its scope and complexity. Follow BMAD's planning and approval procedures.
- Reuse existing initiatives, epics, and planning documents where appropriate. Create or update initiatives, requirements, architecture documents, epics, and stories only as needed.
- Once the stories are ready, work through them in dependency order. For each new or existing story, reuse its linked OpenSpec change if one exists and follow `$mad-openspec-prepare`, `$mad-openspec-apply`, and `$mad-openspec-close` in order.
