import { useId } from "react"
import { FioriLocaleProvider, type FioriTexts } from "@/lib/fiori-locale"
import ar from "../../../registry/i18n/ar"
import de from "../../../registry/i18n/de"
import zh from "../../../registry/i18n/zh-CN"
import { InputTableSuggest } from "@/components/ui/input-table-suggest"
import data from "../../../sapui5/webapp/fixtures/input-table-suggest-data.json"
import { defineFixtures, readPageOptions } from "../fixture-types"

type Props = { state: string; open?: boolean; narrow?: boolean; custom?: boolean }

const packs: Record<string, FioriTexts> = { "ar-EG": ar, "de-DE": de, "zh-CN": zh }

function SuggestionFixture({ state, open, narrow, custom }: Props) {
  const id = useId()
  const { locale, dir } = readPageOptions()
  const params = new URLSearchParams(location.search)
  const scenario = params.get("suggestion-state")
  const validationLinks = scenario === "validation-links"
  const validation = (state === "open" && scenario === "validation") || validationLinks
  const defaultValidation = scenario === "value-state"
    ? (["negative", "critical", "positive", "information"] as const).find(value => value === params.get("state"))
    : undefined
  const phone = scenario === "phone"
  return <FioriLocaleProvider locale={locale} dir={dir} texts={locale ? packs[locale] : undefined}>
    <div style={{ width: phone ? "calc(100vw - 4rem)" : narrow ? data.narrow : data.wide }}>
      {validationLinks && <>
        <span hidden id={`${id}-name`}>{data.label}</span>
        <span hidden id={`${id}-help`}>See the city</span>
      </>}
      <InputTableSuggest aria-label={validationLinks ? "Fallback supplier name" : data.label}
        aria-labelledby={validationLinks ? `${id}-name` : undefined}
        aria-describedby={validationLinks ? `${id}-help` : undefined}
        aria-description={validationLinks ? "Read the supplier number" : undefined}
        columns={data.columns} rows={data.rows}
        disabled={state === "disabled"} readOnly={state === "readonly"}
        defaultSelectedKey={state === "selected" ? "SUP-052" : undefined}
        defaultValue={state === "readonly" ? "Northwind" : state === "empty" ? "Unknown" : open ? "Nor" : undefined}
        valueState={validation ? "negative" : defaultValidation}
        valueStateMessage={validationLinks ? <>
          <a href="#mismatch">Inspect mismatch</a>{params.has("multi") && <> <a href="#city">Check the city</a></>}
        </> : validation ? data.validationMessage : undefined}
        texts={validationLinks ? { colon: "：", negativeType: "Supplier error",
          stateLink: "Inspect with Control", stateLinks: "Inspect all with Control",
          stateLinkMac: "Inspect with Command", stateLinksMac: "Inspect all with Command" } : undefined}
        open={open && !validationLinks ? true : undefined} defaultOpen={open && validationLinks}
        noTypeahead classNames={custom ? { root: "input-table-suggest-custom-host", cell: "input-table-suggest-custom-cell" } : undefined} />
    </div>
  </FioriLocaleProvider>
}

export default defineFixtures<Props>({
  name: "input-table-suggest",
  reference: "sapui5",
  a11yDiffGroups: [{
    "cases": ["input-table-suggest-default", "input-table-suggest-open", "input-table-suggest-narrow", "input-table-suggest-selected",
      "input-table-suggest-empty-results", "input-table-suggest-disabled", "input-table-suggest-readonly", "input-table-suggest-custom"],
    "diff": {
      "ignore": [],
      "inputTableSuggest": true,
      "reason": "P1d: OpenUI5 InputRenderer uses InvisibleMessage outside the field. Verify the newer local announcements, input-to-dialog relation and named grid, OpenUI5 static name references, and the exact TableRenderer pop-in ownership."
    }
  }],
  cases: data.cases,
  react: props => <>
    <SuggestionFixture {...props} />
    {props.open && <style>{`
      [data-fixture^="input-table-suggest-"] [data-radix-popper-content-wrapper] {
        position: relative !important;
        inset: auto !important;
        transform: none !important;
        min-width: 0 !important;
      }
      [data-fixture^="input-table-suggest-"] .fiori-input-table-suggest__popup {
        inline-size: 100%;
        max-block-size: none;
      }
    `}</style>}
  </>,
})
