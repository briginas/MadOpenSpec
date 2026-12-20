# Two local BMAD 7 tickets

The [epic index](tickets.toml) illustrates the entries in a repository initiative such as `_bmad-output/initiative-game/tickets/epic-combat/tickets/tickets.toml`. Assume the initiative assigns epic ID 1 to `epic-combat` with no inherited gates. Use a disposable project for this example. Keep existing ticket indexes intact.

```sh
mad-openspec connect --initiative _bmad-output/initiative-game
mad-openspec dependencies extract --json
mad-openspec change check --story 1.2 --json
```

Story 1.1 has no prerequisites. The sibling reference `after = [1]` gives story 1.2 a direct dependency on 1.1. Both bare entries start as `planned`. The targeted check reports `blocked` and exits with 1. You can still prepare a change for 1.2 once the ticket owner supplies its acceptance criteria.

When 1.1 is done, repeat the targeted check. A linked prerequisite also needs a verified closed change. A pending plan update requires retrying close for that change. A ready result exits with 0. Apply must confirm the current plan's approval and run a fresh check at every start or resume.
