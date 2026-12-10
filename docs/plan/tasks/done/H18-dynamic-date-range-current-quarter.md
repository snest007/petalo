# H18 — DynamicDateRange current-quarter example

Deliver the `This Quarter` consumer example for [Issue #1, item 7](../../issue-1-closeout.md#medium-priority). H9e is
merged. This example can start independently of the message cards.

## Scope

- Add a runnable example to `docs/src/demos/dynamic-date-range.tsx` and a matching Dates story in
  `docs/stories/dates/dynamic-date-range.stories.tsx`. Keep any shared example data/helper in the docs or story
  layer. Test the demonstrated path in `tests/dynamic-date-range.spec.ts`. Preserve the default input and existing
  custom example. Source extraction on the docs route should show the configuration a consumer needs.
- Use the existing `customOptions` and `options` props and pass the same options to `DynamicDateRange.toDates()`.
  Supply a label, formatter, localized parser and date resolver in consumer code. The displayed example explains
  how to type and select `This Quarter` and shows the resolved range using locale-aware date formatting. Keep
  the Registry item, production source, built-in presets, public API and global registration outside this card.
- Use `registry/ui/dynamic-date-range.tsx` relative quarter resolution and installed UI5 2.28.1
  `dist/DynamicDateRange.js` and `dist/dynamic-date-range-options/toDates.js` to check built-in semantics.
  The example resolves the Gregorian quarter from local midnight on its first day to the final millisecond
  of its last day, inclusive, based on the supplied `now`.

## Acceptance

- Use a fixed browser clock and test the public resolver with fixed local dates. For 2026-05-15, assert April 1
  00:00:00.000 through June 30 23:59:59.999. Assert the same interval on April 1 and June 30, and the switch to Q3
  on July 1. Assert 2026-12-31 resolves October 1 through December 31 and 2027-01-01 resolves January 1 through
  March 31, with inclusive day bounds in each case. Assert the resolved dates as well as the visible result.
- Type the localized expression and commit with Enter, choose it from the options by keyboard and pointer, and
  verify cancellation preserves the previous value. Check the original input still handles `Last 7 Days` and
  the built-in Last/Next Quarters retain the reference's today-anchored ranges.
- Check the new example in all four Horizon themes and compact/cozy, and check `de-DE`, `zh-CN` and `ar-EG`
  locale inputs, rendered dates and RTL navigation. Keep the paired default fixtures and original stories passing.
- Copy the documented configuration into a fresh consumer using `@petalo/dynamic-date-range` and verify both Issue
  expressions. Keep evidence from the installed and Docs paths, complete Tier 2, tick H18 and hand back for review.
  Default verification budget, zero pushes in the card session.
