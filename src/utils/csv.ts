/** Export an array of flat records to a CSV download. */
export function exportCsv<T extends object>(filename: string, rows: T[], columns?: { key: keyof T & string; label: string }[]): void {
  if (typeof window === "undefined") return;
  const cols = columns ?? (rows[0] ? (Object.keys(rows[0]) as (keyof T & string)[]).map((k) => ({ key: k, label: k })) : []);
  const esc = (v: unknown): string => {
    const s = v === null || v === undefined ? "" : typeof v === "object" ? JSON.stringify(v) : String(v);
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const csv = [cols.map((c) => esc(c.label)).join(","), ...rows.map((r) => cols.map((c) => esc(r[c.key])).join(","))].join("\n");
  const blob = new Blob(["\ufeff" + csv], { type: "text/csv;charset=utf-8" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = filename.endsWith(".csv") ? filename : `${filename}.csv`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
