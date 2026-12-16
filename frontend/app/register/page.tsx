"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import toast from "react-hot-toast";
import { AuthCard } from "@/components/layout/auth-card";
import { Button } from "@/components/ui/button";
import { Field, Input, PasswordInput, Select } from "@/components/ui/input";
import { DASHBOARD_HOME } from "@/constants/brand";
import { safeNext } from "@/lib/utils";
import { api, getErrorMessage } from "@/services/api";
import { useAuthStore } from "@/store/auth-store";
import type { ApiSuccess, AuthPayload } from "@/types/api";

const schema = z.object({
  fullName: z.string().min(2, "Enter your full name."),
  email: z.string().email("Enter a valid email address."),
  phone: z.string().min(8, "Enter a valid phone number."),
  password: z.string().min(8, "Password must be at least 8 characters."),
  role: z.enum(["CUSTOMER", "RESTAURANT", "RIDER"]),
});

export default function RegisterPage() {
  return (
    <Suspense>
      <RegisterForm />
    </Suspense>
  );
}

function RegisterForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const setSession = useAuthStore((s) => s.setSession);
  const form = useForm<z.infer<typeof schema>>({
    resolver: zodResolver(schema),
    defaultValues: { role: "CUSTOMER" },
  });
  const next = safeNext(searchParams.get("next"), "");
  const role = form.watch("role");

  return (
    <AuthCard
      title="Create your account"
      subtitle="Order food, register a restaurant, or sign up to deliver with KraveRim."
    >
      <form
        className="grid gap-4"
        onSubmit={form.handleSubmit(async (values) => {
          try {
            const { data } = await api.post<ApiSuccess<AuthPayload>>("/auth/register", values);
            setSession(data.data.user, data.data.accessToken);
            toast.success("Account created.");
            router.push(next || DASHBOARD_HOME[data.data.user.role]);
          } catch (err) {
            toast.error(getErrorMessage(err));
          }
        })}
      >
        <Field label="Full name" htmlFor="fullName" required error={form.formState.errors.fullName?.message}>
          <Input id="fullName" autoComplete="name" placeholder="Your name" error={!!form.formState.errors.fullName} {...form.register("fullName")} />
        </Field>
        <Field label="Email" htmlFor="email" required error={form.formState.errors.email?.message}>
          <Input id="email" type="email" autoComplete="email" placeholder="you@example.com" error={!!form.formState.errors.email} {...form.register("email")} />
        </Field>
        <Field label="Phone number" htmlFor="phone" required error={form.formState.errors.phone?.message}>
          <Input id="phone" type="tel" autoComplete="tel" placeholder="03xx xxxxxxx" error={!!form.formState.errors.phone} {...form.register("phone")} />
        </Field>
        <Field label="Password" htmlFor="password" required error={form.formState.errors.password?.message} hint="At least 8 characters.">
          <PasswordInput id="password" autoComplete="new-password" placeholder="Create a password" error={!!form.formState.errors.password} {...form.register("password")} />
        </Field>
        <Field label="I want to" htmlFor="role" required error={form.formState.errors.role?.message}>
          <Select id="role" {...form.register("role")}>
            <option value="CUSTOMER">Order food (Customer)</option>
            <option value="RESTAURANT">Register a restaurant</option>
            <option value="RIDER">Deliver orders (Rider)</option>
          </Select>
        </Field>

        {role === "RIDER" && (
          <p className="rounded-[12px] bg-mint/50 px-3 py-2.5 text-[12px] leading-relaxed text-mint-deep">
            Rider accounts can receive delivery assignments and update delivery status. Vehicle details can be managed later by admin/profile setup.
          </p>
        )}

        <p className="text-[12px] leading-relaxed text-ink-3">
          By creating an account, you agree to our{" "}
          <Link href="/terms" className="font-medium text-brand underline-offset-2 hover:underline">Terms</Link> and{" "}
          <Link href="/privacy" className="font-medium text-brand underline-offset-2 hover:underline">Privacy Policy</Link>.
        </p>
        <Button type="submit" variant="coral" className="w-full" loading={form.formState.isSubmitting}>
          Create account
        </Button>
      </form>
      <p className="mt-5 text-center text-[13px] text-ink-2">
        Already have an account?{" "}
        <Link href="/login" className="font-semibold text-brand hover:text-plum">
          Log in
        </Link>
      </p>
    </AuthCard>
  );
}
