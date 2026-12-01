# H6c — Calendar week numbering acceptance

Calendar and its DatePicker, DateRangePicker and DateTimePicker popovers use
the pinned UI5 civil-date week rules. `calendarWeekNumbering` accepts
`Default`, `ISO_8601`, `MiddleEastern` and `WesternTraditional`. An explicit
scheme takes precedence over `firstDayOfWeek`. Under Default, the first-day
override only moves the first visible column. The week number still follows
the locale rule for the last day in each row. H6b's `week.defaultNumber`
receives the corrected result.

`scripts/generate-week-data.mjs` extracts first day and minimum days from the
77 installed UI5 CLDR locale files and adds the 001 fallback.
`registry/lib/fiori-week-data.ts` keeps the upstream Unicode license and is
shipped alongside `fiori-dates.ts` in all five date/time Registry items.
The corrections cover zh-CN and other locales whose week rules diverged from
the former Monday-first guess, pt-PT's Sunday-first four-day rule, and the
en-US split week for Default and WesternTraditional.

## Branch verification

- Fresh generation, typecheck and Registry build passed. The literal table
  checks 2,160 row values derived from UI5 UniversalDate across six locales,
  five boundary months, three first-column settings and four schemes. The
  generated table is also compared against every installed CLDR input.
- Twelve fixtures cover two boundary months and six locale/scheme settings.
  The four-theme and two-density matrix passed 96 pixel and accessible row
  header comparisons. Includes Arabic RTL and all three date-field popovers.
- All 784 original screenshots and accessible trees matched the H6b build
  exactly. No existing fixture ID had an observed pixel or tree change.
- The installed Calendar proof passed all 16 combinations of fiscal day and
  period examples with axe, keyboard and RTL. The Registry payload check
  confirmed both shared date libraries in all five affected items.
- Storybook passed all 4,790 checks with zero failures, flakes or skips. The
  one full main run passed 2,207 checks and hit the existing 300-second
  timeout in the global LTR tree scan under concurrent full-suite load.
  Both global tree directions passed on one worker with unchanged limits
  and zero retries or baseline edits.
- Final smoke passed 13 main and 35 Storybook checks and the docs route.
- CI pushes were zero. Logs are in `.worktrees/H6c/.integration/H6c/`.

## Independent integration verification

The reviewer staged `361eef2` on local main `d367b02` in
`.worktrees/review-H6c`. Fresh generation, typecheck, Registry and docs
builds passed. All 784 original pixel and accessible tree comparisons
matched exactly. The independent main run passed 202 checks, including
the 96 new UI5 pairs and all three popover forwarding proofs. Storybook
passed 373 scoped checks. Smoke passed 13 main and 35 Storybook checks and
the docs route. All review runs had zero failures, flakes or skips.
