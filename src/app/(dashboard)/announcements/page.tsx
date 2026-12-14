"use client";
import { Box, Button, Chip, Collapse, Grid, InputAdornment, MenuItem, Paper, Stack, TextField, Typography } from "@mui/material";
import { CalendarDays, Heart, Megaphone, PartyPopper, ScrollText, Search, Sparkles, Users, X } from "lucide-react";
import { useMemo, useState, type ReactNode } from "react";
import { differenceInCalendarDays, formatDistanceToNow, parseISO } from "date-fns";
import { PageHeader } from "@/components/common/PageHeader";
import { Tabbed } from "@/components/common/Tabbed";
import { ResourceTable } from "@/components/common/ResourcePage";
import { StatusChip } from "@/components/common/StatusChip";
import { EmptyState, ErrorState, LoadingState } from "@/components/common/States";
import { api } from "@/services/apiClient";
import { storage } from "@/services/storage";
import { fmtDate, initials, todayISO } from "@/utils/format";
import { useAppSelector, useCan, useNotify, useOrgData, useSession } from "@/hooks";
import { imageFor } from "@/features/home/HomeWidgets";
import type { Announcement } from "@/types";

type Category = Announcement["category"];
const CATEGORIES: Category[] = ["General", "Policy", "Event", "Celebration"];

/** Accent colours per category; readable on light and dark backgrounds. */
const TONE: Record<Category, { fg: string; bg: string; icon: ReactNode }> = {
  General: { fg: "#1557A5", bg: "rgba(21,87,165,.12)", icon: <Megaphone size={14} /> },
  Policy: { fg: "#B45309", bg: "rgba(180,83,9,.12)", icon: <ScrollText size={14} /> },
  Event: { fg: "#047857", bg: "rgba(4,120,87,.12)", icon: <CalendarDays size={14} /> },
  Celebration: { fg: "#BE185D", bg: "rgba(190,24,93,.12)", icon: <PartyPopper size={14} /> },
};

const USER_POST = "Update from ";
const isUserPost = (a: Announcement) => a.title.startsWith(USER_POST);
const authorOf = (a: Announcement, org?: string) => (isUserPost(a) ? a.title.slice(USER_POST.length) : `${org ?? "HR"} · People Team`);
const ageDays = (a: Announcement) => differenceInCalendarDays(new Date(), parseISO(a.publishedOn));
const relative = (a: Announcement) => {
  const d = ageDays(a);
  if (d <= 0) return "Today";
  if (d === 1) return "Yesterday";
  try { return formatDistanceToNow(parseISO(a.publishedOn), { addSuffix: true }); } catch { return fmtDate(a.publishedOn); }
};

/** Reactions this viewer has given, kept per user in browser storage so the heart toggles instead of counting up forever. */
function useMyReactions(userId: string) {
  const key = `annReactions:${userId}`;
  const [mine, setMine] = useState<string[]>(() => storage.get<string[]>(key, []));
  const toggle = (id: string) => {
    const next = mine.includes(id) ? mine.filter((x) => x !== id) : [...mine, id];
    setMine(next);
    storage.set(key, next);
    return next.includes(id);
  };
  return { has: (id: string) => mine.includes(id), toggle };
}

