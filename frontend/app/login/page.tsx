"use client";

import Link from "next/link";
import { Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import toast from "react-hot-toast";
import { AuthCard } from "@/components/layout/auth-card";
import { Button } from "@/components/ui/button";
import { Input, Label, PasswordInput } from "@/components/ui/input";
import { DASHBOARD_HOME } from "@/constants/brand";
import { safeNext } from "@/lib/utils";
import { api, getErrorMessage } from "@/services/api";
import { useAuthStore } from "@/store/auth-store";
import type { ApiSuccess, AuthPayload } from "@/types/api";

const schema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
});

export default function LoginPage() {
  return (
    <Suspense>
      <LoginForm />
    </Suspense>
  );
}

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const setSession = useAuthStore((s) => s.setSession);
  const form = useForm<z.infer<typeof schema>>({ resolver: zodResolver(schema) });
  const next = safeNext(searchParams.get("next"), "");

  return (
    <AuthCard title="Rim back in." subtitle="Customer, kitchen, rider, or admin — one door.">
      <form
        className="grid gap-3"
        onSubmit={form.handleSubmit(async (values) => {
          try {
            const { data } = await api.post<ApiSuccess<AuthPayload>>("/auth/login", values);
            setSession(data.data.user, data.data.accessToken);
            toast.success("Logged in");
            router.push(next || DASHBOARD_HOME[data.data.user.role] || "/");
          } catch (e) {
            toast.error(getErrorMessage(e));
          }
        })}
      >
        <div>
          <Label htmlFor="email">Email</Label>
          <Input id="email" type="email" autoComplete="email" {...form.register("email")} />
        </div>
        <div>
          <Label htmlFor="password">Password</Label>
          <PasswordInput id="password" autoComplete="current-password" {...form.register("password")} />
        </div>
        <Button type="submit" variant="coral" className="mt-1 w-full" disabled={form.formState.isSubmitting}>
          Login
        </Button>
      </form>
      <p className="mt-4 text-[13px] text-ink-2">
        <Link href="/forgot-password" className="text-coral">
          Forgot password
        </Link>
        {" · "}
        <Link href={next ? `/register?next=${encodeURIComponent(next)}` : "/register"} className="text-coral">
          Create account
        </Link>
      </p>
    </AuthCard>
  );
}
