import { MessageItem, MessageView } from "@/components/ui/message-view"
import { FioriLocaleProvider } from "@/lib/fiori-locale"
import ar from "../../../registry/i18n/ar"
import de from "../../../registry/i18n/de"
import zh from "../../../registry/i18n/zh-CN"
import { defineFixtures, readPageOptions } from "../fixture-types"
import { fixtureSize, groupedRowNames, messages, messageViewFixtures, mixedIds, type MessageViewCase } from "./message-view.cases"

const packs = { "de-DE": de, "zh-CN": zh, "ar-EG": ar }
const hostile = {
  role: "button", id: "foreign-view", tabIndex: 7, "aria-hidden": true, "aria-owns": "foreign-contents",
  "data-li-selection": "", "data-li-Selection": "",
  "data-slot": "foreign-slot", "data-message-view-page": "foreign-page", "data-message-view-part": "foreign-part", "data-form-id": "order-42",
}

export function MessageViewFixture({ ids = mixedIds, grouped, filter, detail, header, custom }: MessageViewCase) {
  const options = typeof location === "undefined" ? undefined : readPageOptions()
  const locale = options?.locale
  const query = typeof location === "undefined" ? undefined : new URLSearchParams(location.search)
  const overrides = query?.has("message-view-text-override")
  const modal = query?.get("message-view-modal")
  const content = (
    <div style={fixtureSize}>
      <MessageView {...(custom ? hostile : {})} groupItems={grouped} showDetailsPageHeader={header}
        filter={filter} selectedMessageId={detail} animated={detail || filter || query?.has("message-view-no-animation") ? false : undefined}
        texts={overrides ? { all: "All validation messages", noData: "Your form has no messages", messageTypes: "Validation filters", back: "Return to validation", error: "Blocking issues", messageDetails: "Validation detail opened" } : undefined}
        className={custom ? "supplier-message-view" : undefined}
        classNames={custom ? { filter: "supplier-message-filter", list: "supplier-message-list", title: "supplier-message-title" } : undefined}>
        {ids.map(id => <MessageItem key={id} {...messages[id]} aria-label={grouped ? groupedRowNames[id] : undefined} />)}
      </MessageView>
    </div>
  )
  const modalRole = modal === "dialog" || modal === "alertdialog" ? modal : undefined
  const Modal = modal === "native" ? "dialog" : "div"
  return <FioriLocaleProvider locale={locale} dir={options?.dir} texts={packs[locale as keyof typeof packs]}>
    {modal === "native" || modalRole ? <Modal data-message-view-modal-host="" role={modalRole}
      aria-modal={modalRole ? true : undefined} aria-labelledby="message-view-modal-title">
      <h1 id="message-view-modal-title">Order validation</h1>
      {content}
    </Modal> : content}
  </FioriLocaleProvider>
}

