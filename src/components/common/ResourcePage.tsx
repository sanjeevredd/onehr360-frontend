"use client";
import { IconButton, ListItemIcon, Menu, MenuItem, Tooltip } from "@mui/material";
import { CheckCircle2, MoreVertical, Pencil, Trash2, XCircle, ArrowRightCircle } from "lucide-react";
import { useState, type ReactNode } from "react";
import { DataTable, type Column, type FilterDef } from "@/components/tables/DataTable";
import { FormDialog } from "@/components/forms/FormDialog";
import type { FieldDef, FormValues } from "@/components/forms/fields";
import { ConfirmDialog } from "@/components/dialogs/ConfirmDialog";
import { useNotify, useOrgId } from "@/hooks";
import { exportCsv } from "@/utils/csv";
import type { BaseRecord, ID, ListQuery, ListResult } from "@/types";
import type { NewRecord } from "@/services/mockApi";

export interface CollectionLike<T extends BaseRecord> {
  getAll(orgId: ID, q?: ListQuery): Promise<ListResult<T>>;
  create(orgId: ID, data: NewRecord<T>): Promise<T>;
  update(orgId: ID, id: ID, patch: Partial<NewRecord<T>>): Promise<T>;
  delete(orgId: ID, id: ID): Promise<{ id: ID }>;
}

export interface Transition<T> { label: string; to: string; field?: string; from?: string[]; tone?: "success" | "error" | "primary"; confirm?: boolean; extraPatch?: (row: T) => Record<string, unknown> }

export interface ResourceConfig<T extends BaseRecord> {
  entity: string;
  api: CollectionLike<T>;
  columns: Column<T>[];
  fields: FieldDef[];
  filters?: FilterDef[];
  searchPlaceholder?: string;
  /** Convert form values to the record payload (compute derived fields here). */
  toPayload?: (values: FormValues, existing?: T) => Record<string, unknown> | Promise<Record<string, unknown>>;
  /** Defaults merged into every new record (e.g. status). */
  defaults?: Record<string, unknown>;
  transitions?: Transition<T>[];
  canCreate?: boolean; canEdit?: boolean; canDelete?: boolean;
  exportName?: string;
  initialSort?: { by: string; dir: "asc" | "desc" };
  onRowClick?: (row: T) => void;
  extraRowActions?: (row: T, reload: () => void) => ReactNode;
  toolbarExtra?: ReactNode;
  emptyBody?: string;
  initialSearch?: string;
  /** Runs after create/update/transition – e.g. to trigger cross-module refresh. */
  afterChange?: () => void;
}

const asFormValues = (row: object): FormValues => {
  const out: FormValues = {};
  Object.entries(row).forEach(([k, v]) => { if (typeof v === "string" || typeof v === "number") out[k] = v; });
  // Records that store an employee as code + name are edited through a single "employee" select.
  if (typeof out.employeeCode === "string" && typeof out.employeeName === "string") out.employee = `${out.employeeCode} · ${out.employeeName}`;
  return out;
};

