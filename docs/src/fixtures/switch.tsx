import { Switch } from "@/components/ui/switch"

import { defineFixtures } from "../fixture-types"
import { ChoiceLocale } from "./choice-locale.cases"

type Props = { checked?: boolean; design?: "textual" | "graphical"; textOn?: string; textOff?: string; disabled?: boolean; readOnly?: boolean; form?: boolean; nameRef?: boolean }

const variants: [string, Props][] = [
  ["", {}],
  ["-text", { textOn: "On", textOff: "Off" }],
  ["-graphical", { design: "graphical" }],
]

export default defineFixtures<Props>({
  name: "switch",
  cases: [
    ...variants.flatMap(([suffix, p]) => [
      { id: `switch${suffix}`, props: p },
      { id: `switch${suffix}-checked`, props: { ...p, checked: true } },
    ]),
    { id: "switch-disabled", props: { disabled: true } },
    { id: "switch-disabled-checked", props: { disabled: true, checked: true } },
    { id: "switch-text-disabled-checked", props: { textOn: "On", textOff: "Off", disabled: true, checked: true } },
    { id: "switch-graphical-disabled", props: { design: "graphical", disabled: true } },
    { id: "switch-readonly", props: { readOnly: true } },
    { id: "switch-readonly-checked", props: { readOnly: true, checked: true } },
    { id: "switch-text-readonly-checked", props: { textOn: "On", textOff: "Off", readOnly: true, checked: true } },
    { id: "switch-custom-track", props: { textOn: "Yes", textOff: "No" } },
    { id: "switch-custom-track-checked", props: { textOn: "Yes", textOff: "No", checked: true } },
    { id: "switch-duplicate-de", props: { textOn: "Ein", textOff: "Aus" } },
    { id: "switch-required-form", props: { form: true } },
    { id: "switch-name-ref", props: { nameRef: true } },
  ],
  a11yDiff: {
    "switch": {"ignore":["/ax/0/properties/invalid","/ui5/ax/0/children/0"],"reason":"SwitchTemplate.js adds inert track wrappers, and its theme uppercases the read-only description. Chromium adds implicit button validity."},
    "switch-checked": {"ignore":["/ax/0/properties/invalid","/ui5/ax/0/children/0/children/0","/ui5/ax/0/children/0"],"reason":"SwitchTemplate.js adds inert track wrappers, and its theme uppercases the read-only description. Chromium adds implicit button validity."},
    "switch-text": {"ignore":["/ax/0/properties/invalid","/ui5/ax/0/children/0"],"reason":"SwitchTemplate.js adds inert track wrappers, and its theme uppercases the read-only description. Chromium adds implicit button validity."},
    "switch-text-checked": {"ignore":["/ax/0/properties/invalid","/ui5/ax/0/children/0/children/0","/ui5/ax/0/children/0"],"reason":"SwitchTemplate.js adds inert track wrappers, and its theme uppercases the read-only description. Chromium adds implicit button validity."},
    "switch-graphical": {"ignore":["/ax/0/properties/invalid","/ui5/ax/0/children/0"],"reason":"SwitchTemplate.js adds inert track wrappers, and its theme uppercases the read-only description. Chromium adds implicit button validity."},
    "switch-graphical-checked": {"ignore":["/ax/0/properties/invalid","/ui5/ax/0/children/0/children/0","/ui5/ax/0/children/0"],"reason":"SwitchTemplate.js adds inert track wrappers, and its theme uppercases the read-only description. Chromium adds implicit button validity."},
    "switch-disabled": {"ignore":["/ax/0/properties/invalid","/ui5/ax/0/children/0"],"reason":"SwitchTemplate.js adds inert track wrappers, and its theme uppercases the read-only description. Chromium adds implicit button validity."},
    "switch-disabled-checked": {"ignore":["/ax/0/properties/invalid","/ui5/ax/0/children/0/children/0","/ui5/ax/0/children/0"],"reason":"SwitchTemplate.js adds inert track wrappers, and its theme uppercases the read-only description. Chromium adds implicit button validity."},
    "switch-text-disabled-checked": {"ignore":["/ax/0/properties/invalid","/ui5/ax/0/children/0/children/0","/ui5/ax/0/children/0"],"reason":"SwitchTemplate.js adds inert track wrappers, and its theme uppercases the read-only description. Chromium adds implicit button validity."},
    "switch-graphical-disabled": {"ignore":["/ax/0/properties/invalid","/ui5/ax/0/children/0"],"reason":"SwitchTemplate.js adds inert track wrappers, and its theme uppercases the read-only description. Chromium adds implicit button validity."},
    "switch-readonly": {"ignore":["/ax/0/properties/invalid","/ui5/ax/0/children/0/children/0","/ui5/ax/0/children/0"],"choice":{"switchReadOnly":true},"reason":"SwitchTemplate.js adds inert track wrappers, and its theme uppercases the read-only description. Chromium adds implicit button validity."},
    "switch-readonly-checked": {"ignore":["/ax/0/properties/invalid","/ui5/ax/0/children/0/children/0","/ui5/ax/0/children/0"],"choice":{"switchReadOnly":true},"reason":"SwitchTemplate.js adds inert track wrappers, and its theme uppercases the read-only description. Chromium adds implicit button validity."},
    "switch-text-readonly-checked": {"ignore":["/ax/0/properties/invalid","/ui5/ax/0/children/0/children/0","/ui5/ax/0/children/0"],"choice":{"switchReadOnly":true},"reason":"SwitchTemplate.js adds inert track wrappers, and its theme uppercases the read-only description. Chromium adds implicit button validity."},
    "switch-custom-track": {"ignore":["/ax/0/properties/invalid","/ui5/ax/0/children/0"],"reason":"SwitchTemplate.js adds inert track wrappers, and its theme uppercases the read-only description. Chromium adds implicit button validity."},
    "switch-duplicate-de": {"ignore":["/ax/0/properties/invalid","/ui5/ax/0/children/0"],"reason":"SwitchTemplate.js adds inert track wrappers, and its theme uppercases the read-only description. Chromium adds implicit button validity."},
    "switch-custom-track-checked": {"ignore":["/ax/0/properties/invalid","/ui5/ax/0/children/0/children/0","/ui5/ax/0/children/0"],"reason":"SwitchTemplate.js adds inert track wrappers, and its theme uppercases the read-only description. Chromium adds implicit button validity."},
    "switch-required-form": {"ignore":["/ax/0/children/0/properties/invalid","/ui5/ax/0/children/0/children/0"],"reason":"SwitchTemplate.js adds inert track wrappers, and its theme uppercases the read-only description. Chromium adds implicit button validity."},
    "switch-name-ref": {"ignore":["/ax/0/properties/invalid","/ui5/ax/0/children/0"],"choice":{"nameRef":"/ax/0"},"reason":"SwitchTemplate.js adds inert track wrappers, and its theme uppercases the read-only description. Chromium adds implicit button validity."}
  },
  react: ({ checked, design, textOn, textOff, disabled, readOnly, form, nameRef }) => {
    const control = <Switch defaultChecked={checked} design={design} textOn={textOn} textOff={textOff} disabled={disabled}
      readOnly={readOnly} aria-label={nameRef ? undefined : "Switch"} aria-labelledby={nameRef ? "switch-reference-label" : undefined}
      required={form} name={form ? "sync" : undefined} />
    if (nameRef) return <><span id="switch-reference-label" hidden>Switch from reference</span>{control}</>
    return <ChoiceLocale>{form ? <form className="contents">{control}</form> : control}</ChoiceLocale>
  },
})
