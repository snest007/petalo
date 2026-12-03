import { useState } from "react"
import { createRoot } from "react-dom/client"
import { FioriLocaleProvider } from "@/lib/fiori-locale"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import de from "../registry/i18n/de.json"

function Options() {
  const [loaded, setLoaded] = useState(false)
  const [extra, setExtra] = useState(false)
  if (!loaded) return <button type="button" onClick={async () => {
    await Promise.resolve()
    setLoaded(true)
  }}>Load choices</button>
  return (
    <div>
      <RadioGroupItem value="standard" text="Standard" />
      {extra && <RadioGroupItem value="express" text="Express" />}
      <button type="button" onClick={() => setExtra(!extra)}>{extra ? "Remove express" : "Add express"}</button>
    </div>
  )
}

const external = new URLSearchParams(location.search).has("external")
const group = (
  <RadioGroup
    aria-label="Delivery"
    name="delivery"
    required
    form={external ? "delivery-form" : undefined}
    texts={external ? { valueMissing: "Choose a delivery option." } : undefined}
  >
    <Options />
  </RadioGroup>
)
createRoot(document.getElementById("app")!).render(
  <FioriLocaleProvider locale="de-DE" texts={de}>
    <form id="delivery-form">
      {!external && group}
      <button type="submit">Submit</button>
      <button type="reset">Reset</button>
    </form>
    {external && group}
  </FioriLocaleProvider>,
)
