import { blocks, registryItems, type Usage } from "./catalog"

export function UsageCard({ usage }: { usage: Usage }) {
  return <div className="docs-stack" data-usage-guidance="">
    <p>{usage.summary}</p>
    <div className="docs-usage-grid">
      <div className="docs-usage-use">
        <h3><span aria-hidden="true">✓ </span>Use when</h3>
        <ul>{usage.useWhen.map((text) => <li key={text}>{text}</li>)}</ul>
      </div>
      <div className="docs-usage-avoid">
        <h3><span aria-hidden="true">× </span>Don't use when</h3>
        <ul>{usage.avoidWhen.map(({ when, use }) => <li key={when}>{when}{!!use?.length && <span className="docs-usage-links">
          {use.map((name) => <a key={name} href={`#/${name}`}>{registryItems[name]?.title ?? blocks.find((block) => block.name === name)?.title ?? name}</a>)}
        </span>}</li>)}</ul>
      </div>
    </div>
    {usage.layout && <div className="docs-stack"><h3>Layout</h3><pre className="docs-code docs-code-card"><code>{usage.layout.join("\n")}</code></pre></div>}
    {usage.variations && <div className="docs-stack"><h3>Variations</h3><ul className="docs-list">{usage.variations.map((text) => <li key={text}>{text}</li>)}</ul></div>}
  </div>
}
