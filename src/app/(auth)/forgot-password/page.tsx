"use client";
import { zodResolver } from "@hookform/resolvers/zod";
import { Alert, Button, Link as MLink, Paper, Stack, TextField, Typography } from "@mui/material";
import Link from "next/link";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { api, errorMessage } from "@/services/apiClient";

const schema = z.object({ email: z.string().trim().email("Enter a valid email address") });

export default function ForgotPasswordPage() {
  const [sent, setSent] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<{ email: string }>({ resolver: zodResolver(schema) });
  return (
    <Paper sx={{ p: { xs: 3, sm: 4 } }}>
      <Typography variant="h5">Reset your password</Typography>
      <Typography color="text.secondary" sx={{ mt: 0.5, mb: 3 }}>We’ll send a reset link to your work email.</Typography>
      {sent ? (
        <Stack gap={2}>
          <Alert severity="success">Reset link sent to {sent}. In this demo, open the link below.</Alert>
          <Button component={Link} href="/reset-password?token=demo-token" variant="contained">Open reset link</Button>
        </Stack>
      ) : (
        <form noValidate onSubmit={handleSubmit(async (v) => { setError(null); try { await api.auth.forgotPassword(v.email); setSent(v.email); } catch (e) { setError(errorMessage(e)); } })}>
          <Stack gap={2}>
            {error && <Alert severity="error">{error}</Alert>}
            <TextField label="Work email" {...register("email")} error={!!errors.email} helperText={errors.email?.message} />
            <Button type="submit" variant="contained" size="large" disabled={isSubmitting}>{isSubmitting ? "Sending…" : "Send reset link"}</Button>
          </Stack>
        </form>
      )}
      <MLink component={Link} href="/login" sx={{ display: "inline-block", mt: 3, fontWeight: 600, fontSize: 14 }}>Back to sign in</MLink>
    </Paper>
  );
}
