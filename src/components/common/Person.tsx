import { Avatar, Box, Stack, Typography } from "@mui/material";
import { initials } from "@/utils/format";

const COLORS = ["#1557A5", "#3984D6", "#0F766E", "#7C3AED", "#B45309", "#BE185D", "#0369A1"];
export function Person({ name, sub }: { name: string; sub?: string }) {
  const c = COLORS[name.split("").reduce((s, ch) => s + ch.charCodeAt(0), 0) % COLORS.length];
  return (
    <Stack direction="row" alignItems="center" gap={1.2} sx={{ minWidth: 0 }}>
      <Avatar sx={{ width: 32, height: 32, fontSize: 12.5, fontWeight: 700, bgcolor: c }}>{initials(name)}</Avatar>
      <Box sx={{ minWidth: 0 }}>
        <Typography fontSize={14} fontWeight={600} noWrap>{name}</Typography>
        {sub && <Typography fontSize={12} color="text.secondary" noWrap>{sub}</Typography>}
      </Box>
    </Stack>
  );
}
