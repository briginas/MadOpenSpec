# Spec Delta

## MODIFIED Requirements

### Requirement: Story progress checklist

The CLI SHALL provide a read-only `change progress --story N.M` command for active linked stories. Each apply message reporting completion of one or more tasks MUST end with the command's fresh output in a plain text block after the task checkboxes have been updated.

#### Scenario: Render a partially implemented story
- **WHEN** the selected story has checked and unchecked OpenSpec tasks
- **THEN** the command prints `Story N.M progress · C of T complete`, one blank line and the task descriptions in source order
- **AND** every checked task has a ✓, the first unchecked task has a →, and each subsequent unchecked task has a ○, followed by a space and the original description

#### Scenario: Report completion of the last task
- **WHEN** all tasks have been checked
- **THEN** every row has a ✓ and the completed count equals the total

#### Scenario: Progress unavailable
- **WHEN** the active link cannot be confirmed, or the task list is unavailable or empty
- **THEN** the command exits unsuccessfully and provides an English diagnostic without printing a checklist
- **AND** the agent reports the diagnostic in place of the checklist
