import { Checkbox } from "@/components/ui/checkbox"
import type { ValueState } from "@/components/ui/input"

import { defineFixtures } from "../fixture-types"
import { ChoiceLocale } from "./choice-locale.cases"

type Props = {
  checked?: boolean | "indeterminate"
  text?: string
  disabled?: boolean
  readOnly?: boolean
  required?: boolean
  valueState?: ValueState
  nameRef?: boolean
  form?: boolean
}
const states = ["negative", "critical", "positive", "information"] as const

export default defineFixtures<Props>({
  name: "checkbox",
  cases: [
    { id: "checkbox", props: {} },
    { id: "checkbox-checked", props: { checked: true } },
    { id: "checkbox-indeterminate", props: { checked: "indeterminate" } },
    { id: "checkbox-text", props: { text: "Accept terms" } },
    { id: "checkbox-text-checked", props: { text: "Accept terms", checked: true } },
    { id: "checkbox-text-required", props: { text: "Accept terms", required: true } },
    { id: "checkbox-required-form", props: { required: true, form: true } },
    { id: "checkbox-name-ref", props: { nameRef: true } },
    { id: "checkbox-disabled", props: { text: "Disabled", disabled: true } },
    { id: "checkbox-disabled-checked", props: { text: "Disabled", disabled: true, checked: true } },
    { id: "checkbox-readonly", props: { text: "Read only", readOnly: true } },
    { id: "checkbox-readonly-checked", props: { text: "Read only", readOnly: true, checked: true } },
    ...states.map((valueState) => ({ id: `checkbox-${valueState}`, props: { valueState } })),
    ...states.map((valueState) => ({ id: `checkbox-${valueState}-checked`, props: { valueState, checked: true, text: "Option" } })),
    { id: "checkbox-critical-indeterminate", props: { valueState: "critical", checked: "indeterminate" } },
  ],
  a11yDiff: {
    "checkbox": {"ignore":["/ax/0/properties/invalid","/ui5/ax/0/children/0"],"reason":"CheckBoxTemplate.js uses an inert box and a shadow Label. Chromium adds implicit button validity; Petalo also announces the negative state."},
    "checkbox-checked": {"ignore":["/ax/0/properties/invalid","/ui5/ax/0/children/0"],"reason":"CheckBoxTemplate.js uses an inert box and a shadow Label. Chromium adds implicit button validity; Petalo also announces the negative state."},
    "checkbox-indeterminate": {"ignore":["/ax/0/properties/invalid","/ui5/ax/0/children/0"],"reason":"CheckBoxTemplate.js uses an inert box and a shadow Label. Chromium adds implicit button validity; Petalo also announces the negative state."},
    "checkbox-text": {"ignore":["/ax/0/properties/invalid","/ours/ax/0/children/0","/ui5/ax/0/children/0"],"choice":{"labels":["/ui5/ax/0/children/1"]},"reason":"CheckBoxTemplate.js uses an inert box and a shadow Label. Chromium adds implicit button validity; Petalo also announces the negative state."},
    "checkbox-text-checked": {"ignore":["/ax/0/properties/invalid","/ours/ax/0/children/0","/ui5/ax/0/children/0"],"choice":{"labels":["/ui5/ax/0/children/1"]},"reason":"CheckBoxTemplate.js uses an inert box and a shadow Label. Chromium adds implicit button validity; Petalo also announces the negative state."},
    "checkbox-text-required": {"ignore":["/ax/0/properties/invalid","/ours/ax/0/children/0","/ui5/ax/0/children/0","/ui5/ax/0/children/1"],"choice":{"labels":["/ui5/ax/0/children/1/children/0"]},"reason":"CheckBoxTemplate.js uses an inert box and a shadow Label. Chromium adds implicit button validity; Petalo also announces the negative state."},
    "checkbox-required-form": {"ignore":["/ax/0/children/0/properties/invalid","/ui5/ax/0/children/0/children/0"],"reason":"CheckBoxTemplate.js uses an inert box and a shadow Label. Chromium adds implicit button validity; Petalo also announces the negative state."},
    "checkbox-name-ref": {"ignore":["/ax/0/properties/invalid","/ui5/ax/0/children/0"],"choice":{"nameRef":"/ax/0"},"reason":"CheckBoxTemplate.js uses an inert box and a shadow Label. Chromium adds implicit button validity; Petalo also announces the negative state."},
    "checkbox-disabled": {"ignore":["/ax/0/properties/invalid","/ours/ax/0/children/0","/ui5/ax/0/children/0"],"choice":{"labels":["/ui5/ax/0/children/1"]},"reason":"CheckBoxTemplate.js uses an inert box and a shadow Label. Chromium adds implicit button validity; Petalo also announces the negative state."},
    "checkbox-disabled-checked": {"ignore":["/ax/0/properties/invalid","/ours/ax/0/children/0","/ui5/ax/0/children/0"],"choice":{"labels":["/ui5/ax/0/children/1"]},"reason":"CheckBoxTemplate.js uses an inert box and a shadow Label. Chromium adds implicit button validity; Petalo also announces the negative state."},
    "checkbox-readonly": {"ignore":["/ax/0/properties/invalid","/ours/ax/0/children/0","/ui5/ax/0/children/0"],"choice":{"labels":["/ui5/ax/0/children/1"]},"reason":"CheckBoxTemplate.js uses an inert box and a shadow Label. Chromium adds implicit button validity; Petalo also announces the negative state."},
    "checkbox-readonly-checked": {"ignore":["/ax/0/properties/invalid","/ours/ax/0/children/0","/ui5/ax/0/children/0"],"choice":{"labels":["/ui5/ax/0/children/1"]},"reason":"CheckBoxTemplate.js uses an inert box and a shadow Label. Chromium adds implicit button validity; Petalo also announces the negative state."},
    "checkbox-negative": {"ignore":["/ours/ax/0/children/0","/ui5/ax/0/children/0"],"choice":{"invalid":{"ax":"/ax/0","snapshot":"/snapshot/0"}},"reason":"CheckBoxTemplate.js uses an inert box and a shadow Label. Chromium adds implicit button validity; Petalo also announces the negative state."},
    "checkbox-critical": {"ignore":["/ax/0/properties/invalid","/ours/ax/0/children/0","/ui5/ax/0/children/0"],"reason":"CheckBoxTemplate.js uses an inert box and a shadow Label. Chromium adds implicit button validity; Petalo also announces the negative state."},
    "checkbox-positive": {"ignore":["/ax/0/properties/invalid","/ours/ax/0/children/0","/ui5/ax/0/children/0"],"reason":"CheckBoxTemplate.js uses an inert box and a shadow Label. Chromium adds implicit button validity; Petalo also announces the negative state."},
    "checkbox-information": {"ignore":["/ax/0/properties/invalid","/ui5/ax/0/children/0"],"reason":"CheckBoxTemplate.js uses an inert box and a shadow Label. Chromium adds implicit button validity; Petalo also announces the negative state."},
    "checkbox-negative-checked": {"ignore":["/ours/ax/0/children/0","/ours/ax/0/children/1","/ui5/ax/0/children/0"],"choice":{"invalid":{"ax":"/ax/0","snapshot":"/snapshot/0"},"labels":["/ui5/ax/0/children/1"]},"reason":"CheckBoxTemplate.js uses an inert box and a shadow Label. Chromium adds implicit button validity; Petalo also announces the negative state."},
    "checkbox-critical-checked": {"ignore":["/ax/0/properties/invalid","/ours/ax/0/children/0","/ours/ax/0/children/1","/ui5/ax/0/children/0"],"choice":{"labels":["/ui5/ax/0/children/1"]},"reason":"CheckBoxTemplate.js uses an inert box and a shadow Label. Chromium adds implicit button validity; Petalo also announces the negative state."},
    "checkbox-positive-checked": {"ignore":["/ax/0/properties/invalid","/ours/ax/0/children/0","/ours/ax/0/children/1","/ui5/ax/0/children/0"],"choice":{"labels":["/ui5/ax/0/children/1"]},"reason":"CheckBoxTemplate.js uses an inert box and a shadow Label. Chromium adds implicit button validity; Petalo also announces the negative state."},
    "checkbox-information-checked": {"ignore":["/ax/0/properties/invalid","/ours/ax/0/children/0","/ui5/ax/0/children/0"],"choice":{"labels":["/ui5/ax/0/children/1"]},"reason":"CheckBoxTemplate.js uses an inert box and a shadow Label. Chromium adds implicit button validity; Petalo also announces the negative state."},
    "checkbox-critical-indeterminate": {"ignore":["/ax/0/properties/invalid","/ours/ax/0/children/0","/ui5/ax/0/children/0"],"reason":"CheckBoxTemplate.js uses an inert box and a shadow Label. Chromium adds implicit button validity; Petalo also announces the negative state."}
  },
  react: ({ checked, text, disabled, readOnly, required, valueState, nameRef, form }) => {
    const control = <Checkbox
      defaultChecked={checked ?? false}
      text={text}
      disabled={disabled}
      readOnly={readOnly}
      required={required}
      valueState={valueState}
      name={form ? "terms" : undefined}
      aria-label={text || nameRef ? undefined : "Checkbox"}
      aria-labelledby={nameRef ? "checkbox-reference-label" : undefined}
    />
    if (nameRef) return <><span id="checkbox-reference-label" hidden>Checkbox from reference</span>{control}</>
    return <ChoiceLocale>{form ? <form className="contents">{control}</form> : control}</ChoiceLocale>
  },
})
