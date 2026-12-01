import * as React from "react"
import { ObjectNumber } from "@/components/ui/object-number"
import { FioriLocaleProvider } from "@/lib/fiori-locale"
import ar from "../../../registry/i18n/ar.json"
import de from "../../../registry/i18n/de.json"
import zh from "../../../registry/i18n/zh-CN.json"
import { defineFixtures, readPageOptions } from "../fixture-types"

const packs = { "ar-EG": ar, "de-DE": de, "zh-CN": zh }

function NumberLabels({ override }: { override?: boolean }) {
  const [pressed, setPressed] = React.useState(0)
  const { locale } = readPageOptions()
  return (
    <FioriLocaleProvider locale={locale} texts={packs[locale as keyof typeof packs]}>
      <div>
        <span id="object-number-external">Amount</span>
        <ObjectNumber
          id="object-number-active"
          aria-labelledby="object-number-external"
          number="200"
          unit="EUR"
          state="negative"
          active
          texts={override ? { emphasized: "Priority amount", negative: "Provider override" } : undefined}
          stateAnnouncementText={override ? "Budget exceeded" : undefined}
          onClick={() => setPressed(value => value + 1)}
        />
        <ObjectNumber id="object-number-inactive" aria-labelledby="object-number-external" number="200" unit="EUR" state="negative" />
        <ObjectNumber id="object-number-not-emphasized" number="200" unit="EUR" emphasized={false} />
        <output data-testid="object-number-presses">{pressed}</output>
      </div>
    </FioriLocaleProvider>
  )
}

// The dedicated test pairs these controls with the installed sap.m.ObjectNumber.
export default defineFixtures<{ override?: boolean }>({
  name: "object-number",
  cases: [
    { id: "object-number-labels", props: {} },
    { id: "object-number-text-override", props: { override: true } },
  ],
  react: props => <NumberLabels {...props} />,
  skipCompare: ["object-number-labels", "object-number-text-override"],
})
