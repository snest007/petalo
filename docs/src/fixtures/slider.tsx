import { FioriLocaleProvider } from "@/lib/fiori-locale"
import de from "../../../registry/i18n/de.json"
import zh from "../../../registry/i18n/zh-CN.json"
import ar from "../../../registry/i18n/ar.json"
import { RangeSlider, Slider } from "@/components/ui/slider"

import { defineFixtures, readPageOptions } from "../fixture-types"

type Props = {
  locale?: string
  range?: [number, number]
  value?: number
  min?: number
  max?: number
  step?: number
  showTickmarks?: boolean
  labelInterval?: number
  disabled?: boolean
  editableTooltip?: boolean
  showTooltip?: boolean
  tooltipFixture?: boolean
}

// Localized cases own their provider and filtering; shared fixture routing stays unchanged.
const renderFixture: import("../fixture-types").FixtureSet<Props>["react"] = ({ range, value, tooltipFixture, ...p }) => (
    <div style={{ width: "20rem", ...(tooltipFixture ? { paddingBlockStart: "6rem" } : {}) }}>
      {range ? <RangeSlider defaultValue={range} aria-label={tooltipFixture ? undefined : "Price"} {...p} /> : <Slider defaultValue={value} aria-label="Value" {...p} />}
    </div>
  )

export default defineFixtures<Props>({
  name: "slider",
  a11yDiffGroups: [
    {
      "cases": ["slider-0", "slider-40", "slider-100", "slider-disabled", "slider-display-tooltip", "slider-range", "slider-range-disabled", "slider-l10n-de-DE", "slider-l10n-zh-CN", "slider-l10n-ar-EG"],
      "diff": {
        "ignore": [
          "/ours/ax/0/children/0/children/0",
          "/ui5/ax/0/children/0/children/0/children/0/children/1",
          "/ui5/ax/0/children/0/children/0/children/0",
          "/ui5/ax/0/children/0/children/0"
        ],
        "reason": "SliderScaleTemplate.js uses a shadow scale and an inert progress hover area. Unwrap only unnamed, state-free layout wrappers and the empty hover node."
      }
    },
    {
      "cases": ["slider-tickmarks", "slider-labels", "slider-range-tickmarks"],
      "diff": {
        "ignore": [
          "/ours/ax/0/children/0/children/0",
          "/ui5/ax/0/children/0/children/0/children/0/children/2",
          "/ui5/ax/0/children/0/children/0/children/0",
          "/ui5/ax/0/children/0/children/0"
        ],
        "reason": "SliderScaleTemplate.js inserts tickmarks before the progress hover area. Unwrap only the scale layout and empty hover node, retaining every tick and visible label."
      }
    }
  ],
  a11yDiff: {
    "slider-editable-range": {
      "ignore": [
        "/ours/ax/0/children/0/children/3",
        "/ours/ax/0/children/0/children/0",
        "/ui5/ax/0/children/0/children/0/children/0/children/1",
        "/ui5/ax/0/children/0/children/0/children/0",
        "/ui5/ax/0/children/0/children/0"
      ],
      "reason": "RangeSliderTemplate.js and SliderScaleTemplate.js use a shadow scale and slot. Flatten only empty-named, state-free layout wrappers, retaining all slider nodes, shared F2 help text and ARIA relationships."
    }
  },
  cases: ([
    ...["de-DE", "zh-CN", "ar-EG"].map(locale => ({ id: `slider-l10n-${locale}`, props: { locale, value: 0.5, min: 0, max: 2, step: 0.1 } })),
    { id: "slider-0", props: { value: 0 } },
    { id: "slider-40", props: { value: 40 } },
    { id: "slider-100", props: { value: 100 } },
    { id: "slider-tickmarks", props: { value: 3, min: 0, max: 10, showTickmarks: true } },
    { id: "slider-labels", props: { value: 6, min: 0, max: 10, showTickmarks: true, labelInterval: 2 } },
    { id: "slider-disabled", props: { value: 30, disabled: true } },
    { id: "slider-display-tooltip", props: { value: 40, showTooltip: true, tooltipFixture: true } },
    { id: "slider-editable-range", props: { range: [0.5, 1.5], min: 0, max: 2, step: 0.1, editableTooltip: true, tooltipFixture: true } },
    { id: "slider-range", props: { range: [20, 70] } },
    { id: "slider-range-tickmarks", props: { range: [2, 6], min: 0, max: 10, showTickmarks: true, labelInterval: 5 } },
    { id: "slider-range-disabled", props: { range: [10, 50], disabled: true } },
  ] satisfies import("../fixture-types").FixtureCase<Props>[]).filter(fixture => !fixture.id.includes("-l10n-") || ("locale" in fixture.props && fixture.props.locale === readPageOptions().locale)),
  react: (props) => {
    const locale = props.locale ?? (props.tooltipFixture ? readPageOptions().locale : undefined)
    const texts = locale === "de-DE" ? de : locale === "zh-CN" ? zh : locale === "ar-EG" ? ar : undefined
    return locale ? <FioriLocaleProvider locale={locale} texts={texts}>{renderFixture(props)}</FioriLocaleProvider> : renderFixture(props)
  },
})
