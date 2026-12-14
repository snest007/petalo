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
  const { locale, dir } = readPageOptions()
  return <FioriLocaleProvider locale={locale} dir={dir} texts={locale ? packs[locale] : undefined}>
    <div style={{ width: narrow ? data.narrow : data.wide }}>
      <InputTableSuggest aria-label={data.label} columns={data.columns} rows={data.rows}
        disabled={state === "disabled"} readOnly={state === "readonly"}
        defaultSelectedKey={state === "selected" ? "SUP-052" : undefined}
        defaultValue={state === "readonly" ? "Northwind" : state === "empty" ? "Unknown" : open ? "Nor" : undefined}
        open={open ? true : undefined} noTypeahead classNames={custom ? { root: "input-table-suggest-custom-host", cell: "input-table-suggest-custom-cell" } : undefined} />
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
