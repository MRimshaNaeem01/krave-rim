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
import { Field, Input, PasswordInput } from "@/components/ui/input";
import { DASHBOARD_HOME } from "@/constants/brand";
import { safeNext } from "@/lib/utils";
import { api, getErrorMessage } from "@/services/api";
import { useAuthStore } from "@/store/auth-store";
import type { ApiSuccess, AuthPayload } from "@/types/api";

const schema = z.object({
  email: z.string().email("Enter a valid email address."),
  password: z.string().min(8, "Password must be at least 8 characters."),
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
    <AuthCard title="Welcome back" subtitle="Log in to order, track deliveries, and manage your account.">
      <form
        className="grid gap-4"
        onSubmit={form.handleSubmit(async (values) => {
          try {
            const { data } = await api.post<ApiSuccess<AuthPayload>>("/auth/login", values);
            setSession(data.data.user, data.data.accessToken);
            toast.success("Logged in successfully.");
            router.push(next || DASHBOARD_HOME[data.data.user.role]);
          } catch (err) {
            toast.error(getErrorMessage(err));
          }
        })}
      >
        <Field label="Email" htmlFor="email" required error={form.formState.errors.email?.message}>
          <Input id="email" type="email" autoComplete="email" placeholder="you@example.com" error={!!form.formState.errors.email} {...form.register("email")} />
        </Field>
        <Field label="Password" htmlFor="password" required error={form.formState.errors.password?.message}>
          <PasswordInput id="password" autoComplete="current-password" placeholder="Enter your password" error={!!form.formState.errors.password} {...form.register("password")} />
        </Field>
        <div className="flex justify-end">
          <Link href="/forgot-password" className="text-[13px] font-medium text-brand hover:text-plum">
            Forgot password?
          </Link>
        </div>
        <Button type="submit" variant="coral" className="w-full" loading={form.formState.isSubmitting}>
          Log in
        </Button>
      </form>
      <p className="mt-5 text-center text-[13px] text-ink-2">
        New to KraveRim?{" "}
        <Link href="/register" className="font-semibold text-brand hover:text-plum">
          Create an account
        </Link>
      </p>
    </AuthCard>
  );
}
