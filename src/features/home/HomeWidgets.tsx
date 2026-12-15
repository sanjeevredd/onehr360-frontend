"use client";
import {
  Avatar, Box, Button, Chip, Collapse, Dialog, DialogActions, DialogContent, DialogTitle, Divider, IconButton, InputBase, LinearProgress, Menu, MenuItem, Paper, Stack, Tab, Tabs, Tooltip, Typography,
} from "@mui/material";
import {
  Cake, CalendarCheck2, ChevronDown, ChevronLeft, ChevronRight, ChevronUp, Filter, Gift, Heart, ImageOff, MessageCircle, PartyPopper,
  Clock, LogIn, LogOut, RefreshCw, Send, Settings, Star, Trophy, UserPlus,
} from "lucide-react";
import Link from "next/link";
import { useMemo, useState, type ReactNode } from "react";
import { addMonths, eachDayOfInterval, endOfMonth, endOfWeek, format, formatDistanceToNow, isSameMonth, parseISO, startOfMonth, startOfWeek } from "date-fns";
import { initials } from "@/utils/format";
import type { LeaveBalance } from "@/features/leaves/balance";
import type { Appraisal, AttendanceRecord, Employee, LeaveRequest } from "@/types";
import { buildDayMap, type Celebration, type DayStatus, type Holiday } from "./calendar";

const AV = ["#0F766E", "#1557A5", "#7C3AED", "#B45309", "#BE185D", "#0369A1", "#15803D"];
const avColor = (n: string) => AV[n.split("").reduce((s, c) => s + c.charCodeAt(0), 0) % AV.length];
const fullName = (e: Employee) => `${e.firstName} ${e.lastName}`;

/* ---------------- hero banner ---------------- */
export function PortalHero({ name, subtitle, profilePct, search, actions }: { name: string; subtitle: string; profilePct: number; search: ReactNode; actions?: ReactNode }) {
  const h = new Date().getHours();
  const greet = h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening";
  return (
    <Box sx={{
      position: "relative", overflow: "hidden", borderRadius: 3, color: "#fff", px: { xs: 2.5, md: 4 }, pt: { xs: 3, md: 3.5 }, pb: { xs: 3, md: 3.5 }, mb: 3,
      background: "linear-gradient(120deg,#063B3A 0%,#0B4F5C 35%,#0B2A5B 100%)",
      boxShadow: "0 20px 40px -20px rgba(6,59,58,.6)",
    }}>
      {/* decorative facets */}
      <Box aria-hidden sx={{ position: "absolute", inset: 0, opacity: 0.35, pointerEvents: "none",
        backgroundImage: "linear-gradient(135deg,transparent 0 55%,rgba(45,212,191,.35) 55% 62%,transparent 62%),linear-gradient(225deg,transparent 0 70%,rgba(57,132,214,.4) 70% 78%,transparent 78%)" }} />
      <Box aria-hidden sx={{ position: "absolute", right: -60, top: -80, width: 320, height: 320, borderRadius: "50%", background: "radial-gradient(circle,rgba(45,212,191,.35),transparent 70%)" }} />
      <Box aria-hidden sx={{ position: "absolute", left: "40%", bottom: -120, width: 360, height: 240, borderRadius: "50%", background: "radial-gradient(circle,rgba(124,58,237,.28),transparent 70%)" }} />

      <Stack direction={{ xs: "column", md: "row" }} justifyContent="space-between" gap={2} sx={{ position: "relative" }}>
        <Box>
          <Typography sx={{ opacity: 0.8, fontSize: 13.5, fontWeight: 600 }}>{format(new Date(), "EEEE, dd MMMM yyyy")}</Typography>
          <Typography sx={{ fontSize: { xs: 24, md: 30 }, fontWeight: 800, letterSpacing: "-0.02em", mt: 0.3 }}>{greet}, {name}!</Typography>
          <Typography sx={{ opacity: 0.88, mt: 0.3 }}>{subtitle}</Typography>
          <Stack direction="row" alignItems="center" gap={1.5} sx={{ mt: 1.5 }}>
            <Typography fontSize={14} fontWeight={600}>Profile · <b>{profilePct}% completed</b></Typography>
            <LinearProgress variant="determinate" value={profilePct} sx={{ width: 140, height: 6, borderRadius: 3, bgcolor: "rgba(255,255,255,.25)", "& .MuiLinearProgress-bar": { bgcolor: "#5EEAD4", borderRadius: 3 } }} />
          </Stack>
        </Box>
        <Stack direction="row" gap={1} alignItems="flex-start">
          {actions}
          <Tooltip title="My profile"><IconButton component={Link} href="/my-profile" aria-label="My profile settings" sx={{ bgcolor: "#F97362", color: "#fff", borderRadius: 2, width: 44, height: 44, "&:hover": { bgcolor: "#EA5A48" } }}><Settings size={20} /></IconButton></Tooltip>
        </Stack>
      </Stack>
      {/* <Box sx={{ position: "relative", mt: 2.5, maxWidth: 760 }}>{search}</Box> */}
    </Box>
  );
}

