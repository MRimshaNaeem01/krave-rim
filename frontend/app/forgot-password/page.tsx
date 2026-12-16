"use client";

import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import toast from "react-hot-toast";
import Link from "next/link";
import { AuthCard } from "@/components/layout/auth-card";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/input";
import { api, getErrorMessage } from "@/services/api";

const schema = z.object({ email: z.string().email("Enter a valid email address.") });

export default function ForgotPasswordPage() {
  const form = useForm<z.infer<typeof schema>>({ resolver: zodResolver(schema) });
  return (
    <AuthCard title="Reset your password" subtitle="Enter your email and we’ll record a reset request. (Email delivery is not configured in this MVP.)">
      <form
        className="grid gap-4"
        onSubmit={form.handleSubmit(async (v) => {
          try {
            await api.post("/auth/forgot-password", v);
            toast.success("If an account exists for that email, a reset request was recorded.");
          } catch (e) {
            toast.error(getErrorMessage(e));
          }
        })}
      >
        <Field label="Email" htmlFor="email" required error={form.formState.errors.email?.message}>
          <Input id="email" type="email" autoComplete="email" placeholder="you@example.com" error={!!form.formState.errors.email} {...form.register("email")} />
        </Field>
        <Button type="submit" variant="coral" className="w-full" loading={form.formState.isSubmitting}>
          Send reset request
        </Button>
      </form>
      <p className="mt-5 text-center text-[13px]">
        <Link href="/login" className="font-semibold text-brand hover:text-plum">
          Back to log in
        </Link>
      </p>
    </AuthCard>
  );
}
