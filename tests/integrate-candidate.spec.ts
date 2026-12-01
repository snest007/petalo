import { expect, test } from "@playwright/test"
import { execFileSync, spawnSync } from "node:child_process"
import { mkdirSync, unlinkSync, writeFileSync } from "node:fs"
import { devNull } from "node:os"
import { dirname, join, resolve } from "node:path"

const script = resolve("scripts/integrate.mjs")
const env = { ...process.env, GIT_CONFIG_GLOBAL: devNull, GIT_CONFIG_NOSYSTEM: "1" }
const git = (cwd: string, ...args: string[]) => execFileSync("git", args, { cwd, env, encoding: "utf8" }).trim()
const integrate = (cwd: string, ...args: string[]) => spawnSync(process.execPath, [script, ...args], { cwd, env, encoding: "utf8" })
const source = "codex/E14"
const reference = "docs/src/fixtures/analytical-table.wcr.tsx"

function write(cwd: string, file: string, content: string) {
  const path = join(cwd, file)
  mkdirSync(dirname(path), { recursive: true })
  writeFileSync(path, content)
}

function prepare(directory: string) {
  const main = join(directory, "main")
  const review = join(directory, "review")
  mkdirSync(main, { recursive: true })
  git(main, "init", "-q", "-b", "main")
  git(main, "config", "user.name", "Petalo Test")
  git(main, "config", "user.email", "test@example.invalid")
  write(main, ".gitignore", ".integration/\n")
  write(main, "docs/plan/tasks/E14-test.md", `# E14\nReview the reference in \`${reference}\`.\n`)
  git(main, "add", ".")
  git(main, "commit", "-qm", "Set up card")
  git(main, "switch", "-qc", source)
  write(main, reference, "source version\n")
  write(main, "docs/src/fixtures/analytical-table.cases.tsx", "shared inputs\n")
  write(main, "docs/stories/data/analytical-table.stories.tsx", "source story\n")
  git(main, "add", ".")
  git(main, "commit", "-qm", "Add reference and story")
  git(main, "switch", "-q", "main")
  git(main, "worktree", "add", "-q", "-b", "review-card", review, "main")
  return { main, review, tip: git(main, "rev-parse", source) }
}

test("merge prepares only the named card in its reviewer worktree", ({}, info) => {
  const { main, review, tip } = prepare(info.outputPath("repository with spaces"))
  const before = git(main, "rev-parse", "main")
  expect(integrate(main, "merge", source).stderr).toContain("separate worktree")
  expect(integrate(review, "merge").stderr).toContain("one explicit local branch")
  expect(integrate(review, "merge", source, "other").stderr).toContain("one explicit local branch")
  expect(integrate(review, "merge", "missing-branch").stderr).toContain("Unknown local branch")
  write(review, "draft", "in progress")
  expect(integrate(review, "merge", source).stderr).toContain("clean reviewer worktree")
  unlinkSync(join(review, "draft"))

  const candidate = integrate(review, "merge", source)
  expect(candidate.status, candidate.stderr).toBe(0)
  expect(candidate.stdout).toContain("all files within the card's scope")
  expect(git(review, "rev-parse", "MERGE_HEAD")).toBe(tip)
  expect(git(review, "rev-parse", "HEAD")).toBe(before)
  expect(git(main, "rev-parse", "HEAD")).toBe(before)
  expect(git(main, "status", "--porcelain")).toBe("")
  expect(integrate(review, "merge", source).stderr).toContain("pending merge")

  git(review, "commit", "-qm", "Verify candidate")
  git(main, "merge", "--ff-only", "review-card")
  expect(git(main, "rev-parse", "HEAD^2")).toBe(tip)
})

test("stale candidates and unreviewed scope stop before merging, and conflicts stay with the reviewer", ({}, info) => {
  const { main, review } = prepare(info.outputPath("repository"))
  git(main, "switch", "-q", source)
  write(main, "unlisted.txt", "outside the card\n")
  git(main, "add", ".")
  git(main, "commit", "-qm", "Add a shared change")
  git(main, "switch", "-q", "main")
  write(main, reference, "concurrent version\n")
  git(main, "add", ".")
  git(main, "commit", "-qm", "Advance main")
  const before = git(main, "rev-parse", "HEAD")

  expect(integrate(review, "merge", source).stderr).toContain("current local main")
  git(review, "merge", "--ff-only", "main")
  expect(integrate(review, "merge", source).status).toBe(3)
  expect(git(review, "status", "--porcelain")).toBe("")
  expect(integrate(review, "merge", source, "--accept-scope").status).toBe(2)
  expect(git(review, "diff", "--name-only", "--diff-filter=U")).toBe(reference)
  expect(git(review, "rev-parse", "MERGE_HEAD")).toBe(git(main, "rev-parse", source))
  expect(git(main, "rev-parse", "HEAD")).toBe(before)
  expect(git(main, "status", "--porcelain")).toBe("")
})