/* ---------------- card wrapper ---------------- */
function Card({ title, icon, sub, children, defaultOpen = true }: { title: string; icon: ReactNode; sub?: string; children: ReactNode; defaultOpen?: boolean }) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <Paper sx={{ p: 2.2, mb: 2, boxShadow: "0 6px 20px -12px rgba(15,23,42,.18)" }}>
      <Stack direction="row" alignItems="center" gap={1.5}>
        <Box sx={{ width: 42, height: 42, borderRadius: 2.5, display: "grid", placeItems: "center", bgcolor: "#FFF1EE", color: "#F97362", flex: "none" }}>{icon}</Box>
        <Box sx={{ flex: 1, minWidth: 0 }}><Typography fontWeight={700}>{title}</Typography>{sub && <Typography fontSize={13} color="text.secondary">{sub}</Typography>}</Box>
        <IconButton size="small" onClick={() => setOpen(!open)} aria-label={open ? `Collapse ${title}` : `Expand ${title}`}>{open ? <ChevronUp size={18} /> : <ChevronDown size={18} />}</IconButton>
      </Stack>
      <Collapse in={open}><Box sx={{ mt: 1.5 }}>{children}</Box></Collapse>
    </Paper>
  );
}

/* ---------------- highlights (left column) ---------------- */
export function Highlights({ today, upcoming, appraisals, joiners, onWish }: { today: Celebration[]; upcoming: Celebration[]; appraisals: Appraisal[]; joiners: Employee[]; onWish: (c: Celebration) => void }) {
  const [tab, setTab] = useState(0);
  const top = [...appraisals].filter((a) => a.finalRating > 0).sort((a, b) => b.finalRating - a.finalRating).slice(0, 4);
  return (
    <>
      <Typography variant="h6" sx={{ mb: 1.5 }}>Highlights</Typography>
      <Card title="Today's celebration" icon={<PartyPopper size={20} />} sub={today.length ? `${today.length} celebration${today.length > 1 ? "s" : ""}` : "No celebrations today"}>
        <Stack gap={1.4}>
          {today.map((c) => <CelebrationRow key={c.emp.id + c.kind} c={c} onWish={onWish} />)}
          {!today.length && upcoming.slice(0, 4).map((c) => <CelebrationRow key={c.emp.id + c.kind + c.date} c={c} onWish={onWish} upcoming />)}
          {!today.length && !upcoming.length && <Typography fontSize={13.5} color="text.secondary">No birthdays or anniversaries in the next two weeks.</Typography>}
        </Stack>
      </Card>
      <Card title="Wall of fame" icon={<Trophy size={20} />}>
        <Tabs value={tab} onChange={(_, v) => setTab(v)} variant="fullWidth" sx={{ borderBottom: 1, borderColor: "divider", mb: 1.5 }}>
          <Tab icon={<Star size={18} />} aria-label="Top performers" />
          <Tab icon={<Gift size={18} />} aria-label="New joiners" />
        </Tabs>
        {tab === 0 && (
          <Box sx={{ borderRadius: 2.5, p: 1.8, background: "linear-gradient(135deg,#ECFDF5,#E0F2FE)", color: "#0B3B3A" }}>
            <Typography fontWeight={800} color="#0F766E">Top performers</Typography>
            <Typography fontSize={13} sx={{ mb: 1.2, opacity: 0.8 }}>Highest rated this cycle</Typography>
            <Stack gap={1}>
              {top.map((a, i) => (
                <Stack key={a.id} direction="row" alignItems="center" gap={1.2}>
                  <Avatar sx={{ width: 34, height: 34, fontSize: 13, fontWeight: 700, bgcolor: avColor(a.employeeName) }}>{initials(a.employeeName)}</Avatar>
                  <Box sx={{ flex: 1, minWidth: 0 }}><Typography fontSize={14} fontWeight={700} noWrap>{a.employeeName}</Typography><Typography fontSize={12} sx={{ opacity: 0.75 }}>{a.cycle}</Typography></Box>
                  <Chip size="small" icon={<Star size={12} />} label={a.finalRating.toFixed(1)} sx={{ bgcolor: i === 0 ? "#FDE68A" : "#fff", color: "#78350F" }} />
                </Stack>
              ))}
              {!top.length && <Typography fontSize={13}>No ratings published yet.</Typography>}
            </Stack>
          </Box>
        )}
        {tab === 1 && (
          <Stack gap={1.2}>
            {joiners.slice(0, 5).map((e) => (
              <Stack key={e.id} direction="row" alignItems="center" gap={1.2}>
                <Avatar sx={{ width: 34, height: 34, fontSize: 13, fontWeight: 700, bgcolor: avColor(fullName(e)) }}>{initials(fullName(e))}</Avatar>
                <Box sx={{ flex: 1, minWidth: 0 }}><Typography fontSize={14} fontWeight={700} noWrap>{fullName(e)}</Typography><Typography fontSize={12} color="text.secondary" noWrap>{e.designation} · joined {format(parseISO(e.joiningDate), "dd MMM")}</Typography></Box>
                <UserPlus size={16} color="#0F766E" />
              </Stack>
            ))}
            {!joiners.length && <Typography fontSize={13} color="text.secondary">No new joiners in the last 90 days.</Typography>}
          </Stack>
        )}
      </Card>
    </>
  );
}

