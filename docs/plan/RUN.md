# Run cards (orchestrator)

How to select, dispatch and hand off a card. Any agent can take either session role. Read
[AGENTS.md](../../AGENTS.md) first. See [INTEGRATION.md](INTEGRATION.md) for review and merge and
[decisions.md](decisions.md) for the rationale.

## Roles

- **Card session** — owns the card's implementation and fixes, and hands back a commit from its own worktree.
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

1. Take unchecked cards from the [Backlog](README.md#status-updated-at-each-milestone) when their scheduling
   conditions are met and their dependencies are merged.
2. Overlap light investigation, test-case selection, and review preparation against available inputs. Implement
   independent cards in separate worktrees when their written files and behaviour contracts are disjoint. Sequence
   dependent work and edits to the same source, test or shared logic. Shared inventories can take disjoint additions
   or edits to separately owned entries when each card allows them. The reviewer preserves both sides in source
   and regenerates outputs from the combined source in the [merge candidate](INTEGRATION.md#4b-done--merge).
3. Keep the [Wave P limit](README.md#wave-p--accessibility-and-localization-parity-backlog-ratchet) of two cards
   at once. On each machine, stagger full main and Storybook suites, whole-tree matrices and other heavy reruns,
   including between author and reviewer. Use that time for light checks or preparation on other cards. Test
   scripts choose free ports. The [verification budget](../../AGENTS.md#verification-budget) sets which runs are due.
4. One new component per card. A card that would add several components is split before it starts (wave H showed
   that one stuck component holds the others back). Staged cards for one component (H1→H5) run in order.
5. A tooling card that makes later cards faster or fail sooner goes first (E10 before new components).

## Coordinating in Orca

Load the installed CLI's guides with `orca skills get orca-cli` and `orca skills get orchestration`. Use the
executable Orca supplies for the session. The guides cover placement, command flags and recovery for that version.

### Choose how to delegate

- **Supervised work.** Use `orca orchestration worker-start` when the coordinator should get results back, track
  dependencies or take the work through review. A Run groups Tasks. Each Task has a deliverable, such as a card
  implementation or an independent review. A Dispatch identifies one worker attempt, and its worktree holds the
  branch, artifacts and logs. If a Bot tracks the delivery in an Item, use the same Item for the batch and link
  its workers, including reviewers, with `worker-start --item` from the Bot's chat where supported. Keep the
  card links and next action on the Item. Use `--environment local` on starts and Run and Task calls intended
  for this machine, and follow the guide for paired hosts.
- **One-time handoff.** When the receiving chat takes ownership and no result is due back, use
  `orca orchestration send --type handoff` for its running agent, or `orca agent launch` in the existing worktree.
  For a new independent checkout, use `orca worktree create --agent` with the brief. Report the worktree and agent
  handle after the launch receipt confirms prompt delivery, or after Orca accepts mail to the existing agent.

### Find the workspace and schedule the Tasks

1. Before starting a worker, match the card or PR, branch and host in `orca worktree ps --json` and, for a
   supervised Run, `orca orchestration worker-list --run <run-id> --json`. Check `worker-show` or `worker-read`
   for an unclear Dispatch. Continue with a live worker on the same assignment by messaging its `dispatch:<id>`.
   For an authorized follow-up to a settled worker, use the same address and read the receipt for how Orca resumed
   it. If there is no reusable worker, start one in the existing worktree by its selector after checking liveness
   and ownership. Keep active and returned worktrees, their evidence and any user preview in place.
2. For a new card, verify the workspace starts from local `main` on `codex/<card-id>`. To select the exact branch
   name, `orca worktree create` accepts `--base-branch main --branch <branch>`. Pass the returned workspace
   selector to `worker-start --worktree`, or launch with `--agent` for a one-time handoff. Confirm the actual branch
   in the receipt, since Orca can suffix a name already in use. Give independent review its own checkout at the
   revision required by [INTEGRATION.md](INTEGRATION.md).
3. For dependent Tasks in a Run, use `task-create --deps` when the downstream work only needs the upstream
   deliverable to exist. Find eligible Tasks with `task-list --ready` and start them with `worker-start --task`.
   A successfully completed investigation or review can report failures and still unblock a dependent Task.
   When the next action requires a passing verdict, a merged prerequisite, or an owner decision, the coordinator
   checks that condition before dispatching it. An Item or Task status alone supplies no acceptance evidence.
   The [serial workflow](#serial-work) works in the same chat when a separate worker adds no value.

### Report and resume

- Send meaningful worker checkpoints with `orca orchestration task-update --note`. Include the current result,
  next action and who owns it. Work continues within the approved scope and budget. For a decision needed to
  proceed, use the dispatch preamble's `ask` or send an escalation with the blocker, evidence and required action.
  Preserve the branch and logs. An uncertain or silent worker calls for liveness inspection and the guide's
  recovery steps before anyone takes over.
- Send one `worker_done` per Dispatch with the branch, base and candidate SHA where applicable, changed scope,
  raw evidence and review findings or remaining work. A finished review may report a return. A worker that cannot
  deliver its assigned result reports failure. Use the [review checklist](INTEGRATION.md#1-verify-the-claims-before-believing-the-final-message)
  to establish whether the agreed delivery point was reached before closing its Item.
- After dispatching, yield for Orca mail. Questions, replies, escalations and `worker_done` can wake the responsible
  session. Progress notes are passive. Follow a wake's `check` instruction when Orca supplies one. For external
  CI, use the bounded monitoring in [publishing](INTEGRATION.md#6-milestone-and-publishing).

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

Use the assigned worktree selector in Orca. Choose one delivery point in each prompt. A supervised implementation
hands back the candidate for review. The coordinator continues to local integration when that is the agreed delivery.
For long-running Codex work, the same prompt can be used with `/goal`. Test scripts choose free ports.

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
