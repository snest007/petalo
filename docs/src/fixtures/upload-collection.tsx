import { document as documentIcon } from "@/lib/fiori-icons"
import { FioriLocaleProvider } from "@/lib/fiori-locale"
import ar from "../../../registry/i18n/ar.json"
import de from "../../../registry/i18n/de.json"
import zh from "../../../registry/i18n/zh-CN.json"
import { Icon } from "@/components/ui/icon"
import { UploadCollection, UploadCollectionItem, type UploadState } from "@/components/ui/upload-collection"

import { defineFixtures, readPageOptions } from "../fixture-types"

const localePacks = { "de-DE": de, "zh-CN": zh, "ar-EG": ar }

type Props = { state?: UploadState; progress?: number; clickable?: boolean; empty?: boolean; description?: string }

export default defineFixtures<Props>({
  name: "upload-collection",
  a11yDiff: {
    "upload-collection-complete": {
      "ignore": [
        "/ours/ax/0/children/0",
        "/ours/ax/0/children/0/children/0/children/0/children/0",
        "/ours/ax/0/children/0/children/0/children/0/children/0/children/1",
        "/ours/ax/0/children/0/children/0/children/0/children/1",
        "/ours/ax/0/children/0/children/0/children/0/children/2",
        "/ui5/ax/0/children/0",
        "/ui5/ax/0/children/0/children/0",
        "/ui5/ax/0/children/0/children/0/children/0",
        "/ui5/ax/0/children/0/children/0/children/0/children/0",
        "/ui5/ax/0/children/0/children/0/children/0/children/0/children/0",
        "/ui5/ax/0/children/0/children/0/children/0/children/0/children/0/children/1/children/0/children/0",
        "/ui5/ax/0/children/0/children/0/children/0/children/0/children/0/children/1/children/0/children/2"
      ],
      "ui5FormHosts": [
        "/ui5/ax/0/children/0/children/0/children/0/children/0/children/0/children/1/children/0/children/3"
      ],
      "ui5FocusScaffolding": [
        "/ui5/ax/0/children/0/children/0/children/0/children/0/children/0/children/0",
        "/ui5/ax/0/children/0/children/0/children/0/children/0/children/0/children/2"
      ],
      "reason": "UploadCollectionTemplate and ListTemplate compose shadow containers and before/after focus markers. Unwrap only the observed unnamed inert wrappers and proven empty focus markers. Preserve the list, row references, action names, values, roles and order."
    },
    "upload-collection-empty": {
      "ignore": [
        "/ours/ax/0/children/0",
        "/ours/ax/0/children/0/children/0/children/0/children/0/children/0",
        "/ours/ax/0/children/0/children/0/children/0/children/2",
        "/ours/ax/0/children/0/children/0/children/0/children/3",
        "/ui5/ax/0/children/0",
        "/ui5/ax/0/children/0/children/0",
        "/ui5/ax/0/children/0/children/0/children/0",
        "/ui5/ax/0/children/0/children/0/children/0/children/0",
        "/ui5/ax/0/children/0/children/0/children/0/children/0/children/0",
        "/ui5/ax/0/children/0/children/0/children/0/children/0/children/0/children/1/children/0/children/0/children/0",
        "/ui5/ax/0/children/0/children/0/children/0/children/0/children/0/children/1/children/0/children/1",
        "/ui5/ax/0/children/0/children/0/children/0/children/0/children/0/children/1/children/0/children/2"
      ],
      "ui5FocusScaffolding": [
        "/ui5/ax/0/children/0/children/0/children/0/children/0/children/0/children/0",
        "/ui5/ax/0/children/0/children/0/children/0/children/0/children/0/children/2"
      ],
      "reason": "UploadCollectionTemplate and ListTemplate compose shadow containers and before/after focus markers. Unwrap only the observed unnamed inert wrappers and proven empty focus markers. Preserve the list, row references, action names, values, roles and order."
    },
    "upload-collection-error": {
      "ignore": [
        "/ours/ax/0/children/0",
        "/ours/ax/0/children/0/children/0/children/0/children/0",
        "/ours/ax/0/children/0/children/0/children/0/children/0/children/1",
        "/ours/ax/0/children/0/children/0/children/0/children/0/children/1/children/0/children/0",
        "/ours/ax/0/children/0/children/0/children/0/children/1",
        "/ours/ax/0/children/0/children/0/children/0/children/2",
        "/ui5/ax/0/children/0",
        "/ui5/ax/0/children/0/children/0",
        "/ui5/ax/0/children/0/children/0/children/0",
        "/ui5/ax/0/children/0/children/0/children/0/children/0",
        "/ui5/ax/0/children/0/children/0/children/0/children/0/children/0",
        "/ui5/ax/0/children/0/children/0/children/0/children/0/children/0/children/1/children/0/children/0",
        "/ui5/ax/0/children/0/children/0/children/0/children/0/children/0/children/1/children/0/children/2",
        "/ui5/ax/0/children/0/children/0/children/0/children/0/children/0/children/1/children/0/children/2/children/0/children/0",
        "/ui5/ax/0/children/0/children/0/children/0/children/0/children/0/children/1/children/0/children/2/children/0/children/1"
      ],
      "ui5FormHosts": [
        "/ui5/ax/0/children/0/children/0/children/0/children/0/children/0/children/1/children/0/children/5",
        "/ui5/ax/0/children/0/children/0/children/0/children/0/children/0/children/1/children/0/children/6"
      ],
      "ui5FocusScaffolding": [
        "/ui5/ax/0/children/0/children/0/children/0/children/0/children/0/children/0",
        "/ui5/ax/0/children/0/children/0/children/0/children/0/children/0/children/2"
      ],
      "reason": "UploadCollectionTemplate and ListTemplate compose shadow containers and before/after focus markers. Unwrap only the observed unnamed inert wrappers and proven empty focus markers. Preserve the list, row references, action names, values, roles and order. The native hideValue progressbar has no accessible name. Preserve Petalo’s verified filename label required by axe, compare the exact file name, and compare the remaining progress state and values.",
      "uploadProgressName": true
    },
    "upload-collection-link": {
      "ignore": [
        "/ours/ax/0/children/0",
        "/ours/ax/0/children/0/children/0/children/0/children/0",
        "/ours/ax/0/children/0/children/0/children/0/children/1",
        "/ours/ax/0/children/0/children/0/children/0/children/2",
        "/ui5/ax/0/children/0",
        "/ui5/ax/0/children/0/children/0",
        "/ui5/ax/0/children/0/children/0/children/0",
        "/ui5/ax/0/children/0/children/0/children/0/children/0",
        "/ui5/ax/0/children/0/children/0/children/0/children/0/children/0",
        "/ui5/ax/0/children/0/children/0/children/0/children/0/children/0/children/1/children/0/children/0",
        "/ui5/ax/0/children/0/children/0/children/0/children/0/children/0/children/1/children/0/children/1"
      ],
      "ui5FormHosts": [
        "/ui5/ax/0/children/0/children/0/children/0/children/0/children/0/children/1/children/0/children/2"
      ],
      "ui5FocusScaffolding": [
        "/ui5/ax/0/children/0/children/0/children/0/children/0/children/0/children/0",
        "/ui5/ax/0/children/0/children/0/children/0/children/0/children/0/children/2"
      ],
      "reason": "UploadCollectionTemplate and ListTemplate compose shadow containers and before/after focus markers. Unwrap only the observed unnamed inert wrappers and proven empty focus markers. Preserve the list, row references, action names, values, roles and order."
    },
    "upload-collection-ready": {
      "ignore": [
        "/ours/ax/0/children/0",
        "/ours/ax/0/children/0/children/0/children/0/children/0",
        "/ours/ax/0/children/0/children/0/children/0/children/0/children/1",
        "/ours/ax/0/children/0/children/0/children/0/children/0/children/1/children/0/children/0",
        "/ours/ax/0/children/0/children/0/children/0/children/1",
        "/ours/ax/0/children/0/children/0/children/0/children/2",
        "/ui5/ax/0/children/0",
        "/ui5/ax/0/children/0/children/0",
        "/ui5/ax/0/children/0/children/0/children/0",
        "/ui5/ax/0/children/0/children/0/children/0/children/0",
        "/ui5/ax/0/children/0/children/0/children/0/children/0/children/0",
        "/ui5/ax/0/children/0/children/0/children/0/children/0/children/0/children/1/children/0/children/0",
        "/ui5/ax/0/children/0/children/0/children/0/children/0/children/0/children/1/children/0/children/2",
        "/ui5/ax/0/children/0/children/0/children/0/children/0/children/0/children/1/children/0/children/2/children/0/children/0",
        "/ui5/ax/0/children/0/children/0/children/0/children/0/children/0/children/1/children/0/children/2/children/0/children/0/children/0"
      ],
      "ui5FormHosts": [
        "/ui5/ax/0/children/0/children/0/children/0/children/0/children/0/children/1/children/0/children/5"
      ],
      "ui5FocusScaffolding": [
        "/ui5/ax/0/children/0/children/0/children/0/children/0/children/0/children/0",
        "/ui5/ax/0/children/0/children/0/children/0/children/0/children/0/children/2"
      ],
      "reason": "UploadCollectionTemplate and ListTemplate compose shadow containers and before/after focus markers. Unwrap only the observed unnamed inert wrappers and proven empty focus markers. Preserve the list, row references, action names, values, roles and order. The native hideValue progressbar has no accessible name. Preserve Petalo’s verified filename label required by axe, compare the exact file name, and compare the remaining progress state and values.",
      "uploadProgressName": true
    },
    "upload-collection-uploading": {
      "ignore": [
        "/ours/ax/0/children/0",
        "/ours/ax/0/children/0/children/0/children/0/children/0",
        "/ours/ax/0/children/0/children/0/children/0/children/0/children/1",
        "/ours/ax/0/children/0/children/0/children/0/children/0/children/1/children/0/children/0",
        "/ours/ax/0/children/0/children/0/children/0/children/1",
        "/ours/ax/0/children/0/children/0/children/0/children/2",
        "/ui5/ax/0/children/0",
        "/ui5/ax/0/children/0/children/0",
        "/ui5/ax/0/children/0/children/0/children/0",
        "/ui5/ax/0/children/0/children/0/children/0/children/0",
        "/ui5/ax/0/children/0/children/0/children/0/children/0/children/0",
        "/ui5/ax/0/children/0/children/0/children/0/children/0/children/0/children/1/children/0/children/0",
        "/ui5/ax/0/children/0/children/0/children/0/children/0/children/0/children/1/children/0/children/2",
        "/ui5/ax/0/children/0/children/0/children/0/children/0/children/0/children/1/children/0/children/2/children/0/children/0",
        "/ui5/ax/0/children/0/children/0/children/0/children/0/children/0/children/1/children/0/children/2/children/0/children/0/children/0"
      ],
      "ui5FormHosts": [
        "/ui5/ax/0/children/0/children/0/children/0/children/0/children/0/children/1/children/0/children/5",
        "/ui5/ax/0/children/0/children/0/children/0/children/0/children/0/children/1/children/0/children/6"
      ],
      "ui5FocusScaffolding": [
        "/ui5/ax/0/children/0/children/0/children/0/children/0/children/0/children/0",
        "/ui5/ax/0/children/0/children/0/children/0/children/0/children/0/children/2"
      ],
      "reason": "UploadCollectionTemplate and ListTemplate compose shadow containers and before/after focus markers. Unwrap only the observed unnamed inert wrappers and proven empty focus markers. Preserve the list, row references, action names, values, roles and order. The native hideValue progressbar has no accessible name. Preserve Petalo’s verified filename label required by axe, compare the exact file name, and compare the remaining progress state and values.",
      "uploadProgressName": true
    }
  },
  cases: [
    { id: "upload-collection-complete", props: { state: "complete", description: "Uploaded by John Doe" } },
    { id: "upload-collection-uploading", props: { state: "uploading", progress: 40 } },
    { id: "upload-collection-ready", props: { state: "ready", progress: 0 } },
    { id: "upload-collection-error", props: { state: "error", progress: 70 } },
    { id: "upload-collection-link", props: { state: "complete", clickable: true } },
    { id: "upload-collection-empty", props: { empty: true } },
  ],
  react: ({ state, progress, clickable, empty, description }) => {
    const locale = readPageOptions().locale as keyof typeof localePacks | null
    const itemAttributes = new URLSearchParams(location.search).has("upload-item-attributes")
    const collection = (
      <UploadCollection style={{ width: "40rem" }} aria-label="Attachments">
        {!empty && (
          <UploadCollectionItem
            fileName="LaptopHT-1000.jpg"
            role={itemAttributes ? "listitem" : undefined}
            aria-haspopup={itemAttributes ? "dialog" : undefined}
            aria-posinset={itemAttributes ? 2 : undefined}
            aria-setsize={itemAttributes ? 7 : undefined}
            fileNameClickable={clickable}
            uploadState={state}
            progress={progress}
            thumbnail={<Icon icon={documentIcon} />}
          >
            {description}
          </UploadCollectionItem>
        )}
      </UploadCollection>
    )
    return locale ? <FioriLocaleProvider locale={locale} texts={localePacks[locale]}>{collection}</FioriLocaleProvider> : collection
  },
})
