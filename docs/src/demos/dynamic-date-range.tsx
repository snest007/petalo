"use client"

import * as React from "react"
import { DynamicDateRange, type DynamicDateRangeOption, type DynamicDateRangeValue } from "@/components/ui/dynamic-date-range"
import { Label } from "@/components/ui/label"
import { addDays, startOfDay } from "@/lib/fiori-dates"
import { useFioriLocale } from "@/lib/fiori-locale"
import { defineDemo } from "./types"

const yesterdayAndToday: DynamicDateRangeOption = {
  label: "Yesterday and today",
  format: () => "Yesterday and today",
  parse: text => text === "Yesterday and today" ? [] : undefined,
  toDates: (_, { now }) => [addDays(startOfDay(now), -1), new Date(+addDays(startOfDay(now), 1) - 1)],
}

const english = {
  quarter: "This Quarter", today: "Today", field: "Quarter period", range: "Resolved date range",
  instructions: (quarter: string) => `Type “${quarter}” and press Enter, or select it in the date options.`,
}
const translations: Partial<Record<string, typeof english>> = {
  de: {
    quarter: "Dieses Quartal", today: "Heute", field: "Quartalszeitraum", range: "Ermittelter Zeitraum",
    instructions: quarter => `Geben Sie „${quarter}“ ein und drücken Sie die Eingabetaste oder wählen Sie den Eintrag in den Datumsoptionen aus.`,
  },
  zh: {
    quarter: "本季度", today: "今天", field: "季度时段", range: "计算后的日期范围",
    instructions: quarter => `输入“${quarter}”并按回车键，或在日期选项中选择该项。`,
  },
  ar: {
    quarter: "هذا الربع", today: "اليوم", field: "فترة الربع", range: "نطاق التواريخ المحسوب",
    instructions: quarter => `اكتب «${quarter}» واضغط على مفتاح الإدخال، أو اختره من خيارات التاريخ.`,
  },
}

function quarterTexts(locale: string) {
  return translations[new Intl.Locale(locale).language] ?? english
}

export const currentQuarterOptions = {
  THIS_QUARTER: {
    label: ({ locale }) => quarterTexts(locale).quarter,
    format: (_, { locale }) => quarterTexts(locale).quarter,
    parse: (text, { locale }) => {
      const compare = new Intl.Collator(locale, { sensitivity: "base" }).compare
      return compare(text.trim(), quarterTexts(locale).quarter) === 0 ? [] : undefined
    },
    toDates: (_, { now }) => {
      // UI5 toDates.js lastToDates/nextToDates anchor one end at today. This preset resolves both quarter boundaries.
      const firstMonth = Math.floor(now.getMonth() / 3) * 3
      const start = new Date(now)
      start.setMonth(firstMonth, 1)
      start.setHours(0, 0, 0, 0)
      const end = new Date(start)
      end.setMonth(firstMonth + 3, 0)
      end.setHours(23, 59, 59, 999)
      return [start, end]
    },
  },
} satisfies Record<string, DynamicDateRangeOption>

export function ThisQuarterExample() {
  const { locale, dir } = useFioriLocale()
  const texts = quarterTexts(locale)
  const [value, setValue] = React.useState<DynamicDateRangeValue | null>({ operator: "TODAY" })
  const id = React.useId()
  const [start, end] = value ? DynamicDateRange.toDates(value, { locale, customOptions: currentQuarterOptions }) : []
  const dates = new Intl.DateTimeFormat(locale, { calendar: "gregory", dateStyle: "medium" })

  return <div id="dynamic-date-range-current-quarter-demo" lang={locale} dir={dir === "rtl" ? dir : undefined} className="grid gap-2">
    <p id={`${id}-instructions`}>{texts.instructions(texts.quarter)}</p>
    <div>
      <Label htmlFor={id}>{texts.field}</Label>
      <DynamicDateRange id={id} aria-describedby={`${id}-instructions`} dir={dir === "rtl" ? dir : undefined}
        options={["TODAY", "THIS_QUARTER"]} customOptions={currentQuarterOptions}
        texts={{ today: texts.today }} value={value} onValueChange={setValue} />
    </div>
    <output aria-label={texts.range}>{start && end ? dates.formatRange(start, end) : ""}</output>
  </div>
}

function Demo() {
  const [value, setValue] = React.useState<DynamicDateRangeValue | null>({ operator: "TODAY" })
  return <div id="dynamic-date-range-demo" className="grid gap-4">
    <div>
      <Label id="dynamic-date-range-label" htmlFor="dynamic-date-range-period">Period</Label>
      <div><DynamicDateRange id="dynamic-date-range-period" aria-labelledby="dynamic-date-range-label" value={value} onValueChange={setValue} /></div>
      <output aria-label="Selected date expression">{value?.operator}</output>
    </div>
    <section>
      <h3>Customise</h3>
      <p>Register a domain option with <code>customOptions</code> or <code>DynamicDateRange.register()</code> and include its key in <code>options</code>. Use <code>toDates()</code> to resolve the range when the report runs. The experimental <code>classNames</code> map styles the parts.</p>
      <DynamicDateRange aria-label="Activity period" options={["TODAY", "RECENT_ACTIVITY"]}
        defaultValue={{ operator: "RECENT_ACTIVITY" }} customOptions={{ RECENT_ACTIVITY: yesterdayAndToday }} classNames={{ field: "tabular-nums" }} />
    </section>
    <section className="grid gap-2">
      <h3>This Quarter</h3>
      <ThisQuarterExample />
    </section>
  </div>
}

export default defineDemo({
  category: "Dates", title: "Dynamic Date Range", order: 88,
  docs: [{
    name: "dynamic-date-range",
    description: "Use a relative date expression or a fixed calendar value in the same field.",
    props: [
      { name: "options", type: "string[] | string", description: "Ordered subset of standard or registered operators." },
      { name: "value", type: "DynamicDateRangeValue | null", description: "Controlled operator and its optional date or number values." },
      { name: "onValueChange", type: "(value: DynamicDateRangeValue | null) => void", description: "Commit a parsed or chosen expression." },
    ],
  }],
  Demo,
})
