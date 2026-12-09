import * as React from "react"
import * as icons from "@/lib/fiori-icons"
import type { FioriIconData } from "@/lib/fiori-icons"
import { Button } from "@/components/ui/button"
import { Icon } from "@/components/ui/icon"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectGroup, SelectItem, SelectLabel, SelectTrigger, SelectValue } from "@/components/ui/select"
import { NavigationLayout, type NavigationLayoutMode } from "@/components/ui/navigation-layout"
import { ShellBar, ShellBarBranding, ShellBarSpacer } from "@/components/ui/shell-bar"
import { SideNavigation, SideNavigationGroup, SideNavigationItem } from "@/components/ui/side-navigation"
import type { ComponentDocs } from "../demos/types"
import { readPageOptions } from "../fixture-types"
import { fixtureSets } from "../fixtures"
import { sapui5FixtureSets } from "../fixtures-sapui5"
import iconNames from "../icon-names.json"
import { blocks, categories, demos, pageByName, pages, registryItems, type ComponentDocPage, type Usage } from "./catalog"
import { useDocsRoute, THEMES } from "./state"
import { I18nPage } from "./I18nPage"
import { Section } from "./Section"
import "./docs-chrome.css"

const opts = readPageOptions()
const iconByName = new Map<string, FioriIconData>(
  (iconNames as [string, string][]).map(([name, id]) => [name, (icons as Record<string, FioriIconData>)[id]])
)

const wideScreen = () => window.matchMedia("(min-width: 600px)")
const subscribeWidth = (update: () => void) => {
  const media = wideScreen()
  media.addEventListener("change", update)
  return () => media.removeEventListener("change", update)
}

function DocsShell({ mode, onModeChange }: { mode: NavigationLayoutMode; onModeChange: (mode: NavigationLayoutMode) => void }) {
  // NavigationLayout.js calcSideCollapsed / _handleItemClick (UI5 2.28) use the 600px screen
  // boundary; the existing layout handles closing the navigation after a phone item is selected.
  const wide = React.useSyncExternalStore(subscribeWidth, () => wideScreen().matches, () => true)
  const expanded = mode === "expanded" || (mode === "auto" && wide)
  const set = (k: string, v: string) => {
    const q = new URLSearchParams(location.search)
    q.set(k, v)
    location.search = q.toString()
  }
  return (
    // NavigationLayout supplies the banner. A section scopes ShellBar's own header so the
    // composed shell exposes a single banner landmark, including on the all-demos route.
    <section>
      <ShellBar
        texts={{ label: "Component library header", additionalInfo: "Display settings" }}
        startButton={<Button id="docs-menu" variant="transparent" size="icon" aria-label="Toggle component navigation" aria-controls="docs-navigation" aria-expanded={expanded} onClick={() => onModeChange(expanded ? "collapsed" : "expanded")}><Icon icon={icons.menu2} /></Button>}
        branding={<ShellBarBranding href="#/button">petalo</ShellBarBranding>}
        content={<>
          <ShellBarSpacer />
          <Button key="storybook" asChild><a href={import.meta.env.PROD ? "./storybook/" : "http://localhost:6006/"}>Storybook</a></Button>
          <div key="theme" className="flex items-center gap-2">
            <Label htmlFor="docs-theme" className="sr-only lg:not-sr-only">Theme</Label>
            <Select value={opts.theme} onValueChange={(v) => set("theme", v)}>
              <SelectTrigger id="docs-theme" wrapperClassName="w-36 sm:w-52"><SelectValue /></SelectTrigger>
              <SelectContent>{THEMES.map(([v, l]) => <SelectItem key={v} value={v}>{l}</SelectItem>)}</SelectContent>
            </Select>
          </div>
          <Button key="density" id="docs-density" aria-pressed={opts.density === "compact"} onClick={() => set("density", opts.density === "compact" ? "cozy" : "compact")}>Compact</Button>
        </>}
      />
    </section>
  )
}

function IconsPage() {
  const [query, setQuery] = React.useState("")
  const matches = (iconNames as [string, string][]).filter(([n]) => n.includes(query.trim())).slice(0, 120)
  return (
    <div className="grid gap-6">
      <Install name="icons" />
      <p>The Icon component and tree-shakeable SAP Horizon icon data install together.</p>
      <PropsTable props={[{ name: "Icon.icon", type: "FioriIconData", description: "Required SAP icon data imported from fiori-icons." }, { name: "Icon.label", type: "string", description: "Accessible name; omit for a decorative icon." }]} />
        <Section title={`Icons (${iconNames.length})`}>
          <Input aria-label="Filter icons" placeholder="Filter icons" value={query} onChange={(e) => setQuery(e.target.value)} wrapperClassName="mb-4 max-w-xs" />
          <div className="grid grid-cols-[repeat(auto-fill,minmax(7rem,1fr))] gap-2">
            {matches.map(([n]) => (
              <div key={n} className="flex flex-col items-center gap-2 rounded-md p-2 text-center text-(length:--sapFontSmallSize) text-(--sapContent_LabelColor) hover:bg-(--sapList_Hover_Background)">
                <Icon icon={iconByName.get(n)!} className="size-6 text-(--sapContent_IconColor)" />
                <span className="break-all">{n}</span>
              </div>
            ))}
          </div>
        </Section>
    </div>
  )
}