function CelebrationRow({ c, onWish, upcoming }: { c: Celebration; onWish: (c: Celebration) => void; upcoming?: boolean }) {
  const name = fullName(c.emp);
  return (
    <Stack direction="row" alignItems="center" gap={1.4}>
      <Avatar sx={{ width: 44, height: 44, fontSize: 14, fontWeight: 700, bgcolor: avColor(name) }}>{initials(name)}</Avatar>
      <Box sx={{ flex: 1, minWidth: 0 }}>
        <Typography fontSize={14} fontWeight={700} noWrap>{name}</Typography>
        <Stack direction="row" alignItems="center" gap={0.6} sx={{ color: "text.secondary" }}>
          {c.kind === "Birthday" ? <Cake size={14} color="#F97362" /> : <Gift size={14} color="#F97362" />}
          <Typography fontSize={12.5}>{c.kind}{c.years ? ` · ${c.years} yr${c.years > 1 ? "s" : ""}` : ""}{upcoming ? ` · ${format(parseISO(c.date), "dd MMM")}` : ""}</Typography>
        </Stack>
      </Box>
      {!upcoming && <Tooltip title="Send wishes"><IconButton onClick={() => onWish(c)} aria-label={`Send wishes to ${name}`} sx={{ bgcolor: "#ECFDF5", color: "#0F766E", borderRadius: 2, "&:hover": { bgcolor: "#D1FAE5" } }}><MessageCircle size={18} /></IconButton></Tooltip>}
    </Stack>
  );
}

/* ---------------- feed (centre column) ---------------- */
export interface FeedPost {
  id: string; kind: "announcement" | "birthday" | "anniversary";
  author: string; authorSub: string; when: string; title: string; body: string;
  category: string; image: string; likes: number; annId?: string;
}

const IMG = (id: string) => `https://images.unsplash.com/${id}?auto=format&fit=crop&w=1200&q=70`;
export const FEED_IMAGES = {
  birthday: IMG("photo-1530103862676-de8c9debad1d"),
  anniversary: IMG("photo-1513151233558-d860c5398176"),
  event: IMG("photo-1511578314322-379afb476865"),
  policy: IMG("photo-1450101499163-c8848c66ca85"),
  welcome: IMG("photo-1521737604893-d14cc237f11d"),
  health: IMG("photo-1576091160550-2173dba999ef"),
  payroll: IMG("photo-1554224155-6726b3ff858f"),
  general: IMG("photo-1522071820081-009f0129c71c"),
};
export function imageFor(title: string, category: string) {
  const t = title.toLowerCase();
  if (/diwali|festival|celebrat|party/.test(t)) return FEED_IMAGES.anniversary;
  if (/welcome|joiner|onboard/.test(t)) return FEED_IMAGES.welcome;
  if (/health|wellness|check-up|medical/.test(t)) return FEED_IMAGES.health;
  if (/payroll|salary|reimburse|tax/.test(t)) return FEED_IMAGES.payroll;
  if (/anniversar/.test(t)) return FEED_IMAGES.anniversary;
  if (/birthday/.test(t)) return FEED_IMAGES.birthday;
  return category === "Policy" ? FEED_IMAGES.policy : category === "Event" ? FEED_IMAGES.event : category === "Celebration" ? FEED_IMAGES.anniversary : FEED_IMAGES.general;
}

