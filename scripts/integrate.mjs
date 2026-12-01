#!/usr/bin/env node
// Integration of finished task-card branches (codex/<card-id>…) into main.
// Used by an agent following docs/plan/INTEGRATION.md. Every command prints a short summary and
// writes details to .integration/; `verify` also writes REPORT.md (paste that back).
//
//   node scripts/integrate.mjs prepare <card-id…>     create .worktrees/<id> on branch codex/<id> from main, install, generate;
//                                                     prints the worktree path
//   node scripts/integrate.mjs status                 list codex/* branches, worktrees, merge state
//   node scripts/integrate.mjs scope [branch…]        files each branch changes vs. what its card allows
//   node scripts/integrate.mjs merge <branch>         stage one named branch for verification in a reviewer worktree
//   node scripts/integrate.mjs verify [--runs=1|2] [--workers=<positive integer>]
//                                                     install, milestone (both suites, default one run), smoke install, recorded usage output build
//   node scripts/integrate.mjs cleanup [branch…]      remove merged branches and their (clean) worktrees
//
// With no arguments, scope lists pending local codex/* branches and cleanup selects merged ones.
// Test runners select their own ports at invocation.
import { spawnSync } from "node:child_process"
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs"
import { join } from "node:path"
import { ownedComponent } from "./changed-scope.mjs"
import { checkExplicitPorts } from "./free-port.mjs"

// Not under test-results/: Playwright empties that folder at the start of every run.
const OUT = ".integration"
mkdirSync(OUT, { recursive: true })

function sh(cmd, { allowFail = false, quiet = true, env = {}, log } = {}) {
  const [program, ...args] = Array.isArray(cmd) ? cmd : [cmd]
  const r = spawnSync(program, args, { shell: !Array.isArray(cmd), encoding: "utf8", maxBuffer: 1 << 28, env: { ...process.env, ...env } })
  const out = (r.stdout ?? "") + (r.stderr ?? "")
  if (log) writeFileSync(join(OUT, log), out)
  if (!quiet) process.stdout.write(out)
  if (r.status !== 0 && !allowFail) {
    console.error(`\n✖ ${[program, ...args].join(" ")}\n${out.split("\n").slice(-40).join("\n")}`)
    process.exit(1)
  }
  return { ok: r.status === 0, out: out.trim() }
}
const git = (args, opts) => sh(Array.isArray(args) ? ["git", ...args] : `git ${args}`, opts).out

function requireCleanMain() {
  if (git("rev-parse --abbrev-ref HEAD") !== "main") fail("Check out main in this checkout first (git switch main).")
  if (git("status --porcelain")) fail("main has uncommitted changes. Commit or remove them first; don't integrate on a dirty tree.")
}
function fail(msg) {
  console.error(`✖ ${msg}`)
  process.exit(1)
}

function codexBranches() {
  return git("for-each-ref --format='%(refname:short)' refs/heads/codex/").split("\n").filter(Boolean)
}
// "Merged" = main contains a merge commit whose second parent is the branch tip (we always merge --no-ff).
// A freshly prepared branch with no commits of its own is therefore never "merged", even after main moves on.
const isMerged = (b) => {
  const tip = git(`rev-parse ${b}`)
  return git("log main --merges --format=%P").split("\n").some((line) => line.split(" ").slice(1).includes(tip))
}
function worktrees() {
  const map = new Map()
  let path
  for (const line of git("worktree list --porcelain").split("\n")) {
    if (line.startsWith("worktree ")) path = line.slice(9)
    if (line.startsWith("branch refs/heads/")) map.set(line.slice(18), path)
  }
  return map
}

function cardFor(branch) {
  const id = branch.match(/^codex\/([A-Z]\d+(?:[a-z]\d*)?)/)?.[1]
  if (!id) return null
  // Open cards live in docs/plan/tasks/, finished ones in docs/plan/tasks/done/ (scripts/plan-check.mjs).
  for (const dir of ["docs/plan/tasks", "docs/plan/tasks/done"]) {
    const file = existsSync(dir) && readdirSync(dir).find((f) => f.startsWith(`${id}-`) && f.endsWith(".md"))
    if (file) return { id, path: `${dir}/${file}`, text: readFileSync(`${dir}/${file}`, "utf8") }
  }
  return { id, path: null, text: "" }
}

