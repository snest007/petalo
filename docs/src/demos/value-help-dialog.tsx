import * as React from "react"

import { valueHelp } from "@/lib/fiori-icons"
import { Button } from "@/components/ui/button"
import { DialogTrigger } from "@/components/ui/dialog"
import { Icon } from "@/components/ui/icon"
import { Input, InputIcon } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { MultiInput } from "@/components/ui/multi-input"
import { Token } from "@/components/ui/token"
import { formatCondition, ValueHelpDialog, type ValueHelpResult } from "@/components/ui/value-help-dialog"

import { productColumns, products } from "../fixtures/vhd-data"
import { defineDemo } from "./types"

function ValueHelpDialogDemo() {
  const [multi, setMulti] = React.useState<ValueHelpResult | null>(null)
  const [multiOpen, setMultiOpen] = React.useState(false)
  const [multiText, setMultiText] = React.useState("")
  const [single, setSingle] = React.useState("")
  return (
    <div id="value-help-dialog-demo" className="grid max-w-xl grid-cols-[auto_minmax(0,1fr)] items-center gap-x-4 gap-y-2">
      <Label showColon htmlFor="value-help-dialog-demo-multi">Products</Label>
      <ValueHelpDialog
        title="Product"
        open={multiOpen}
        onOpenChange={setMultiOpen}
        columns={productColumns}
        items={products}
        keyField="id"
        descriptionField="name"
        filters={productColumns}
        defaultValue={multi ?? undefined}
        defaultSearchValue={multiText}
        onConfirm={(result) => {
          const draft = multiText.trim().toLocaleLowerCase()
          const replaced = draft && result.items.some(item =>
            !multi?.keys.includes(item.id) && [item.id, item.name].some(value => value?.toLocaleLowerCase() === draft)
          )
          setMulti(result)
          if (replaced) setMultiText("")
        }}
      >
        <MultiInput
          id="value-help-dialog-demo-multi"
          value={multiText}
          onValueChange={setMultiText}
          showValueHelpIcon
          valueHelpLabel="Open value help"
          onValueHelpTrigger={() => setMultiOpen(true)}
          // SAPUI5's recommended sample onValueHelpOkPress gives each item/range its own token.
          tokens={[
            ...(multi?.keys ?? []).map(key => {
              const name = multi?.items.find(item => item.id === key)?.name
              return <Token key={`item-${key}`} value={`item-${key}`} text={name ? `${name} (${key})` : key} />
            }),
            ...(multi?.conditions ?? []).map((condition, index) =>
              <Token key={`condition-${index}`} value={`condition-${index}`} text={formatCondition(condition)} />
            ),
          ]}
          onTokenDelete={values => setMulti(result => {
            if (!result) return result
            const deleted = new Set(values)
            return {
              keys: result.keys.filter(key => !deleted.has(`item-${key}`)),
              items: result.items.filter(item => !deleted.has(`item-${item.id}`)),
              conditions: result.conditions.filter((_, index) => !deleted.has(`condition-${index}`)),
            }
          })}
        />
      </ValueHelpDialog>
      <Label showColon htmlFor="value-help-dialog-demo-single">Product</Label>
      <ValueHelpDialog
        title="Select: Product"
        selectionMode="single"
        columns={productColumns}
        items={products}
        keyField="id"
        descriptionField="name"
        onConfirm={(r) => setSingle(r.keys[0] ?? "")}
      >
        <Input
          id="value-help-dialog-demo-single"
          readOnly
          value={single}
          icon={
            <InputIcon>
              <DialogTrigger asChild>
                <Button variant="transparent" size="icon" id="value-help-dialog-demo-open-single" aria-label="Open single value help">
                  <Icon icon={valueHelp} />
                </Button>
              </DialogTrigger>
            </InputIcon>
          }
        />
      </ValueHelpDialog>
      <section className="col-span-2 min-w-0 text-sm">
        <h3>Customise external search</h3>
        <p>
          Pass the experimental <code>externalSearch</code> prop to receive each query with an opaque request ID.
          Publish matching <code>items</code> and a successful <code>completion</code> with that ID in one state update.
          Settle failures with <code>status: "error"</code>. Apply responses in request order or discard older
          responses in the caller. The following example keeps the latest response.
        </p>
        <code className="block whitespace-pre-wrap wrap-anywhere">{`const latest = useRef<symbol | null>(null)
const [result, setResult] = useState<{
  items: ValueHelpItem[]
  completion?: ValueHelpExternalSearch["completion"]
}>({ items: initialItems })

<ValueHelpDialog
  {...dialogProps}
  open={open}
  onOpenChange={next => {
    if (!next) latest.current = null
    setOpen(next)
  }}
  items={result.items}
  externalSearch={{
    async onRequest(query, requestId) {
      latest.current = requestId
      try {
        const items = await searchProducts(query)
        if (latest.current === requestId) {
          setResult({ items, completion: { requestId, status: "success" } })
        }
      } catch {
        if (latest.current === requestId) {
          setResult(current => ({
            ...current, completion: { requestId, status: "error" }
          }))
        }
      }
    },
    completion: result.completion
  }}
/>`}</code>
      </section>
    </div>
  )
}

export default defineDemo({
  category: "Overlays",
  docs: [{
    name: "value-help-dialog",
    description: "Select business values from a searchable table or define filter conditions.",
    props: [
      { name: "ValueHelpDialog.open / ValueHelpDialog.onOpenChange", type: "boolean / (open: boolean) => void", description: "Control dialog visibility." },
      { name: "ValueHelpDialog.columns / ValueHelpDialog.items", type: "ValueHelpColumn[] / ValueHelpItem[]", description: "Table column definitions and candidate values." },
      { name: "ValueHelpDialog.keyField", type: "string", description: "Column used as the selected business key." },
      { name: "ValueHelpDialog.selectionMode", type: "single | multiple", description: "Allow one value or multiple selected values and conditions.", defaultValue: "multiple" },
      { name: "ValueHelpDialog.defaultValue", type: "ValueHelpValue", description: "Initial selection when the dialog opens." },
      { name: "ValueHelpDialog.defaultSearchValue", type: "string", description: "Experimental. Prefill a fresh basic search on open. The built-in search filters immediately. For external search, supply the initial matching items." },
      { name: "ValueHelpDialog.onSearch", type: "(query: { search: string; filters: Record<string, string> }) => void", description: "Legacy server-side search. The caller supplies items; use externalSearch to announce completed requests." },
      { name: "ValueHelpDialog.externalSearch", type: "ValueHelpExternalSearch", description: "Experimental. onRequest receives the query and an opaque request ID. Commit items and completion together for each successful response. Takes precedence over onSearch." },
      { name: "ValueHelpDialog.onConfirm", type: "(result: ValueHelpResult) => void", description: "Receive confirmed values and conditions." },
    ],
  }],
  title: "Value Help Dialog", order: 67, Demo: ValueHelpDialogDemo })
