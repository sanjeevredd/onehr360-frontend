"use client";
import { Paper, Typography, Box, useTheme } from "@mui/material";
import type { ReactNode } from "react";
import { Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Legend, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

export const CHART_COLORS = ["#1557A5", "#3984D6", "#16A34A", "#F59E0B", "#7C3AED", "#0F766E", "#DC2626", "#64748B"];

export function ChartCard({ title, subtitle, children, height = 280, action }: { title: string; subtitle?: string; children: ReactNode; height?: number; action?: ReactNode }) {
  return (
    <Paper sx={{ p: 2.5, height: "100%" }}>
      <Box sx={{ display: "flex", justifyContent: "space-between", gap: 1, mb: 2 }}>
        <Box><Typography fontWeight={700}>{title}</Typography>{subtitle && <Typography fontSize={13} color="text.secondary">{subtitle}</Typography>}</Box>
        {action}
      </Box>
      <Box sx={{ height }}>{children}</Box>
    </Paper>
  );
}

function useAxis() {
  const t = useTheme();
  return { stroke: t.palette.text.secondary, fontSize: 12, grid: t.palette.divider, tip: { backgroundColor: t.palette.background.paper, border: `1px solid ${t.palette.divider}`, borderRadius: 10, color: t.palette.text.primary } };
}

export function TrendArea<T extends object>({ data, x, series }: { data: T[]; x: keyof T & string; series: { key: keyof T & string; label: string; color?: string }[] }) {
  const a = useAxis();
  return (
    <ResponsiveContainer>
      <AreaChart data={data} margin={{ left: -12, right: 8, top: 4 }}>
        <defs>{series.map((s, i) => <linearGradient key={s.key} id={`g-${s.key}`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={s.color ?? CHART_COLORS[i]} stopOpacity={0.35} /><stop offset="1" stopColor={s.color ?? CHART_COLORS[i]} stopOpacity={0} /></linearGradient>)}</defs>
        <CartesianGrid stroke={a.grid} vertical={false} />
        <XAxis dataKey={x} stroke={a.stroke} fontSize={a.fontSize} tickLine={false} axisLine={false} />
        <YAxis stroke={a.stroke} fontSize={a.fontSize} tickLine={false} axisLine={false} />
        <Tooltip contentStyle={a.tip} />
        <Legend wrapperStyle={{ fontSize: 12 }} />
        {series.map((s, i) => <Area key={s.key} type="monotone" dataKey={s.key} name={s.label} stroke={s.color ?? CHART_COLORS[i]} fill={`url(#g-${s.key})`} strokeWidth={2.2} />)}
      </AreaChart>
    </ResponsiveContainer>
  );
}

export function Bars<T extends object>({ data, x, series, format, layout = "horizontal" }: { data: T[]; x: keyof T & string; series: { key: keyof T & string; label: string; color?: string }[]; format?: (v: number) => string; layout?: "horizontal" | "vertical" }) {
  const a = useAxis();
  const vertical = layout === "vertical";
  return (
    <ResponsiveContainer>
      <BarChart data={data} layout={layout} margin={{ left: vertical ? 40 : -8, right: 8, top: 4 }}>
        <CartesianGrid stroke={a.grid} vertical={vertical} horizontal={!vertical} />
        {vertical ? <><XAxis type="number" stroke={a.stroke} fontSize={a.fontSize} tickLine={false} axisLine={false} tickFormatter={format} /><YAxis type="category" dataKey={x} stroke={a.stroke} fontSize={a.fontSize} tickLine={false} axisLine={false} width={110} /></>
          : <><XAxis dataKey={x} stroke={a.stroke} fontSize={a.fontSize} tickLine={false} axisLine={false} /><YAxis stroke={a.stroke} fontSize={a.fontSize} tickLine={false} axisLine={false} tickFormatter={format} /></>}
        <Tooltip contentStyle={a.tip} formatter={(v: number) => (format ? format(v) : v)} cursor={{ fill: "rgba(57,132,214,.08)" }} />
        {series.length > 1 && <Legend wrapperStyle={{ fontSize: 12 }} />}
        {series.map((s, i) => <Bar key={s.key} dataKey={s.key} name={s.label} fill={s.color ?? CHART_COLORS[i]} radius={vertical ? [0, 6, 6, 0] : [6, 6, 0, 0]} maxBarSize={38} />)}
      </BarChart>
    </ResponsiveContainer>
  );
}

export function Donut({ data }: { data: { name: string; value: number }[] }) {
  const a = useAxis();
  return (
    <ResponsiveContainer>
      <PieChart>
        <Pie data={data} dataKey="value" nameKey="name" innerRadius="55%" outerRadius="85%" paddingAngle={2} stroke="none">
          {data.map((_, i) => <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />)}
        </Pie>
        <Tooltip contentStyle={a.tip} />
        <Legend wrapperStyle={{ fontSize: 12 }} layout="vertical" align="right" verticalAlign="middle" />
      </PieChart>
    </ResponsiveContainer>
  );
}
