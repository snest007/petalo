import { MessageViewButton } from "@/components/ui/message-view-button"
import { Popover } from "@/components/ui/popover"
import { FioriLocaleProvider } from "@/lib/fiori-locale"
import ar from "../../../registry/i18n/ar.json"
import de from "../../../registry/i18n/de.json"
import zh from "../../../registry/i18n/zh-CN.json"
import { defineFixtures, readPageOptions } from "../fixture-types"
import { buttonCases, type ButtonCase } from "./message-view-button.cases"

const localizedTexts = { "de-DE": de, "zh-CN": zh, "ar-EG": ar }

export default defineFixtures<ButtonCase>({
  ...buttonCases,
  a11yDiffGroups: [{
    "cases": [
      "message-view-button-default", "message-view-button-negative", "message-view-button-critical",
      "message-view-button-positive", "message-view-button-information", "message-view-button-none",
      "message-view-button-zero", "message-view-button-customise", "message-view-button-overrides",
      "message-view-button-collapsed"
    ],
    "diff": {
      "ignore": [],
      "ui5FormHosts": ["/ui5/ax/0"],
      "reason": "UI5 Button.js exposes a form-associated custom element in addition to the native button in ButtonTemplate.js. Chromium reports implicit invalid=false on both. Compare the real button, description, popup attributes and all counter text. The disabled fixture already has no outer AX node."
    }
  }],
  react: ({ severity, counter, disabled, tooltip, name, description, custom, popup }) => {
    const button = <MessageViewButton severity={severity} counter={counter} disabled={disabled}
      asPopoverTrigger={popup} aria-description={description}
      aria-label={custom ? undefined : name} tooltip={custom ? undefined : tooltip}
      texts={custom ? { success: tooltip, successType: name } : undefined}
      className={custom ? "custom-message-view-button" : undefined}
      classNames={custom ? { root: "custom-message-root", icon: "custom-message-icon", counter: "custom-message-counter" } : undefined} />
    const fixture = popup ? <Popover open={false}>{button}</Popover> : button
    const { locale, dir } = readPageOptions()
    return locale && Object.hasOwn(localizedTexts, locale)
      ? <FioriLocaleProvider locale={locale} dir={dir} texts={localizedTexts[locale as keyof typeof localizedTexts]}>{fixture}</FioriLocaleProvider>
      : fixture
  },
})
