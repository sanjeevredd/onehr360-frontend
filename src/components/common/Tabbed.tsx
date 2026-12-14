"use client";
import { Box, Tab, Tabs } from "@mui/material";
import { useState, type ReactNode } from "react";

export function Tabbed({ tabs }: { tabs: { label: string; content: ReactNode }[] }) {
  const [i, setI] = useState(0);
  return (
    <>
      <Box sx={{ borderBottom: 1, borderColor: "divider", mb: 2.5 }}>
        <Tabs value={i} onChange={(_, v: number) => setI(v)} variant="scrollable" allowScrollButtonsMobile aria-label="Sections">
          {tabs.map((t, k) => <Tab key={t.label} label={t.label} id={`tab-${k}`} aria-controls={`panel-${k}`} />)}
        </Tabs>
      </Box>
      {tabs.map((t, k) => (
        <Box key={t.label} role="tabpanel" id={`panel-${k}`} aria-labelledby={`tab-${k}`} hidden={i !== k}>{i === k && t.content}</Box>
      ))}
    </>
  );
}