function Install({ name }: { name: string }) {
  return <pre className="overflow-x-auto rounded-(--sapElement_BorderCornerRadius) border border-(--sapGroup_ContentBorderColor) bg-(--sapList_Background) p-4"><code>{`npx shadcn add @petalo/${name}`}</code></pre>
}

function PropsTable({ props }: { props: ComponentDocs["props"] }) {
  return <div className="overflow-x-auto"><table className="w-full border-collapse text-left text-(length:--sapFontSmallSize)">
    <caption className="mb-2 text-left font-(family-name:--sapFontBoldFamily)">Main props</caption>
    <thead className="bg-(--sapList_HeaderBackground) text-(--sapList_HeaderTextColor)"><tr>{["Prop", "Type", "Default", "Description"].map((label) => <th key={label} scope="col" className="border-b border-(--sapList_BorderColor) p-3">{label}</th>)}</tr></thead>
    <tbody>{props.map((prop) => <tr key={prop.name}><th scope="row" className="border-b border-(--sapList_BorderColor) p-3 font-normal"><code>{prop.name}</code></th><td className="border-b border-(--sapList_BorderColor) p-3"><code>{prop.type}</code></td><td className="border-b border-(--sapList_BorderColor) p-3"><code>{prop.defaultValue ?? "—"}</code></td><td className="border-b border-(--sapList_BorderColor) p-3">{prop.description}</td></tr>)}</tbody>
  </table></div>
}

const ui5Sets = new Set(Object.keys(import.meta.glob("../fixtures/*.ui5.ts")).map((path) => path.split("/").pop()!.replace(/\.ui5\.ts$/, "")))
const pageQuery = () => new URLSearchParams({ theme: opts.theme, density: opts.density })
function FixtureLinks({ docs }: { docs: ComponentDocs }) {
  const name = docs.fixtureSet ?? docs.name
  const set = fixtureSets.find((set) => set.name === name) ?? sapui5FixtureSets.find((set) => set.name === name)
  if (!set) return <p className="text-(--sapContent_LabelColor)">Reference: demonstrated by the consuming component.</p>
  // E1's only= is an exact case ID. Component names such as button are not fixture prefixes.
  const fixture = set.cases.find((c) => c.id === docs.fixtureId) ?? set.cases.find((c) => !set.skipCompare?.includes(c.id)) ?? set.cases[0]
  const q = pageQuery()
  q.set(sapui5FixtureSets.includes(set) ? "fixtures-sapui5" : "fixtures", "")
  q.set("only", fixture.id)
  const hasUi5 = ui5Sets.has(name) && !set.skipCompare?.includes(fixture.id)
  const reference = pageQuery()
  reference.set("only", fixture.id)
  return <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-(--sapContent_LabelColor)">
    <a className="text-(--sapLinkColor) underline" data-docs-fixture={fixture.id} href={`${import.meta.env.BASE_URL}index.html?${q}`}>Fixtures</a>
    {hasUi5 ? <a className="text-(--sapLinkColor) underline" data-docs-reference={fixture.id} href={`${import.meta.env.BASE_URL}ui5.html?${reference}`}>UI5 reference</a> : <span>Reference: {sapui5FixtureSets.includes(set) ? "SAPUI5 local comparison harness" : "Fiori guideline review"}; no UI5 Web Components reference.</span>}
  </div>
}

function ComponentContent({ page }: { page: ComponentDocPage }) {
  const props = [...new Map(page.examples.flatMap(({ docs }) => docs.props).map((prop) => [prop.name, prop])).values()]
  return <div className="grid gap-6">
    <Install name={page.name} />
    {page.examples.map(({ demo, docs }) => <React.Fragment key={demo.title}><p>{docs.description}</p><FixtureLinks docs={docs} /><Section title={demo.title}><demo.Demo /></Section></React.Fragment>)}
    {registryItems[page.name].usage && <Section title="When to use"><UsageGuidance usage={registryItems[page.name].usage!} /></Section>}
    <PropsTable props={props} />
  </div>
}

