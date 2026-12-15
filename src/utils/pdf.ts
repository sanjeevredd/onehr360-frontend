import { jsPDF, GState } from "jspdf";
import type { CompanySettings, Employee, Organization, Payslip } from "@/types";
import { api } from "@/services/apiClient";

const money = (n: number) => "Rs. " + Math.round(n).toLocaleString("en-IN");

function header(doc: jsPDF, company: string, title: string, sub: string) {
  doc.setFillColor(21, 87, 165); doc.rect(0, 0, 210, 30, "F");
  doc.setTextColor(255, 255, 255); doc.setFont("helvetica", "bold"); doc.setFontSize(16); doc.text(company, 14, 14);
  doc.setFont("helvetica", "normal"); doc.setFontSize(10); doc.text(`${title}  |  ${sub}`, 14, 22);
  doc.setTextColor(23, 43, 77);
}
function footer(doc: jsPDF, note: string) {
  doc.setFontSize(8); doc.setTextColor(120, 130, 150);
  doc.text(note, 14, 285, { maxWidth: 182 });
}

/* ------------------------------------------------------------------
   Premium payslip
   ------------------------------------------------------------------ */
type RGB = [number, number, number];
const C = {
  navy: [11, 42, 91] as RGB,
  primary: [21, 87, 165] as RGB,
  sky: [57, 132, 214] as RGB,
  teal: [45, 212, 191] as RGB,
  ink: [23, 43, 77] as RGB,
  muted: [98, 112, 138] as RGB,
  line: [221, 229, 240] as RGB,
  soft: [244, 247, 252] as RGB,
  tint: [232, 240, 251] as RGB,
  green: [16, 124, 87] as RGB,
  greenSoft: [230, 246, 239] as RGB,
  red: [180, 45, 60] as RGB,
  redSoft: [252, 236, 238] as RGB,
  white: [255, 255, 255] as RGB,
};
const fill = (d: jsPDF, c: RGB) => d.setFillColor(c[0], c[1], c[2]);
const ink = (d: jsPDF, c: RGB) => d.setTextColor(c[0], c[1], c[2]);
const stroke = (d: jsPDF, c: RGB) => d.setDrawColor(c[0], c[1], c[2]);
const amt = (n: number) => Math.round(n).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

const MARK_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48"><defs><linearGradient id="g" x1="0" y1="0" x2="48" y2="48" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#3984D6"/><stop offset=".6" stop-color="#1557A5"/><stop offset="1" stop-color="#0B2A5B"/></linearGradient></defs><rect width="48" height="48" rx="13" fill="url(#g)"/><path d="M37 24A13 13 0 1 1 32.36 14.04" fill="none" stroke="#fff" stroke-opacity=".9" stroke-width="3" stroke-linecap="round"/><circle cx="32.36" cy="14.04" r="2.6" fill="#2DD4BF"/><path d="M20.6 19.2 25.4 16.4V31.6" fill="none" stroke="#fff" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
/** Same mark without the tile, drawn in brand blue – used as the full-page watermark. */
const WATERMARK_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48"><path d="M37 24A13 13 0 1 1 32.36 14.04" fill="none" stroke="#1557A5" stroke-width="3" stroke-linecap="round"/><circle cx="32.36" cy="14.04" r="2.6" fill="#2DD4BF"/><path d="M20.6 19.2 25.4 16.4V31.6" fill="none" stroke="#1557A5" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"/></svg>`;

/** Rasterise an SVG string to a PNG data URL (browser only). */
function svgToPng(svg: string, px = 800): Promise<string | null> {
  return new Promise((resolve) => {
    if (typeof window === "undefined") return resolve(null);
    const img = new Image();
    img.onload = () => {
      const c = document.createElement("canvas"); c.width = px; c.height = px;
      const ctx = c.getContext("2d"); if (!ctx) return resolve(null);
      ctx.drawImage(img, 0, 0, px, px); resolve(c.toDataURL("image/png"));
    };
    img.onerror = () => resolve(null);
    img.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
  });
}