export function ResourceTable<T extends BaseRecord>(cfg: ResourceConfig<T>) {
  const orgId = useOrgId();
  const notify = useNotify();
  const [reloadKey, setReloadKey] = useState(0);
  const [form, setForm] = useState<{ open: boolean; row?: T }>({ open: false });
  const [del, setDel] = useState<T | null>(null);
  const [pending, setPending] = useState<{ row: T; t: Transition<T> } | null>(null);
  const [menu, setMenu] = useState<{ el: HTMLElement; row: T } | null>(null);
  const reload = () => { setReloadKey((k) => k + 1); cfg.afterChange?.(); };
  const { canCreate = true, canEdit = true, canDelete = true } = cfg;

  const doTransition = async (row: T, t: Transition<T>) => {
    try {
      const patch = { [t.field ?? "status"]: t.to, ...(t.extraPatch?.(row) ?? {}) } as Partial<NewRecord<T>>;
      await cfg.api.update(orgId, row.id, patch);
      notify.success(`${cfg.entity} marked ${t.to.toLowerCase()}`);
      reload();
    } catch (e) { notify.error(e); }
  };

  const available = (row: T) => (cfg.transitions ?? []).filter((t) => {
    const cur = String((row as unknown as Record<string, unknown>)[t.field ?? "status"] ?? "");
    return cur !== t.to && (!t.from || t.from.includes(cur));
  });

  return (
    <>
      <DataTable<T>
        columns={cfg.columns}
        fetcher={(o, q) => cfg.api.getAll(o, q)}
        filters={cfg.filters}
        searchPlaceholder={cfg.searchPlaceholder ?? `Search ${cfg.entity.toLowerCase()}s`}
        reloadKey={reloadKey}
        initialSort={cfg.initialSort}
        onRowClick={cfg.onRowClick}
        toolbarExtra={cfg.toolbarExtra}
        emptyTitle={`No ${cfg.entity.toLowerCase()}s yet`}
        emptyBody={cfg.emptyBody}
        initialSearch={cfg.initialSearch}
        createLabel={`Add ${cfg.entity.toLowerCase()}`}
        onCreate={canCreate ? () => setForm({ open: true }) : undefined}
        onExport={cfg.exportName ? async (q) => {
          try {
            const all = await cfg.api.getAll(orgId, q);
            exportCsv(`${cfg.exportName}-${new Date().toISOString().slice(0, 10)}`, all.items.map((r) => { const { orgId: _o, ...rest } = r as unknown as Record<string, unknown>; void _o; return rest; }));
            notify.success(`Exported ${all.items.length} rows`);
          } catch (e) { notify.error(e); }
        } : undefined}
        rowActions={(row) => {
          const ts = available(row);
          return (
            <>
              {cfg.extraRowActions?.(row, reload)}
              {ts.slice(0, 2).filter((t) => t.tone === "success" || t.tone === "error").map((t) => (
                <Tooltip title={t.label} key={t.label}>
                  <IconButton size="small" color={t.tone} aria-label={`${t.label} ${cfg.entity}`} onClick={() => (t.confirm ? setPending({ row, t }) : doTransition(row, t))}>
                    {t.tone === "success" ? <CheckCircle2 size={18} /> : <XCircle size={18} />}
                  </IconButton>
                </Tooltip>
              ))}
              {(canEdit || canDelete || ts.length > 0) && (
                <IconButton size="small" aria-label={`More actions for ${cfg.entity}`} onClick={(e) => setMenu({ el: e.currentTarget, row })}><MoreVertical size={18} /></IconButton>
              )}
            </>
          );
        }}
      />

      <Menu anchorEl={menu?.el} open={!!menu} onClose={() => setMenu(null)} anchorOrigin={{ vertical: "bottom", horizontal: "right" }} transformOrigin={{ vertical: "top", horizontal: "right" }}>
        {menu && canEdit && <MenuItem onClick={() => { setForm({ open: true, row: menu.row }); setMenu(null); }}><ListItemIcon><Pencil size={16} /></ListItemIcon>Edit</MenuItem>}
        {menu && available(menu.row).map((t) => (
          <MenuItem key={t.label} onClick={() => { const row = menu.row; setMenu(null); if (t.confirm) setPending({ row, t }); else void doTransition(row, t); }}>
            <ListItemIcon><ArrowRightCircle size={16} /></ListItemIcon>{t.label}
          </MenuItem>
        ))}
        {menu && canDelete && <MenuItem sx={{ color: "error.main" }} onClick={() => { setDel(menu.row); setMenu(null); }}><ListItemIcon sx={{ color: "error.main" }}><Trash2 size={16} /></ListItemIcon>Delete</MenuItem>}
      </Menu>

      <FormDialog
        open={form.open}
        isEdit={!!form.row}
        title={form.row ? `Edit ${cfg.entity.toLowerCase()}` : `Add ${cfg.entity.toLowerCase()}`}
        submitLabel={form.row ? "Save changes" : `Add ${cfg.entity.toLowerCase()}`}
        fields={cfg.fields}
        initial={form.row ? asFormValues(form.row) : undefined}
        onClose={() => setForm({ open: false })}
        onSubmit={async (values) => {
          try {
            const payload = cfg.toPayload ? await cfg.toPayload(values, form.row) : values;
            if (form.row) { await cfg.api.update(orgId, form.row.id, payload as Partial<NewRecord<T>>); notify.success(`${cfg.entity} updated`); }
            else { await cfg.api.create(orgId, { ...(cfg.defaults ?? {}), ...payload } as NewRecord<T>); notify.success(`${cfg.entity} added`); }
            setForm({ open: false }); reload();
          } catch (e) { notify.error(e); }
        }}
      />

      <ConfirmDialog open={!!del} danger title={`Delete ${cfg.entity.toLowerCase()}?`} body="This permanently removes the record from this organization’s demo data." confirmLabel="Delete"
        onClose={() => setDel(null)} onConfirm={async () => { if (!del) return; try { await cfg.api.delete(orgId, del.id); notify.success(`${cfg.entity} deleted`); reload(); } catch (e) { notify.error(e); } }} />
      <ConfirmDialog open={!!pending} title={`${pending?.t.label ?? ""}?`} body={`This will mark the ${cfg.entity.toLowerCase()} as ${pending?.t.to.toLowerCase() ?? ""}.`} confirmLabel={pending?.t.label}
        danger={pending?.t.tone === "error"} onClose={() => setPending(null)} onConfirm={async () => { if (pending) await doTransition(pending.row, pending.t); }} />
    </>
  );
}
