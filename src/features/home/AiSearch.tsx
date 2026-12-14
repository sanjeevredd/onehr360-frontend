"use client";
import { Box, Chip, CircularProgress, ClickAwayListener, Divider, InputBase, Paper, Popper, Stack, Typography } from "@mui/material";
import { ArrowRight, CalendarDays, FileText, Megaphone, Sparkles, UserRound, Search, CornerDownLeft } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { format } from "date-fns";
import { ESS_LINKS, NAV, ROLE_LABELS } from "@/config/app";
import { api } from "@/services/apiClient";
import { useAppSelector, useCan, useCanOpen, useOrgId, useSession } from "@/hooks";
import { leaveBalances } from "@/features/leaves/balance";
import { upcomingHolidays } from "./calendar";
import { fmtDate } from "@/utils/format";
import type { Announcement, AttendanceRecord, Employee, LeaveRequest, LeaveType } from "@/types";

interface SearchData { emps: Employee[]; anns: Announcement[]; leaveTypes: LeaveType[]; leaves: LeaveRequest[]; att: AttendanceRecord[] }
interface Hit { key: string; group: "Answer" | "Pages" | "People" | "Posts"; title: string; sub?: string; href?: string; icon: JSX.Element }

const STOP = new Set(["the", "a", "an", "in", "of", "for", "to", "is", "are", "who", "what", "show", "me", "my", "find", "list", "all", "employees", "employee", "people", "from", "with", "and", "on", "how", "many", "do", "i", "have"]);
const tokens = (q: string) => q.toLowerCase().split(/[^a-z0-9]+/).filter((t) => t && !STOP.has(t));
const SUGGESTIONS = ["How many casual leaves do I have?", "Next holiday", "Who is on leave this week?", "Engineering team", "Download my payslip"];