const FILTERS = ["All", "Celebration", "Event", "Policy", "General"];

export function Feed({ posts, me, onRefresh, refreshing, onLike, onPost }: {
  posts: FeedPost[]; me: string; onRefresh: () => void; refreshing: boolean;
  onLike: (p: FeedPost, liked: boolean) => void; onPost: (text: string) => Promise<void>;
}) {
  const [filter, setFilter] = useState("All");
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  const [draft, setDraft] = useState("");
  const [posting, setPosting] = useState(false);
  const shown = posts.filter((p) => filter === "All" || p.category === filter);
  return (
    <>
      <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ mb: 1.5 }}>
        <Typography variant="h6">Feed</Typography>
        <Tooltip title="Filter feed"><IconButton onClick={(e) => setAnchor(e.currentTarget)} aria-label="Filter feed"><Filter size={19} /></IconButton></Tooltip>
        <Menu anchorEl={anchor} open={!!anchor} onClose={() => setAnchor(null)}>
          {FILTERS.map((f) => <MenuItem key={f} selected={f === filter} onClick={() => { setFilter(f); setAnchor(null); }}>{f}</MenuItem>)}
        </Menu>
      </Stack>

      <Paper sx={{ p: 2, mb: 2, boxShadow: "0 6px 20px -12px rgba(15,23,42,.18)" }}>
        <Stack direction="row" gap={1.5} alignItems="center">
          <Avatar sx={{ width: 40, height: 40, bgcolor: avColor(me), fontSize: 14, fontWeight: 700 }}>{initials(me)}</Avatar>
          <InputBase value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="Share an update, appreciation or wish…" fullWidth multiline maxRows={4}
            inputProps={{ "aria-label": "Write a post" }} sx={{ px: 1.5, py: 1, borderRadius: 2.5, bgcolor: "background.default", fontSize: 14.5 }} />
          <Button variant="contained" disabled={!draft.trim() || posting} onClick={async () => { setPosting(true); try { await onPost(draft.trim()); setDraft(""); } finally { setPosting(false); } }} startIcon={<Send size={15} />}>Post</Button>
        </Stack>
        <Stack direction="row" gap={1} sx={{ mt: 1.5 }} alignItems="center">
          <Button size="small" variant="outlined" onClick={onRefresh} disabled={refreshing} endIcon={<RefreshCw size={14} className={refreshing ? "spin" : undefined} />}>Refresh feed</Button>
          {filter !== "All" && <Chip size="small" label={filter} onDelete={() => setFilter("All")} />}
        </Stack>
      </Paper>

      {shown.map((p) => <PostCard key={p.id} p={p} me={me} onLike={onLike} />)}
      {!shown.length && <Paper sx={{ p: 4, textAlign: "center", color: "text.secondary" }}>No posts in this category yet.</Paper>}
    </>
  );
}

