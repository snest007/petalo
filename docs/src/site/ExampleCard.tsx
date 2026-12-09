import * as React from "react"
import { Tabs } from "radix-ui"
import { DocsTabsList } from "./DocsTabsList"
import type { ComponentDocs, Demo } from "../demos/types"
import { demoCode } from "./catalog"
import { HighlightedCode } from "./code-highlight"
import { exampleReference } from "./links"
import { useDocsDisplay } from "./state"
import { A11yInspector } from "./A11yInspector"
import { DocsIcon } from "./DocsIcons"
import { ParityComparison } from "./ParityComparison"
import { CopyButton } from "./CopyButton"

type Tab = "preview" | "react" | "parity"

export function ExampleCard({ demo, docs }: { demo: Demo; docs: ComponentDocs }) {
  const { display } = useDocsDisplay()
  const [tab, setTab] = React.useState<Tab>("preview")
  const [inspecting, setInspecting] = React.useState(false)
  const [stage, setStage] = React.useState<HTMLElement | null>(null)
  const [reactFixture, setReactFixture] = React.useState<HTMLElement | null>(null)
  const inspectorId = React.useId()
  const previewId = React.useId()
  const reference = exampleReference(docs, display)
  const { code, fallback } = demoCode.get(demo)!
  const hasWideLayout = docs.name === "dynamic-side-content"

  return <Tabs.Root className="docs-stack" value={tab} onValueChange={(value) => { setReactFixture(null); setTab(value as Tab) }} dir={display.dir}>
    <div className="docs-card-toolbar">
      <DocsTabsList className="docs-tabs" aria-label={`${demo.title} example`}>
        <Tabs.Trigger value="preview">Preview</Tabs.Trigger>
        <Tabs.Trigger value="react">React</Tabs.Trigger>
        <Tabs.Trigger value="parity">UI5 Parity</Tabs.Trigger>
      </DocsTabsList>
      <div className="docs-inline">
        <button type="button" role="switch" className="docs-inspector-toggle" aria-checked={inspecting}
          aria-controls={inspecting && tab !== "react" ? inspectorId : undefined} disabled={tab === "react"}
          onClick={() => setInspecting((enabled) => !enabled)}>
          <span aria-hidden="true" />
          A11y view
        </button>
        <CopyButton text={code} label="Copy React example" />
      </div>
    </div>
    <div hidden={tab !== "preview"}>
      {/* The live host has its own DOM boundary. In particular, example tabpanels
          remain independent of the documentation controls that display them. */}
      <Tabs.Content value="preview" aria-owns={tab === "preview" ? previewId : undefined} className="docs-preview-panel" />
      {tab === "preview" && <div id={previewId} className="docs-stack">
        <div className="docs-stage docs-example-stage" ref={setStage}
          tabIndex={hasWideLayout ? 0 : undefined} role={hasWideLayout ? "region" : undefined} aria-label={hasWideLayout ? "Scrollable preview" : undefined}>
          <demo.Demo />
        </div>
        {inspecting && <A11yInspector id={inspectorId} canvas={stage} />}
      </div>}
    </div>
    <Tabs.Content value="react">
      {tab === "react" && <>
        {fallback && <p className="docs-muted">This example displays the original demo source.</p>}
        <pre className="docs-code docs-code-card docs-react-code" dir="ltr" tabIndex={0} aria-label="React example source"><HighlightedCode code={code} /></pre>
      </>}
    </Tabs.Content>
    <Tabs.Content value="parity">
      {tab === "parity" && <div className="docs-stack">
        {reference.referenceHref ? <ParityComparison id={reference.id} onReactFixture={setReactFixture}
          react={{ label: "Petalo · React", title: `${demo.title} React fixture`, href: reference.reactHref, linkName: "Open React fixture", engine: "react" }}
          reference={{ label: reference.label, title: `${demo.title} SAP reference`, href: reference.referenceHref, linkName: "Open UI5 reference", engine: "reference" }}
        /> : <div className="docs-parity-unpaired docs-stack">
          <div className="docs-card-toolbar">
            <p>{reference.note}</p>
            {reference.reactHref && <a className="docs-icon-link" data-docs-fixture={reference.id} href={reference.reactHref} target="_blank" rel="noreferrer">
              Open React fixture <DocsIcon name="arrowUpRight" />
            </a>}
          </div>
          <div className="docs-stage docs-example-stage" ref={setStage}><demo.Demo /></div>
        </div>}
        {inspecting && <A11yInspector id={inspectorId} canvas={reference.referenceHref ? reactFixture : stage} />}
      </div>}
    </Tabs.Content>
  </Tabs.Root>
}
