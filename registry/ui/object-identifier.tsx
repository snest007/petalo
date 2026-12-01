// Portions derived from SAP's open-source UI5 projects (UI5 Web Components 2.28 / OpenUI5),
// © SAP SE or an SAP affiliate company and UI5 contributors, licensed under Apache-2.0.
// Modified by petalo: ported to React. SPDX-License-Identifier: Apache-2.0

import * as React from "react"

import { useFioriTexts } from "@/lib/fiori-locale"
import { cn } from "@/lib/utils"

// ObjectIdentifier and ObjectAttribute after SAPUI5's sap.m.ObjectIdentifier / sap.m.ObjectAttribute (Horizon) and
// the Fiori guidelines "Object Identifier" / "Object Display Components". No UI5 Web Components exist: styles follow
// sap.m's compiled sap_horizon CSS with --sap* tokens.
// ObjectIdentifier: a bold title (a link when `titleActive`) with a secondary text below, in the label color.
// ObjectAttribute: "Title: text" in the label color; `active` turns the text into a link.

type ObjectIdentifierTexts = {
  /** Prefix of the accessible name of the active title. */
  identifier: string
}

const defaultTexts: ObjectIdentifierTexts = { identifier: "Object Identifier" } // OpenUI5 OI_ARIA_ROLE
const textKeys = { identifier: "OI_ARIA_ROLE" } as const

/**
 * @accessibility Native aria-label / aria-labelledby remain on the outer div. aria-labelledby also labels the active title link together with the identifier kind, title and secondary text.
 * @accessibility Tab reaches active title/attribute links. Enter and Space activate the identifier title. ObjectAttribute handles Enter. titleLevel sets the title heading element.
 */
type ObjectIdentifierProps = Omit<React.ComponentProps<"div">, "title"> & {
  title?: React.ReactNode
  text?: React.ReactNode
  /** Title as a link (pass `href`, or `onTitlePress`). */
  titleActive?: boolean
  titleHref?: string
  onTitlePress?: (event: React.MouseEvent<HTMLAnchorElement>) => void
  texts?: Partial<ObjectIdentifierTexts>
  /** Heading level for the title (SAPUI5 renders it as text by default). */
  titleLevel?: "H1" | "H2" | "H3" | "H4" | "H5" | "H6"
}

function ObjectIdentifier({
  title, text, titleActive, titleHref, onTitlePress, titleLevel, texts, className, ...props
}: ObjectIdentifierProps) {
  const id = React.useId()
  const resolvedTexts = useFioriTexts(defaultTexts, textKeys, texts)
  const linkId = `${id}-link`
  const kindId = `${id}-kind`
  const textId = `${id}-text`
  const hasText = text != null && text !== ""
  // ObjectIdentifier.js:enhanceAccessibilityState appends the hidden kind,
  // then reads the link's own title and the secondary text as its name.
  const labelIds = [props["aria-labelledby"], kindId, linkId, hasText ? textId : undefined].filter(Boolean).join(" ")
  const titleNode =
    title == null || title === "" ? null : titleActive ? (
      <a
        className="fiori-object-identifier__link"
        id={linkId}
        href={titleHref}
        role={titleHref ? undefined : "link"}
        tabIndex={0}
        aria-labelledby={labelIds}
        onClick={onTitlePress}
        onKeyDown={(e) => {
          if (e.key === " ") e.preventDefault()
          if (e.key === "Enter" && !titleHref) {
            e.preventDefault()
            e.currentTarget.click()
          }
        }}
        onKeyUp={(e) => {
          // ObjectIdentifier.js:onkeyup and Link.js:onkeyup activate on Space release.
          if (e.key === " " && !e.shiftKey && !e.altKey && !e.ctrlKey && !e.metaKey) {
            e.preventDefault()
            e.currentTarget.click()
          }
        }}
      >
        {title}
      </a>
    ) : (
      <span className="fiori-object-identifier__title-text">{title}</span>
    )
  const TitleTag = (titleLevel ? titleLevel.toLowerCase() : "div") as "div"
  return (
    <div data-slot="object-identifier" className={cn("fiori-object-identifier", className)} {...props}>
      {titleNode && <TitleTag className="fiori-object-identifier__title">{titleNode}</TitleTag>}
      {hasText && (
        <div id={titleActive && titleNode ? textId : undefined} className={cn("fiori-object-identifier__text", titleNode && "fiori-object-identifier__text--below")}>{text}</div>
      )}
      {titleActive && titleNode && <span id={kindId} hidden>{resolvedTexts.identifier}</span>}
    </div>
  )
}

type ObjectAttributeProps = Omit<React.ComponentProps<"div">, "title"> & {
  title?: React.ReactNode
  text?: React.ReactNode
  /** Text as a link (pass `href`, or `onPress`). */
  active?: boolean
  href?: string
  onPress?: (event: React.MouseEvent<HTMLAnchorElement>) => void
}

function ObjectAttribute({ title, text, active, href, onPress, className, ...props }: ObjectAttributeProps) {
  const hasTitle = title != null && title !== ""
  return (
    <div data-slot="object-attribute" data-active={active ? "" : undefined} className={cn("fiori-object-attribute", className)} {...props}>
      {hasTitle && (
        <>
          <span className="fiori-object-attribute__title">{title}</span>
          <span className="fiori-object-attribute__colon">{": "}</span>
        </>
      )}
      {active ? (
        <a
          className="fiori-object-attribute__text fiori-object-attribute__link"
          href={href}
          role={href ? undefined : "link"}
          tabIndex={0}
          onClick={onPress}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !href) {
              e.preventDefault()
              e.currentTarget.click()
            }
          }}
        >
          {text}
        </a>
      ) : (
        <span className="fiori-object-attribute__text">{text}</span>
      )}
    </div>
  )
}

export { ObjectIdentifier, ObjectAttribute, type ObjectIdentifierProps, type ObjectIdentifierTexts, type ObjectAttributeProps }
