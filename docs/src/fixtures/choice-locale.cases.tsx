import type { ReactNode } from "react"
import { FioriLocaleProvider } from "@/lib/fiori-locale"
import ar from "../../../registry/i18n/ar.json"
import de from "../../../registry/i18n/de.json"
import zh from "../../../registry/i18n/zh-CN.json"
import { readPageOptions } from "../fixture-types"

const packs = { "ar-EG": ar, "de-DE": de, "zh-CN": zh }

export function ChoiceLocale({ children }: { children: ReactNode }) {
  const locale = readPageOptions().locale as keyof typeof packs | undefined
  return locale && packs[locale]
    ? <FioriLocaleProvider locale={locale} texts={packs[locale]}>{children}</FioriLocaleProvider>
    : children
}