function UsageGuidance({ usage }: { usage: Usage }) {
  return <div className="grid gap-4" data-usage-guidance="">
    <p>{usage.summary}</p>
    <div><h3 className="mb-2 font-bold">Use when</h3><ul className="list-disc space-y-2 ps-6">{usage.useWhen.map((text) => <li key={text}>{text}</li>)}</ul></div>
    <div><h3 className="mb-2 font-bold">Don't use when</h3><ul className="list-disc space-y-2 ps-6">{usage.avoidWhen.map((entry) => <li key={entry.when}>{entry.when}{!!entry.use?.length && <> → {entry.use.map((name, index) => <React.Fragment key={name}>{index > 0 && ", "}<a className="text-(--sapLinkColor) underline" href={`#/${name}`}>{registryItems[name]?.title ?? blocks.find((block) => block.name === name)?.title ?? name}</a></React.Fragment>)}</>}</li>)}</ul></div>
    {usage.layout && <div><h3 className="mb-2 font-bold">Layout</h3><pre className="overflow-x-auto rounded-(--sapElement_BorderCornerRadius) bg-(--sapBackgroundColor) p-4"><code>{usage.layout.join("\n")}</code></pre></div>}
    {usage.variations && <div><h3 className="mb-2 font-bold">Variations</h3><ul className="list-disc space-y-2 ps-6">{usage.variations.map((text) => <li key={text}>{text}</li>)}</ul></div>}
  </div>
}

const blockHref = (name: string) => `${import.meta.env.BASE_URL}block.html?${new URLSearchParams({ name, theme: opts.theme, density: opts.density })}`
function Floorplans({ name }: { name?: string }) {
  return <div className="grid gap-6">{blocks.filter((block) => !name || block.name === name).map((block) => <Section key={block.name} title={block.title}><div className="grid gap-4"><p>{block.description}</p><Install name={block.name} /><a className="text-(--sapLinkColor) underline" href={blockHref(block.name)}>Open {block.title}</a>{block.usage && <UsageGuidance usage={block.usage} />}</div></Section>)}</div>
}

export function DocsApp() {
  const route = useDocsRoute()
  const [mode, setMode] = React.useState<NavigationLayoutMode>("auto")
  React.useEffect(() => {
    document.fonts.ready.then(() => (document.documentElement.dataset.ready = "true"))
  }, [])
  const page = pageByName.get(route)
  const block = blocks.find((block) => block.name === route)
  const title = page?.title ?? block?.title ?? (route === "locale" ? "Fiori locale" : route === "i18n" ? "Localization" : route === "icons" ? "SAP Horizon icons" : route === "floorplans" ? "Floorplans" : "All component demos")
  // NavigationLayout.css's ".fiori-nl[data-side-collapsed] .fiori-nl__aside" also matches
  // nested light-DOM demos (UI5 isolates each layout in shadow DOM). Reset only the preview
  // layout's own expanded aside; the collapsed docs and preview transforms remain unchanged.
  // Contain NavigationLayout.css's header/aside stacking in this shell so body-hosted surfaces
  // keep their own paint order above it.
  return <div data-docs-shell="" className="relative isolate h-dvh">
    <style>{`[data-docs-shell] main .fiori-nl:not([data-side-collapsed]) > .fiori-nl__root > .fiori-nl__section > .fiori-nl__aside { transform: none; }`}</style>
    <NavigationLayout mode={mode} onModeChange={setMode} header={<DocsShell mode={mode} onModeChange={setMode} />} sideContent={
    <SideNavigation id="docs-navigation" accessibleName="Component library navigation" value={route} texts={{ primaryListLabel: "Components by category" }}>
      {categories.map((category) => <SideNavigationGroup key={category} text={category} defaultExpanded>
        {pages.filter((page) => page.category === category).map((page) => <SideNavigationItem key={page.name} value={page.name} text={page.title} icon={icons.product} href={`#/${page.name}`} />)}
        {category === "Display" && <><SideNavigationItem value="icons" text="Icons" icon={icons.grid} href="#/icons" /><SideNavigationItem value="i18n" text="Localization" icon={icons.world} href="#/i18n" /></>}
      </SideNavigationGroup>)}
      <SideNavigationGroup text="Floorplans" defaultExpanded><SideNavigationItem value="floorplans" text="Overview" icon={icons.home} href="#/floorplans" />{blocks.map((block) => <SideNavigationItem key={block.name} text={block.title} icon={icons.document} href={blockHref(block.name)} />)}</SideNavigationGroup>
    </SideNavigation>
  }>
    <main key={route} data-docs-route={route} className="mx-auto grid max-w-6xl gap-6 p-6 text-(--sapTextColor)">
      <h1 className="font-(family-name:--sapFontHeaderFamily) text-(length:--sapFontHeader2Size)">{title}</h1>
      {page ? <ComponentContent page={page} /> : route === "i18n" || route === "locale" ? <><Install name="locale" /><I18nPage /></> : route === "icons" ? <IconsPage /> : route === "floorplans" || block ? <Floorplans name={block?.name} /> : <>{demos.map(({ title, Demo }) => <Section key={title} title={title}><Demo /></Section>)}<IconsPage /></>}
    </main>
    </NavigationLayout>
  </div>
}
