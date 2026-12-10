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
import { Input, Label, PasswordInput, Select } from "@/components/ui/input";
import { DASHBOARD_HOME } from "@/constants/brand";
import { safeNext } from "@/lib/utils";
import { api, getErrorMessage } from "@/services/api";
import { useAuthStore } from "@/store/auth-store";
import type { ApiSuccess, AuthPayload } from "@/types/api";

const schema = z.object({
  fullName: z.string().min(2),
  email: z.string().email(),
  phone: z.string().min(8),
  password: z.string().min(8),
  role: z.enum(["CUSTOMER", "RESTAURANT"]),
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

  return (
    <AuthCard title="Join the rim." subtitle="Order food or open a kitchen. Riders are added by admin.">
      <form
        className="grid gap-3"
        onSubmit={form.handleSubmit(async (values) => {
          try {
            const { data } = await api.post<ApiSuccess<AuthPayload>>("/auth/register", values);
            setSession(data.data.user, data.data.accessToken);
            toast.success("Welcome to KraveRim");
            router.push(next || DASHBOARD_HOME[data.data.user.role] || "/");
          } catch (e) {
            toast.error(getErrorMessage(e));
          }
        })}
      >
        <div>
          <Label>Full name</Label>
          <Input autoComplete="name" {...form.register("fullName")} />
        </div>
        <div>
          <Label>Email</Label>
          <Input type="email" autoComplete="email" {...form.register("email")} />
        </div>
        <div>
          <Label>Phone</Label>
          <Input autoComplete="tel" placeholder="+923001234567" {...form.register("phone")} />
        </div>
        <div>
          <Label>Password</Label>
          <PasswordInput autoComplete="new-password" {...form.register("password")} />
        </div>
        <div>
          <Label>I am a</Label>
          <Select {...form.register("role")}>
            <option value="CUSTOMER">Customer</option>
            <option value="RESTAURANT">Restaurant owner</option>
          </Select>
        </div>
        <Button type="submit" variant="coral" className="mt-1 w-full" disabled={form.formState.isSubmitting}>
          Create account
        </Button>
      </form>
      <p className="mt-4 text-[13px] text-ink-2">
        Already have an account?{" "}
        <Link href={next ? `/login?next=${encodeURIComponent(next)}` : "/login"} className="font-semibold text-coral">
          Login
        </Link>
      </p>
    </AuthCard>
  );
}
