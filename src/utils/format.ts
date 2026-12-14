import { format, parseISO, isValid } from "date-fns";

export const inr = (n: number, opts: { compact?: boolean } = {}): string => {
  if (!Number.isFinite(n)) return "₹0";
  if (opts.compact) {
    if (Math.abs(n) >= 1e7) return `₹${(n / 1e7).toFixed(2)} Cr`;
    if (Math.abs(n) >= 1e5) return `₹${(n / 1e5).toFixed(2)} L`;
  }
  return "₹" + Math.round(n).toLocaleString("en-IN");
};

export const fmtDate = (d?: string | null, pattern = "dd MMM yyyy"): string => {
  if (!d) return "—";
  const p = parseISO(d);
  return isValid(p) ? format(p, pattern) : d;
};

export const todayISO = (): string => new Date().toISOString().slice(0, 10);
export const nowISO = (): string => new Date().toISOString();
export const uid = (prefix = "id"): string => `${prefix}_${Math.random().toString(36).slice(2, 9)}${Date.now().toString(36).slice(-4)}`;
export const initials = (name: string): string => name.split(" ").filter(Boolean).slice(0, 2).map((w) => w[0]?.toUpperCase()).join("");
export const titleCase = (s: string): string => s.replace(/[_.]/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
