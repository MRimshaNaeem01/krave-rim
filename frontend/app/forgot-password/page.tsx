"use client";

import { useForm } from "react-hook-form";
import toast from "react-hot-toast";
import Link from "next/link";
import { AuthCard } from "@/components/layout/auth-card";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";
import { api, getErrorMessage } from "@/services/api";

export default function ForgotPasswordPage() {
  const form = useForm<{ email: string }>();
  return (
    <AuthCard title="Forgot password" subtitle="MVP stub — the API records the request. Email delivery is a later step.">
      <form
        className="grid gap-3"
        onSubmit={form.handleSubmit(async (v) => {
          try {
            await api.post("/auth/forgot-password", v);
            toast.success("If the account exists, a reset path will be issued.");
          } catch (e) {
            toast.error(getErrorMessage(e));
          }
        })}
      >
        <div>
          <Label>Email</Label>
          <Input type="email" {...form.register("email", { required: true })} />
        </div>
        <Button type="submit" variant="coral" className="w-full">
          Request reset
        </Button>
      </form>
      <p className="mt-4 text-[13px]">
        <Link href="/login" className="font-semibold text-coral">
          Back to login
        </Link>
      </p>
    </AuthCard>
  );
}
