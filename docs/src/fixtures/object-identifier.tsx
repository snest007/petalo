import * as React from "react"
import { ObjectIdentifier } from "@/components/ui/object-identifier"
import { FioriLocaleProvider } from "@/lib/fiori-locale"
import ar from "../../../registry/i18n/ar.json"
import de from "../../../registry/i18n/de.json"
import zh from "../../../registry/i18n/zh-CN.json"
import { defineFixtures, readPageOptions } from "../fixture-types"

const packs = { "ar-EG": ar, "de-DE": de, "zh-CN": zh }

function ActiveTitle({ override }: { override?: boolean }) {
  const [pressed, setPressed] = React.useState(0)
  const { locale } = readPageOptions()
  return (
    <FioriLocaleProvider locale={locale} texts={packs[locale as keyof typeof packs]}>
      <div>
        <span id="object-identifier-external" hidden>Assembly</span>
        <ObjectIdentifier
          aria-labelledby="object-identifier-external"
          title="Robot Arm"
          text="PO-48865"
          titleActive
          titleHref={override ? undefined : "#"}
          texts={override ? { identifier: "Order" } : undefined}
          onTitlePress={event => { event.preventDefault(); setPressed(value => value + 1) }}
        />
        <output data-testid="object-identifier-presses">{pressed}</output>
      </div>
    </FioriLocaleProvider>
  )
}

// OpenUI5 has no standalone Web Component for this control. object-identifier.spec.ts
// mounts the installed sap.m.ObjectIdentifier and compares the real title links.
export default defineFixtures<{ override?: boolean }>({
  name: "object-identifier",
  cases: [
    { id: "object-identifier-active-name", props: {} },
    { id: "object-identifier-active-override", props: { override: true } },
  ],
  react: (props) => <ActiveTitle {...props} />,
  skipCompare: ["object-identifier-active-name", "object-identifier-active-override"],
})
