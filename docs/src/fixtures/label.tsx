import * as React from "react"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { FioriLocaleProvider } from "@/lib/fiori-locale"
import ar from "../../../registry/i18n/ar.json"
import de from "../../../registry/i18n/de.json"
import zh from "../../../registry/i18n/zh-CN.json"

import { defineFixtures, readPageOptions } from "../fixture-types"

type Props = { text: string; required?: boolean; showColon?: boolean; customHost?: boolean }
const localePacks = { "ar-EG": ar, "de-DE": de, "zh-CN": zh }

const fixtureSet = defineFixtures<Props>({
  name: "label",
  a11yDiff: {
    "label-custom-host": {
      "ignore": ["/ours/ax/1", "/ui5/ax/1/children/0", "/ui5/ax/1/children/0/children/0"],
      "ui5FormHosts": ["/ui5/ax/1"],
      "labelControlRef": true,
      "reason": "Input.js:_updateAssociatedLabelsTexts resolves the HTML label association to text before rendering the shadow textbox. Label.js:_onclick preserves focus ownership. Compare the valid React label relationship against the same name and nearby label in UI5. Unwrap only inert input wrappers and the form-associated UI5 host that duplicates default validity."
    }
  },
  cases: [
    { id: "label", props: { text: "Company name" } },
    { id: "label-required", props: { text: "Company name", required: true } },
    { id: "label-colon-required", props: { text: "Company name", required: true, showColon: true } },
  ],
  react: ({ text, required, showColon }) => <Label required={required} showColon={showColon}>{text}</Label>,
})


// E4: consumer host replacement changes the DOM host while the component keeps
// the owning semantics. The native renderer uses the same underlying state.
const baseCase = fixtureSet.cases[2]
export default {
  ...fixtureSet,
  cases: [...fixtureSet.cases, { id: "label-custom-host", props: { ...baseCase.props, customHost: true } }],
  react: (props: typeof baseCase.props & { customHost?: boolean }) => {
    if (!props.customHost) return fixtureSet.react(props)
    // Input.css.js sizes the ui5-input host with --_ui5_input_width.
    const body = (
      <div className="flex w-(--fiori-input-width) flex-col">
        <Label asChild htmlFor="label-custom-host-input" id="label-owned-label" required showColon>
          <label data-custom-host="label" htmlFor="wrong-field" tabIndex={13}>{props.text}</label>
        </Label>
        <Input id="label-custom-host-input" required />
      </div>
    )
    const locale = readPageOptions().locale
    const pack = localePacks[locale as keyof typeof localePacks]
    return pack ? <FioriLocaleProvider locale={locale} texts={pack}>{body}</FioriLocaleProvider> : body
  },
}
