# P1ec — Preserve choice control validation and keyboard parity

Continue on `codex/P1e` in `.worktrees/P1e` from `722b8816`, merging local
main first. See the [P1eb independent review return](../../returns/done/P1eb.md).
Budget: two local hypotheses per failing check, about two hours, zero pushes.

## Review findings

1. A required RadioGroup's first option mounts after the group in a child-only
   render. Submitting before interacting with the new option fires `invalid`
   with Chromium's default instead of `texts.valueMissing`. The parent effect
   in `registry/ui/radio-group.tsx` scans at the parent commit and on input click.
   UI5 `RadioButton.js:formValidityMessage` and
   `InputElementsFormSupport.js:setFormValidity` supply the validation text to
   a late-mounted native radio. Bind the message to the mounted input or handle
   child-only updates while preserving native validity and submit behavior.
2. Checkbox and RadioGroupItem select on Shift+Enter on both the base and the
   returned branch. Pinned UI5 `CheckBox.js:_onkeydown` and
   `RadioButton.js:_onkeydown` call `Keys.js:isEnter`, which rejects modifiers.
3. Holding Space, pressing Escape and releasing Space toggles Switch on both
   the base and the returned branch. UI5 `Switch.js:_onkeydown/_onkeyup`
   cancels the held activation on Escape.

## Acceptance

- Submit a required group with a child-mounted first option before interaction.
  Verify the actual validation message with an explicit `texts.valueMissing`
  override and a locale provider. Preserve validity after selection and reset.
- Pair the three keyboard sequences with pinned UI5. Keep plain Enter and Space,
  disabled and read-only focus and selection, RTL navigation and form data behavior.
- Recheck affected Checkbox, RadioGroup and Switch consumers and the four P1eb
  VariantManagement trees, pixels and keyboard paths on the latest candidate.
  Preserve the exact 11 P6 removals and all unrelated records. Pass the required
  author gate and independent review before ticking P1e, P1eb and P1ec.
