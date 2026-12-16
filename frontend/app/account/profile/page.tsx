"use client";

import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import toast from "react-hot-toast";
import { Button } from "@/components/ui/button";
import { Card, CardBody } from "@/components/ui/card";
import { Field, Input } from "@/components/ui/input";
import { api, getErrorMessage } from "@/services/api";
import { useAuthStore } from "@/store/auth-store";
import type { User } from "@/types/api";

const schema = z.object({
  fullName: z.string().min(2, "Enter your full name."),
  phone: z.string().min(8, "Enter a valid phone number."),
});

export default function ProfilePage() {
  const user = useAuthStore((s) => s.user);
  const setUser = useAuthStore((s) => s.setUser);
  const form = useForm<z.infer<typeof schema>>({
    resolver: zodResolver(schema),
    values: { fullName: user?.fullName || "", phone: user?.phone || "" },
  });

  return (
    <div className="max-w-2xl">
      <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-coral">Account</p>
      <h1 className="font-display text-[28px] font-semibold">My profile</h1>
      <p className="mt-1 text-sm text-ink-2">Update your name and phone number. Your email and role are managed by the system.</p>

      <Card className="mt-6">
        <CardBody>
          <form
            className="grid gap-4"
            onSubmit={form.handleSubmit(async (v) => {
              try {
                const { data } = await api.patch<{ data: User }>("/users/me/profile", v);
                setUser(data.data);
                toast.success("Profile updated.");
              } catch (e) {
                toast.error(getErrorMessage(e));
              }
            })}
          >
            <Field label="Full name" htmlFor="fullName" required error={form.formState.errors.fullName?.message}>
              <Input id="fullName" autoComplete="name" error={!!form.formState.errors.fullName} {...form.register("fullName")} />
            </Field>
            <Field label="Phone number" htmlFor="phone" required error={form.formState.errors.phone?.message}>
              <Input id="phone" type="tel" autoComplete="tel" error={!!form.formState.errors.phone} {...form.register("phone")} />
            </Field>
            <Field label="Email" htmlFor="email" hint="Email changes are not available in this version.">
              <Input id="email" value={user?.email || ""} disabled readOnly />
            </Field>
            <div className="flex items-center gap-3 pt-2">
              <Button type="submit" variant="coral" loading={form.formState.isSubmitting}>Save changes</Button>
              {form.formState.isDirty && <span className="text-[12px] text-ink-3">You have unsaved changes.</span>}
            </div>
          </form>
        </CardBody>
      </Card>
    </div>
  );
}