function PostCard({ p, me, onLike }: { p: FeedPost; me: string; onLike: (p: FeedPost, liked: boolean) => void }) {
  const [liked, setLiked] = useState(false);
  const [imgOk, setImgOk] = useState(true);
  const [showComments, setShowComments] = useState(false);
  const [comments, setComments] = useState<string[]>([]);
  const [c, setC] = useState("");
  const when = (() => { try { return formatDistanceToNow(parseISO(p.when), { addSuffix: true }); } catch { return ""; } })();
  return (
    <Paper sx={{ mb: 2, overflow: "hidden", boxShadow: "0 6px 20px -12px rgba(15,23,42,.18)" }}>
      <Stack direction="row" gap={1.6} alignItems="center" sx={{ p: 2.2 }}>
        <Avatar sx={{ width: 52, height: 52, fontSize: 17, fontWeight: 700, bgcolor: p.kind === "announcement" ? "#063B3A" : avColor(p.author) }}>{initials(p.author)}</Avatar>
        <Box sx={{ minWidth: 0, flex: 1 }}>
          <Typography fontWeight={700} noWrap>{p.author}</Typography>
          <Typography fontSize={13} color="text.secondary" noWrap>{p.authorSub}</Typography>
          <Typography fontSize={12.5} color="text.secondary">{when}</Typography>
        </Box>
        <Chip size="small" label={p.category} sx={{ bgcolor: p.category === "Celebration" ? "#FFF1EE" : p.category === "Policy" ? "#EEF2FF" : p.category === "Event" ? "#ECFDF5" : "action.hover", color: p.category === "Celebration" ? "#C2410C" : p.category === "Policy" ? "#4338CA" : p.category === "Event" ? "#047857" : "text.secondary" }} />
      </Stack>
      <Divider />
      <Box sx={{ px: 2.2, pt: 1.8, pb: 1.5 }}>
        <Typography fontWeight={700} fontSize={16}>{p.title}</Typography>
        <Typography fontSize={14.5} color="text.secondary" sx={{ mt: 0.5, whiteSpace: "pre-wrap" }}>{p.body}</Typography>
      </Box>
      {p.image && (imgOk ? (
        <Box component="img" src={p.image} alt={p.title} loading="lazy" onError={() => setImgOk(false)} sx={{ display: "block", width: "100%", height: { xs: 200, md: 300 }, objectFit: "cover" }} />
      ) : (
        <Box sx={{ height: 180, display: "grid", placeItems: "center", color: "#fff", background: "linear-gradient(135deg,#0F766E,#1557A5 60%,#7C3AED)" }}>
          <Stack alignItems="center" gap={1}>{p.kind === "birthday" ? <Cake size={36} /> : p.kind === "anniversary" ? <PartyPopper size={36} /> : <ImageOff size={30} />}<Typography fontWeight={700}>{p.title}</Typography></Stack>
        </Box>
      ))}
      <Stack direction="row" alignItems="center" gap={0.5} sx={{ px: 1.2, py: 0.8 }}>
        <Button size="small" color={liked ? "error" : "inherit"} startIcon={<Heart size={17} fill={liked ? "currentColor" : "none"} />} onClick={() => { setLiked(!liked); onLike(p, !liked); }}>{p.likes + (liked ? 1 : 0)}</Button>
        <Button size="small" color="inherit" startIcon={<MessageCircle size={17} />} onClick={() => setShowComments(!showComments)}>{comments.length || "Comment"}</Button>
      </Stack>
      <Collapse in={showComments}>
        <Divider />
        <Box sx={{ p: 2 }}>
          {comments.map((t, i) => (
            <Stack key={i} direction="row" gap={1} sx={{ mb: 1 }}>
              <Avatar sx={{ width: 28, height: 28, fontSize: 11, bgcolor: avColor(me) }}>{initials(me)}</Avatar>
              <Box sx={{ bgcolor: "background.default", borderRadius: 2, px: 1.4, py: 0.8 }}><Typography fontSize={12.5} fontWeight={700}>{me}</Typography><Typography fontSize={13.5}>{t}</Typography></Box>
            </Stack>
          ))}
          <Stack direction="row" gap={1}>
            <InputBase value={c} onChange={(e) => setC(e.target.value)} placeholder={p.kind === "birthday" ? "Write a birthday wish…" : "Write a comment…"} fullWidth
              onKeyDown={(e) => { if (e.key === "Enter" && c.trim()) { setComments([...comments, c.trim()]); setC(""); } }}
              inputProps={{ "aria-label": "Write a comment" }} sx={{ px: 1.4, py: 0.6, borderRadius: 2, bgcolor: "background.default", fontSize: 14 }} />
            <IconButton aria-label="Send comment" disabled={!c.trim()} onClick={() => { setComments([...comments, c.trim()]); setC(""); }}><Send size={17} /></IconButton>
          </Stack>
        </Box>
      </Collapse>
    </Paper>
  );
}

