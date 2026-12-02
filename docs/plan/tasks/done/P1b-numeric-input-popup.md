# P1b — NumericInput focused value-state popup

Start from merged P1 on `codex/P1b` in `.worktrees/P1b`. Own `numeric-input`
and `docs/plan/returns/P1b.md`. H8 left the actual focused popup without paired
fixture coverage. Keep the existing component and locale APIs.

## Reference and scope

Read the installed UI5 2.28 NumericInput, Input, Popover and their templates
and generated CSS. Render the native NumericInput, focus its actual textbox,
and pin the real value-state popover with the existing
`docs/src/fixtures/ui5-popup-in-place.ts` helper. Keep the owning non-popup
components and shared Input behavior. Any comparison allowance must be exact,
source-backed, and verified by the existing comparison harness.

## Acceptance

- Pair the focused popup pixels and trees in LTR and RTL and run the established
  theme and density matrix. Cover the rendered state text, role, description
  relation and focus, with an explicit reason for any exact native difference.
- Verify keyboard entry, focus retention and dismissal on blur, including
  behavior with custom and provider-translated messages. Cover de-DE, zh-CN
  and ar-EG on the paired or behavioral tests. Preserve existing numeric,
  readonly and disabled behavior and both ratchets.
- Add the paired examples and matching Storybook story. Run tier 2 and
  independent candidate verification before local integration. Follow the
  repository verification and return budget.
