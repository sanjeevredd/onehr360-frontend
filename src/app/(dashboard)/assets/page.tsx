"use client";
import { PageHeader } from "@/components/common/PageHeader";
import { ResourceTable } from "@/components/common/ResourcePage";
import { StatusChip } from "@/components/common/StatusChip";
import { api } from "@/services/apiClient";
import { opt } from "@/features/common/options";
import { fmtDate, inr } from "@/utils/format";

const CATS = ["Laptop", "Mobile", "Monitor", "Accessory", "Furniture"];
export default function AssetsPage() {
  return (
    <>
      <PageHeader title="Assets" subtitle="Company assets, who holds them and their condition. Edit an asset to assign it to an employee." />
      <ResourceTable entity="Asset" api={api.assets} exportName="assets"
        columns={[{ key: "tag", label: "Tag" }, { key: "name", label: "Asset" }, { key: "category", label: "Category" }, { key: "serialNo", label: "Serial", hideOnMobile: true }, { key: "assignedTo", label: "Assigned to", render: (r) => r.assignedTo || "—" }, { key: "purchaseDate", label: "Purchased", render: (r) => fmtDate(r.purchaseDate), hideOnMobile: true }, { key: "value", label: "Value", align: "right", render: (r) => inr(r.value) }, { key: "status", label: "Status", render: (r) => <StatusChip value={r.status} /> }]}
        fields={[{ name: "tag", label: "Asset tag", required: true, half: true }, { name: "category", label: "Category", type: "select", options: CATS, required: true, half: true }, { name: "name", label: "Asset name", required: true }, { name: "serialNo", label: "Serial number", required: true, half: true }, { name: "value", label: "Value (₹)", type: "number", required: true, min: 0, half: true }, { name: "purchaseDate", label: "Purchase date", type: "date", required: true, half: true }, { name: "assignedTo", label: "Assign to", type: "select", optionsFrom: async (o) => ["", ...(await opt.employeeNames(o))], half: true, helper: "Leave empty to keep it available" }]}
        toPayload={(v) => ({ ...v, assignedTo: v.assignedTo ?? "", status: v.assignedTo ? "Assigned" : "Available" })}
        filters={[{ name: "status", label: "Status", options: ["Available", "Assigned", "In repair", "Retired"] }, { name: "category", label: "Category", options: CATS }]}
        transitions={[{ label: "Return to store", to: "Available", from: ["Assigned", "In repair"], extraPatch: () => ({ assignedTo: "" }) }, { label: "Send for repair", to: "In repair", from: ["Available", "Assigned"] }, { label: "Retire asset", to: "Retired", confirm: true, extraPatch: () => ({ assignedTo: "" }) }]} />
    </>
  );
}
