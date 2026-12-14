"use client";
import { Box, Stack, Typography } from "@mui/material";
import { CheckCircle2 } from "lucide-react";
import type { ReactNode } from "react";
import { BRAND } from "@/config/app";
import { Logo } from "@/components/brand/Logo";

const FEATURES = ["Multi-company with isolated data", "Payroll, payslips and employee loans", "Workflows that follow up for you"];

export function AuthLayout({ children }: { children: ReactNode }) {
  // "Every People. Every Process. One Platform." → one sentence per line
  const taglineLines = BRAND.tagline.split(/(?<=\.)\s+/);
  return (
    <Box sx={{ minHeight: "100vh", display: "grid", gridTemplateColumns: { xs: "1fr", md: "1fr 1fr" }, bgcolor: "background.default" }}>
      {/* Left: brand story */}
      <Box sx={{ display: { xs: "none", md: "flex" }, flexDirection: "column", px: { md: 6, lg: 9 }, py: 6, color: "#fff", position: "relative", overflow: "hidden",
        background: "radial-gradient(70% 60% at 90% 10%, rgba(57,132,214,.55), transparent 60%), linear-gradient(150deg,#0B2A5B 0%,#1557A5 70%,#3984D6 100%)" }}>
        <Box sx={{ position: "absolute", inset: 0, backgroundImage: "linear-gradient(rgba(255,255,255,.06) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,.06) 1px,transparent 1px)", backgroundSize: "40px 40px", maskImage: "radial-gradient(70% 70% at 60% 40%,#000,transparent)" }} />
        <Box sx={{ position: "relative", flex: "none" }}><Logo light size={40} /></Box>
        <Box sx={{ position: "relative", flex: 1, display: "flex", flexDirection: "column", justifyContent: "center", maxWidth: 520, py: 6 }}>
          <Typography component="h1" sx={{ fontSize: { md: 40, lg: 46 }, fontWeight: 800, lineHeight: 1.1, letterSpacing: "-0.03em" }}>
            {taglineLines.map((l, i) => <Box key={l} component="span" sx={{ display: "block", color: i === taglineLines.length - 1 ? "#7FD9F0" : "inherit" }}>{l}</Box>)}
          </Typography>
          <Typography sx={{ mt: 2.5, opacity: 0.88, fontSize: 17, lineHeight: 1.6 }}>{BRAND.positioning}: hiring, attendance, payroll, loans and performance for every company you run.</Typography>
          <Stack gap={1.5} sx={{ mt: 4 }}>
            {FEATURES.map((t) => (
              <Stack key={t} direction="row" gap={1.5} alignItems="center">
                <Box sx={{ width: 28, height: 28, borderRadius: "50%", display: "grid", placeItems: "center", bgcolor: "rgba(255,255,255,.14)", flex: "none" }}><CheckCircle2 size={16} /></Box>
                <Typography fontSize={15}>{t}</Typography>
              </Stack>
            ))}
          </Stack>
        </Box>
        <Typography sx={{ position: "relative", flex: "none", opacity: 0.7, fontSize: 13 }}>Frontend demo · data is stored only in this browser</Typography>
      </Box>

      {/* Right: form, vertically centred with the same outer padding as the left panel */}
      <Box sx={{ display: "flex", flexDirection: "column", px: { xs: 2, sm: 4, md: 6 }, py: { xs: 3, md: 6 } }}>
        <Box sx={{ display: { md: "none" }, mb: 3 }}><Logo /></Box>
        <Box sx={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center" }}>
          <Box sx={{ width: "100%", maxWidth: 440 }}>{children}</Box>
        </Box>
        <Typography sx={{ flex: "none", textAlign: "center", fontSize: 13, color: "text.secondary", mt: 3 }}>© {new Date().getFullYear()} {BRAND.product}</Typography>
      </Box>
    </Box>
  );
}
