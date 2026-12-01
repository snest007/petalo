# H6b — Calendar activation and week policy acceptance

`CalendarSelectionDetail` gives the actual activated date, picker and input
source. Calendar emits it for pointer and keyboard selections, Shift+Space
week toggles and month or year selections. The existing date array remains
the first callback argument. The three date fields forward the detail after
their own selection handling.

`getWeekNumber(week)` replaces the number displayed in a Calendar row and
used for its accessible name. The protected WeekNumber replacement receives
the resolved number and default content. The default calculation remains
available as `week.defaultNumber`; H6c owns the corrections to that calculation.

The fiscal examples use the public hooks to render and name 4-4-5 week rows
and select an entire period from the activated day. The production example,
which imports only the installed Calendar item, tests date activation before
the current range and keyed fiscal period selection.

## Branch verification

- Generation, typecheck, Registry build and the accessibility audit passed.
- Ten focused selection and week-policy checks passed. The fiscal spike
  passed 23 checks. The installed Registry example passed 16 combinations
  across four themes and both directions, with axe and five ownership warnings.
- Exact comparison against `845c8ee` passed all 784 screenshots and
  accessibility trees. Under parallel load, preliminary screenshots differed at
  fractional phone day-cell edges by 13–21 pixels while the trees matched.
  The proof now reuses one page and requests complete compositor frames.
  It retains the exact pixel and tree comparisons.
- The shared-path fallback selected one full run per suite. Main passed
  2,182 and Storybook passed 4,787, with zero failures, flakes or skips. Smoke
  passed 13 main and 35 Storybook checks and the docs route.
- CI pushes were zero. Logs are in `.worktrees/H6b/.integration/H6b/`.

## Independent integration verification

The reviewer staged `c00563c` over `845c8ee` in `.worktrees/review-H6b`.
Fresh generation, typecheck, registry and docs builds passed. All 784 original
screenshots and accessibility trees matched precisely. The review passed 292
main tests, 301 scoped Storybook checks and 48 smoke checks. All runs had zero
failures, flakes or skips.

The separate pinned `845c8ee` milestone passed 2,175 main and 4,784 Storybook
checks. Its report is in the detached worktree
`.worktrees/milestone-845c8ee/.integration/milestone-2026-12-01/`.
