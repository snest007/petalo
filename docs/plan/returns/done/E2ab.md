# E2ab — Local follow-up for Item 31

Parent `89d162c6636fd471ae1d1105ae6e1018c9d25880`, tree `42255e53d62e4aa1ec68f9d3a0098610abbd041c`.
See the [follow-up card](../../tasks/done/E2ab-fiori-docs-naming-return.md) for the accepted scope.

- The three legacy queries resolve through explicit aliases. Object Page still lists its component and example
  by category. Namespaced search prefers an exact install name or legacy alias, with prefix suggestions while typing.
- The homepage reads Wizard Floorplan and Empty States from the floorplan metadata. Directory, details and
  Storybook use the same titles. The existing routes, install names and all 1711 Storybook IDs were checked.
- The four rebuilt Registry payloads for the base layout, full example, legacy package and init match the
  prior build byte-for-byte at the same Registry URL. The canonical source hash and base component source hash
  also match the independent install evidence.

The worktree evidence is in `.integration/fiori-docs-naming-return/REPORT.md`. The [E15 evidence note](../E15.md)
records the independent Main timeout and successful retry. The full run awaits independent replay.

The production probe captured 44 before/after queries at 1440px and 390px. The focused Main suites passed
274 checks across two runs. Focused Storybook passed 74 checks. Both had 0 failures, 0 flaky and 0 skipped.
Generate, typecheck, Registry, production Docs and Storybook builds passed. Plan check reported 0 errors.