/* ---------------- attendance mini calendar (right column) ---------------- */
const DOT: Record<DayStatus, { bg: string; fg: string; label: string }> = {
  present: { bg: "#A7E3CF", fg: "#064E3B", label: "Present" },
  late: { bg: "#FDE68A", fg: "#78350F", label: "Late" },
  leave: { bg: "#F5C9A6", fg: "#7C2D12", label: "Leave" },
  absent: { bg: "#FCA5A5", fg: "#7F1D1D", label: "Absent" },
  holiday: { bg: "#DDD6FE", fg: "#4C1D95", label: "Holiday" },
  weekend: { bg: "transparent", fg: "", label: "Weekend" },
  none: { bg: "transparent", fg: "", label: "" },
};

export function AttendanceCalendar({ records, leaves, holidays, canOpenFull = true }: { records: AttendanceRecord[]; leaves: LeaveRequest[]; holidays: Holiday[]; canOpenFull?: boolean }) {
  const [month, setMonth] = useState(() => startOfMonth(new Date()));
  const [openDay, setOpenDay] = useState<string | null>(null);
  const map = useMemo(() => buildDayMap(records, leaves, holidays), [records, leaves, holidays]);
  const days = eachDayOfInterval({ start: startOfWeek(month), end: endOfWeek(endOfMonth(month)) });
  const todayKey = format(new Date(), "yyyy-MM-dd");
  const inMonth = days.filter((d) => isSameMonth(d, month)).map((d) => map.get(format(d, "yyyy-MM-dd"))?.status);
  const count = (s: DayStatus[]) => inMonth.filter((x) => x && s.includes(x)).length;
  const monthRecs = records.filter((r) => r.date.startsWith(format(month, "yyyy-MM")) && r.hours > 0);
  const avg = monthRecs.length ? (monthRecs.reduce((s, r) => s + r.hours, 0) / monthRecs.length).toFixed(1) : "—";

  return (
    <Paper sx={{ p: 2, mb: 2, boxShadow: "0 6px 20px -12px rgba(15,23,42,.18)" }}>
      <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ mb: 1 }}>
        <Stack direction="row" alignItems="center" gap={1}><CalendarCheck2 size={18} color="#0F766E" /><Typography fontWeight={700}>{format(month, "MMMM yyyy")}</Typography></Stack>
        <Stack direction="row">
          <IconButton size="small" aria-label="Previous month" onClick={() => setMonth(addMonths(month, -1))}><ChevronLeft size={18} /></IconButton>
          <IconButton size="small" aria-label="Next month" onClick={() => setMonth(addMonths(month, 1))}><ChevronRight size={18} /></IconButton>
        </Stack>
      </Stack>
      <Box sx={{ display: "grid", gridTemplateColumns: "repeat(7,1fr)", rowGap: 0.8, textAlign: "center" }}>
        {["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"].map((d) => <Typography key={d} fontSize={13} fontWeight={600} color="text.secondary">{d}</Typography>)}
        {days.map((d) => {
          const key = format(d, "yyyy-MM-dd");
          const wk = d.getDay() === 0 || d.getDay() === 6;
          const info = map.get(key);
          const status: DayStatus = info?.status ?? (wk ? "weekend" : "none");
          const out = !isSameMonth(d, month);
          const isToday = key === todayKey;
          const style = DOT[status];
          return (
            <Tooltip key={key} title={info ? `${format(d, "EEE, dd MMM")} · ${info.label}${info.detail ? ` · ${info.detail}` : ""}` : wk ? "Weekend" : format(d, "EEE, dd MMM")}>
              <Box component="button" type="button" onClick={() => setOpenDay(key)} aria-label={`${format(d, "EEEE, dd MMMM")}${info ? `, ${info.label}` : ""}. Open day log`}
                sx={{ border: 0, p: 0, font: "inherit", mx: "auto", width: 34, height: 34, borderRadius: "50%", display: "grid", placeItems: "center", fontSize: 13.5, fontWeight: 600, cursor: "pointer",
                "&:hover": { boxShadow: "0 0 0 2px rgba(20,184,166,.45)" }, "&:focus-visible": { outline: "2px solid #1557A5", outlineOffset: 2 },
                bgcolor: out ? "transparent" : status === "weekend" ? "action.hover" : style.bg,
                color: out ? "text.disabled" : style.fg || "text.primary",
                outline: isToday ? "2px solid #14B8A6" : "none", outlineOffset: 2 }}>
                {format(d, "d")}
              </Box>
            </Tooltip>
          );
        })}
      </Box>
      <Stack direction="row" flexWrap="wrap" gap={1.4} sx={{ mt: 1.6 }}>
        {[{ c: "#14B8A6", l: "Today" }, { c: DOT.present.bg, l: "Present" }, { c: DOT.late.bg, l: "Late" }, { c: DOT.leave.bg, l: "Leave" }, { c: DOT.absent.bg, l: "Absent" }, { c: DOT.holiday.bg, l: "Holiday" }].map((x) => (
          <Stack key={x.l} direction="row" alignItems="center" gap={0.6}><Box sx={{ width: 9, height: 9, borderRadius: "50%", bgcolor: x.c }} /><Typography fontSize={12.5}>{x.l}</Typography></Stack>
        ))}
      </Stack>
      <Divider sx={{ my: 1.6 }} />
      <Box sx={{ display: "grid", gridTemplateColumns: "repeat(4,1fr)", textAlign: "center" }}>
        {[{ v: count(["present", "late"]), l: "Present" }, { v: count(["leave"]), l: "Leave" }, { v: count(["absent"]), l: "Absent" }, { v: avg, l: "Avg hrs" }].map((s) => (
          <Box key={s.l}><Typography fontWeight={800} fontSize={18}>{s.v}</Typography><Typography fontSize={12} color="text.secondary">{s.l}</Typography></Box>
        ))}
      </Box>
      {canOpenFull && <Button component={Link} href="/my-attendance" fullWidth size="small" sx={{ mt: 1.4 }}>View full attendance</Button>}
      <DayLogDialog date={openDay} info={openDay ? map.get(openDay) : undefined} records={records} leaves={leaves} onClose={() => setOpenDay(null)} />
    </Paper>
  );
}

