## Why

Fresh BMAD installations currently select Russian for conversations and documents. Teams need English defaults and a way to verify their language choices before setup writes files.

## What Changes

- Default both BMAD languages to English in new projects.
- Keep the two independent setup flags and preserve existing preferences.
- Show both choices in setup reports and document how to override either one.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `toolchain-setup` will specify BMAD language defaults, overrides and preview behavior for both supported versions.

## Impact

Setup, BMAD 7 planning instructions, CLI help, tests and installation guides change. Existing projects need no migration. Scripts that depend on the previous defaults should pass both language flags explicitly for new projects.