// Review also covers blocks, specs and reference sources outside the changed-component test selector.
const REVIEW_OWNED = [
  /^registry\/blocks\/([^/]+)\.tsx$/, /^registry\/block-items\/([^/]+)\.json$/,
  /^docs\/src\/fixtures(?:-sapui5)?\/([^/.]+)(?:\.ui5)?\.tsx?$/,
  /^tests\/((?!visual|a11y)[^/]+)\.spec\.ts$/, /^sapui5\/(?:webapp\/)?fixtures\/([^/]+)\.js$/, /^sapui5\/webapp\/([^/]+)\.js$/,
]
const ALWAYS_OK = new Set(["docs/plan/README.md"])

function scopeOf(branch, tip = branch) {
  const card = cardFor(branch)
  const files = git(["diff", "--name-only", `main...${tip}`, "--"]).split("\n").filter(Boolean)
  const messages = git(["log", "--format=%B", `main..${tip}`, "--"])
  const rows = files.map((file) => {
    if (ALWAYS_OK.has(file)) return { file, verdict: "ok", why: "backlog checkbox" }
    if (card?.text.includes(file)) return { file, verdict: "ok", why: "listed in card" }
    const owner = ownedComponent(file) ?? REVIEW_OWNED.map((re) => file.match(re)?.[1]).find(Boolean)
    // The card must name the component as a file/path ("registry/ui/<owner>.tsx", "<owner>.css",
    // "tests/<owner>.spec.ts", "`<owner>`"), not just use the word in prose ("…opens a button").
    const named = owner && new RegExp(`(^|[\\s\`/(])${owner.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(\\.(?:(?:(?:spec|ui5|wcr|cases|stories)\\.)?tsx?|css|json|js)|\`|/)`, "m").test(card?.text ?? "")
    if (named) return { file, verdict: "ok", why: `owned by ${owner}` }
    const base = file.split("/").pop()
    if (messages.includes(file) || messages.includes(base)) return { file, verdict: "called-out", why: "named in a commit message" }
    return { file, verdict: "UNLISTED", why: owner ? `component "${owner}" not in card` : "shared file not in card" }
  })
  return { branch, card, files, rows, commits: git(["log", "--oneline", `main..${tip}`, "--"]).split("\n").filter(Boolean) }
}

function printScope(s) {
  const bad = s.rows.filter((r) => r.verdict === "UNLISTED")
  const called = s.rows.filter((r) => r.verdict === "called-out")
  console.log(`\n${s.branch}  card: ${s.card?.path ?? "NOT FOUND"}  commits: ${s.commits.length}  files: ${s.files.length}`)
  for (const r of [...bad, ...called]) console.log(`  ${r.verdict.padEnd(10)} ${r.file}  (${r.why})`)
  if (!bad.length && !called.length) console.log("  all files within the card's scope")
  return { bad: bad.length, called: called.length }
}

function pending(args) {
  const named = args.filter((a) => !a.startsWith("--"))
  return named.length ? named : codexBranches().filter((b) => !isMerged(b))
}

const [cmd = "status", ...args] = process.argv.slice(2)

