# Run cards (orchestrator)

How to select, dispatch and hand off a card. Any agent can take either session role. Read
[AGENTS.md](../../AGENTS.md) first. See [INTEGRATION.md](INTEGRATION.md) for review and merge and
[decisions.md](decisions.md) for the rationale.

## Roles

- **Card session** — implements one card and hands back a committed branch from its own worktree.
- **Orchestrator / reviewer** — picks cards, writes prompts and follow-up cards, reviews isolated merge candidates
  and advances local `main`. Component implementation belongs to the card session.
- **Owner** — sets priorities and the delivery point, decides anything marked "owner's decision", and authorizes
  pushes.

## Serial work

- Use the active project chat to advance work and report progress. The same chat can carry out both roles for a
  serial card. When the delivery point includes local integration, switch to the reviewer role after the implementation
  return and use a separate worktree. Arrange an independent reviewer when the card requires one. See
  [INTEGRATION.md](INTEGRATION.md).
- At a meaningful checkpoint, briefly report the card status, next action and its owner, and any downstream
  dependency or owner decision. Distinguish a passing stage, card acceptance, and integration into local `main`.
  Continue with the next authorized step within the same card and verification budget after the update.
- End the run when it reaches the agreed delivery point, the card's return conditions require it, or further
  authorized progress depends on resolving a blocker or an owner decision.

## Picking cards

1. Take unchecked cards from `docs/plan/README.md` whose dependencies are merged (the Status table names the next ones).
2. Run cards in parallel only if they don't edit the same existing component file (each card says which ones it
   edits). Shared inventories (`tests/a11y-tree-baseline.ts`, audit generators, `docs/src/fixtures/index.ts`, README)
   are fine in parallel: each card adds its own lines and regenerates; the merge keeps both sides.
3. One new component per card. A card that would add several components is split before it starts (wave H showed
   that one stuck component holds the others back). Staged cards for one component (H1→H5) run in order.
4. A tooling card that makes later cards faster or fail sooner goes first (E10 before new components).

## Prompts

The card file carries the scope and any review findings, so prompts stay short.

**New card**
```text
Read AGENTS.md, then do card <ID> (docs/plan/tasks/<file>.md). Worktree .worktrees/<ID>, branch codex/<ID> from local main. Continue until <ready for review or merged into local main>.
```

**Follow-up card** (same branch, after the reviewer committed the card with its "Review findings" to main)
```text
Read AGENTS.md, then continue on codex/<ID> in .worktrees/<ID> with card <IDb>. Merge local main first and start with the card's Review findings. Continue until <ready for review or merged into local main>.
```

Choose one delivery point in each prompt. For long-running Codex work, the same prompt can be used with `/goal`.
Test scripts choose free ports.

## Card session flow (summary of AGENTS.md)

1. Open the new worktree from local `main` or reuse the worktree named by the follow-up card. Set it up using
   [Environment](../../AGENTS.md#environment).
2. Run [Tier 1](../../AGENTS.md#verification-budget) while working. Register new components before final verification
   so the preflight can catch missing inventory entries.
3. Before Tier 2, merge local `main` into the card branch, resolve conflicts in source, and rebuild generated files
   with `pnpm generate && pnpm registry:build`.
4. Follow the card's acceptance and the [definition of done](../../AGENTS.md#definition-of-done-every-card),
   including the installed-consumer check for new items. Tick the card in the completion commit and hand back
   the branch and verification summary.
5. At a limit, commit the work in progress and write `docs/plan/returns/<ID>.md` with failing test names, what each
   round changed and why, remaining hypotheses and the next thing to try. Propose a small `<ID>b` scoped to the
   remaining items. Stop this run and leave the follow-up for a separate run.
6. Close every server and browser you started.

## After a card returns

When local integration is the agreed delivery point, the orchestrator takes the return through the review process.
If review calls for a follow-up, put the findings in its card and report the next action once the follow-up card and
its findings are on local `main`. See [INTEGRATION.md](INTEGRATION.md).

## Milestones and pushing

Follow the reviewer's [milestone and publishing checklist](INTEGRATION.md#6-milestone-and-publishing).