function Feed() {
  const notify = useNotify();
  const session = useSession();
  const org = useAppSelector((s) => s.tenant.orgs.find((o) => o.id === s.tenant.currentOrgId));
  const { data, loading, error, reload, orgId } = useOrgData((o) => api.announcements.list(o));
  const reactions = useMyReactions(session?.userId ?? "anon");
  const [q, setQ] = useState("");
  const [cat, setCat] = useState<Category | "All">("All");
  const [sort, setSort] = useState<"new" | "popular">("new");
  const [busy, setBusy] = useState<string | null>(null);

  const published = useMemo(() => (data ?? []).filter((a) => a.status === "Published"), [data]);
  const counts = useMemo(() => CATEGORIES.reduce<Record<string, number>>((m, c) => { m[c] = published.filter((a) => a.category === c).length; return m; }, {}), [published]);
  const items = useMemo(() => {
    const text = q.trim().toLowerCase();
    return published
      .filter((a) => cat === "All" || a.category === cat)
      .filter((a) => !text || `${a.title} ${a.body} ${a.audience}`.toLowerCase().includes(text))
      .sort((a, b) => (sort === "popular" ? b.likes - a.likes : 0) || b.publishedOn.localeCompare(a.publishedOn) || (b.createdAt ?? "").localeCompare(a.createdAt ?? ""));
  }, [published, q, cat, sort]);

  if (error && !data) return <ErrorState message={error} onRetry={reload} />;
  if (loading && !data) return <LoadingState />;
  if (!published.length) return <EmptyState title="No announcements yet" body="Company news, policy updates and celebrations will show up here." />;

  const filtered = q.trim() !== "" || cat !== "All";
  // Feature the newest official announcement when the viewer is browsing everything.
  const featured = !filtered && sort === "new" ? items.find((a) => !isUserPost(a)) : undefined;
  const rest = featured ? items.filter((a) => a.id !== featured.id) : items;
  const thisWeek = published.filter((a) => ageDays(a) <= 7).length;

  const react = async (a: Announcement) => {
    if (busy) return;
    setBusy(a.id);
    const liked = reactions.toggle(a.id);
    try {
      await api.announcements.update(orgId, a.id, { likes: Math.max(0, a.likes + (liked ? 1 : -1)) });
      reload();
    } catch (e) {
      reactions.toggle(a.id); // roll back
      notify.error(e);
    } finally { setBusy(null); }
  };

  return (
    <>
      {/* Summary strip */}
      <Grid container spacing={2} sx={{ mb: 2.5 }}>
        <Stat icon={<Megaphone size={18} />} label="Published" value={published.length} />
        <Stat icon={<Sparkles size={18} />} label="This week" value={thisWeek} />
        <Stat icon={<ScrollText size={18} />} label="Policy updates" value={counts.Policy ?? 0} />
        <Stat icon={<Heart size={18} />} label="Reactions" value={published.reduce((s, a) => s + a.likes, 0)} />
      </Grid>

      {/* Toolbar */}
      <Paper sx={{ p: 1.5, mb: 2.5 }}>
        <Stack direction={{ xs: "column", md: "row" }} gap={1.5} alignItems={{ md: "center" }}>
          <TextField size="small" placeholder="Search announcements" value={q} onChange={(e) => setQ(e.target.value)} sx={{ minWidth: { md: 280 } }}
            inputProps={{ "aria-label": "Search announcements" }}
            InputProps={{
              startAdornment: <InputAdornment position="start"><Search size={16} /></InputAdornment>,
              endAdornment: q ? <InputAdornment position="end"><Box component="button" type="button" aria-label="Clear search" onClick={() => setQ("")} sx={{ border: 0, bgcolor: "transparent", color: "text.secondary", cursor: "pointer", display: "flex", p: 0 }}><X size={16} /></Box></InputAdornment> : undefined,
            }} />
          <Stack direction="row" gap={0.8} sx={{ flex: 1, overflowX: "auto", pb: { xs: 0.5, md: 0 } }}>
            {(["All", ...CATEGORIES] as const).map((c) => {
              const active = cat === c;
              const n = c === "All" ? published.length : counts[c] ?? 0;
              return (
                <Chip key={c} label={`${c} · ${n}`} onClick={() => setCat(c)} variant={active ? "filled" : "outlined"} aria-pressed={active}
                  icon={c === "All" ? undefined : <Box component="span" sx={{ display: "flex", color: active ? "inherit" : TONE[c].fg }}>{TONE[c].icon}</Box>}
                  sx={{ fontWeight: 600, flex: "none", ...(active && c !== "All" ? { bgcolor: TONE[c].fg, color: "#fff" } : {}), ...(active && c === "All" ? { bgcolor: "primary.main", color: "#fff" } : {}) }} />
              );
            })}
          </Stack>
          <TextField select size="small" value={sort} onChange={(e) => setSort(e.target.value as "new" | "popular")} sx={{ minWidth: 150 }} inputProps={{ "aria-label": "Sort announcements" }}>
            <MenuItem value="new">Newest first</MenuItem>
            <MenuItem value="popular">Most reactions</MenuItem>
          </TextField>
        </Stack>
      </Paper>

      {filtered && (
        <Stack direction="row" alignItems="center" gap={1} sx={{ mb: 1.5 }}>
          <Typography fontSize={13.5} color="text.secondary">{items.length} result{items.length === 1 ? "" : "s"}</Typography>
          <Button size="small" onClick={() => { setQ(""); setCat("All"); }}>Clear filters</Button>
        </Stack>
      )}

      {featured && <AnnouncementCard a={featured} org={org?.name} featured liked={reactions.has(featured.id)} busy={busy === featured.id} onReact={() => react(featured)} />}

      {!items.length ? (
        <Paper><EmptyState title="No matching announcements" body="Try another search or category." action={<Button variant="outlined" onClick={() => { setQ(""); setCat("All"); }}>Clear filters</Button>} /></Paper>
      ) : (
        <Grid container spacing={2}>
          {rest.map((a) => (
            <Grid item xs={12} md={6} xl={4} key={a.id} sx={{ display: "flex" }}>
              <AnnouncementCard a={a} org={org?.name} liked={reactions.has(a.id)} busy={busy === a.id} onReact={() => react(a)} />
            </Grid>
          ))}
        </Grid>
      )}
    </>
  );
}