/** Indian-system number to words: 125430 → "One Lakh Twenty Five Thousand Four Hundred Thirty". */
function inWords(value: number): string {
  const n = Math.round(Math.abs(value));
  if (n === 0) return "Zero";
  const ones = ["", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten", "Eleven", "Twelve", "Thirteen", "Fourteen", "Fifteen", "Sixteen", "Seventeen", "Eighteen", "Nineteen"];
  const tens = ["", "", "Twenty", "Thirty", "Forty", "Fifty", "Sixty", "Seventy", "Eighty", "Ninety"];
  const two = (x: number) => (x < 20 ? ones[x] : `${tens[Math.floor(x / 10)]}${x % 10 ? " " + ones[x % 10] : ""}`);
  const three = (x: number) => [x >= 100 ? `${ones[Math.floor(x / 100)]} Hundred` : "", x % 100 ? two(x % 100) : ""].filter(Boolean).join(" ");
  const parts: string[] = [];
  const crore = Math.floor(n / 1e7), lakh = Math.floor((n % 1e7) / 1e5), thousand = Math.floor((n % 1e5) / 1e3), rest = n % 1e3;
  if (crore) parts.push(`${crore >= 100 ? three(crore) : two(crore)} Crore`);
  if (lakh) parts.push(`${two(lakh)} Lakh`);
  if (thousand) parts.push(`${two(thousand)} Thousand`);
  if (rest) parts.push(three(rest));
  return parts.join(" ");
}

const fmtDate = (iso?: string) => {
  if (!iso) return "—";
  const d = new Date(iso);
  return isNaN(d.getTime()) ? iso : d.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
};
const maskAccount = (a?: string) => (a ? `XXXX XXXX ${a.replace(/\D/g, "").slice(-4) || a.slice(-4)}` : "—");

export interface PayslipPdfOptions {
  /** Current organization – used to look up company and employee details. */
  orgId?: string;
  /** Payroll month as yyyy-MM, used for pay date. */
  month?: string;
  /** Payroll run status, e.g. Approved / Locked. */
  status?: string;
}

/** Premium A4 payslip PDF. Statutory figures come from the demo payroll calculation. */
export async function downloadPayslipPdf(company: string, period: string, p: Payslip, opts: PayslipPdfOptions = {}): Promise<void> {
  // ---- gather extra details (best effort – the slip still renders without them)
  let org: Organization | undefined, emp: Employee | null = null, settings: CompanySettings | undefined;
  if (opts.orgId) {
    const [o, e, s] = await Promise.allSettled([api.organizations.getAll(), api.people.byCode(opts.orgId, p.employeeCode), api.settings.get(opts.orgId)]);
    if (o.status === "fulfilled") org = o.value.find((x) => x.id === opts.orgId);
    if (e.status === "fulfilled") emp = e.value;
    if (s.status === "fulfilled") settings = s.value;
  }
  const [logo, watermark] = await Promise.all([svgToPng(MARK_SVG, 400), svgToPng(WATERMARK_SVG, 1200)]);

  const doc = new jsPDF({ unit: "mm", format: "a4" });
  const W = 210, H = 297, M = 12, R = W - M;
  const legal = settings?.legalName || company;
  const lopDays = Math.max(0, p.workingDays - p.paidDays);
  const payDate = (() => {
    if (!opts.month) return "—";
    const [y, m] = opts.month.split("-").map(Number);
    return fmtDate(new Date(y, m, 0, 12).toISOString());
  })();

  // ---- page background + frame
  fill(doc, C.white); doc.rect(0, 0, W, H, "F");

  // ---- header band
  fill(doc, C.navy); doc.rect(0, 0, W, 42, "F");
  fill(doc, C.primary); doc.triangle(120, 0, W, 0, W, 42, "F");
  fill(doc, C.sky); doc.triangle(170, 0, W, 0, W, 26, "F");
  fill(doc, C.teal); doc.rect(0, 42, W, 1.6, "F");
  if (logo) doc.addImage(logo, "PNG", M, 10, 20, 20);
  const tx = logo ? M + 25 : M;
  ink(doc, C.white); doc.setFont("helvetica", "bold"); let fs = 15.5; doc.setFontSize(fs);
  while (fs > 10 && doc.getTextWidth(legal) > 112 - (tx - M)) doc.setFontSize((fs -= 0.5));
  doc.text(legal, tx, 17);
  doc.setFont("helvetica", "normal"); doc.setFontSize(8.5); doc.setTextColor(205, 220, 242);
  const addr = settings?.address || (org ? `${org.city}, India` : "");
  doc.text([addr, [org?.gstin && `GSTIN: ${org.gstin}`, org?.code && `Org code: ${org.code}`].filter(Boolean).join("   |   "), [org?.email, org?.phone].filter(Boolean).join("   |   ")].filter(Boolean), tx, 23, { lineHeightFactor: 1.45 });
  ink(doc, C.white); doc.setFont("helvetica", "bold"); doc.setFontSize(20); doc.text("PAYSLIP", R, 18, { align: "right" });
  doc.setFont("helvetica", "normal"); doc.setFontSize(9.5); doc.text(`For the month of ${period}`, R, 25, { align: "right" });
  if (opts.status) {
    const label = opts.status.toUpperCase(); doc.setFontSize(7.5); doc.setFont("helvetica", "bold");
    const w = doc.getTextWidth(label) + 6; fill(doc, C.teal); doc.roundedRect(R - w, 29, w, 5.5, 1.5, 1.5, "F");
    ink(doc, C.navy); doc.text(label, R - w / 2, 32.8, { align: "center" });
  }

  // ---- section title helper
  const section = (title: string, y: number) => {
    fill(doc, C.primary); doc.rect(M, y - 3.4, 1.2, 4.4, "F");
    ink(doc, C.navy); doc.setFont("helvetica", "bold"); doc.setFontSize(9.5); doc.text(title.toUpperCase(), M + 3.5, y);
  };

  // ---- employee details
  let y = 53;
  section("Employee details", y);
  const box = { x: M, y: y + 3, w: R - M, h: 50 };
  fill(doc, C.soft); stroke(doc, C.line); doc.setLineWidth(0.3); doc.roundedRect(box.x, box.y, box.w, box.h, 2.5, 2.5, "FD");
  stroke(doc, C.line); doc.line(W / 2, box.y + 4, W / 2, box.y + box.h - 4);
  const left: [string, string][] = [
    ["Employee name", p.employeeName],
    ["Employee code", p.employeeCode],
    ["Designation", p.designation],
    ["Department", p.department],
    ["Date of joining", fmtDate(emp?.joiningDate)],
    ["Location", emp ? [emp.branch, emp.city].filter(Boolean).join(", ") || "—" : "—"],
    ["Employment type", emp?.employmentType ?? "—"],
  ];
  const right: [string, string][] = [
    ["PAN", emp?.pan || "—"],
    ["Bank account", maskAccount(emp?.bankAccount)],
    ["Pay period", period],
    ["Pay date", payDate],
    ["Working days", String(p.workingDays)],
    ["Paid days", String(p.paidDays)],
    ["LOP days", String(lopDays)],
  ];
  const kv = (rows: [string, string][], x: number) => rows.forEach(([k, v], i) => {
    const ry = box.y + 8 + i * 6.3;
    doc.setFont("helvetica", "normal"); doc.setFontSize(8.5); ink(doc, C.muted); doc.text(k, x, ry);
    doc.setFont("helvetica", "bold"); doc.setFontSize(9); ink(doc, C.ink); doc.text(String(v), x + 32, ry, { maxWidth: 58 });
  });
  kv(left, M + 5); kv(right, W / 2 + 5);

  // ---- summary tiles
  y = box.y + box.h + 6;
  const tiles: { label: string; value: number; bg: RGB; fg: RGB }[] = [
    { label: "Gross earnings", value: p.gross, bg: C.tint, fg: C.primary },
    { label: "Total deductions", value: p.totalDeductions, bg: C.redSoft, fg: C.red },
    { label: "Net pay", value: p.netPay, bg: C.greenSoft, fg: C.green },
  ];
  const tw = (R - M - 8) / 3;
  tiles.forEach((t, i) => {
    const x = M + i * (tw + 4);
    fill(doc, t.bg); doc.roundedRect(x, y, tw, 17, 2.5, 2.5, "F");
    fill(doc, t.fg); doc.rect(x, y + 3, 1.2, 11, "F");
    doc.setFont("helvetica", "normal"); doc.setFontSize(8); ink(doc, C.muted); doc.text(t.label.toUpperCase(), x + 5, y + 6.5);
    doc.setFont("helvetica", "bold"); doc.setFontSize(13); ink(doc, t.fg); doc.text(`Rs. ${amt(t.value)}`, x + 5, y + 13.5);
  });

  // ---- earnings / deductions table
  y += 26;
  section("Salary breakup", y);
  y += 3;
  const half = (R - M - 4) / 2;
  const cols = [{ x: M, title: "Earnings", lines: p.earnings, total: p.gross, totalLabel: "Gross earnings", accent: C.primary },
    { x: M + half + 4, title: "Deductions", lines: p.deductions, total: p.totalDeductions, totalLabel: "Total deductions", accent: C.red }];
  const rowH = 7.2;
  const nRows = Math.max(p.earnings.length, p.deductions.length, 4);
  cols.forEach((c) => {
    const tableH = 8 + nRows * rowH + 8.5;
    stroke(doc, C.line); doc.setLineWidth(0.3); fill(doc, C.white); doc.roundedRect(c.x, y, half, tableH, 2, 2, "FD");
    fill(doc, c.accent); doc.roundedRect(c.x, y, half, 8, 2, 2, "F"); doc.rect(c.x, y + 4, half, 4, "F");
    ink(doc, C.white); doc.setFont("helvetica", "bold"); doc.setFontSize(9);
    doc.text(c.title.toUpperCase(), c.x + 4, y + 5.4); doc.text("AMOUNT (Rs.)", c.x + half - 4, y + 5.4, { align: "right" });
    for (let i = 0; i < nRows; i++) {
      const ry = y + 8 + i * rowH;
      if (i % 2 === 1) { fill(doc, C.soft); doc.rect(c.x + 0.15, ry, half - 0.3, rowH, "F"); }
      const line = c.lines[i];
      if (line) {
        doc.setFont("helvetica", "normal"); doc.setFontSize(9); ink(doc, C.ink);
        doc.text(line.label, c.x + 4, ry + 4.8);
        doc.text(amt(line.amount), c.x + half - 4, ry + 4.8, { align: "right" });
      }
    }
    const ty = y + 8 + nRows * rowH;
    fill(doc, C.tint); doc.rect(c.x + 0.15, ty, half - 0.3, 8.3, "F");
    stroke(doc, C.line); doc.line(c.x, ty, c.x + half, ty);
    doc.setFont("helvetica", "bold"); doc.setFontSize(9.5); ink(doc, C.navy);
    doc.text(c.totalLabel, c.x + 4, ty + 5.5); doc.text(amt(c.total), c.x + half - 4, ty + 5.5, { align: "right" });
  });
  y += 8 + nRows * rowH + 8.5 + 7;

  // ---- net pay banner
  fill(doc, C.navy); doc.roundedRect(M, y, R - M, 27, 3, 3, "F");
  fill(doc, C.primary); doc.roundedRect(R - 70, y, 70, 27, 3, 3, "F"); doc.rect(R - 70, y, 4, 27, "F");
  fill(doc, C.teal); doc.rect(M, y + 5, 1.4, 17, "F");
  ink(doc, C.white); doc.setFont("helvetica", "bold"); doc.setFontSize(10.5); doc.text("NET PAY FOR THE MONTH", M + 6, y + 8.5);
  doc.setFont("helvetica", "normal"); doc.setFontSize(8.3); doc.setTextColor(205, 220, 242);
  doc.text(`Gross earnings Rs. ${amt(p.gross)}  -  Total deductions Rs. ${amt(p.totalDeductions)}`, M + 6, y + 14);
  doc.setFont("helvetica", "italic"); doc.text(`Rupees ${inWords(p.netPay)} Only`, M + 6, y + 19.3, { maxWidth: R - M - 82, lineHeightFactor: 1.3 });
  ink(doc, C.white); doc.setFont("helvetica", "normal"); doc.setFontSize(8); doc.text("Amount credited", R - 5, y + 8, { align: "right" });
  doc.setFont("helvetica", "bold"); doc.setFontSize(17); doc.text(`Rs. ${amt(p.netPay)}`, R - 5, y + 18.5, { align: "right" });
  y += 35;

  // ---- CTC / payment info
  section("Compensation & payment", y);
  y += 3;
  const info: [string, string][] = [
    ["Monthly CTC", `Rs. ${amt(p.monthlyCtc)}`],
    ["Annual CTC", `Rs. ${amt(emp?.ctc ?? p.monthlyCtc * 12)}`],
    ["Payment mode", "Bank transfer"],
    ["Credited to", maskAccount(emp?.bankAccount)],
  ];
  const iw = (R - M) / info.length;
  stroke(doc, C.line); fill(doc, C.white); doc.roundedRect(M, y, R - M, 15, 2, 2, "FD");
  info.forEach(([k, v], i) => {
    const x = M + i * iw;
    if (i) { stroke(doc, C.line); doc.line(x, y + 3, x, y + 12); }
    doc.setFont("helvetica", "normal"); doc.setFontSize(7.8); ink(doc, C.muted); doc.text(k.toUpperCase(), x + 4, y + 5.8);
    doc.setFont("helvetica", "bold"); doc.setFontSize(9.5); ink(doc, C.ink); doc.text(v, x + 4, y + 11.2);
  });

  // ---- footer
  const fy = H - 30;
  stroke(doc, C.line); doc.setLineWidth(0.3); doc.line(M, fy, R, fy);
  doc.setFont("helvetica", "bold"); doc.setFontSize(8.5); ink(doc, C.ink);
  doc.text("This is a computer-generated payslip and does not require a signature.", W / 2, fy + 5.5, { align: "center" });
  doc.setFont("helvetica", "normal"); doc.setFontSize(7.3); ink(doc, C.muted);
  doc.text("Statutory deductions (PF, PT, TDS) are illustrative and must be verified against applicable payroll policy before use.", W / 2, fy + 10, { align: "center" });
  doc.text(`Generated on ${new Date().toLocaleString("en-GB", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" })}`, W / 2, fy + 14, { align: "center" });
  fill(doc, C.navy); doc.rect(0, H - 10, W, 10, "F"); fill(doc, C.teal); doc.rect(0, H - 10, W, 0.8, "F");
  ink(doc, C.white); doc.setFontSize(7.5);
  doc.text(legal, M, H - 4); doc.text("Powered by OneHR 360", R, H - 4, { align: "right" });

  // ---- full-page watermark (drawn last at low opacity so it sits over every panel)
  const gs = (o: number) => doc.setGState(new GState({ opacity: o }));
  if (watermark) {
    gs(0.06); const s = 165; doc.addImage(watermark, "PNG", (W - s) / 2, (H - s) / 2 + 8, s, s);
  }
  gs(0.045); ink(doc, C.primary); doc.setFont("helvetica", "bold"); doc.setFontSize(company.length > 18 ? 34 : 46);
  const ww = doc.getTextWidth(company.toUpperCase()), a = Math.PI / 6;
  doc.text(company.toUpperCase(), W / 2 - (Math.cos(a) * ww) / 2, H / 2 + 70 + (Math.sin(a) * ww) / 2, { angle: 30 });
  gs(1);

  doc.setProperties({ title: `Payslip ${p.employeeCode} ${period}`, subject: "Payslip", author: legal, creator: "OneHR 360" });
  doc.save(`Payslip-${p.employeeCode}-${period.replace(/\s/g, "-")}.pdf`);
}

/** Demo full-and-final settlement statement. */
export function downloadFnfPdf(company: string, x: { employeeName: string; employeeCode: string; lastWorkingDay: string; pendingSalary: number; leaveEncashment: number; recoveries: number; fnfAmount: number }): void {
  const doc = new jsPDF({ unit: "mm", format: "a4" });
  header(doc, company, "Full & final settlement", x.lastWorkingDay);
  doc.setFont("helvetica", "bold"); doc.setFontSize(12); doc.text(`${x.employeeName} (${x.employeeCode})`, 14, 44);
  doc.setFont("helvetica", "normal"); doc.setFontSize(11);
  [["Pending salary", x.pendingSalary], ["Leave encashment", x.leaveEncashment], ["Less: recoveries", -x.recoveries]].forEach(([k, v], i) => { doc.text(String(k), 16, 60 + i * 9); doc.text(money(Number(v)), 194, 60 + i * 9, { align: "right" }); });
  doc.setFillColor(21, 87, 165); doc.rect(14, 92, 182, 14, "F"); doc.setTextColor(255, 255, 255); doc.setFont("helvetica", "bold");
  doc.text("Net settlement", 18, 101); doc.text(money(x.fnfAmount), 192, 101, { align: "right" });
  footer(doc, "DEMO STATEMENT – illustrative only. Verify gratuity, notice recovery and tax treatment against company policy and applicable law.");
  doc.save(`FnF-${x.employeeCode}.pdf`);
}
