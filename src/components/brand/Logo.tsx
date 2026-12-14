"use client";
import { Box, Stack } from "@mui/material";
import { useId } from "react";

/**
 * OneHr360 brand mark: a bold "1" inside an open 360° ring.
 * The ring's gap and teal dot suggest a full cycle around the employee.
 */
export function LogoMark({ size = 36, outlined = false }: { size?: number; outlined?: boolean }) {
  const id = useId().replace(/:/g, "");
  return (
    <Box component="svg" viewBox="0 0 48 48" width={size} height={size} aria-hidden sx={{ flex: "none", display: "block", filter: "drop-shadow(0 4px 10px rgba(21,87,165,.28))" }}>
      <defs>
        <linearGradient id={`g${id}`} x1="0" y1="0" x2="48" y2="48" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#3984D6" />
          <stop offset=".6" stopColor="#1557A5" />
          <stop offset="1" stopColor="#0B2A5B" />
        </linearGradient>
      </defs>
      <rect width="48" height="48" rx="13" fill={`url(#g${id})`} />
      {outlined && <rect x=".75" y=".75" width="46.5" height="46.5" rx="12.25" fill="none" stroke="#fff" strokeOpacity=".35" strokeWidth="1.5" />}
      <path d="M37 24A13 13 0 1 1 32.36 14.04" fill="none" stroke="#fff" strokeOpacity=".9" strokeWidth="3" strokeLinecap="round" />
      <circle cx="32.36" cy="14.04" r="2.6" fill="#2DD4BF" />
      <path d="M20.6 19.2 25.4 16.4V31.6" fill="none" stroke="#fff" strokeWidth="3.6" strokeLinecap="round" strokeLinejoin="round" />
    </Box>
  );
}

/** Full logo: mark + "OneHr360" wordmark. Use `light` on dark backgrounds. */
export function Logo({ compact = false, light = false, size = 36 }: { compact?: boolean; light?: boolean; size?: number }) {
  return (
    <Stack direction="row" alignItems="center" gap={1.25} sx={{ textDecoration: "none", minWidth: 0 }} aria-label="OneHr360">
      <LogoMark size={size} outlined={light} />
      {!compact && (
        <Box component="span" sx={{ fontWeight: 800, fontSize: size * 0.53, lineHeight: 1, letterSpacing: "-0.03em", whiteSpace: "nowrap", color: light ? "#fff" : "text.primary" }}>
          OneHr
          <Box component="span" sx={{ color: light ? "#7FD9F0" : "primary.main", ml: "1px" }}>360</Box>
        </Box>
      )}
    </Stack>
  );
}