export default defineFixtures({
  ...messageViewFixtures, react: props => <MessageViewFixture {...props} />,
  a11yDiffGroups: [
    {
      "cases": [
        "message-view-empty"
      ],
      "diff": {
        "ignore": [
          "/ours/ax/0/children/0",
          "/ours/ax/0/children/0/children/0",
          "/ours/ax/0/children/0/children/0/children/0/children/0/children/0",
          "/ui5/ax/0/children/0",
          "/ui5/ax/0/children/0/children/0",
          "/ui5/ax/0/children/0/children/0/children/0",
          "/ui5/ax/0/children/0/children/0/children/0/children/0",
          "/ui5/ax/0/children/0/children/0/children/0/children/0/children/0/children/0/children/0"
        ],
        "reason": "WCR MessageView/FlexBox and UI5 List/Title templates add unnamed state-free host/slot wrappers. Unwrap these exact paths while comparing every semantic descendant."
      }
    },
    {
      "cases": [
        "message-view-single"
      ],
      "diff": {
        "ignore": [
          "/ours/ax/0/children/0",
          "/ours/ax/0/children/0/children/0",
          "/ours/ax/0/children/0/children/0/children/1/children/0/children/0",
          "/ours/ax/0/children/0/children/0/children/1/children/0/children/1",
          "/ours/ax/0/children/0/children/0/children/1/children/0/children/2",
          "/ui5/ax/0/children/0",
          "/ui5/ax/0/children/0/children/0",
          "/ui5/ax/0/children/0/children/0/children/0",
          "/ui5/ax/0/children/0/children/0/children/0/children/0",
          "/ui5/ax/0/children/0/children/0/children/0/children/0/children/1/children/0"
        ],
        "reason": "WCR MessageView/FlexBox and UI5 List/Title templates add unnamed state-free host/slot wrappers. Unwrap these exact paths while comparing every semantic descendant."
      }
    },
    {
      "cases": [
        "message-view-single-severity"
      ],
      "diff": {
        "ignore": [
          "/ours/ax/0/children/0",
          "/ours/ax/0/children/0/children/0",
          "/ours/ax/0/children/0/children/0/children/1/children/0/children/0",
          "/ours/ax/0/children/0/children/0/children/1/children/0/children/1",
          "/ours/ax/0/children/0/children/0/children/1/children/0/children/2",
          "/ours/ax/0/children/0/children/0/children/1/children/1/children/0",
          "/ours/ax/0/children/0/children/0/children/1/children/1/children/1",
          "/ours/ax/0/children/0/children/0/children/1/children/1/children/2",
          "/ui5/ax/0/children/0",
          "/ui5/ax/0/children/0/children/0",
          "/ui5/ax/0/children/0/children/0/children/0",
          "/ui5/ax/0/children/0/children/0/children/0/children/0",
          "/ui5/ax/0/children/0/children/0/children/0/children/0/children/1/children/0",
          "/ui5/ax/0/children/0/children/0/children/0/children/0/children/1/children/1"
        ],
        "reason": "WCR MessageView/FlexBox and UI5 List/Title templates add unnamed state-free host/slot wrappers. Unwrap these exact paths while comparing every semantic descendant."
      }
    },
    {
      "cases": [
        "message-view-mixed"
      ],
      "diff": {
        "ignore": [
          "/ours/ax/0/children/1",
          "/ours/ax/0/children/1/children/0",
          "/ours/ax/0/children/1/children/0/children/1/children/0/children/0",
          "/ours/ax/0/children/1/children/0/children/1/children/0/children/1",
          "/ours/ax/0/children/1/children/0/children/1/children/0/children/2",
          "/ours/ax/0/children/1/children/0/children/1/children/1/children/0",
          "/ours/ax/0/children/1/children/0/children/1/children/1/children/1",
          "/ours/ax/0/children/1/children/0/children/1/children/1/children/2",
          "/ours/ax/0/children/1/children/0/children/1/children/2/children/0",
          "/ours/ax/0/children/1/children/0/children/1/children/2/children/1",
          "/ours/ax/0/children/1/children/0/children/1/children/2/children/2",
          "/ours/ax/0/children/1/children/0/children/1/children/3/children/0",
          "/ours/ax/0/children/1/children/0/children/1/children/3/children/1",
          "/ours/ax/0/children/1/children/0/children/1/children/3/children/2",
          "/ours/ax/0/children/1/children/0/children/1/children/4/children/0",
          "/ours/ax/0/children/1/children/0/children/1/children/4/children/1",
          "/ours/ax/0/children/1/children/0/children/1/children/4/children/2",
          "/ours/ax/0/children/1/children/0/children/1/children/5/children/0",
          "/ours/ax/0/children/1/children/0/children/1/children/5/children/1",
          "/ours/ax/0/children/1/children/0/children/1/children/5/children/2",
          "/ui5/ax/0/children/0/children/0/children/0/children/0",
          "/ui5/ax/0/children/0/children/0/children/1/children/0",
          "/ui5/ax/0/children/0/children/0/children/2/children/0",
          "/ui5/ax/0/children/0/children/0/children/3/children/0",
          "/ui5/ax/0/children/0/children/0/children/4/children/0",
          "/ui5/ax/0/children/1",
          "/ui5/ax/0/children/1/children/0",
          "/ui5/ax/0/children/1/children/0/children/0",
          "/ui5/ax/0/children/1/children/0/children/0/children/0",
          "/ui5/ax/0/children/1/children/0/children/0/children/0/children/1/children/0",
          "/ui5/ax/0/children/1/children/0/children/0/children/0/children/1/children/1",
          "/ui5/ax/0/children/1/children/0/children/0/children/0/children/1/children/2",
          "/ui5/ax/0/children/1/children/0/children/0/children/0/children/1/children/3",
          "/ui5/ax/0/children/1/children/0/children/0/children/0/children/1/children/4",
          "/ui5/ax/0/children/1/children/0/children/0/children/0/children/1/children/5",
          "/ax/0/children/0/children/0/children/0/properties/invalid",
          "/ax/0/children/0/children/0/children/1/properties/invalid",
          "/ax/0/children/0/children/0/children/2/properties/invalid",
          "/ax/0/children/0/children/0/children/3/properties/invalid",
          "/ax/0/children/0/children/0/children/4/properties/invalid"
        ],
        "reason": "WCR MessageView/FlexBox and UI5 List/Title templates add unnamed state-free host/slot wrappers. Unwrap these exact paths while comparing every semantic descendant. SegmentedButtonItemTemplate uses an li option. Petalo native button options expose Chromium implicit invalid=false only at the listed scalar paths."
      }
    },
    {
      "cases": [
        "message-view-grouped"
      ],
      "diff": {
        "ignore": [
          "/ours/ax/0/children/1",
          "/ours/ax/0/children/1/children/0",
          "/ours/ax/0/children/1/children/0/children/1/children/0/children/0",
          "/ours/ax/0/children/1/children/0/children/1/children/0/children/1",
          "/ours/ax/0/children/1/children/0/children/1/children/0/children/2",
          "/ours/ax/0/children/1/children/0/children/1/children/1/children/1/children/0",
          "/ours/ax/0/children/1/children/0/children/1/children/1/children/1/children/0/children/0/children/0",
          "/ours/ax/0/children/1/children/0/children/1/children/1/children/1/children/0/children/0/children/1",
          "/ours/ax/0/children/1/children/0/children/1/children/1/children/1/children/0/children/0/children/2",
          "/ours/ax/0/children/1/children/0/children/1/children/1/children/1/children/0/children/1/children/0",
          "/ours/ax/0/children/1/children/0/children/1/children/1/children/1/children/0/children/1/children/1",
          "/ours/ax/0/children/1/children/0/children/1/children/1/children/1/children/0/children/1/children/2",
          "/ours/ax/0/children/1/children/0/children/1/children/1/children/1/children/0/children/2/children/0",
          "/ours/ax/0/children/1/children/0/children/1/children/1/children/1/children/0/children/2/children/1",
          "/ours/ax/0/children/1/children/0/children/1/children/1/children/1/children/0/children/2/children/2",
          "/ours/ax/0/children/1/children/0/children/1/children/2/children/1/children/0",
          "/ours/ax/0/children/1/children/0/children/1/children/2/children/1/children/0/children/0/children/0",
          "/ours/ax/0/children/1/children/0/children/1/children/2/children/1/children/0/children/0/children/1",
          "/ours/ax/0/children/1/children/0/children/1/children/2/children/1/children/0/children/0/children/2",
          "/ours/ax/0/children/1/children/0/children/1/children/2/children/1/children/0/children/1/children/0",
          "/ours/ax/0/children/1/children/0/children/1/children/2/children/1/children/0/children/1/children/1",
          "/ours/ax/0/children/1/children/0/children/1/children/2/children/1/children/0/children/1/children/2",
          "/ui5/ax/0/children/0/children/0/children/0/children/0",
          "/ui5/ax/0/children/0/children/0/children/1/children/0",
          "/ui5/ax/0/children/0/children/0/children/2/children/0",
          "/ui5/ax/0/children/0/children/0/children/3/children/0",
          "/ui5/ax/0/children/0/children/0/children/4/children/0",
          "/ui5/ax/0/children/1",
          "/ui5/ax/0/children/1/children/0",
          "/ui5/ax/0/children/1/children/0/children/0",
          "/ui5/ax/0/children/1/children/0/children/0/children/0",
          "/ui5/ax/0/children/1/children/0/children/0/children/0/children/1/children/0",
          "/ui5/ax/0/children/1/children/0/children/0/children/0/children/1/children/1/children/1/children/0",
          "/ui5/ax/0/children/1/children/0/children/0/children/0/children/1/children/1/children/1/children/0/children/0",
          "/ui5/ax/0/children/1/children/0/children/0/children/0/children/1/children/1/children/1/children/0/children/1",
          "/ui5/ax/0/children/1/children/0/children/0/children/0/children/1/children/1/children/1/children/0/children/2",
          "/ui5/ax/0/children/1/children/0/children/0/children/0/children/1/children/2/children/1/children/0",
          "/ui5/ax/0/children/1/children/0/children/0/children/0/children/1/children/2/children/1/children/0/children/0",
          "/ui5/ax/0/children/1/children/0/children/0/children/0/children/1/children/2/children/1/children/0/children/1",
          "/ui5/snapshot/1/children/1/children/1/children",
          "/ui5/snapshot/1/children/5/children/1/children",
          "/ax/0/children/0/children/0/children/0/properties/invalid",
          "/ax/0/children/0/children/0/children/1/properties/invalid",
          "/ax/0/children/0/children/0/children/2/properties/invalid",
          "/ax/0/children/0/children/0/children/3/properties/invalid",
          "/ax/0/children/0/children/0/children/4/properties/invalid"
        ],
        "reason": "WCR MessageView/FlexBox and UI5 List/Title templates add unnamed state-free host/slot wrappers. Unwrap these exact paths while comparing every semantic descendant. SegmentedButtonItemTemplate uses an li option. Petalo native button options expose Chromium implicit invalid=false only at the listed scalar paths. ListItemGroupTemplate crosses shadow roots with aria-owns. The exact named-list relocation retains the native AX group names, targets, child names and order."
      }
    },
    {
      "cases": [
        "message-view-filtered",
        "message-view-returned",
        "message-view-customise"
      ],
      "diff": {
        "ignore": [
          "/ours/ax/0/children/1",
          "/ours/ax/0/children/1/children/0",
          "/ours/ax/0/children/1/children/0/children/1/children/0/children/0",
          "/ours/ax/0/children/1/children/0/children/1/children/0/children/1",
          "/ours/ax/0/children/1/children/0/children/1/children/0/children/2",
          "/ours/ax/0/children/1/children/0/children/1/children/1/children/0",
          "/ours/ax/0/children/1/children/0/children/1/children/1/children/1",
          "/ours/ax/0/children/1/children/0/children/1/children/1/children/2",
          "/ui5/ax/0/children/0/children/0/children/0/children/0",
          "/ui5/ax/0/children/0/children/0/children/1/children/0",
          "/ui5/ax/0/children/0/children/0/children/2/children/0",
          "/ui5/ax/0/children/0/children/0/children/3/children/0",
          "/ui5/ax/0/children/0/children/0/children/4/children/0",
          "/ui5/ax/0/children/1",
          "/ui5/ax/0/children/1/children/0",
          "/ui5/ax/0/children/1/children/0/children/0",
          "/ui5/ax/0/children/1/children/0/children/0/children/0",
          "/ui5/ax/0/children/1/children/0/children/0/children/0/children/1/children/0",
          "/ui5/ax/0/children/1/children/0/children/0/children/0/children/1/children/1",
          "/ax/0/children/0/children/0/children/0/properties/invalid",
          "/ax/0/children/0/children/0/children/1/properties/invalid",
          "/ax/0/children/0/children/0/children/2/properties/invalid",
          "/ax/0/children/0/children/0/children/3/properties/invalid",
          "/ax/0/children/0/children/0/children/4/properties/invalid"
        ],
        "reason": "WCR MessageView/FlexBox and UI5 List/Title templates add unnamed state-free host/slot wrappers. Unwrap these exact paths while comparing every semantic descendant. SegmentedButtonItemTemplate uses an li option. Petalo native button options expose Chromium implicit invalid=false only at the listed scalar paths."
      }
    },
    {
      "cases": [
        "message-view-detail",
        "message-view-detail-link"
      ],
      "diff": {
        "ignore": [
          "/ours/ax/0/children/2",
          "/ui5/ax/0/children/1",
          "/ui5/ax/0/children/2"
        ],
        "ui5FormHosts": [
          "/ui5/ax/0/children/0/children/0"
        ],
        "reason": "WCR MessageView/FlexBox and UI5 List/Title templates add unnamed state-free host/slot wrappers. Unwrap these exact paths while comparing every semantic descendant. ButtonTemplate renders the inner Back inside a form-associated shadow host with implicit invalid=false."
      }
    },
    {
      "cases": [
        "message-view-detail-no-header"
      ],
      "diff": {
        "ignore": [
          "/ours/ax/0/children/1",
          "/ui5/ax/0/children/0",
          "/ui5/ax/0/children/1"
        ],
        "reason": "WCR MessageView/FlexBox and UI5 List/Title templates add unnamed state-free host/slot wrappers. Unwrap these exact paths while comparing every semantic descendant."
      }
    }
  ],
})
