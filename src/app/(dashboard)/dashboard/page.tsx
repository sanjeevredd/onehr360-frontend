"use client";
import { Box, Button, Grid, Paper, Stack, Typography, List, ListItem, ListItemText, Skeleton } from "@mui/material";
import { Briefcase, CalendarCheck2, CalendarDays, LifeBuoy, Receipt, Users, Wallet, ArrowUpRight } from "lucide-react";
import Link from "next/link";
import { useMemo } from "react";
import { format } from "date-fns";
import { StatCard } from "@/components/common/StatCard";
import { StatusChip } from "@/components/common/StatusChip";
import { Person } from "@/components/common/Person";
import { ErrorState } from "@/components/common/States";
import { Bars, ChartCard, Donut, TrendArea } from "@/components/charts/Charts";
import { api } from "@/services/apiClient";
import { useAppSelector, useCan, useNotify, useOrgData, useSession } from "@/hooks";
import { fmtDate, inr } from "@/utils/format";
import { leaveBalances } from "@/features/leaves/balance";
import { AiSearch } from "@/features/home/AiSearch";
import { celebrations, holidaysFor, profileCompletion, upcomingHolidays } from "@/features/home/calendar";
import { AttendanceCalendar, Feed, FEED_IMAGES, Highlights, LeaveBalanceCard, PortalHero, imageFor, type FeedPost } from "@/features/home/HomeWidgets";

