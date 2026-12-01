import * as React from "react"
import { ObjectAttribute, ObjectIdentifier } from "@/components/ui/object-identifier"
import { ObjectNumber } from "@/components/ui/object-number"
import { ObjectStatus, type ObjectStatusState } from "@/components/ui/object-status"
import { alert, error, information, sysEnter2 } from "@/lib/fiori-icons"
import { FioriLocaleProvider } from "@/lib/fiori-locale"
import ar from "../../../registry/i18n/ar.json"
import de from "../../../registry/i18n/de.json"
import zh from "../../../registry/i18n/zh-CN.json"

import { defineFixtures, readPageOptions } from "../fixture-types"

type Props = { kind: "status" | "inverted" | "large" | "number" | "identifier" | "semantics" | "text-override" | "legacy-provider" | "localized-pixels" }
const packs = { "ar-EG": ar, "de-DE": de, "zh-CN": zh }
const indicationStates = ["indication1", "indication2", "indication3", "indication4", "indication6", "indication7", "indication8", "indication9", "indication10"] as const
const otherStates = ["negative", "positive", "information", ...indicationStates] as const

function StatusSemantics({ override, legacy }: { override?: boolean; legacy?: boolean }) {
  const [presses, setPresses] = React.useState(0)
  const { locale } = readPageOptions()
  const pack = legacy ? { VALUE_STATE_WARNING: "Legacy warning", LABEL_COLON: "!" } : packs[locale as keyof typeof packs]
  return <FioriLocaleProvider locale={locale} texts={pack}>
    <div>
      <span id="object-status-external">Order</span>
      <ObjectStatus
        id="object-status-active"
        aria-labelledby="object-status-external"
        title="Status"
        text="Delivery"
        state="indication5"
        active
        onClick={() => setPresses(value => value + 1)}
        texts={override ? { activeStatus: "Delivery status action", indication5: "Packing prepared" } : undefined}
        stateAnnouncementText={override ? "Ready for carrier" : undefined}
      />
      <ObjectStatus id="object-status-inactive" title="Status" text="Hold" state="critical" texts={override ? { critical: "Packed warning", colon: "·", status: "Shipment status" } : undefined} />
      <ObjectStatus id="object-status-icon" icon={sysEnter2} iconLabel={override ? "Shipment artwork" : undefined} texts={override ? { icon: "Provided icon" } : undefined} />
      <ObjectStatus id="object-status-empty" active />
      {otherStates.map(state => <ObjectStatus key={state} id={`object-status-${state}`} text="Delivery" state={state} />)}
      <output data-testid="object-status-presses">{presses}</output>
    </div>
  </FioriLocaleProvider>
}

const states: [ObjectStatusState, string, typeof error | undefined][] = [
  ["none", "Draft", undefined],
  ["positive", "Delivered", sysEnter2],
  ["critical", "Delayed", alert],
  ["negative", "Blocked", error],
  ["information", "In Process", information],
  ["indication5", "Indication 5", undefined],
]

function LocalizedStatusPixels() {
  return <FioriLocaleProvider locale="zh-CN" texts={zh}>
    <div className="flex w-[14rem] flex-col items-start gap-2">
      <ObjectStatus title="Status" text="Hold" state="critical" />
      <ObjectStatus title="Status" text="Delivery" state="positive" active />
      <ObjectStatus icon={information} />
      <ObjectStatus title="Status" text="Delivery" state="positive" active />
    </div>
  </FioriLocaleProvider>
}

// sap.m ObjectStatus / ObjectNumber / ObjectIdentifier / ObjectAttribute have no UI5 Web Component to pixel-compare
// against. These cells are for the docs grid and screenshot review against the Fiori guideline images ("Object
// Status", "Object Number", "Object Display Components"); see tests/object-status.spec.ts.
export default defineFixtures<Props>({
  name: "object-status",
  cases: [
    { id: "object-status-states", props: { kind: "status" } },
    { id: "object-status-inverted", props: { kind: "inverted" } },
    { id: "object-status-large", props: { kind: "large" } },
    { id: "object-status-number", props: { kind: "number" } },
    { id: "object-status-identifier", props: { kind: "identifier" } },
    { id: "object-status-semantics", props: { kind: "semantics" } },
    { id: "object-status-text-override", props: { kind: "text-override" } },
    { id: "object-status-legacy-provider", props: { kind: "legacy-provider" } },
    { id: "object-status-localized-pixels", props: { kind: "localized-pixels" } },
  ],
  react: ({ kind }) => {
    if (kind === "semantics" || kind === "text-override" || kind === "legacy-provider")
      return <StatusSemantics override={kind === "text-override"} legacy={kind === "legacy-provider"} />
    if (kind === "localized-pixels") return <LocalizedStatusPixels />
    if (kind === "status" || kind === "inverted")
      return (
        <div className="flex w-[14rem] flex-col items-start gap-2">
          {states.map(([s, t, i]) => (
            <ObjectStatus key={s} state={s} text={t} icon={i} inverted={kind === "inverted"} title={kind === "status" && s === "none" ? "Status" : undefined} />
          ))}
        </div>
      )
    if (kind === "large")
      return (
        <div className="flex w-[14rem] flex-col items-start gap-2">
          <ObjectStatus large state="positive" text="Delivery" />
          <ObjectStatus large state="negative" text="To Be Selected" />
        </div>
      )
    if (kind === "number")
      return (
        <div className="flex w-[14rem] flex-col items-start gap-2">
          <ObjectNumber number="379.99" unit="USD" />
          <ObjectNumber number="12,897.00" unit="EUR" emphasized={false} />
          <ObjectNumber number="-25.00" unit="EUR" state="negative" />
          <ObjectNumber number="1,200" unit="PC" state="positive" inverted />
          <ObjectNumber number="379.99" unit="USD" large />
        </div>
      )
    return (
      <div className="flex w-[14rem] flex-col items-start gap-3">
        <ObjectIdentifier title="Robot Arm Series 9" text="PO-48865" />
        <ObjectIdentifier title="10223882001820" text="Jologa" titleActive titleHref="#" />
        <ObjectAttribute title="Manufacturer" text="Robotech" />
        <ObjectAttribute title="Supplier" text="Robotech (234242343)" active href="#" />
      </div>
    )
  },
  // No Web Component renderer exists. object-status.spec.ts pairs the controls with installed OpenUI5.
  skipCompare: ["object-status-states", "object-status-inverted", "object-status-large", "object-status-number", "object-status-identifier", "object-status-semantics", "object-status-text-override", "object-status-legacy-provider", "object-status-localized-pixels"],
})
