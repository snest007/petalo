import * as React from "react"
import { Tabs } from "radix-ui"
import { DocsTabsList } from "./DocsTabsList"
import { DocsIcon } from "./DocsIcons"
import { blocks, pages } from "./catalog"
import { homeExamples } from "./HomeExamples"
import { BrandLink, SearchButton, ThemeControl } from "./DocsShell"
import { FloorplanPreview } from "./FloorplanPreview"
import { CopyButton } from "./CopyButton"
import { installCommand } from "./InstallCard"
import { storybookHref } from "./links"
import { THEMES, useDocsDisplay } from "./state"

const setupCommand = "npx shadcn@latest init https://snest007.github.io/petalo/r/petalo.json"

const floorplanOrder = ["list-report", "object-page-floorplan", "master-detail", "launchpad", "wizard-page", "app-shell", "empty-states"]
const floorplanTitles: Record<string, string> = {
  "master-detail": "Master-Detail", "wizard-page": "Wizard Page", "empty-states": "Empty States",
}
const floorplans = floorplanOrder.flatMap((name) => {
  const block = blocks.find((item) => item.name === name)
  return block ? [{ name, title: floorplanTitles[name] ?? block.title }] : []
})
const nav: [href: string, label: string, external?: boolean][] = [
  ["#/button", "Components"], ["#/floorplans", "Floorplans"], ["#/icons", "Icons"],
  ["#/i18n", "Localization"], [storybookHref, "Storybook", true], ["https://github.com/snest007/petalo", "GitHub", true],
]

function HomeNav({ onSearch }: { onSearch: () => void }) {
  return <header className="docs-home-header">
    <a className="docs-skip" href="#docs-content">Skip to content</a>
    <BrandLink />
    <nav aria-label="Main navigation">
      {nav.filter(([, label]) => label !== "GitHub").map(([url, label, external]) => <a className="docs-icon-link" key={url} href={url}>{label}{external && <DocsIcon name="arrowUpRight" />}</a>)}
    </nav>
    <div className="docs-home-actions">
      <SearchButton onClick={onSearch} />
      <ThemeControl />
      <a className="docs-text-button docs-home-github" href="https://github.com/snest007/petalo">GitHub <DocsIcon name="arrowUpRight" /></a>
      <details className="docs-home-menu">
        <summary className="docs-summary" aria-label="Site navigation"><DocsIcon name="menu" /></summary>
        <nav aria-label="Mobile site navigation">
          {nav.map(([url, label, external]) => <a className="docs-icon-link" key={url} href={url}>{label}{external && <DocsIcon name="arrowUpRight" />}</a>)}
        </nav>
      </details>
    </div>
  </header>
}

export function HomePage({ onSearch }: { onSearch: () => void }) {
  const { display } = useDocsDisplay()
  const [active, setActive] = React.useState(floorplanOrder[0])
  const [previewWidth, setPreviewWidth] = React.useState<"desktop" | "mobile">("desktop")
  return <div className="docs-home">
    <HomeNav onSearch={onSearch} />
    <main data-docs-route="home" id="docs-content">
      <section className="docs-hero">
        <a className="docs-hero-count" href="#/button">
          SAP Fiori Horizon · {pages.length} component pages · {blocks.length} floorplans · {THEMES.length} themes <DocsIcon name="arrowRight" className="docs-direction-icon" />
        </a>
        <h1>SAP Fiori Horizon,<br />the shadcn way.</h1>
        <p>React components pixel-verified against UI5 2.28, with keyboard navigation, right-to-left layouts and SAP language packs. Install Petalo in your app with shadcn.</p>
        <div className="docs-inline docs-hero-links">
          <a className="docs-button docs-button-primary" href="#/button">Browse components</a>
          <a className="docs-button" href="#home-floorplans">Explore floorplans</a>
        </div>
        <div className="docs-hero-command">
          <code dir="ltr" tabIndex={0}>{setupCommand}</code>
          <CopyButton text={setupCommand} label="Copy install command" title={`Copy ${setupCommand}`} />
        </div>
      </section>

      <section className="docs-home-section" aria-labelledby="home-examples">
        <div className="docs-home-section-title"><h2 id="home-examples">Every Fiori control, ready to install</h2>
          <p>Try the components here, then install the ones you need with the shadcn CLI.</p>
        </div>
        <div className="docs-bento">
          {homeExamples.map(({ name, title, details, Demo }) => <article className="docs-bento-card" key={name}>
            <div className="docs-bento-stage docs-stage"><Demo /></div>
            <div className="docs-bento-info">
              <div>
                <h3><a className="docs-icon-link" href={`#/${name}`}>{title} <DocsIcon name="arrowRight" className="docs-direction-icon" /></a></h3>
                <p>{details}</p>
                <code dir="ltr">@petalo/{name}</code>
              </div>
              <CopyButton text={installCommand(name)} label={`Copy ${installCommand(name)}`} />
            </div>
          </article>)}
        </div>
      </section>

      <section id="home-floorplans" className="docs-home-section" aria-labelledby="home-floorplans-title">
        <div className="docs-home-section-title"><h2 id="home-floorplans-title">Enterprise floorplans you'd otherwise build from scratch</h2>
          <p>Complete SAP Fiori pages, each installable as a single shadcn block.</p>
        </div>
        <Tabs.Root value={active} onValueChange={setActive} dir={display.dir} className="docs-stack">
          <DocsTabsList aria-label="Floorplan examples" className="docs-home-floorplan-tabs docs-tabs">
            {floorplans.map(({ name, title }) => <Tabs.Trigger key={name} value={name}>{title}</Tabs.Trigger>)}
          </DocsTabsList>
          {floorplans.map(({ name, title }) => <Tabs.Content key={name} value={name}>
            {active === name && <FloorplanPreview name={name} title={title} viewport={previewWidth} onViewportChange={setPreviewWidth} />}
          </Tabs.Content>)}
        </Tabs.Root>
      </section>
    </main>
  </div>
}
