"use client";
import {
  Box, Button, IconButton, InputAdornment, MenuItem, Paper, Stack, Table, TableBody, TableCell, TableContainer, TableHead,
  TablePagination, TableRow, TableSortLabel, TextField, Tooltip,
} from "@mui/material";
import { Download, Plus, RefreshCw, Search } from "lucide-react";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import type { ListQuery, ListResult } from "@/types";
import { EmptyState, ErrorState, LoadingState } from "@/components/common/States";
import { errorMessage } from "@/services/apiClient";
import { useDataVersion, useOrgId } from "@/hooks";

export interface Column<T> { key: string; label: string; render?: (row: T) => ReactNode; sortable?: boolean; align?: "left" | "right" | "center"; width?: number | string; hideOnMobile?: boolean }
export interface FilterDef { name: string; label: string; options: string[] }

export function DataTable<T extends { id: string }>({
  columns, fetcher, filters = [], searchPlaceholder = "Search", onCreate, createLabel = "Add new", onExport, rowActions, onRowClick, reloadKey = 0, initialSort, toolbarExtra, emptyTitle = "Nothing here yet", emptyBody, initialSearch = "",
}: {
  columns: Column<T>[]; fetcher: (orgId: string, q: ListQuery) => Promise<ListResult<T>>; filters?: FilterDef[]; searchPlaceholder?: string;
  onCreate?: () => void; createLabel?: string; onExport?: (q: ListQuery) => void; rowActions?: (row: T) => ReactNode; onRowClick?: (row: T) => void;
  reloadKey?: number; initialSort?: { by: string; dir: "asc" | "desc" }; toolbarExtra?: ReactNode; emptyTitle?: string; emptyBody?: string; initialSearch?: string;
}) {
  const orgId = useOrgId();
  const version = useDataVersion();
  const [search, setSearch] = useState(initialSearch);
  const [debounced, setDebounced] = useState(initialSearch);
  const [fvals, setFvals] = useState<Record<string, string>>({});
  const [sortBy, setSortBy] = useState(initialSort?.by ?? "");
  const [sortDir, setSortDir] = useState<"asc" | "desc">(initialSort?.dir ?? "asc");
  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(10);
  const [res, setRes] = useState<ListResult<T> | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [tick, setTick] = useState(0);

  useEffect(() => { const t = setTimeout(() => { setDebounced(search); setPage(0); }, 250); return () => clearTimeout(t); }, [search]);
  const query = useMemo<ListQuery>(() => ({ search: debounced, filters: fvals, sortBy, sortDir, page, pageSize }), [debounced, fvals, sortBy, sortDir, page, pageSize]);

  useEffect(() => {
    if (!orgId) return;
    let alive = true;
    setLoading(true); setError(null);
    fetcher(orgId, query).then((r) => { if (alive) setRes(r); }).catch((e) => { if (alive) setError(errorMessage(e)); }).finally(() => { if (alive) setLoading(false); });
    return () => { alive = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [orgId, query, reloadKey, version, tick]);

  const sort = (key: string) => { if (sortBy === key) setSortDir(sortDir === "asc" ? "desc" : "asc"); else { setSortBy(key); setSortDir("asc"); } };

  return (
    <Paper sx={{ overflow: "hidden" }}>
      <Stack direction={{ xs: "column", md: "row" }} gap={1.5} sx={{ p: 2, borderBottom: 1, borderColor: "divider" }} alignItems={{ md: "center" }}>
        <TextField value={search} onChange={(e) => setSearch(e.target.value)} placeholder={searchPlaceholder} inputProps={{ "aria-label": searchPlaceholder }}
          sx={{ maxWidth: { md: 320 } }} InputProps={{ startAdornment: <InputAdornment position="start"><Search size={16} /></InputAdornment> }} />
        {filters.map((f) => (
          <TextField key={f.name} select label={f.label} value={fvals[f.name] ?? ""} sx={{ minWidth: 160, maxWidth: { md: 200 } }}
            onChange={(e) => { setFvals((v) => ({ ...v, [f.name]: e.target.value })); setPage(0); }}>
            <MenuItem value="">All</MenuItem>
            {f.options.map((o) => <MenuItem key={o} value={o}>{o}</MenuItem>)}
          </TextField>
        ))}
        <Box sx={{ flex: 1 }} />
        {toolbarExtra}
        <Tooltip title="Refresh"><IconButton onClick={() => setTick((t) => t + 1)} aria-label="Refresh"><RefreshCw size={17} /></IconButton></Tooltip>
        {onExport && <Button variant="outlined" startIcon={<Download size={16} />} onClick={() => onExport({ ...query, page: 0, pageSize: 100000 })}>Export CSV</Button>}
        {onCreate && <Button variant="contained" startIcon={<Plus size={16} />} onClick={onCreate}>{createLabel}</Button>}
      </Stack>
      {error ? <Box sx={{ p: 2 }}><ErrorState message={error} onRetry={() => setTick((t) => t + 1)} /></Box> : loading && !res ? <LoadingState /> : res && res.total === 0 ? (
        <EmptyState title={debounced || Object.values(fvals).some(Boolean) ? "No results match your filters" : emptyTitle} body={debounced || Object.values(fvals).some(Boolean) ? "Try a different search or clear the filters." : emptyBody}
          action={onCreate && !debounced ? <Button variant="contained" onClick={onCreate}>{createLabel}</Button> : undefined} />
      ) : (
        <>
          <TableContainer sx={{ opacity: loading ? 0.6 : 1, transition: "opacity .2s" }}>
            <Table size="small" sx={{ minWidth: 720 }}>
              <TableHead>
                <TableRow>
                  {columns.map((c) => (
                    <TableCell key={c.key} align={c.align} sx={{ width: c.width, display: c.hideOnMobile ? { xs: "none", md: "table-cell" } : undefined, py: 1.4 }}>
                      {c.sortable !== false && !c.key.startsWith("_") ? (
                        <TableSortLabel active={sortBy === c.key} direction={sortBy === c.key ? sortDir : "asc"} onClick={() => sort(c.key)}>{c.label}</TableSortLabel>
                      ) : c.label}
                    </TableCell>
                  ))}
                  {rowActions && <TableCell align="right" sx={{ width: 1 }}>Actions</TableCell>}
                </TableRow>
              </TableHead>
              <TableBody>
                {res?.items.map((row) => (
                  <TableRow key={row.id} hover onClick={onRowClick ? () => onRowClick(row) : undefined} sx={{ cursor: onRowClick ? "pointer" : undefined }}>
                    {columns.map((c) => (
                      <TableCell key={c.key} align={c.align} sx={{ py: 1.3, display: c.hideOnMobile ? { xs: "none", md: "table-cell" } : undefined }}>
                        {c.render ? c.render(row) : String((row as unknown as Record<string, unknown>)[c.key] ?? "—")}
                      </TableCell>
                    ))}
                    {rowActions && <TableCell align="right" onClick={(e) => e.stopPropagation()} sx={{ whiteSpace: "nowrap" }}>{rowActions(row)}</TableCell>}
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
          <TablePagination component="div" count={res?.total ?? 0} page={page} rowsPerPage={pageSize} rowsPerPageOptions={[10, 25, 50]}
            onPageChange={(_, p) => setPage(p)} onRowsPerPageChange={(e) => { setPageSize(+e.target.value); setPage(0); }} />
        </>
      )}
    </Paper>
  );
}
