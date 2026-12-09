import * as React from "react"
import { DocsIcon } from "./DocsIcons"

type Side = { label: string; title: string; href: string; linkName: string; engine: "react" | "reference" }

// The ordinary fixtures own readiness and measurement. The docs tab styles its
// own frames after that contract has resolved, and measures the natural slot size.
const embedStyles = `
  /* Scroll oversized slots from the same edge as the left-to-right harness.
     The fixture cell declares its own direction; so do portals outside #root. */
  html, body { direction: ltr; }
  html[dir="rtl"] body > :not(#root) { direction: rtl; }
  body {
    box-sizing: border-box;
    display: flex;
    flex-direction: column;
    justify-content: safe center;
    min-height: 100vh;
    padding: 12px !important;
    background: var(--sapBackgroundColor);
  }
  [data-fixture-slot] {
    width: auto !important;
    height: auto !important;
    margin-inline: auto;
  }
`

function ParityFrame({ id, side, onSize, onFixture }: {
  id: string
  side: Side
  onSize: (height: number) => void
  onFixture?: (fixture: HTMLElement | null) => void
}) {
  const disconnect = React.useRef<() => void>(undefined)
  React.useEffect(() => () => disconnect.current?.(), [])

  function onLoad(frame: HTMLIFrameElement) {
    disconnect.current?.()
    onFixture?.(null)
    const doc = frame.contentDocument
    if (!doc) return
    const url = new URL(doc.URL)
    if (url.origin !== location.origin || url.searchParams.get("parity") !== "1" || url.searchParams.get("only") !== id) return

    let resize: ResizeObserver | undefined
    const ready = new MutationObserver(prepare)
    disconnect.current = () => {
      ready.disconnect()
      resize?.disconnect()
    }

    function prepare() {
      if (!doc || doc.documentElement.dataset.ready !== "true") return
      ready.disconnect()
      const slot = doc.querySelector<HTMLElement>("[data-fixture-slot]")
      const fixture = slot?.querySelector<HTMLElement>("[data-fixture]")
      if (!slot || !fixture || fixture.dataset.fixture !== id) return

      const style = doc.createElement("style")
      style.dataset.docsParity = ""
      style.textContent = embedStyles
      doc.head.append(style)
      const measure = () => {
        const content = Math.max(slot.scrollHeight, fixture.scrollHeight, slot.getBoundingClientRect().height)
        onSize(Math.min(360, Math.max(120, Math.ceil(content) + 24)))
      }
      resize = new ResizeObserver(measure)
      resize.observe(slot)
      resize.observe(fixture)
      measure()
      onFixture?.(fixture)
    }

    ready.observe(doc.documentElement, { attributes: true, attributeFilter: ["data-ready"] })
    prepare()
  }

  return <iframe className="docs-parity-stage" title={side.title} src={`${side.href}&parity=1`}
    onLoad={(event) => onLoad(event.currentTarget)} />
}

export function ParityComparison({ id, react, reference, onReactFixture }: {
  id: string
  react: Side
  reference: Side
  onReactFixture: (fixture: HTMLElement | null) => void
}) {
  const [reactHeight, setReactHeight] = React.useState(120)
  const [referenceHeight, setReferenceHeight] = React.useState(120)
  const height = Math.max(reactHeight, referenceHeight)

  return <div className="docs-parity-grid" style={{ "--docs-parity-height": `${height}px` } as React.CSSProperties}>
    {[react, reference].map((side) => <div key={side.engine} className="docs-parity-side">
      <div className="docs-parity-label">
        <strong>{side.label}</strong>
        <a className="docs-text-button docs-parity-link" href={side.href} target="_blank" rel="noreferrer" aria-label={side.linkName} title={side.linkName}
          data-docs-fixture={side.engine === "react" ? id : undefined} data-docs-reference={side.engine === "reference" ? id : undefined}>
          <DocsIcon name="arrowUpRight" />
        </a>
      </div>
      <ParityFrame id={id} side={side} onSize={side.engine === "react" ? setReactHeight : setReferenceHeight}
        onFixture={side.engine === "react" ? onReactFixture : undefined} />
    </div>)}
  </div>
}
