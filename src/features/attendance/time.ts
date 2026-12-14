/** Hours between two HH:mm times (handles overnight shifts). */
export function hoursBetween(inT: string, outT: string): number {
  const p = (t: string) => { const [h, m] = t.split(":").map(Number); return Number.isFinite(h) ? h * 60 + (m || 0) : NaN; };
  const a = p(inT), b = p(outT);
  if (!Number.isFinite(a) || !Number.isFinite(b)) return 0;
  const mins = b >= a ? b - a : 24 * 60 - a + b;
  return Math.round((mins / 60) * 10) / 10;
}
export const nowHHmm = (): string => { const d = new Date(); return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`; };
