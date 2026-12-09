import { registryItems, sidebarPages, type ComponentDocPage } from "./catalog"
import { ExampleCard } from "./ExampleCard"
import { InstallCard } from "./InstallCard"
import { PropsTable } from "./PropsTable"
import { UsageCard } from "./UsageCard"
import { exampleReference, storybookHref } from "./links"
import { useDocsDisplay } from "./state"

export function ComponentPage({ page }: { page: ComponentDocPage }) {
  const item = registryItems[page.name]
  const props = [...new Map(page.examples.flatMap(({ docs }) => docs.props).map((prop) => [prop.name, prop])).values()]
  const index = sidebarPages.indexOf(page)
  const previous = sidebarPages.at(index - 1)!
  const next = sidebarPages[(index + 1) % sidebarPages.length]
  const { display } = useDocsDisplay()
  const reference = exampleReference(page.examples[0].docs, display)
  const sections = [
    ["sec-example", "Example"], ["sec-install", "Installation"],
    ...(item.usage ? [["sec-usage", "When to use"]] : []), ["sec-props", "Main props"],
  ]
  const widePreview = page.name === "shell-bar" || page.name === "flexible-column-layout"
  const sectionLinks = <ul>{sections.map(([id, label]) => <li key={id}><a href={`#${id}`}>{label}</a></li>)}</ul>
  return <div className="docs-page-grid" data-wide-preview={widePreview || undefined}>
    <main id="docs-content" data-docs-route={page.name} className="docs-article">
      <header className="docs-title">
        <h1>{page.title}</h1>
        <p>{page.examples[0].docs.description || item.description}</p>
        {widePreview && <details className="docs-wide-toc">
          <summary>On this page</summary>
          <nav aria-label="Page sections">{sectionLinks}</nav>
        </details>}
      </header>
      <section id="sec-example" className="docs-stack">
        <h2>Example</h2>
        {page.examples.map(({ demo, docs }) => <div key={demo.title} className="docs-stack">
          {page.examples.length > 1 && <h3>{demo.title}</h3>}
          <ExampleCard demo={demo} docs={docs} />
        </div>)}
      </section>
      <section id="sec-install" className="docs-stack">
        <h2>Installation</h2>
        <InstallCard name={page.name} />
      </section>
      {item.usage && <section id="sec-usage" className="docs-stack">
        <h2>When to use</h2>
        <UsageCard usage={item.usage} />
      </section>}
      <section id="sec-props"><PropsTable props={props} /></section>
      <nav aria-label="Component pagination" className="docs-pagination">
        <a href={`#/${previous.name}`}><span>Previous</span><strong>{previous.title}</strong></a>
        <a href={`#/${next.name}`}><span>Next</span><strong>{next.title}</strong></a>
      </nav>
    </main>
    <aside className="docs-toc" aria-label="On this page">
      <nav aria-label="Page sections">
        <strong>On this page</strong>
        {sectionLinks}
      </nav>
      <nav aria-label="References">
        <strong>References</strong>
        <ul>
          <li><a href={storybookHref}>Storybook ↗</a></li>
          {reference.referenceHref && <li><a href={reference.referenceHref}>UI5 reference ↗</a></li>}
          {reference.reactHref && <li><a href={reference.reactHref}>React fixture ↗</a></li>}
        </ul>
      </nav>
    </aside>
  </div>
}
