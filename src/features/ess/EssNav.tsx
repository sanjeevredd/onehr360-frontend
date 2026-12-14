"use client";
import { Box, Tab, Tabs } from "@mui/material";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ESS_LINKS } from "@/config/app";

export function EssNav() {
  const path = usePathname();
  const value = Math.max(0, ESS_LINKS.findIndex((l) => path.startsWith(l.href)));
  return (
    <Box sx={{ borderBottom: 1, borderColor: "divider", mb: 3 }}>
      <Tabs value={value} variant="scrollable" allowScrollButtonsMobile aria-label="Self-service sections">
        {ESS_LINKS.map((l) => <Tab key={l.href} label={l.label} component={Link} href={l.href} />)}
      </Tabs>
    </Box>
  );
}