export default function DashboardPage() {
  const session = useSession();
  const can = useCan();
  const notify = useNotify();
  const org = useAppSelector((s) => s.tenant.orgs.find((o) => o.id === s.tenant.currentOrgId));
  const code = session?.employeeCode ?? "";
  const myName = session?.name ?? "";

  const home = useOrgData(async (o) => {
    const [emps, anns, appraisals, att, leaves, leaveTypes] = await Promise.all([
      api.employees.list(o), api.announcements.list(o), api.appraisals.list(o), api.attendance.list(o), api.leaveRequests.list(o), api.leaveTypes.list(o),
    ]);
    return { emps, anns, appraisals, att, leaves, leaveTypes };
  }, [code]);
  // Organization insights are admin data: only load them for roles with the "dashboard" permission.
  const showInsights = can("dashboard");
  const summary = useOrgData((o) => (showInsights ? api.dashboard.summary(o) : Promise.resolve(null)), [showInsights]);

  const view = useMemo(() => {
    const d = home.data;
    if (!d) return null;
    const me = d.emps.find((e) => e.code === code) ?? null;
    const now = new Date();
    const today = celebrations(d.emps, 0, 0, now);
    const upcoming = celebrations(d.emps, 1, 14, now);
    const recentCelebrations = celebrations(d.emps, -2, 0, now);
    const joiners = d.emps.filter((e) => e.status !== "Exited" && now.getTime() - new Date(e.joiningDate).getTime() < 90 * 864e5)
      .sort((a, b) => b.joiningDate.localeCompare(a.joiningDate));

    const posts: FeedPost[] = [
      ...d.anns.filter((a) => a.status === "Published").map((a): FeedPost => {
        const userPost = a.title.startsWith("Update from ");
        return {
          id: a.id, annId: a.id, kind: "announcement",
          author: userPost ? a.title.replace("Update from ", "") : `${org?.name ?? "HR"} · People Team`,
          authorSub: userPost ? a.audience : "Human Resources",
          when: a.createdAt && a.publishedOn === a.createdAt.slice(0, 10) ? a.createdAt : `${a.publishedOn}T09:30:00`,
          title: a.title, body: a.body, category: a.category, likes: a.likes,
          image: userPost ? "" : imageFor(a.title, a.category),
        };
      }),
      ...recentCelebrations.map((c): FeedPost => {
        const name = `${c.emp.firstName} ${c.emp.lastName}`;
        const bday = c.kind === "Birthday";
        return {
          id: `cel-${c.emp.id}-${c.kind}-${c.date}`, kind: bday ? "birthday" : "anniversary",
          author: `${org?.name ?? "HR"} · People Team`, authorSub: "Human Resources", when: `${c.date}T09:00:00`,
          title: bday ? `Happy Birthday, ${name}! 🎂` : `Happy ${c.years}-year work anniversary, ${name}! 🎉`,
          body: bday ? `Wishing ${c.emp.firstName} from ${c.emp.department} a wonderful year ahead. Drop your wishes below!`
            : `Thank you ${c.emp.firstName} for ${c.years} year${(c.years ?? 0) > 1 ? "s" : ""} with the ${c.emp.department} team. Here's to many more!`,
          category: "Celebration", likes: 12 + (name.length % 20), image: bday ? FEED_IMAGES.birthday : FEED_IMAGES.anniversary,
        };
      }),
    ].sort((a, b) => b.when.localeCompare(a.when));

    const y = now.getFullYear();
    return {
      me, today, upcoming, joiners, posts,
      myAtt: d.att.filter((a) => a.employeeCode === code),
      myLeaves: d.leaves.filter((l) => l.employeeCode === code),
      balances: leaveBalances(d.leaveTypes, d.leaves, code),
      holidays: holidaysFor([y - 1, y, y + 1]),
      appraisals: d.appraisals,
    };
  }, [home.data, code, org?.name]);

  const data = summary.data;
  const pct = data?.attendanceBase ? Math.round((data.presentToday / data.attendanceBase) * 100) : 0;

  return (
    <>
      <PortalHero
        name={myName}
        subtitle={`Hope you are having a great day at ${org?.name ?? "work"}.`}
        profilePct={profileCompletion(view?.me)}
        search={<AiSearch variant="hero" />}
        actions={can("payroll") ? <Button component={Link} href="/payroll" variant="contained" startIcon={<Wallet size={16} />} sx={{ bgcolor: "rgba(255,255,255,.14)", backdropFilter: "blur(6px)", "&:hover": { bgcolor: "rgba(255,255,255,.24)" } }}>Run payroll</Button> : undefined}
      />

      {home.error && <ErrorState message={home.error} onRetry={home.reload} />}

      {/* Portal: highlights | feed | attendance & leave */}
      <Grid container spacing={2.5} sx={{ mb: 3 }}>
        <Grid item xs={12} md={6} lg={3}>
          {view ? <Highlights today={view.today} upcoming={view.upcoming} appraisals={view.appraisals} joiners={view.joiners}
            onWish={(c) => notify.success(`Wishes sent to ${c.emp.firstName} 🎉`)} /> : <ColumnSkeleton />}
        </Grid>
        <Grid item xs={12} md={6} lg={5.5} sx={{ order: { xs: 3, lg: 0 } }}>
          {view ? (
            <Feed posts={view.posts} me={myName} refreshing={home.loading} onRefresh={home.reload}
              onLike={(p, liked) => { if (p.annId) api.announcements.update(home.orgId, p.annId, { likes: p.likes + (liked ? 1 : 0) }).catch(() => undefined); }}
              onPost={async (text) => {
                try {
                  await api.announcements.create(home.orgId, { title: `Update from ${myName}`, body: text, category: "General", audience: view.me ? `${view.me.designation} · ${view.me.department}` : "All employees", publishedOn: format(new Date(), "yyyy-MM-dd"), status: "Published", likes: 0 });
                  notify.success("Posted to the feed");
                  home.reload();
                } catch (e) { notify.error(e); }
              }} />
          ) : <ColumnSkeleton tall />}
        </Grid>
        <Grid item xs={12} md={12} lg={3.5}>
          <Box sx={{ position: { lg: "sticky" }, top: { lg: 84 } }}>
            {view ? (
              <Grid container spacing={2}>
                <Grid item xs={12} md={6} lg={12}>
                  <Typography variant="h6" sx={{ mb: 1.5 }}>My attendance</Typography>
                  <AttendanceCalendar records={view.myAtt} leaves={view.myLeaves} holidays={view.holidays} canOpenFull={can("ess")} />
                </Grid>
                <Grid item xs={12} md={6} lg={12}><LeaveBalanceCard balances={view.balances} holidays={upcomingHolidays(new Date(), 3)} canApply={can("ess")} /></Grid>
              </Grid>
            ) : <ColumnSkeleton />}
          </Box>
        </Grid>
      </Grid>

      {/* Organization insights (admin view) */}
      {!showInsights ? null : summary.error ? <ErrorState message={summary.error} onRetry={summary.reload} /> : !data ? <Skeleton variant="rounded" height={140} /> : (
        <>
          <Stack direction="row" alignItems="baseline" justifyContent="space-between" sx={{ mb: 1.5 }}>
            <Typography variant="h6">Organization insights</Typography>
            <Typography fontSize={13} color="text.secondary">As of {format(new Date(), "dd MMM yyyy")}</Typography>
          </Stack>
          <Grid container spacing={2} sx={{ mb: 2 }}>
            <Grid item xs={12} sm={6} lg={3}><StatCard label="Head count" value={data.headcount} hint={`${data.newJoiners} joined in the last 90 days`} icon={<Users />} /></Grid>
            <Grid item xs={12} sm={6} lg={3}><StatCard label="Attendance" value={`${pct}%`} hint={`${data.presentToday} of ${data.attendanceBase} present on the last working day`} icon={<CalendarCheck2 />} tone="success" /></Grid>
            <Grid item xs={12} sm={6} lg={3}><StatCard label="Pending approvals" value={data.pendingLeaves + data.pendingExpenses} hint={`${data.pendingLeaves} leave · ${data.pendingExpenses} expense`} icon={<CalendarDays />} tone="warning" /></Grid>
            <Grid item xs={12} sm={6} lg={3}><StatCard label="Last net payroll" value={inr(data.lastPayroll?.netPay ?? 0, { compact: true })} hint={data.lastPayroll ? `${data.lastPayroll.period} · ${data.lastPayroll.status}` : "No payroll yet"} icon={<Wallet />} tone="secondary" /></Grid>
          </Grid>
          <Grid container spacing={2} sx={{ mb: 2 }}>
            <Grid item xs={12} lg={8}><ChartCard title="Attendance trend" subtitle="Present vs absent, last working days"><TrendArea data={data.attendanceTrend} x="date" series={[{ key: "present", label: "Present", color: "#16A34A" }, { key: "absent", label: "Absent", color: "#DC2626" }]} /></ChartCard></Grid>
            <Grid item xs={12} lg={4}><ChartCard title="Head count by department"><Donut data={data.byDept} /></ChartCard></Grid>
          </Grid>
          <Grid container spacing={2}>
            <Grid item xs={12} lg={5}><ChartCard title="Payroll trend" subtitle="Gross vs net payout"><Bars data={data.payrollTrend} x="period" series={[{ key: "gross", label: "Gross" }, { key: "net", label: "Net" }]} format={(v) => inr(v, { compact: true })} /></ChartCard></Grid>
            <Grid item xs={12} md={6} lg={4}>
              <Paper sx={{ p: 2.5, height: "100%" }}>
                <Stack direction="row" justifyContent="space-between" sx={{ mb: 1 }}><Typography fontWeight={700}>Recent leave requests</Typography><Button component={Link} href="/leaves" size="small" endIcon={<ArrowUpRight size={14} />}>All</Button></Stack>
                <List dense disablePadding>
                  {data.recentLeaves.map((l) => (
                    <ListItem key={l.id} disableGutters secondaryAction={<StatusChip value={l.status} />}>
                      <ListItemText primary={<Person name={l.employeeName} sub={`${l.leaveType} · ${fmtDate(l.fromDate, "dd MMM")} · ${l.days}d`} />} />
                    </ListItem>
                  ))}
                </List>
              </Paper>
            </Grid>
            <Grid item xs={12} md={6} lg={3}>
              <Paper sx={{ p: 2.5, height: "100%" }}>
                <Typography fontWeight={700} sx={{ mb: 1.5 }}>At a glance</Typography>
                <Stack gap={1.2}>
                  {[{ icon: <Briefcase size={18} />, label: "Open roles", value: data.openJobs, href: "/recruitment" }, { icon: <LifeBuoy size={18} />, label: "Open tickets", value: data.openTickets, href: "/helpdesk" }, { icon: <Receipt size={18} />, label: "Claims to review", value: data.pendingExpenses, href: "/expenses" }, { icon: <Users size={18} />, label: "On probation", value: data.upcoming.length, href: "/employees" }].map((x) => (
                    <Box key={x.label} component={Link} href={x.href} sx={{ display: "flex", alignItems: "center", gap: 1.5, p: 1.2, borderRadius: 2, textDecoration: "none", color: "inherit", border: 1, borderColor: "divider", "&:hover": { borderColor: "primary.main" } }}>
                      <Box sx={{ color: "primary.main", display: "flex" }}>{x.icon}</Box><Typography sx={{ flex: 1 }} fontSize={14}>{x.label}</Typography><Typography fontWeight={800}>{x.value}</Typography>
                    </Box>
                  ))}
                </Stack>
              </Paper>
            </Grid>
          </Grid>
        </>
      )}
    </>
  );
}

function ColumnSkeleton({ tall }: { tall?: boolean }) {
  return <Stack gap={2}><Skeleton width={120} height={32} /><Skeleton variant="rounded" height={tall ? 420 : 200} /><Skeleton variant="rounded" height={tall ? 300 : 200} /></Stack>;
}
