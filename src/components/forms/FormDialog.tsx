"use client";
import { zodResolver } from "@hookform/resolvers/zod";
import { Button, Dialog, DialogActions, DialogContent, DialogTitle, Grid, MenuItem, TextField } from "@mui/material";
import { useEffect, useMemo, useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { useOrgId } from "@/hooks";
import { schemaFor, type FieldDef, type FormValues } from "./fields";

export function FormDialog({ open, title, fields, initial, submitLabel = "Save", onClose, onSubmit, isEdit }: {
  open: boolean; title: string; fields: FieldDef[]; initial?: FormValues; submitLabel?: string; isEdit?: boolean;
  onClose: () => void; onSubmit: (values: FormValues) => Promise<void>;
}) {
  const orgId = useOrgId();
  const visible = useMemo(() => fields.filter((f) => isEdit || !f.editOnly), [fields, isEdit]);
  const schema = useMemo(() => schemaFor(visible), [visible]);
  const [dyn, setDyn] = useState<Record<string, string[]>>({});
  const { control, handleSubmit, reset, formState: { errors, isSubmitting } } = useForm<FormValues>({ resolver: zodResolver(schema), defaultValues: {} });

  useEffect(() => {
    if (!open) return;
    const defaults: FormValues = {};
    visible.forEach((f) => { defaults[f.name] = initial?.[f.name] ?? (f.type === "number" ? "" : f.options?.[0] && f.type === "select" && f.required ? f.options[0] : ""); });
    reset(defaults);
    visible.filter((f) => f.optionsFrom).forEach((f) => { f.optionsFrom?.(orgId).then((opts) => setDyn((d) => ({ ...d, [f.name]: opts }))).catch(() => undefined); });
  }, [open, initial, visible, reset, orgId]);

  return (
    <Dialog open={open} onClose={isSubmitting ? undefined : onClose} maxWidth="sm" fullWidth>
      <form noValidate onSubmit={handleSubmit(async (v) => { await onSubmit(v); })}>
        <DialogTitle>{title}</DialogTitle>
        <DialogContent dividers>
          <Grid container spacing={2}>
            {visible.map((f) => {
              const opts = f.optionsFrom ? dyn[f.name] ?? [] : f.options ?? [];
              const err = errors[f.name]?.message as string | undefined;
              return (
                <Grid item xs={12} sm={f.half ? 6 : 12} key={f.name}>
                  <Controller name={f.name} control={control} render={({ field }) => (
                    <TextField
                      {...field}
                      value={field.value ?? ""}
                      id={`f-${f.name}`}
                      label={f.label}
                      required={f.required}
                      type={f.type === "select" || f.type === "textarea" || !f.type ? "text" : f.type}
                      select={f.type === "select"}
                      multiline={f.type === "textarea"}
                      minRows={f.type === "textarea" ? 3 : undefined}
                      InputLabelProps={f.type === "date" || f.type === "time" ? { shrink: true } : undefined}
                      error={!!err}
                      helperText={err ?? f.helper}
                    >
                      {f.type === "select" && (opts.length ? opts.map((o) => <MenuItem key={o || "_none"} value={o}>{o || "None"}</MenuItem>) : <MenuItem value="" disabled>Loading…</MenuItem>)}
                    </TextField>
                  )} />
                </Grid>
              );
            })}
          </Grid>
        </DialogContent>
        <DialogActions sx={{ px: 3, py: 2 }}>
          <Button onClick={onClose} disabled={isSubmitting}>Cancel</Button>
          <Button type="submit" variant="contained" disabled={isSubmitting}>{isSubmitting ? "Saving…" : submitLabel}</Button>
        </DialogActions>
      </form>
    </Dialog>
  );
}