export function AiSearch({ variant = "bar" }: { variant?: "bar" | "hero" }) {
  const router = useRouter();
  const orgId = useOrgId();
  const session = useSession();
  const can = useCan();
  const canOpen = useCanOpen();
  const org = useAppSelector((s) => s.tenant.orgs.find((o) => o.id === s.tenant.currentOrgId));
  const anchor = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(false);
  const [data, setData] = useState<SearchData | null>(null);
  const [ai, setAi] = useState<{ loading: boolean; answer?: string; error?: string; for?: string }>({ loading: false });
  const hero = variant === "hero";

  // Ctrl/Cmd+K focuses the top-bar search from anywhere.
  useEffect(() => {
    if (hero) return;
    const onKey = (e: KeyboardEvent) => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") { e.preventDefault(); input.current?.focus(); } };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [hero]);

  const loading = useRef<Promise<SearchData> | null>(null);
  const load = (): Promise<SearchData> => {
    if (!loading.current) {
      const empty: SearchData = { emps: [], anns: [], leaveTypes: [], leaves: [], att: [] };
      loading.current = orgId
        ? Promise.all([api.employees.list(orgId), api.announcements.list(orgId), api.leaveTypes.list(orgId), api.leaveRequests.list(orgId), api.attendance.list(orgId)])
          .then(([emps, anns, leaveTypes, leaves, att]) => ({ emps, anns, leaveTypes, leaves, att })).catch(() => empty)
        : Promise.resolve(empty);
      loading.current.then(setData);
    }
    return loading.current;
  };
  useEffect(() => { loading.current = null; setData(null); }, [orgId]);

  const pages = useMemo(() => [
    ...NAV.filter((n) => canOpen(n.key) && n.key !== "ess").map((n) => ({ label: n.label, href: n.href })),
    ...(can("ess") ? ESS_LINKS.map((l) => ({ label: `My ${l.label.toLowerCase()}`, href: l.href })) : []),
  ], [can, canOpen]);

  const myCode = session?.employeeCode ?? "";
  const balances = useMemo(() => (data ? leaveBalances(data.leaveTypes, data.leaves, myCode) : []), [data, myCode]);

  const hits = useMemo<Hit[]>(() => {
    const text = q.trim().toLowerCase();
    if (!text || !data) return [];
    const tk = tokens(text);
    const out: Hit[] = [];
    const today = format(new Date(), "yyyy-MM-dd");

    // Quick answers computed from portal data
    if (/leave|balance|casual|sick|earned/.test(text) && balances.length) {
      const pick = balances.filter((b) => text.includes(b.type.split(" ")[0].toLowerCase()));
      const list = pick.length ? pick : balances;
      out.push({ key: "a-bal", group: "Answer", title: list.map((b) => `${b.type}: ${b.available} of ${b.quota}`).join(" · "), sub: "Your available leave balance", href: "/my-leaves", icon: <CalendarDays size={16} /> });
    }
    if (/holiday|festival|off day/.test(text)) {
      const hs = upcomingHolidays(new Date(), 3);
      out.push({ key: "a-hol", group: "Answer", title: hs.map((h) => `${h.name} (${fmtDate(h.date, "dd MMM")})`).join(" · "), sub: "Upcoming holidays", icon: <CalendarDays size={16} /> });
    }
    if (/on leave|out of office|off today|absent|away/.test(text)) {
      const week = format(new Date(Date.now() + 6 * 864e5), "yyyy-MM-dd");
      const away = data.leaves.filter((l) => l.status === "Approved" && l.toDate >= today && l.fromDate <= week);
      out.push({ key: "a-away", group: "Answer", title: away.length ? away.slice(0, 5).map((l) => `${l.employeeName} (${fmtDate(l.fromDate, "dd MMM")})`).join(", ") : "Nobody has approved leave in the next 7 days", sub: `${away.length} on approved leave this week`, href: can("leaves") ? "/leaves" : undefined, icon: <CalendarDays size={16} /> });
    }
    if (/payslip|salary|ctc|pay/.test(text) && can("ess")) out.push({ key: "a-pay", group: "Answer", title: "Open your payslips", sub: "View and download monthly payslips", href: "/my-payslips", icon: <FileText size={16} /> });

    pages.filter((p) => tk.some((t) => p.label.toLowerCase().includes(t))).slice(0, 4)
      .forEach((p) => out.push({ key: `p-${p.href}`, group: "Pages", title: p.label, href: p.href, icon: <ArrowRight size={16} /> }));

    if (tk.length) {
      data.emps.filter((e) => e.status !== "Exited").filter((e) => {
        const hay = `${e.firstName} ${e.lastName} ${e.code} ${e.department} ${e.designation} ${e.city} ${e.branch}`.toLowerCase();
        return tk.every((t) => hay.includes(t));
      }).slice(0, 6).forEach((e) => out.push({ key: `e-${e.id}`, group: "People", title: `${e.firstName} ${e.lastName}`, sub: `${e.designation} · ${e.department} · ${e.code}`, href: can("employees") ? `/employees/${e.id}` : undefined, icon: <UserRound size={16} /> }));

      data.anns.filter((a) => a.status === "Published" && tk.some((t) => `${a.title} ${a.body}`.toLowerCase().includes(t))).slice(0, 3)
        .forEach((a) => out.push({ key: `n-${a.id}`, group: "Posts", title: a.title, sub: a.body, href: "/announcements", icon: <Megaphone size={16} /> }));
    }
    return out;
  }, [q, data, balances, pages, can]);

  const askAi = async (question = q) => {
    const query = question.trim();
    if (!query) return;
    load();
    setOpen(true);
    setAi({ loading: true, for: query });
    const d = data;
    const me = d?.emps.find((e) => e.code === myCode);
    const tk = tokens(query);
    const month = format(new Date(), "yyyy-MM");
    const myAtt = d?.att.filter((a) => a.employeeCode === myCode) ?? [];
    const context = {
      today: format(new Date(), "EEEE, dd MMM yyyy"),
      organization: org?.name,
      user: { name: session?.name, role: session ? ROLE_LABELS[session.role] : undefined, code: myCode, department: me?.department, designation: me?.designation, manager: me?.managerCode },
      pages: pages.map((p) => p.label),
      myLeaveBalance: balances.map((b) => ({ type: b.type, available: b.available, used: b.used, pending: b.pending, quota: b.quota })),
      myLeaveRequests: d?.leaves.filter((l) => l.employeeCode === myCode).slice(0, 8).map((l) => ({ type: l.leaveType, from: l.fromDate, to: l.toDate, days: l.days, status: l.status })),
      myAttendanceRecent: myAtt.slice(-15).map((a) => ({ date: a.date, status: a.status, in: a.checkIn, out: a.checkOut, hours: a.hours })),
      myAttendanceThisMonth: { present: myAtt.filter((a) => a.date.startsWith(month) && a.status !== "Absent").length, absent: myAtt.filter((a) => a.date.startsWith(month) && a.status === "Absent").length },
      upcomingHolidays: upcomingHolidays(new Date(), 5),
      approvedLeaveNext14Days: d?.leaves.filter((l) => l.status === "Approved" && l.toDate >= format(new Date(), "yyyy-MM-dd") && l.fromDate <= format(new Date(Date.now() + 14 * 864e5), "yyyy-MM-dd")).map((l) => ({ name: l.employeeName, type: l.leaveType, from: l.fromDate, to: l.toDate })),
      headcountByDepartment: d ? Object.entries(d.emps.filter((e) => e.status !== "Exited").reduce<Record<string, number>>((m, e) => { m[e.department] = (m[e.department] ?? 0) + 1; return m; }, {})).map(([department, count]) => ({ department, count })) : [],
      matchingPeople: d?.emps.filter((e) => e.status !== "Exited" && tk.some((t) => `${e.firstName} ${e.lastName} ${e.code} ${e.department} ${e.designation} ${e.city}`.toLowerCase().includes(t))).slice(0, 15)
        .map((e) => ({ name: `${e.firstName} ${e.lastName}`, code: e.code, department: e.department, designation: e.designation, branch: e.branch, city: e.city, status: e.status, joined: e.joiningDate })),
      recentAnnouncements: d?.anns.filter((a) => a.status === "Published").slice(0, 6).map((a) => ({ title: a.title, body: a.body, date: a.publishedOn })),
    };
    try {
      const res = await fetch("/api/ai-search", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ query, context }) });
      const json = await res.json().catch(() => ({}));
      setAi(res.ok ? { loading: false, answer: json.answer, for: query } : { loading: false, error: json.error ?? `Request failed (${res.status})`, for: query });
    } catch {
      setAi({ loading: false, error: "Couldn't reach OneHr AI. Check your connection.", for: query });
    }
  };

  const go = (href?: string) => { if (!href) return; setOpen(false); setQ(""); router.push(href); };
  const groups = ["Answer", "Pages", "People", "Posts"] as const;
  const showPanel = open && (q.trim() !== "" || hero || ai.loading || ai.answer || ai.error);

  return (
    <ClickAwayListener onClickAway={() => setOpen(false)}>
      <Box sx={{ position: "relative", width: hero ? "100%" : { xs: 0, lg: 340 }, display: hero ? "block" : { xs: "none", lg: "block" } }}>
        <Box ref={anchor} sx={{
          display: "flex", alignItems: "center", gap: 1, px: hero ? 2 : 1.4, height: hero ? 52 : 40, borderRadius: hero ? 3 : 2.5,
          bgcolor: hero ? "rgba(255,255,255,.97)" : "background.default", color: hero ? "#172B4D" : "text.primary",
          border: 1, borderColor: hero ? "transparent" : "divider", boxShadow: hero ? "0 10px 30px rgba(4,30,66,.25)" : "none",
          "&:focus-within": { borderColor: "primary.main", boxShadow: hero ? "0 10px 30px rgba(4,30,66,.3), 0 0 0 3px rgba(57,132,214,.35)" : "0 0 0 3px rgba(57,132,214,.18)" },
        }}>
          <Box sx={{ display: "grid", placeItems: "center", width: hero ? 30 : 24, height: hero ? 30 : 24, borderRadius: 2, flex: "none", color: "#fff", background: "linear-gradient(135deg,#14B8A6,#3984D6 55%,#7C3AED)" }}>
            <Sparkles size={hero ? 16 : 13} />
          </Box>
          <InputBase inputRef={input} value={q} fullWidth placeholder={hero ? "Ask OneHr AI: leave balance, holidays, people, policies…" : "Search or ask OneHr AI"}
            inputProps={{ "aria-label": "Search or ask OneHr AI" }}
            onFocus={() => { load(); setOpen(true); }}
            onChange={(e) => { setQ(e.target.value); setOpen(true); }}
            onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); askAi(); } if (e.key === "Escape") { setOpen(false); input.current?.blur(); } }}
            sx={{ fontSize: hero ? 15.5 : 14, color: "inherit", "& input::placeholder": { color: hero ? "#5E6C84" : undefined, opacity: 1 } }} />
          {!hero && <Chip size="small" label="Ctrl K" sx={{ height: 20, fontSize: 10.5, fontWeight: 700 }} />}
          {hero && <Box component="button" onClick={() => askAi()} sx={{ border: 0, cursor: "pointer", display: "flex", alignItems: "center", gap: 0.8, px: 1.6, py: 0.9, borderRadius: 2, fontWeight: 700, fontSize: 9.5, color: "#fff", bgcolor: "#1557A5", font: "inherit", "&:hover": { bgcolor: "#0B2A5B" } }}><Search size={15} /> Ask</Box>}
        </Box>

        <Popper open={!!showPanel} anchorEl={anchor.current} placement="bottom-start" style={{ zIndex: 1400, width: anchor.current?.offsetWidth ? Math.max(anchor.current.offsetWidth, 360) : undefined }}>
          <Paper sx={{ mt: 1, maxHeight: 460, overflowY: "auto", boxShadow: "0 18px 50px rgba(15,23,42,.18)" }}>
            {(ai.loading || ai.answer || ai.error) && (
              <Box sx={{ p: 2, background: (t) => t.palette.mode === "dark" ? "linear-gradient(135deg,rgba(20,184,166,.12),rgba(124,58,237,.12))" : "linear-gradient(135deg,#ECFDF9,#F3EEFF)" }}>
                <Stack direction="row" alignItems="center" gap={1} sx={{ mb: 0.8 }}><Sparkles size={15} color="#7C3AED" /><Typography fontWeight={700} fontSize={13}>OneHr AI</Typography><Typography fontSize={12} color="text.secondary" noWrap>· {ai.for}</Typography></Stack>
                {ai.loading ? <Stack direction="row" alignItems="center" gap={1}><CircularProgress size={14} /><Typography fontSize={14} color="text.secondary">Thinking…</Typography></Stack>
                  : ai.error ? <Typography fontSize={13.5} color="warning.main">{ai.error}</Typography>
                  : <Typography fontSize={14} sx={{ whiteSpace: "pre-wrap" }}>{ai.answer}</Typography>}
              </Box>
            )}
            {q.trim() === "" && !ai.loading && (
              <Box sx={{ p: 2 }}>
                <Typography fontSize={12} fontWeight={700} color="text.secondary" sx={{ mb: 1 }}>TRY ASKING</Typography>
                <Stack direction="row" flexWrap="wrap" gap={0.8}>{SUGGESTIONS.map((s) => <Chip key={s} label={s} size="small" variant="outlined" onClick={() => { setQ(s); askAi(s); }} />)}</Stack>
              </Box>
            )}
            {q.trim() !== "" && !data && <Stack alignItems="center" sx={{ p: 2 }}><CircularProgress size={18} /></Stack>}
            {groups.map((g) => {
              const items = hits.filter((h) => h.group === g);
              if (!items.length) return null;
              return (
                <Box key={g}>
                  <Divider />
                  <Typography fontSize={11.5} fontWeight={700} color="text.secondary" sx={{ px: 2, pt: 1.2, pb: 0.4, letterSpacing: ".04em" }}>{g.toUpperCase()}</Typography>
                  {items.map((h) => (
                    <Box key={h.key} onClick={() => go(h.href)} sx={{ display: "flex", gap: 1.4, alignItems: "center", px: 2, py: 1, cursor: h.href ? "pointer" : "default", "&:hover": { bgcolor: "action.hover" } }}>
                      <Box sx={{ color: g === "Answer" ? "#0F766E" : "primary.main", display: "flex", flex: "none" }}>{h.icon}</Box>
                      <Box sx={{ minWidth: 0 }}>
                        <Typography fontSize={14} fontWeight={600} sx={{ wordBreak: "break-word" }}>{h.title}</Typography>
                        {h.sub && <Typography fontSize={12.5} color="text.secondary" noWrap>{h.sub}</Typography>}
                      </Box>
                    </Box>
                  ))}
                </Box>
              );
            })}
            {q.trim() !== "" && data && (
              <><Divider /><Box onClick={() => askAi()} sx={{ display: "flex", alignItems: "center", gap: 1.2, px: 2, py: 1.2, cursor: "pointer", "&:hover": { bgcolor: "action.hover" } }}>
                <Sparkles size={15} color="#7C3AED" /><Typography fontSize={14} sx={{ flex: 1 }}>Ask OneHr AI: <b>{q}</b></Typography><CornerDownLeft size={14} />
              </Box></>
            )}
          </Paper>
        </Popper>
      </Box>
    </ClickAwayListener>
  );
}
