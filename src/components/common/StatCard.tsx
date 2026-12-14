import { Box, Paper, Stack, Typography } from "@mui/material";
import type { ReactNode } from "react";

export function StatCard({ label, value, hint, icon, tone = "primary" }: { label: string; value: ReactNode; hint?: ReactNode; icon?: ReactNode; tone?: "primary" | "success" | "warning" | "error" | "secondary" }) {
  return (
    <Paper sx={{ p: 2.5, height: "100%", position: "relative", overflow: "hidden" }}>
      <Stack direction="row" justifyContent="space-between" alignItems="flex-start" gap={2}>
        <Box sx={{ minWidth: 0 }}>
          <Typography variant="body2" color="text.secondary" fontWeight={600}>{label}</Typography>
          <Typography sx={{ fontSize: 28, fontWeight: 800, letterSpacing: "-0.02em", mt: 0.5, lineHeight: 1.15 }}>{value}</Typography>
          {hint && <Typography variant="caption" color="text.secondary" sx={{ display: "block", mt: 0.5 }}>{hint}</Typography>}
        </Box>
        {icon && (
          <Box sx={{ width: 44, height: 44, borderRadius: 2.5, display: "grid", placeItems: "center", flex: "none", color: `${tone}.main`, bgcolor: (t) => `${t.palette[tone].main}1A` }}>{icon}</Box>
        )}
      </Stack>
    </Paper>
  );
}