function Stat({ icon, label, value }: { icon: ReactNode; label: string; value: number }) {
  return (
    <Grid item xs={6} md={3}>
      <Paper sx={{ p: 1.8, display: "flex", alignItems: "center", gap: 1.5 }}>
        <Box sx={{ width: 38, height: 38, borderRadius: 2, display: "grid", placeItems: "center", bgcolor: "action.hover", color: "primary.main", flex: "none" }}>{icon}</Box>
        <Box sx={{ minWidth: 0 }}>
          <Typography fontWeight={800} fontSize={20} lineHeight={1.1}>{value}</Typography>
          <Typography fontSize={12.5} color="text.secondary" noWrap>{label}</Typography>
        </Box>
      </Paper>
    </Grid>
  );
}

function AnnouncementCard({ a, org, featured, liked, busy, onReact }: { a: Announcement; org?: string; featured?: boolean; liked: boolean; busy: boolean; onReact: () => void }) {
  const [expanded, setExpanded] = useState(false);
  const [imgOk, setImgOk] = useState(true);
  const tone = TONE[a.category] ?? TONE.General;
  const userPost = isUserPost(a);
  const author = authorOf(a, org);
  const title = userPost ? "Community update" : a.title;
  const isNew = ageDays(a) <= 3;
  const long = a.body.length > (featured ? 320 : 180);
  const showImage = !userPost;

  return (
    <Paper sx={{
      width: "100%", mb: featured ? 2.5 : 0, overflow: "hidden", display: "flex", flexDirection: featured ? { xs: "column", md: "row" } : "column",
      borderTop: featured ? 0 : `3px solid ${tone.fg}`, transition: "box-shadow .2s, transform .2s",
      "&:hover": { boxShadow: "0 12px 28px -14px rgba(15,23,42,.35)" },
    }}>
      {showImage && (
        <Box sx={{ position: "relative", flex: "none", width: featured ? { xs: "100%", md: "42%" } : "100%", height: featured ? { xs: 180, md: "auto" } : 140, minHeight: featured ? { md: 260 } : undefined }}>
          {imgOk ? (
            <Box component="img" src={imageFor(a.title, a.category)} alt="" loading="lazy" onError={() => setImgOk(false)}
              sx={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover" }} />
          ) : (
            <Box sx={{ position: "absolute", inset: 0, display: "grid", placeItems: "center", color: "#fff", background: `linear-gradient(135deg,${tone.fg},#0B2A5B)` }}>{tone.icon}</Box>
          )}
          {featured && <Chip size="small" icon={<Sparkles size={13} />} label="Latest" sx={{ position: "absolute", top: 12, left: 12, bgcolor: "rgba(255,255,255,.92)", color: "#0B2A5B", fontWeight: 700, "& .MuiChip-icon": { color: "#7C3AED" } }} />}
        </Box>
      )}

      <Box sx={{ p: featured ? { xs: 2.5, md: 3 } : 2.2, display: "flex", flexDirection: "column", flex: 1, minWidth: 0 }}>
        <Stack direction="row" alignItems="center" gap={1} flexWrap="wrap" sx={{ mb: 1.2 }}>
          <Chip size="small" icon={<Box component="span" sx={{ display: "flex", color: tone.fg }}>{tone.icon}</Box>} label={a.category} sx={{ bgcolor: tone.bg, color: tone.fg, fontWeight: 700 }} />
          {isNew && <Chip size="small" label="New" color="secondary" sx={{ fontWeight: 700, height: 22 }} />}
          <Typography fontSize={12.5} color="text.secondary" title={fmtDate(a.publishedOn)}>{relative(a)}</Typography>
        </Stack>

        <Typography component="h2" fontWeight={800} sx={{ fontSize: featured ? { xs: 19, md: 22 } : 17, lineHeight: 1.3, letterSpacing: "-0.01em", wordBreak: "break-word" }}>{title}</Typography>

        <Collapse in={expanded || !long} collapsedSize={featured ? 96 : 66}>
          <Typography color="text.secondary" sx={{ mt: 0.8, fontSize: 14.5, lineHeight: 1.6, whiteSpace: "pre-wrap", wordBreak: "break-word" }}>{a.body}</Typography>
        </Collapse>
        {long && <Button size="small" onClick={() => setExpanded(!expanded)} sx={{ alignSelf: "flex-start", px: 0, minWidth: 0, mt: 0.3 }}>{expanded ? "Show less" : "Read more"}</Button>}

        <Box sx={{ flex: 1 }} />
        <Stack direction="row" alignItems="center" gap={1.2} sx={{ mt: 2, pt: 1.5, borderTop: 1, borderColor: "divider" }}>
          <Box sx={{ width: 30, height: 30, borderRadius: "50%", display: "grid", placeItems: "center", fontSize: 11.5, fontWeight: 700, color: "#fff", flex: "none", bgcolor: userPost ? "#7C3AED" : "#063B3A" }}>{initials(author)}</Box>
          <Box sx={{ minWidth: 0, flex: 1 }}>
            <Typography fontSize={13} fontWeight={700} noWrap>{author}</Typography>
            <Stack direction="row" alignItems="center" gap={0.5} sx={{ color: "text.secondary" }}><Users size={12} /><Typography fontSize={12} noWrap>{a.audience}</Typography></Stack>
          </Box>
          <Button size="small" onClick={onReact} disabled={busy} color={liked ? "error" : "inherit"} aria-pressed={liked} aria-label={liked ? `Remove reaction from ${title}` : `React to ${title}`}
            startIcon={<Heart size={16} fill={liked ? "currentColor" : "none"} />} sx={{ flex: "none", borderRadius: 5, px: 1.4, bgcolor: liked ? "rgba(220,38,38,.08)" : "action.hover" }}>
            {a.likes}
          </Button>
        </Stack>
      </Box>
    </Paper>
  );
}

export default function AnnouncementsPage() {
  const can = useCan();
  const manage = can("settings") || can("employees");
  return (
    <>
      <PageHeader title="Announcements" subtitle="Company news, policy updates and celebrations." />
      {manage ? (
        <Tabbed tabs={[
          { label: "Feed", content: <Feed /> },
          { label: "Manage", content: <ResourceTable entity="Announcement" api={api.announcements} initialSort={{ by: "publishedOn", dir: "desc" }}
              columns={[{ key: "title", label: "Title" }, { key: "category", label: "Category" }, { key: "audience", label: "Audience", hideOnMobile: true }, { key: "publishedOn", label: "Date", render: (r) => fmtDate(r.publishedOn) }, { key: "likes", label: "Reactions", align: "right" }, { key: "status", label: "Status", render: (r) => <StatusChip value={r.status} /> }]}
              fields={[{ name: "title", label: "Title", required: true }, { name: "body", label: "Message", type: "textarea", required: true }, { name: "category", label: "Category", type: "select", options: ["General", "Policy", "Event", "Celebration"], required: true, half: true }, { name: "audience", label: "Audience", type: "select", options: ["All employees", "Managers", "Engineering", "Sales", "Hyderabad HQ"], required: true, half: true }, { name: "status", label: "Status", type: "select", options: ["Published", "Draft"], required: true }]}
              defaults={{ likes: 0, publishedOn: todayISO() }}
              transitions={[{ label: "Publish", to: "Published", from: ["Draft"], tone: "success", extraPatch: () => ({ publishedOn: todayISO() }) }, { label: "Unpublish", to: "Draft", from: ["Published"] }]} /> },
        ]} />
      ) : <Feed />}
    </>
  );
}
