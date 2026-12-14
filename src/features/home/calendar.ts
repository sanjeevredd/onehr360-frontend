import { addDays, format, parseISO } from "date-fns";
import type { AttendanceRecord, Employee, LeaveRequest } from "@/types";

export interface Holiday { date: string; name: string }

/* National / common Indian holidays. Replace with an org holiday calendar when the backend has one. */
const FIXED: [string, string][] = [
  ["01-01", "New Year's Day"], ["01-14", "Makar Sankranti"], ["01-26", "Republic Day"], ["03-14", "Holi"],
  ["04-14", "Ambedkar Jayanti"], ["05-01", "May Day"], ["08-15", "Independence Day"], ["08-27", "Ganesh Chaturthi"],
  ["10-02", "Gandhi Jayanti"], ["10-20", "Diwali"], ["10-21", "Diwali (Govardhan Puja)"], ["11-05", "Guru Nanak Jayanti"],
  ["12-25", "Christmas"],
];

export function holidaysFor(years: number[]): Holiday[] {
  return years.flatMap((y) => FIXED.map(([md, name]) => ({ date: `${y}-${md}`, name })));
}

export function upcomingHolidays(from = new Date(), n = 3): Holiday[] {
  const today = format(from, "yyyy-MM-dd");
  return holidaysFor([from.getFullYear(), from.getFullYear() + 1]).filter((h) => h.date >= today).slice(0, n);
}

export type DayStatus = "present" | "late" | "leave" | "absent" | "holiday" | "weekend" | "none";

export interface DayInfo { status: DayStatus; label: string; detail?: string }

/** Combine attendance, approved/pending leave and holidays into one status per date. */
export function buildDayMap(records: AttendanceRecord[], leaves: LeaveRequest[], holidays: Holiday[]) {
  const map = new Map<string, DayInfo>();
  holidays.forEach((h) => map.set(h.date, { status: "holiday", label: h.name }));
  leaves.filter((l) => l.status === "Approved" || l.status === "Pending").forEach((l) => {
    for (let d = parseISO(l.fromDate); format(d, "yyyy-MM-dd") <= l.toDate; d = addDays(d, 1)) {
      const k = format(d, "yyyy-MM-dd");
      if (!map.has(k)) map.set(k, { status: "leave", label: `${l.leaveType}${l.status === "Pending" ? " (pending)" : ""}`, detail: l.reason });
    }
  });
  records.forEach((r) => {
    if (map.get(r.date)?.status === "holiday") return;
    const status: DayStatus = r.status === "Absent" ? "absent" : r.status === "Late" ? "late" : "present";
    const detail = r.status === "Absent" ? undefined : `${r.checkIn} – ${r.checkOut} · ${r.hours}h`;
    map.set(r.date, { status, label: r.status, detail });
  });
  return map;
}

export interface Celebration { emp: Employee; kind: "Birthday" | "Work anniversary"; date: string; years?: number; inDays: number }

/** Birthdays and work anniversaries from `fromOffset` to `toOffset` days around today. */
export function celebrations(emps: Employee[], fromOffset: number, toOffset: number, now = new Date()): Celebration[] {
  const out: Celebration[] = [];
  for (let off = fromOffset; off <= toOffset; off++) {
    const day = addDays(now, off);
    const md = format(day, "MM-dd");
    emps.filter((e) => e.status !== "Exited").forEach((e) => {
      if (e.dob?.slice(5, 10) === md) out.push({ emp: e, kind: "Birthday", date: format(day, "yyyy-MM-dd"), inDays: off });
      const jy = Number(e.joiningDate?.slice(0, 4));
      if (e.joiningDate?.slice(5, 10) === md && jy < day.getFullYear()) out.push({ emp: e, kind: "Work anniversary", date: format(day, "yyyy-MM-dd"), years: day.getFullYear() - jy, inDays: off });
    });
  }
  return out;
}

/** Share of profile fields that are filled in. */
export function profileCompletion(e: Employee | null | undefined): number {
  if (!e) return 0;
  const fields: (keyof Employee)[] = ["firstName", "lastName", "email", "phone", "dob", "joiningDate", "department", "designation", "branch", "managerCode", "pan", "bankAccount", "city"];
  return Math.round((fields.filter((f) => String(e[f] ?? "").trim() !== "").length / fields.length) * 100);
}