/** Read-only log for one calendar date: check-in/out, hours, shift, and any leave or holiday. */
function DayLogDialog({ date, info, records, leaves, onClose }: { date: string | null; info?: { status: DayStatus; label: string; detail?: string }; records: AttendanceRecord[]; leaves: LeaveRequest[]; onClose: () => void }) {
  const day = date ? parseISO(date) : null;
  const recs = date ? records.filter((r) => r.date === date) : [];
  const dayLeaves = date ? leaves.filter((l) => l.fromDate <= date && l.toDate >= date) : [];
  const wk = day ? day.getDay() === 0 || day.getDay() === 6 : false;
  const future = !!date && date > format(new Date(), "yyyy-MM-dd");
  const style = info ? DOT[info.status] : null;
  const Row = ({ icon, label, value }: { icon: ReactNode; label: string; value: ReactNode }) => (
    <Stack direction="row" alignItems="center" gap={1.2} sx={{ py: 0.6 }}>
      <Box sx={{ color: "text.secondary", display: "flex" }}>{icon}</Box>
      <Typography fontSize={13.5} color="text.secondary" sx={{ width: 90 }}>{label}</Typography>
      <Typography fontSize={14} fontWeight={600}>{value}</Typography>
    </Stack>
  );
  return (
    <Dialog open={!!date} onClose={onClose} maxWidth="xs" fullWidth>
      <DialogTitle sx={{ pb: 1 }}>
        <Typography fontWeight={800} fontSize={17}>{day ? format(day, "EEEE, dd MMMM yyyy") : ""}</Typography>
        {info && style && <Chip size="small" label={info.label} sx={{ mt: 0.8, bgcolor: style.bg, color: style.fg, fontWeight: 700 }} />}
        {!info && <Chip size="small" label={wk ? "Weekend" : future ? "Upcoming" : "No record"} sx={{ mt: 0.8 }} />}
      </DialogTitle>
      <DialogContent dividers>
        {recs.map((r) => (
          <Box key={r.id} sx={{ mb: 1 }}>
            <Typography fontSize={12} fontWeight={700} color="text.secondary" sx={{ mb: 0.5, letterSpacing: ".04em" }}>ATTENDANCE LOG</Typography>
            <Row icon={<LogIn size={16} />} label="Check in" value={r.status === "Absent" || !r.checkIn ? "—" : r.checkIn} />
            <Row icon={<LogOut size={16} />} label="Check out" value={r.status === "Absent" || !r.checkOut ? "—" : r.checkOut} />
            <Row icon={<Clock size={16} />} label="Hours" value={r.hours ? `${r.hours} h` : "—"} />
            <Row icon={<CalendarCheck2 size={16} />} label="Shift" value={r.shift || "—"} />
            <Row icon={<CalendarCheck2 size={16} />} label="Status" value={r.status} />
          </Box>
        ))}
        {dayLeaves.map((l) => (
          <Box key={l.id} sx={{ mb: 1 }}>
            <Typography fontSize={12} fontWeight={700} color="text.secondary" sx={{ mb: 0.5, letterSpacing: ".04em" }}>LEAVE</Typography>
            <Typography fontSize={14} fontWeight={600}>{l.leaveType} · {l.status}</Typography>
            <Typography fontSize={13} color="text.secondary">{format(parseISO(l.fromDate), "dd MMM")} – {format(parseISO(l.toDate), "dd MMM")} · {l.days} day{l.days === 1 ? "" : "s"}</Typography>
            {l.reason && <Typography fontSize={13} color="text.secondary" sx={{ mt: 0.4 }}>{l.reason}</Typography>}
          </Box>
        ))}
        {info?.status === "holiday" && <Typography fontSize={14}>Holiday: <b>{info.label}</b></Typography>}
        {!recs.length && !dayLeaves.length && info?.status !== "holiday" && (
          <Typography fontSize={13.5} color="text.secondary">{wk ? "Weekend: no attendance expected." : future ? "This date is in the future. Logs appear after you check in." : "No check-in logs for this date."}</Typography>
        )}
      </DialogContent>
      <DialogActions><Button onClick={onClose}>Close</Button></DialogActions>
    </Dialog>
  );
}

