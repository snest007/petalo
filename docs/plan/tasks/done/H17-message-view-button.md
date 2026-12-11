# H17 — MessageViewButton and form footer

Deliver the footer trigger for [Issue #1, item 4](../../issue-1-closeout.md#high-priority). Start the standalone Button
after H0, E4 and E5, in parallel with H15. Use local severity/count inputs and a small controlled Popover to verify
the standalone trigger. Resume the composed scenario once H16's reviewed install entry is available.

## Source and behavior

- Read installed `@ui5/webcomponents-react@2.28.2` `dist/components/MessageViewButton/` (`index.js`, declaration,
  `MessageViewButton.module.css.js` and i18n), plus rule 1 sources for UI5 2.28.1 Button and the popup used for the
  reference. Reuse Petalo Button and Popover or ResponsivePopover in the scenario.
- Provide the named `MessageViewButton` export at `@/components/ui/message-view-button`. The trigger accepts
  severity, optional counter and consumer-controlled activation and composes with an anchored Popover. Its item
  declares the dependencies the trigger imports. The View and Item are composition dependencies of the example.
  Preserve the reference severity icons, tooltip, accessible label, absent/zero/positive counter and text overrides.
- In the runnable form-footer example, create form validation messages from real input. Derive the button's highest
  severity and count for that severity from the same collection rendered in the MessageView. Show mixed severities
  and group names, with multiple rows in one severity and a detailed message. Enter or Space opens the anchored
  view from the footer, the user filters by severity, opens a detail and returns to the same filtered list and row,
  then dismisses the surface and regains focus on the footer button. Cover pointer dismissal and keyboard Escape
  with an available trigger. Verify an accessible popup name and expanded/controls relationships where applicable.

## Scope and acceptance

- Own `registry/ui/message-view-button.tsx`, `registry/items/message-view-button.json`, its optional component CSS,
  fixture set (`message-view-button.tsx`, `.wcr.tsx` and neutral cases), demo, `tests/message-view-button.spec.ts`
  and its Overlays stories. The demo, stories and tests on this card own the composed form. Shared registrations
  and generation follow the [message-card checks](../../issue-1-closeout.md#message-card-checks).
- Pair the standalone severities and applicable neutral mapping, count variants, states and text overrides. Prove
  focus and single keyboard activation, tooltip and accessible name, hostile customization protection and T1.
  Install and build with only `@petalo/message-view-button` requested in a fresh consumer. Report this checkpoint
  independently of H16's availability.
- With H16 integrated, add a published Docs route and story for the composed form and retain a repeatable
  Playwright proof. Install `@petalo/message-view @petalo/message-view-button` in one fresh consumer invocation
  and run the same footer path through the installed code. Exercise pointer and keyboard, compact/cozy and LTR/RTL.
  Record a manual screen-reader run on the composed path covering trigger name/count, filter selection, details
  announcement, Back and restored trigger focus. Attach the environment and observed speech or equivalent output.
- Complete the shared message-card checks and Tier 2 after composition, tick H17 and hand back for review with
  the standalone and composed install receipts. Default verification budget, zero pushes in the card session.
