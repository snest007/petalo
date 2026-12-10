import "@ui5/webcomponents-fiori/dist/Assets.js"
import "@ui5/webcomponents-icons/dist/alert.js"
import "@ui5/webcomponents-icons/dist/error.js"
import "@ui5/webcomponents-icons/dist/information.js"
import "@ui5/webcomponents-icons/dist/slim-arrow-left.js"
import "@ui5/webcomponents-icons/dist/slim-arrow-right.js"
import "@ui5/webcomponents-icons/dist/sys-enter-2.js"
import { renderFinished } from "@ui5/webcomponents-base/dist/Render.js"
import { Link } from "@ui5/webcomponents-react/Link"
import { MessageItem } from "@ui5/webcomponents-react/MessageItem"
import { MessageView, type MessageViewDomRef } from "@ui5/webcomponents-react/MessageView"
import { flushSync } from "react-dom"
import { defineFixtures } from "../fixture-types"
import { fixtureSize, groupedRowNames, messages, messageViewFixtures, mixedIds, type MessageViewCase, type SampleMessage } from "./message-view.cases"

const types = { negative: "Negative", critical: "Critical", positive: "Positive", none: "None", information: "Information" } as const

function WcrMessageView({ ids = mixedIds, grouped, filter, detail, returned, header }: MessageViewCase) {
  const staged = !!(filter || detail || returned)
  async function prepare(view: MessageViewDomRef | null) {
    if (!view || !staged) return
    // The WCR page awaits native renderFinished before its fixture-ready paint.
    // Drive the same native UI as a user while preserving focus in other cells.
    await renderFinished()
    if (filter) {
      const option = view.querySelector(`[data-key="${types[filter]}"]`)?.shadowRoot?.querySelector<HTMLElement>('[role="option"]')
      if (!option) throw new Error("MessageView reference filter did not render")
      flushSync(() => option.click())
    }
    if (detail || returned) {
      await renderFinished()
      const row = view.querySelector(`[data-fixture-message-id="${detail ?? "address"}"]`)?.shadowRoot?.querySelector<HTMLElement>('li')
      if (!row) throw new Error("MessageView reference detail row did not render")
      flushSync(() => row.click())
      if (returned) flushSync(() => view.navigateBack())
    }
  }
  return <div style={fixtureSize} data-message-view-fixture-static={staged ? "" : undefined}>
    {staged && <style>{"[data-message-view-fixture-static] > [data-with-animation] > div { transition: none !important; }"}</style>}
    <MessageView ref={view => { void prepare(view) }} groupItems={grouped} showDetailsPageHeader={header}>
      {ids.map(id => {
        const { title, severity, subtitle, count, groupName, details, titleHref }: SampleMessage = messages[id]
        const titleText = titleHref ? <Link href={titleHref} wrappingType="None">{title}</Link> : title
        return <MessageItem key={id} data-fixture-message-id={id} type={types[severity]} titleText={titleText} subtitleText={subtitle}
          counter={count} groupName={groupName} accessibleName={grouped ? groupedRowNames[id] : undefined}>{details}</MessageItem>
      })}
    </MessageView>
  </div>
}

export default defineFixtures({ ...messageViewFixtures, react: props => <WcrMessageView {...props} /> })
