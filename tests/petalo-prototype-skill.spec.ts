import { test, expect } from "@playwright/test"
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs"
import { spawnSync } from "node:child_process"
import { tmpdir } from "node:os"
import { join, resolve } from "node:path"

const root = resolve(import.meta.dirname, "..")
const skillDir = join(root, "skills/petalo-prototype")
const checker = join(skillDir, "scripts/check-prototype.mjs")

test("petalo-prototype skill bundle has valid frontmatter, size budget and existing references", async () => {
  const skillPath = join(skillDir, "SKILL.md")
  const content = readFileSync(skillPath, "utf8")
  expect(Buffer.byteLength(content, "utf8")).toBeLessThan(8000)
  expect(content).toMatch(/^---\nname: petalo-prototype\ndescription: /m)
  for (const rel of [
    "references/bootstrap-vite.md",
    "references/fiori-guideline-guardrails.md",
    "references/ia-brief-template.md",
    "references/prototype-states-and-bar.md",
    "references/ux-audit-checklist.md",
    "scripts/check-prototype.mjs",
  ]) {
    expect(content).toContain(rel)
    expect(existsSync(join(skillDir, rel)), `missing ${rel}`).toBe(true)
  }
})

test("check-prototype.mjs flags RED visual drift, API hallucinations and Fiori guideline violations, and passes GREEN clean code", async () => {
  const temp = mkdtempSync(join(tmpdir(), "petalo-proto-check-"))
  try {
    // RED fixture 1: typical AI drift & UI5/vanilla-shadcn API hallucinations
    const badFile = join(temp, "bad-screen.tsx")
    writeFileSync(
      badFile,
      [
        'import { Icon } from "@/components/ui/icon"',
        'import { Button } from "@/components/ui/button"',
        "export function BadScreen() {",
        '  const { toast } = useToast()',
        "  return (",
        '    <div className="bg-gray-50 text-slate-500 text-(--sapFontSize) leading-normal pl-4" style={{ color: "#123456" }}>',
        '      <Icon name="accept" />',
        '      <Button design="Emphasized" className="focus:ring-2">Item 1</Button>',
        '      <Button variant="outline">Cancel</Button>',
        '      <Button variant="emphasized">Approve</Button>',
        '      <Button variant="emphasized">Submit</Button>',
        '      <Input valueState="Error" />',
        '      <ObjectStatus state="indication01" text={(12.5).toFixed(2)} />',
        '      <DropdownMenu />',
        "    </div>",
        "  )",
        "}",
      ].join("\n")
    )

    // RED fixture 2: SAP Fiori Guideline structural violations (invented cards, Grid Table ObjectIdentifier, missing transparent, header Tag, spliced Tabs)
    const badFioriList = join(temp, "bad-fiori-list.tsx")
    writeFileSync(
      badFioriList,
      [
        "export function BadList() {",
        "  return (",
        "    <DynamicPage>",
        '      <div className="bg-(--sapTile_Background) p-3">KPI</div>',
        "      <Tabs><TabsList /></Tabs>",
        "      <AnalyticalTable rowHeight={52} columns={[{ cell: () => <ObjectIdentifier title=\"A\" /> }]} />",
        "    </DynamicPage>",
        "  )",
        "}",
      ].join("\n")
    )
    const badFioriObject = join(temp, "bad-fiori-object.tsx")
    writeFileSync(
      badFioriObject,
      [
        "export function BadObject() {",
        "  return (",
        "    <ObjectPage>",
        '      <ObjectPageHeaderFacet title="Scope"><Tag>Standard</Tag></ObjectPageHeaderFacet>',
        '      <ObjectPageSubSection titleText="Items"><Toolbar><Title>Items</Title></Toolbar><Table /></ObjectPageSubSection>',
        "      <SideNavigation><SideNavigationItem text=\"Main\" /></SideNavigation>",
        "      <PrototypeReviewBar state={s} onChange={setS} />",
        "    </ObjectPage>",
        "  )",
        "}",
      ].join("\n")
    )
    writeFileSync(join(temp, "index.css"), '@import "tailwindcss";\n@import "./styles/fiori/fiori.css";\n')

    const red = spawnSync(process.execPath, [checker, badFile, badFioriList, badFioriObject], { encoding: "utf8" })
    expect(red.status).toBe(1)
    for (const rule of [
      "hardcoded-tailwind-color",
      "hardcoded-hex-color",
      "tailwind-v4-length-var",
      "tailwind-leading-normal",
      "mouse-focus-ring",
      "hallucinated-icon-name",
      "hallucinated-ui5-button-design",
      "hallucinated-shadcn-button-variant",
      "hallucinated-value-state",
      "hallucinated-use-toast",
      "hallucinated-dropdown-menu",
      "hallucinated-indication-zero",
      "placeholder-copy",
      "multiple-emphasized-buttons",
      "to-fixed-display",
      "physical-rtl-direction",
      "wild-tile-card",
      "grid-table-object-identifier",
      "grid-table-inflated-row-height",
      "object-page-table-missing-transparent",
      "object-page-header-tag",
      "tabs-spliced-in-list-report",
      "toolbar-title-missing-spacer",
      "unnecessary-side-navigation",
      "missing-html-theme-sync",
      "missing-fiori-font-import",
    ]) {
      expect(red.stdout, `expected rule ${rule}`).toContain(`(${rule})`)
    }

    // GREEN fixture: the real PrototypeReviewBar recipe extracted from references/prototype-states-and-bar.md
    writeFileSync(join(temp, "index.css"), '@import "tailwindcss";\n@import "./styles/fiori/fiori.css";\n@import "./styles/fiori/fiori-font.css";\n')
    const refMd = readFileSync(join(skillDir, "references/prototype-states-and-bar.md"), "utf8")
    const tsxBlocks = [...refMd.matchAll(/```tsx\n([\s\S]*?)```/g)].map((m) => m[1])
    expect(tsxBlocks.length).toBeGreaterThanOrEqual(1)
    const goodFile = join(temp, "review-bar.tsx")
    writeFileSync(goodFile, tsxBlocks[0])
    const green = spawnSync(process.execPath, [checker, "--strict", goodFile], { encoding: "utf8" })
    expect(green.status, green.stdout + green.stderr).toBe(0)
    expect(green.stdout).toContain("0 error(s), 0 warning(s)")
  } finally {
    rmSync(temp, { recursive: true, force: true })
  }
})
