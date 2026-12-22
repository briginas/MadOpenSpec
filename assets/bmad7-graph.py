"""Batch independent Method lookups, or isolate graph errors for inspection."""

import importlib.util
import json
import sys
from pathlib import Path
from types import SimpleNamespace

root, initiative = map(Path, sys.argv[1:3])
spec = importlib.util.spec_from_file_location("tickets", root / "_bmad/method/scripts/tickets.py")
method = importlib.util.module_from_spec(spec)
spec.loader.exec_module(method)
method.load_shared(SimpleNamespace(project_root=root, no_workspace=True))


def lookup(tree, ref):
    """Match Method 7.2.1 cmd_find for a ticket in an explicit initiative."""
    match = method.resolve_ticket(tree, ref)
    home = tree["folders"][match["epic"]]
    epic_file = home / (home.name + ".md")
    return dict(method.public(match, tree), folder=home.name,
                epic_file=str(epic_file) if epic_file.is_file() else None,
                story_file=str(method.tickets_dir(home) / match["file"]) if match["file"] else None,
                plan=str(method.plan_path(match, tree)))


if sys.argv[3:] == ["--find-all"]:
    tree = method.load_tree(initiative)
    refs = [method.row_ref(ticket, tree) for ticket in tree["tickets"]]
    print(json.dumps({ref: lookup(tree, ref) for ref in refs}, default=str))
    sys.exit(0)

# Method rejects the whole graph on a missing reference or cycle. In that case
# expose the independently verifiable rows and leave cycle detection to the CLI.
listed = method.load_breakdown(initiative)["epic"]
folders = {f.name: f for f in method.epic_folders(initiative)}
containers = {slug: method.load_container(f) for slug, f in folders.items()}
problems = []
if (not folders.keys() <= {e["slug"] for e in listed}
        or method.load_folder(initiative, problems)):
    raise ValueError("Cannot isolate an unindexed epic or ticket")
rows = [row for folder in folders.values() for row in method.load_folder(folder, problems)]
for row in rows:
    row["key"] = f"{row['epic']}/{row['id']}"
tree = dict(initiative=initiative, scope=None, folders=folders, containers=containers,
            epic_ids={e["slug"]: e["id"] for e in listed}, tickets=rows)


def resolve(selected=None):
    # Method 7.2.1 consumes the raw references in place. For a failed lookup
    # isolate the owner's references while retaining every possible target.
    def copy(record):
        if selected is None or selected is record:
            return dict(record)
        return dict(record, raw_after=[], entry_after=None)

    view = dict(tree, tickets=[copy(r) for r in rows],
                containers={s: copy(c) for s, c in containers.items()})
    method._resolve(view)
    return view


try:
    resolved = resolve()
except method.TicketError:
    for owner in [*rows, *containers.values()]:
        if not (owner["raw_after"] or owner.get("entry_after")):
            continue
        try:
            resolve(owner)
        except method.TicketError as error:
            if ": after " not in str(error):
                raise
            owner.update(error=str(error), raw_after=[], entry_after=None)
    resolved = resolve()

# A second read that cannot reproduce the rejection is not evidence of readiness.
if not any(owner.get("error") for owner in [*rows, *containers.values()]):
    try:
        method._check_cycles(resolved["tickets"], resolved["containers"])
    except method.TicketError as error:
        if not str(error).startswith("cycle through "):
            raise
    else:
        raise ValueError("The rejected graph changed")

declared_after = method.declared_after(resolved)
epics = []
for entry in listed:
    slug = entry["slug"]
    epic = dict(slug=slug, id=entry["id"], folder=None)
    if slug in containers:
        container = resolved["containers"][slug]
        epic.update(folder=slug, status=container["status"], gated_by=container["after"],
                    error=container.get("error"))
    epics.append(epic)

tickets, found = [], {}
for row in resolved["tickets"]:
    item = method.public(row, resolved)
    item["error"] = row.get("error")
    tickets.append(item)
    found[item["ref"]] = lookup(resolved, item["ref"])

print(json.dumps(dict(folder=initiative.name, store=method.store_name(root, include_workspace=False),
                      container_type=method.load_container(initiative)["type"], epics=epics,
                      tickets=tickets, found=found, problems=problems,
                      unpinned_after=method.unpinned_after(resolved, declared_after),
                      **method.cross_epic_after(resolved, declared_after))))
