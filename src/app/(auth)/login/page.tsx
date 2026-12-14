"use client";
import { zodResolver } from "@hookform/resolvers/zod";
import { Alert, Box, Button, Chip, Link as MLink, Paper, Stack, TextField, Typography, InputAdornment, IconButton } from "@mui/material";
import { Eye, EyeOff } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { DEMO_PASSWORD, DEMO_USERS, ROLE_LABELS } from "@/config/app";
import { api, errorMessage } from "@/services/apiClient";
import { saveSession } from "@/features/auth/session";
import { useAppDispatch, useAppSelector } from "@/hooks";
import { loggedIn } from "@/store/authSlice";
import { switchOrg } from "@/store/tenantSlice";
import { storage } from "@/services/storage";

const schema = z.object({ email: z.string().trim().email("Enter a valid email address"), password: z.string().min(1, "Enter your password") });
type Values = z.infer<typeof schema>;

function LoginForm() {
  const router = useRouter();
  const params = useSearchParams();
  const dispatch = useAppDispatch();
  const orgs = useAppSelector((s) => s.tenant.orgs);
  const [error, setError] = useState<string | null>(null);
  const [show, setShow] = useState(false);
  const { register, handleSubmit, setValue, formState: { errors, isSubmitting } } = useForm<Values>({ resolver: zodResolver(schema), defaultValues: { email: "", password: "" } });

  const onSubmit = async (v: Values) => {
    setError(null);
    try {
      const s = await api.auth.login(v.email, v.password);
      saveSession(s);
      dispatch(loggedIn(s));
      const org = orgs.find((o) => s.orgIds.includes(o.id) && o.status === "Active");
      if (org) { dispatch(switchOrg(org.id)); storage.set("currentOrgId", org.id); }
      const home = "/dashboard"; // the home page is open to every role
      const next = params.get("next");
      router.replace(next && next !== "/" ? next : home);
    } catch (e) { setError(errorMessage(e)); }
  };

  return (
    <Paper sx={{ p: { xs: 3, sm: 4 } }}>
      <Typography variant="h5">Sign in to OneHr360</Typography>
      <Typography color="text.secondary" fontSize={15} sx={{ mt: 0.75, mb: 3 }}>Pick a demo account below, or enter your email and password.</Typography>
      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
      <Box component="form" noValidate onSubmit={handleSubmit(onSubmit)}>
        <Stack gap={2}>
          <TextField label="Work email" autoComplete="username" {...register("email")} error={!!errors.email} helperText={errors.email?.message} />
          <TextField label="Password" type={show ? "text" : "password"} autoComplete="current-password" {...register("password")} error={!!errors.password} helperText={errors.password?.message}
            InputProps={{ endAdornment: <InputAdornment position="end"><IconButton aria-label={show ? "Hide password" : "Show password"} onClick={() => setShow(!show)} edge="end">{show ? <EyeOff size={18} /> : <Eye size={18} />}</IconButton></InputAdornment> }} />
          <Stack direction="row" justifyContent="flex-end"><MLink component={Link} href="/forgot-password" fontSize={14} fontWeight={600}>Forgot password?</MLink></Stack>
          <Button type="submit" variant="contained" size="large" disabled={isSubmitting}>{isSubmitting ? "Signing in…" : "Sign in"}</Button>
        </Stack>
      </Box>
      <Typography fontWeight={700} fontSize={14} sx={{ mt: 3, mb: 1 }}>Demo accounts <Typography component="span" color="text.secondary" fontSize={13} fontWeight={500}>· password {DEMO_PASSWORD}</Typography></Typography>
      <Stack direction="row" flexWrap="wrap" gap={0.8}>
        {DEMO_USERS.map((u) => <Chip key={u.id} label={ROLE_LABELS[u.role]} variant="outlined" onClick={() => { setValue("email", u.email); setValue("password", DEMO_PASSWORD); }} />)}
      </Stack>
    </Paper>
  );
}

export default function LoginPage() {
  return <Suspense fallback={null}><LoginForm /></Suspense>;
}
