import * as React from "react"
import { createRoot } from "react-dom/client"

import { FIELD_WIDTH, readPageOptions, snapSlots } from "./fixture-types"
import { fixtureSets } from "./fixtures"
import { phoneFixtureSets } from "./fixtures-phone"
import { sapui5FixtureSets } from "./fixtures-sapui5"
import { readDocsPageOptions } from "./site/page-options"
import "./index.css"

const query = new URLSearchParams(location.search)
const phoneMode = query.has("fixtures-phone")
const fixtureMode = phoneMode || query.has("fixtures") || query.has("fixtures-sapui5")
const opts = fixtureMode ? readPageOptions() : readDocsPageOptions()
document.documentElement.dir = opts.dir
document.documentElement.dataset.theme = opts.theme
document.documentElement.dataset.density = opts.density

// The paired interactive fixtures also exercise the same controls on desktop;
// keep the default phone matrix and ordinary desktop fixture routes unchanged.
if (phoneMode) document.documentElement.dataset.fioriDevice = query.get("device") === "desktop" ? "desktop" : "phone"
const fixtureSet = query.get("fixtureSet")
const webFixtureSets = fixtureSets.filter((set) =>
  (!fixtureSet || set.name === fixtureSet) && (set.reference ?? "ui5") === (query.get("ref") === "wcr" ? "wcr" : "ui5"))
const activeFixtureSets = phoneMode ? phoneFixtureSets : query.has("fixtures-sapui5") ? sapui5FixtureSets : webFixtureSets

function FixtureGrid() {
  React.useEffect(() => {
    document.fonts.ready.then(snapSlots).then(() => (document.documentElement.dataset.ready = "true"))
  }, [])
  return (
    // The grid remains left-to-right so overwide fixture rows stay inside full-page screenshots.
    // Each cell inherits the requested direction independently of harness positioning.
    <div dir="ltr" className="flex flex-wrap items-start gap-4" style={{ "--w": FIELD_WIDTH } as React.CSSProperties}>
      {activeFixtureSets.flatMap((set) =>
        set.cases
          .filter((c) => opts.only ? c.id === opts.only : !phoneMode || c.id === "responsive-popover-phone")
          .map((c) => (
            // Each cell sits in a slot rounded up to whole pixels so one fractional-width cell can't shift
            // every following cell onto sub-pixel positions (which changes anti-aliasing).
            <div key={c.id} data-fixture-slot="" className="flex">
              <div dir={opts.dir} data-fixture={c.id} data-fixture-popup-overflow={c.popupOverflowReason} className={phoneMode ? "inline-flex leading-[normal]" : "inline-flex p-1 leading-[normal]"}>
                {set.react(c.props)}
              </div>
            </div>
          ))
      )}
    </div>
  )
}

// Expose case ids and tolerances for tests/visual.spec.ts. Anti-aliasing and sub-pixel text layout
// differ slightly between shadow DOM and light DOM, hence the default 2% tolerance.
;(window as any).__fixtures = activeFixtureSets.flatMap((set) =>
  set.cases.filter((c) => (!opts.only || c.id === opts.only) && !set.skipCompare?.includes(c.id)).map((c) => ({ id: c.id, tolerance: set.tolerance ?? 0.02, interact: c.interact }))
)

if (fixtureMode) document.body.style.padding = phoneMode ? "0" : "1rem"
const root = createRoot(document.getElementById("root")!)
if (fixtureMode) {
  root.render(<React.StrictMode><FixtureGrid /></React.StrictMode>)
} else {
  const { DocsApp } = await import("./site/DocsApp")
  root.render(<React.StrictMode><DocsApp /></React.StrictMode>)
}
