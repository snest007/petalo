import * as React from "react"
import { accept, decline } from "@/lib/fiori-icons"
import { Breadcrumbs, BreadcrumbsItem } from "@/components/ui/breadcrumbs"
import { Button } from "@/components/ui/button"
import { DatePicker } from "@/components/ui/date-picker"
import { Dialog, DialogBody, DialogClose, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Icon } from "@/components/ui/icon"
import { Input } from "@/components/ui/input"
import { Popover, PopoverBody, PopoverContent, PopoverHeader, PopoverTitle, PopoverTrigger } from "@/components/ui/popover"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Table, TableCell, TableHeaderCell, TableHeaderRow, TableRow } from "@/components/ui/table"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Tag } from "@/components/ui/tag"
import { registryItems } from "./catalog"

function Actions() {
  const [result, setResult] = React.useState("")
  return <div className="docs-action-example">
    <div className="docs-inline">
      <Button variant="emphasized" onClick={() => setResult("Saved")}>Save</Button>
      <Button variant="positive" onClick={() => setResult("Approved")}><Icon icon={accept} />Approve</Button>
      <Button variant="negative" onClick={() => setResult("Rejected")}><Icon icon={decline} />Reject</Button>
    </div>
    <output>{result}</output>
  </div>
}

function Forms() {
  const [name, setName] = React.useState("Ac")
  const tooShort = name.length < 3
  return <div className="docs-stack">
    <Input aria-label="Supplier name" value={name} onChange={(event) => setName(event.target.value)}
      valueState={tooShort ? "negative" : "none"} valueStateMessage="Enter at least 3 characters." />
    <Select defaultValue="Germany">
      <SelectTrigger aria-label="Supplier country"><SelectValue /></SelectTrigger>
      <SelectContent>{["Germany", "France", "China"].map((country) => <SelectItem value={country} key={country}>{country}</SelectItem>)}</SelectContent>
    </Select>
  </div>
}

function Dates() {
  return <DatePicker defaultValue="2026-12-09" formatPattern="yyyy-MM-dd" aria-label="Delivery date" />
}

const orders = [
  { id: "450001", status: "Approved", design: "positive" },
  { id: "450002", status: "Pending", design: "critical" },
] as const

function Data() {
  return <div className="docs-bento-mini docs-bento-table"><Table aria-label="Purchase orders" selectionMode="single" selectionBehavior="rowOnly">
    <TableHeaderRow><TableHeaderCell>Order</TableHeaderCell><TableHeaderCell>Status</TableHeaderCell></TableHeaderRow>
    {orders.map(({ id, status, design }) => <TableRow key={id} rowKey={id}>
      <TableCell>{id}</TableCell><TableCell><Tag design={design}>{status}</Tag></TableCell>
    </TableRow>)}
  </Table></div>
}

function Overlays() {
  return <div className="docs-inline docs-bento-actions">
    <Dialog>
      <DialogTrigger asChild><Button variant="emphasized">Open dialog</Button></DialogTrigger>
      <DialogContent aria-describedby={undefined}>
        <DialogHeader><DialogTitle>Review order</DialogTitle></DialogHeader>
        <DialogBody>Purchase order 450001 is ready for approval.</DialogBody>
        <DialogFooter><DialogClose asChild><Button>Close</Button></DialogClose></DialogFooter>
      </DialogContent>
    </Dialog>
    <Popover>
      <PopoverTrigger asChild><Button>Show details</Button></PopoverTrigger>
      <PopoverContent aria-describedby={undefined}>
        <PopoverHeader><PopoverTitle>Delivery details</PopoverTitle></PopoverHeader>
        <PopoverBody>Delivery is scheduled for December 9.</PopoverBody>
      </PopoverContent>
    </Popover>
  </div>
}

function Navigation() {
  return <div className="docs-stack docs-bento-mini docs-bento-navigation">
    <Breadcrumbs><BreadcrumbsItem href="#/floorplans">Floorplans</BreadcrumbsItem><BreadcrumbsItem>Orders</BreadcrumbsItem></Breadcrumbs>
    <Tabs defaultValue="details">
      <TabsList aria-label="Order views">
        <TabsTrigger value="details">Details</TabsTrigger><TabsTrigger value="items">Items</TabsTrigger>
      </TabsList>
      <TabsContent value="details">Purchase order 450001</TabsContent>
      <TabsContent value="items">Server Rack · Fiber Switch</TabsContent>
    </Tabs>
  </div>
}

const componentTitles = (...names: string[]) => names.map((name) => registryItems[name].title).join(", ")

export const homeExamples = [
  { name: "button", title: "Actions", details: componentTitles("button", "split-button", "segmented-button"), Demo: Actions },
  { name: "select", title: "Forms & Value States", details: componentTitles("input", "select", "combobox", "multi-input"), Demo: Forms },
  { name: "date-picker", title: "Dates", details: componentTitles("date-picker", "calendar", "date-range-picker"), Demo: Dates },
  { name: "table", title: "Enterprise Data", details: componentTitles("table", "tag", "data-table"), Demo: Data },
  { name: "dialog", title: "Overlays", details: componentTitles("dialog", "popover", "message-box"), Demo: Overlays },
  { name: "tabs", title: "Navigation", details: componentTitles("breadcrumbs", "tabs", "side-navigation"), Demo: Navigation },
]
