"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import toast from "react-hot-toast";
import { Bike, Store, UserRound } from "lucide-react";
import { AuthCard } from "@/components/layout/auth-card";
import { Button } from "@/components/ui/button";
import { Field, Input, PasswordInput, Select } from "@/components/ui/input";
import { DASHBOARD_HOME } from "@/constants/brand";
import { safeNext } from "@/lib/utils";
import { api, getErrorMessage } from "@/services/api";
import { useAuthStore } from "@/store/auth-store";
import type { ApiSuccess, AuthPayload } from "@/types/api";
import { cn } from "@/lib/utils";

const schema = z
  .object({
    fullName: z.string().min(2, "Enter your full name."),
    email: z.string().email("Enter a valid email address."),
    phone: z.string().min(8, "Enter a valid phone number."),
    password: z.string().min(8, "Password must be at least 8 characters."),
    confirmPassword: z.string().min(8, "Confirm your password."),
    role: z.enum(["CUSTOMER", "RESTAURANT", "RIDER"]),
    vehicleType: z.string().optional(),
    vehicleNumber: z.string().optional(),
  })
  .refine((v) => v.password === v.confirmPassword, {
    path: ["confirmPassword"],
    message: "Passwords do not match.",
  });

type FormValues = z.infer<typeof schema>;

const ROLE_OPTIONS = [
  { value: "CUSTOMER" as const, label: "Customer", icon: UserRound, desc: "Order food" },
  { value: "RESTAURANT" as const, label: "Restaurant", icon: Store, desc: "Sell food" },
  { value: "RIDER" as const, label: "Rider", icon: Bike, desc: "Deliver orders" },
];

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
  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { role: "CUSTOMER", vehicleType: "Bike", vehicleNumber: "" },
  });
  const next = safeNext(searchParams.get("next"), "");
  const role = form.watch("role");

  useEffect(() => {
    const requested = searchParams.get("role");
    if (requested === "CUSTOMER" || requested === "RESTAURANT" || requested === "RIDER") {
      form.setValue("role", requested);
    }
  }, [form, searchParams]);

  return (
    <AuthCard
      title="Create your account"
      subtitle="Choose your account type. We’ll only ask for the details needed to get started."
    >
      <form
        className="grid gap-4"
        onSubmit={form.handleSubmit(async (values) => {
          try {
            const payload = {
              fullName: values.fullName,
              email: values.email,
              phone: values.phone,
              password: values.password,
              role: values.role,
              ...(values.role === "RIDER"
                ? {
                    vehicleType: values.vehicleType?.trim() || "Bike",
                    vehicleNumber: values.vehicleNumber?.trim() || undefined,
                  }
                : {}),
            };
            const { data } = await api.post<ApiSuccess<AuthPayload>>("/auth/register", payload);
            setSession(data.data.user, data.data.accessToken);
            toast.success("Account created.");
            router.push(next || DASHBOARD_HOME[data.data.user.role]);
          } catch (err) {
            toast.error(getErrorMessage(err));
          }
        })}
      >
        <div>
          <p className="mb-2 text-[13px] font-medium text-ink">Register as</p>
          <div className="grid grid-cols-3 gap-2" role="tablist" aria-label="Account type">
            {ROLE_OPTIONS.map((opt) => {
              const Icon = opt.icon;
              const active = role === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => form.setValue("role", opt.value, { shouldDirty: true, shouldValidate: true })}
                  className={cn(
                    "rounded-[14px] border px-2 py-3 text-center transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/30",
                    active ? "border-brand bg-lilac-soft/50 text-plum ring-1 ring-brand/20" : "border-line bg-surface text-ink-2 hover:bg-canvas",
                  )}
                >
                  <Icon className={cn("mx-auto h-4 w-4", active ? "text-plum" : "text-ink-3")} />
                  <span className="mt-1.5 block text-[13px] font-semibold">{opt.label}</span>
                  <span className="block text-[10px] text-ink-3">{opt.desc}</span>
                </button>
              );
            })}
          </div>
          <input type="hidden" {...form.register("role")} />
        </div>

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
        <Field label="Confirm password" htmlFor="confirmPassword" required error={form.formState.errors.confirmPassword?.message}>
          <PasswordInput id="confirmPassword" autoComplete="new-password" placeholder="Re-enter password" error={!!form.formState.errors.confirmPassword} {...form.register("confirmPassword")} />
        </Field>

        {role === "RIDER" && (
          <div className="grid gap-4 rounded-[16px] border border-line bg-canvas/50 p-4">
            <div>
              <p className="text-sm font-semibold text-ink">Rider details</p>
              <p className="mt-0.5 text-[12px] text-ink-2">Basic info for deliveries. You can update this later.</p>
            </div>
            <Field label="Vehicle type" htmlFor="vehicleType">
              <Select id="vehicleType" {...form.register("vehicleType")}>
                <option value="Bike">Bike</option>
                <option value="Bicycle">Bicycle</option>
                <option value="Car">Car</option>
                <option value="Other">Other</option>
              </Select>
            </Field>
            <Field label="Vehicle number (optional)" htmlFor="vehicleNumber" hint="Optional for now.">
              <Input id="vehicleNumber" placeholder="e.g. BNG-1234" {...form.register("vehicleNumber")} />
            </Field>
          </div>
        )}

        {role === "RESTAURANT" && (
          <div className="rounded-[14px] border border-line bg-lilac-soft/30 px-3 py-3 text-[12px] leading-relaxed text-ink-2">
            <p className="font-medium text-ink">Restaurant owner account</p>
            <p className="mt-1">This creates your owner login. After signup, complete your restaurant profile (name, address, cuisine, hours, images) from the restaurant dashboard.</p>
          </div>
        )}

        {role === "CUSTOMER" && (
          <p className="rounded-[12px] bg-canvas px-3 py-2.5 text-[12px] leading-relaxed text-ink-2">
            Customer accounts can browse restaurants, place orders, track deliveries, and leave reviews.
          </p>
        )}

        <p className="text-[12px] leading-relaxed text-ink-3">
          By creating an account, you agree to our{" "}
          <Link href="/terms" className="font-medium text-brand underline-offset-2 hover:underline">Terms</Link> and{" "}
          <Link href="/privacy" className="font-medium text-brand underline-offset-2 hover:underline">Privacy Policy</Link>.
        </p>
        <Button type="submit" variant="coral" className="w-full" loading={form.formState.isSubmitting}>
          {role === "RIDER" ? "Create rider account" : role === "RESTAURANT" ? "Create restaurant account" : "Create account"}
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
