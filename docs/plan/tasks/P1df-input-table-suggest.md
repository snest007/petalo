# P1df — Input Table Suggest

Orca item 43 assigns one independently installable input component in the allocated worktree on public base
`29df4012c0a8bcc7bdb7e7c37a08a38fa1c5a9a9`. P1d owns accessibility and localization.

## Sources

- OpenUI5 1.154.0 `sap/m/Input.js`, `InputRenderer.js`, `SuggestionsPopover.js`, and table sources and themes.
- SAPUI5 [assisted tabular suggestions](https://ui5.sap.com/#/entity/sap.m.Input/sample/sap.m.sample.InputAssistedTabularSuggestions)
  and [key/value tabular suggestions](https://ui5.sap.com/#/entity/sap.m.Input/sample/sap.m.sample.InputKeyValueTabularSuggestions).
- Experimental Web Components [InputTableSuggest](https://ui5.github.io/webcomponents/nightly/components/InputTableSuggest/),
  [PR 13678](https://github.com/UI5/webcomponents/pull/13678), merge `42f99b4a8a17eeaaaf53891a9de64c98ca9b1d77`.
  This component is absent in the locked Web Components 2.28.1 package.

## Scope and acceptance

- One editable field anchors a single-selection suggestion table. Confirm by clicking anywhere on the row or by
  keyboard. Preview stays temporary, Escape restores the typed query and the app receives the committed business key.
- Column pop-ins preserve enough row information to distinguish identical names. Compare compact and cozy across
  Horizon themes, RTL, localization, keyboard/focus, and accessibility channels with the real SAP renderers.
- Share Input validation, Popup behavior, and provider-driven strings. Follow the project T1 extension and installation
  contracts. Only explicit component files, the OpenUI5 fixture harness, and required shared inventories and outputs
  are in scope.
- Verify Docs, Storybook and installation into a clean consumer. Freeze and return the local candidate with primary
  evidence and statuses. Budget 0 CI pushes and about two hours. Independent Value Help Dialog candidate is separate.
