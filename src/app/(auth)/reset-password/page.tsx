"use client";
import { zodResolver } from "@hookform/resolvers/zod";
import { Alert, Button, Link as MLink, Paper, Stack, TextField, Typography } from "@mui/material";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { api, errorMessage } from "@/services/apiClient";

const schema = z.object({
  password: z.string().min(8, "Use at least 8 characters").regex(/[A-Z]/, "Add a capital letter").regex(/\d/, "Add a number"),
  confirm: z.string(),
}).refine((v) => v.password === v.confirm, { path: ["confirm"], message: "Passwords don’t match" });
type Values = z.infer<typeof schema>;

function ResetForm() {
  const token = useSearchParams().get("token") ?? "";
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<Values>({ resolver: zodResolver(schema) });
  return (
    <Paper sx={{ p: { xs: 3, sm: 4 } }}>
      <Typography variant="h5">Choose a new password</Typography>
      <Typography color="text.secondary" sx={{ mt: 0.5, mb: 3 }}>Demo only — demo account passwords stay Demo@123.</Typography>
      {done ? <Alert severity="success">Password updated. You can sign in now.</Alert> : (
        <form noValidate onSubmit={handleSubmit(async (v) => { setError(null); try { await api.auth.resetPassword(token, v.password); setDone(true); } catch (e) { setError(errorMessage(e)); } })}>
          <Stack gap={2}>
            {!token && <Alert severity="warning">This reset link is missing its token. Request a new link.</Alert>}
            {error && <Alert severity="error">{error}</Alert>}
            <TextField label="New password" type="password" {...register("password")} error={!!errors.password} helperText={errors.password?.message} />
            <TextField label="Confirm password" type="password" {...register("confirm")} error={!!errors.confirm} helperText={errors.confirm?.message} />
            <Button type="submit" variant="contained" size="large" disabled={isSubmitting}>{isSubmitting ? "Updating…" : "Update password"}</Button>
          </Stack>
        </form>
      )}
      <MLink component={Link} href="/login" sx={{ display: "inline-block", mt: 3, fontWeight: 600, fontSize: 14 }}>Back to sign in</MLink>
    </Paper>
  );
}
export default function ResetPasswordPage() { return <Suspense fallback={null}><ResetForm /></Suspense>; }
