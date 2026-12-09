import * as React from "react"
import { Tabs } from "radix-ui"
import type { ComponentDocs, Demo } from "../demos/types"
import { demoCode } from "./catalog"
import { HighlightedCode } from "./code-highlight"
import { exampleReference } from "./links"
import { useDocsDisplay } from "./state"
import { A11yInspector } from "./A11yInspector"
import { CopyButton } from "./CopyButton"

type Tab = "preview" | "react" | "parity"

export function ExampleCard({ demo, docs }: { demo: Demo; docs: ComponentDocs }) {
  const { display } = useDocsDisplay()
  const [tab, setTab] = React.useState<Tab>("preview")
  const [inspecting, setInspecting] = React.useState(false)
  const stage = React.useRef<HTMLDivElement>(null)
  const inspectorId = React.useId()
  const reference = exampleReference(docs, display)
  const { code, fallback } = demoCode.get(demo)!

  return <Tabs.Root className="docs-stack" value={tab} onValueChange={(value) => setTab(value as Tab)} dir={display.dir}>
    <div className="docs-card-toolbar">
      <Tabs.List className="docs-tabs" aria-label={`${demo.title} example`}>
        <Tabs.Trigger value="preview">Preview</Tabs.Trigger>
        <Tabs.Trigger value="react">React</Tabs.Trigger>
        <Tabs.Trigger value="parity">UI5 Parity</Tabs.Trigger>
      </Tabs.List>
      <div className="docs-inline">
        <label className="docs-inspector-toggle">
          <input type="checkbox" role="switch" checked={inspecting} onChange={(event) => setInspecting(event.target.checked)}
            aria-controls={inspecting && tab !== "react" ? inspectorId : undefined} disabled={tab === "react"} />
          <span aria-hidden="true" />
          A11y view
        </label>
        <CopyButton text={code} label="Copy React example" primary />
      </div>
    </div>
    <Tabs.Content value="preview">
      {tab === "preview" && <>
        <div className="docs-stage docs-example-stage" ref={stage}><demo.Demo /></div>
        {inspecting && <A11yInspector id={inspectorId} canvas={stage} />}
      </>}
    </Tabs.Content>
    <Tabs.Content value="react">
      {tab === "react" && <>
        {fallback && <p className="docs-muted">This example displays the original demo source.</p>}
        <pre className="docs-code docs-code-card docs-react-code" dir="ltr" tabIndex={0} aria-label="React example source"><HighlightedCode code={code} /></pre>
      </>}
    </Tabs.Content>
    <Tabs.Content value="parity">
      {tab === "parity" && <div className="docs-parity docs-stack">
        <div className="docs-card-toolbar">
          <strong>{reference.referenceHref ? `Paired fixture · ${reference.id}` : "Reference"}</strong>
          <div className="docs-inline">
            {reference.reactHref && <a data-docs-fixture={reference.id} href={reference.reactHref}>Open React fixture ↗</a>}
            {reference.referenceHref && <a data-docs-reference={reference.id} href={reference.referenceHref}>Open UI5 reference ↗</a>}
          </div>
        </div>
        {!reference.referenceHref && <p>{reference.note}</p>}
        <div className="docs-parity-grid" data-paired={!!reference.referenceHref}>
          <div>
            <p>Petalo (React + Tailwind v4)</p>
            <div className="docs-stage docs-parity-stage" ref={stage}>{reference.referenceHref ? reference.render() : <demo.Demo />}</div>
          </div>
          {reference.referenceHref && <div>
            <p>{reference.label}</p>
            <iframe className="docs-parity-stage" src={reference.referenceHref} title={`${demo.title} SAP reference`} />
          </div>}
        </div>
        {inspecting && <A11yInspector id={inspectorId} canvas={stage} />}
      </div>}
    </Tabs.Content>
  </Tabs.Root>
}
