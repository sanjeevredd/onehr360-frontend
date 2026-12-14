import { Box, Button, Paper, Skeleton, Stack, Typography } from "@mui/material";
import { AlertTriangle, Inbox, ShieldX } from "lucide-react";
import type { ReactNode } from "react";

export function LoadingState({ rows = 5 }: { rows?: number }) {
  return (
    <Stack gap={1.2} sx={{ p: 2 }} aria-busy="true" aria-label="Loading">
      {Array.from({ length: rows }).map((_, i) => <Skeleton key={i} variant="rounded" height={38} />)}
    </Stack>
  );
}

export function EmptyState({ title, body, action }: { title: string; body?: string; action?: ReactNode }) {
  return (
    <Box sx={{ textAlign: "center", py: 7, px: 2 }}>
      <Box sx={{ width: 56, height: 56, mx: "auto", mb: 2, borderRadius: 3, display: "grid", placeItems: "center", bgcolor: "action.hover", color: "text.secondary" }}><Inbox /></Box>
      <Typography fontWeight={700}>{title}</Typography>
      {body && <Typography color="text.secondary" sx={{ mt: 0.5, mb: 2 }}>{body}</Typography>}
      {action}
    </Box>
  );
}

export function ErrorState({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <Paper sx={{ p: 4, textAlign: "center" }} role="alert">
      <Box sx={{ color: "error.main", mb: 1 }}><AlertTriangle /></Box>
      <Typography fontWeight={700}>Couldn’t load this data</Typography>
      <Typography color="text.secondary" sx={{ mt: 0.5, mb: 2 }}>{message}</Typography>
      {onRetry && <Button variant="outlined" onClick={onRetry}>Try again</Button>}
    </Paper>
  );
}

export function NoAccess() {
  return (
    <Paper sx={{ p: 6, textAlign: "center", maxWidth: 560, mx: "auto", mt: 6 }}>
      <Box sx={{ color: "warning.main", mb: 1 }}><ShieldX size={36} /></Box>
      <Typography variant="h6">You don’t have access to this module</Typography>
      <Typography color="text.secondary" sx={{ mt: 1 }}>Your role doesn’t include this page. Ask an HR Admin to update your permissions under Roles &amp; permissions.</Typography>
    </Paper>
  );
}