if (cmd === "prepare") {
  requireCleanMain()
  const ids = args.filter((a) => !a.startsWith("--"))
  if (!ids.length) fail("prepare needs card ids, e.g. prepare F3 A1")
  const taken = new Set([...worktrees().values()])
  ids.forEach((id) => {
    const card = readdirSync("docs/plan/tasks").find((f) => f.startsWith(`${id}-`))
    if (!card) fail(`No card docs/plan/tasks/${id}-*.md`)
    const branch = `codex/${id}`
    const path = join(process.cwd(), ".worktrees", id)
    if (codexBranches().includes(branch) || taken.has(path)) fail(`${branch} or ${path} already exists — finish or clean it up first`)
    sh(`git worktree add -b ${branch} "${path}" main`)
    sh(`cd "${path}" && pnpm install --frozen-lockfile --prefer-offline && pnpm generate`, { log: `prepare-${id}.log` })
    console.log(JSON.stringify({ card: `docs/plan/tasks/${card}`, branch, path }))
  })
} else if (cmd === "status") {
  const wt = worktrees()
  console.log(`main ${git("rev-parse --short main")}  checkout: ${git("rev-parse --abbrev-ref HEAD")}  dirty: ${git("status --porcelain") ? "YES" : "no"}`)
  for (const b of codexBranches()) {
    const path = wt.get(b)
    const dirty = path && existsSync(path) ? (git(`-C "${path}" status --porcelain`) ? "dirty" : "clean") : "-"
    console.log(`  ${b.padEnd(40)} ${isMerged(b) ? "merged  " : "PENDING "} worktree: ${path ?? "-"} (${dirty})`)
  }
  const others = git("for-each-ref --format='%(refname:short)' refs/heads/").split("\n").filter((b) => b && b !== "main" && !b.startsWith("codex/"))
  if (others.length) console.log(`  other branches (not handled by this script): ${others.join(", ")}`)
} else if (cmd === "scope") {
  let bad = 0
  for (const b of pending(args)) bad += printScope(scopeOf(b)).bad
  process.exit(bad ? 3 : 0)
} else if (cmd === "merge") {
  const branches = args.filter((arg) => arg !== "--accept-scope")
  if (branches.length !== 1 || branches[0].startsWith("-")) fail("merge requires one explicit local branch: merge <branch> [--accept-scope].")
  const branch = branches[0]
  const checkout = git("rev-parse --abbrev-ref HEAD")
  const [gitDir, commonDir] = git("rev-parse --path-format=absolute --git-dir --git-common-dir").split("\n")
  if (gitDir === commonDir || ["HEAD", "main", branch].includes(checkout)) {
    fail("Run merge from a separate worktree on a reviewer branch based on local main.")
  }
  if (sh(["git", "rev-parse", "--verify", "--quiet", "MERGE_HEAD"], { allowFail: true }).ok) {
    fail("This worktree already has a pending merge. Finish its verification or abort the merge first.")
  }
  if (git("status --porcelain") || git("rev-parse HEAD") !== git("rev-parse refs/heads/main")) {
    fail("Prepare a clean reviewer worktree at the current local main commit.")
  }
  const source = sh(["git", "show-ref", "--verify", "--hash", `refs/heads/${branch}`], { allowFail: true })
  if (!source.ok) fail(`Unknown local branch: ${branch}`)
  const { bad } = printScope(scopeOf(branch, source.out))
  if (bad && !args.includes("--accept-scope")) {
    console.error(`✖ ${bad} file(s) outside card scope. Review them and explain each justified exception before using --accept-scope.`)
    process.exit(3)
  }
  const result = sh(["git", "merge", "--no-ff", "--no-commit", source.out], { quiet: false, allowFail: true })
  if (!result.ok) process.exit(2)
  if (sh(["git", "rev-parse", "--verify", "--quiet", "MERGE_HEAD"], { allowFail: true }).ok) {
    console.log(`Verify the candidate for ${branch} at ${source.out} in this worktree, then follow INTEGRATION.md §4b to commit and fast-forward main.`)
  }
} else if (cmd === "verify") {
  const workerArgs = args.filter((a) => a === "--workers" || a.startsWith("--workers="))
  const workers = workerArgs[0]?.slice("--workers=".length)
  if (workerArgs.length > 1 || (workerArgs.length && (!/^[1-9]\d*$/.test(workers) || !Number.isSafeInteger(Number(workers))))) {
    fail("verify --workers must be a positive integer, e.g. --workers=1.")
  }
  requireCleanMain()
  const runs = args.find((a) => a.startsWith("--runs="))?.slice(7) ?? "1"
  if (!["1", "2"].includes(runs) || args.filter((a) => a.startsWith("--runs=")).length > 1
    || args.some((a) => !a.startsWith("--runs=") && !a.startsWith("--workers="))) {
    fail("verify accepts --runs=1|2 (default 1) and --workers=<positive integer>.")
  }
  if (!await checkExplicitPorts(process.env, ["PORT", "SAPUI5_PORT", "STORYBOOK_PORT"])) process.exit(1)
  const install = sh("pnpm install --frozen-lockfile", { allowFail: true, log: "install.log" })
  // The milestone entry point owns fresh builds, both full suites, compact summaries and timings.
  const milestone = install.ok ? sh(`pnpm test:milestone --runs=${runs}${workers ? ` --workers=${workers}` : ""}`, {
    allowFail: true, log: "milestone.log",
  }) : { ok: false, out: "skipped (install failed)" }
  let smoke = { ok: false, out: "skipped (earlier step failed)" }
  let usageBuild = { ok: false, out: "skipped (earlier step failed)" }
  if (milestone.ok) smoke = sh("node scripts/smoke-install.mjs", { allowFail: true, log: "smoke.log" })
  if (smoke.ok) usageBuild = sh("node scripts/eval-skill-build.mjs", { allowFail: true, log: "eval-build.log" })
  // Preserve installed-consumer and recorded-page evidence at integration milestones.
  const ok = install.ok && milestone.ok && smoke.ok && usageBuild.ok
  const date = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Shanghai", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date())
  const upstream = sh(["git", "rev-parse", "--verify", "--quiet", "main@{upstream}"], { allowFail: true })
  const range = upstream.ok ? [`${upstream.out}..main`] : ["-1", "main"]
  const merges = git(["log", "--first-parent", "--merges", "--format=- %h %s", ...range, "--"])
  const report = [
    `# Integration report — ${date}`, "",
    `main: ${git("rev-parse --short main")} — ${git("log -1 --format=%s main")}`,
    `Result: **${ok ? "PASS" : "FAIL"}**`, "",
    upstream.ok ? `## Local merges ahead of upstream ${upstream.out.slice(0, 12)}` : "## Latest merge on local main",
    "", merges || "(none)",
    "", "## Verification", "",
    `- install: ${install.ok ? "PASS" : "FAIL"} | Log: .integration/install.log`,
    milestone.out,
    `- Milestone details and ten slowest specs per suite: [REPORT.md](milestone-${date}/REPORT.md)`,
    `- installed consumer: ${smoke.ok ? "PASS" : "FAIL"} | Log: .integration/smoke.log`,
    `- recorded usage outputs: ${usageBuild.ok ? "PASS" : "FAIL"} | Log: .integration/eval-build.log`,
    "", "## Notes from the integrating agent", "",
    "(fill in: conflicts resolved, fixes made with file list and reason, anything needing the owner's decision)", "",
  ].join("\n")
  writeFileSync(join(OUT, "REPORT.md"), report)
  console.log(report)
  process.exit(ok ? 0 : 1)
} else if (cmd === "cleanup") {
  requireCleanMain()
  const named = args.filter((a) => !a.startsWith("--"))
  const branches = named.length ? named : codexBranches().filter(isMerged)
  const wt = worktrees()
  for (const b of branches) {
    if (!isMerged(b)) {
      console.log(`- skip ${b}: not merged into main`)
      continue
    }
    const path = wt.get(b)
    if (path && path !== process.cwd()) {
      if (existsSync(path) && git(`-C "${path}" status --porcelain`)) {
        console.log(`- skip ${b}: worktree ${path} has uncommitted changes (report them, don't delete)`)
        continue
      }
      sh(`git worktree remove "${path}"`)
    }
    sh(`git branch -d ${b}`)
    console.log(`✔ removed ${b}${path ? ` and worktree ${path}` : ""}`)
  }
  sh("git worktree prune")
  // Remove records left by older versions of the direct-to-main merge command.
  for (const f of ["merged.txt", "main-before.txt"]) if (existsSync(join(OUT, f))) rmSync(join(OUT, f))
} else {
  fail(`Unknown command "${cmd}". See the header of scripts/integrate.mjs.`)
}