/* ---------------- leave balance + holidays (right column) ---------------- */
export function LeaveBalanceCard({ balances, holidays, canApply = true }: { balances: LeaveBalance[]; holidays: Holiday[]; canApply?: boolean }) {
  return (
    <>
      <Typography variant="h6" sx={{ mb: 1.5 }}>Leave balance</Typography>
      <Paper sx={{ p: 2.2, mb: 2, boxShadow: "0 6px 20px -12px rgba(15,23,42,.18)" }}>
        <Box sx={{ display: "grid", gridTemplateColumns: "repeat(2,1fr)", gap: 2 }}>
          {balances.slice(0, 4).map((b) => (
            <Box key={b.code} sx={{ pl: 1.5, borderLeft: 3, borderColor: b.available > 0 ? "#14B8A6" : "divider" }}>
              <Typography fontSize={26} fontWeight={800} lineHeight={1.1}>{b.available}</Typography>
              <Typography fontSize={13.5} color="text.secondary" noWrap>{b.type}</Typography>
              <LinearProgress variant="determinate" value={b.quota ? (b.available / b.quota) * 100 : 0} sx={{ mt: 0.8, height: 4, borderRadius: 2, bgcolor: "action.hover", "& .MuiLinearProgress-bar": { bgcolor: "#14B8A6" } }} />
            </Box>
          ))}
        </Box>
        {!balances.length && <Typography fontSize={13.5} color="text.secondary">No leave types configured.</Typography>}
        {canApply && <Button component={Link} href="/my-leaves" variant="outlined" color="warning" sx={{ mt: 2.2, borderColor: "#F97362", color: "#F97362", fontWeight: 700 }}>Apply leave</Button>}
      </Paper>
      <Paper sx={{ p: 2.2, mb: 2, boxShadow: "0 6px 20px -12px rgba(15,23,42,.18)" }}>
        <Typography fontWeight={700} sx={{ mb: 1.2 }}>Upcoming holidays</Typography>
        <Stack gap={1.2}>
          {holidays.map((h) => (
            <Stack key={h.date} direction="row" alignItems="center" gap={1.4}>
              <Box sx={{ width: 44, textAlign: "center", borderRadius: 2, bgcolor: "#EDE9FE", color: "#4C1D95", py: 0.4 }}>
                <Typography fontSize={11} fontWeight={700}>{format(parseISO(h.date), "MMM").toUpperCase()}</Typography>
                <Typography fontSize={17} fontWeight={800} lineHeight={1}>{format(parseISO(h.date), "dd")}</Typography>
              </Box>
              <Box><Typography fontSize={14} fontWeight={600}>{h.name}</Typography><Typography fontSize={12.5} color="text.secondary">{format(parseISO(h.date), "EEEE")}</Typography></Box>
            </Stack>
          ))}
        </Stack>
      </Paper>
    </>
  );
}
