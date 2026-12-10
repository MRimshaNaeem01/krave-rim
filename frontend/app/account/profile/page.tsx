"use client";

import { useForm } from "react-hook-form";
import toast from "react-hot-toast";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";
import { api, getErrorMessage } from "@/services/api";
import { useAuthStore } from "@/store/auth-store";
import type { User } from "@/types/api";

export default function ProfilePage() {
  const user = useAuthStore((s) => s.user);
  const setUser = useAuthStore((s) => s.setUser);
  const form = useForm({ defaultValues: { fullName: user?.fullName || "", phone: user?.phone || "" } });
  return (
    <form
      className="max-w-md grid gap-4"
      onSubmit={form.handleSubmit(async (v) => {
        try {
          const { data } = await api.patch<{ data: User }>("/users/me/profile", v);
          setUser(data.data);
          toast.success("Profile updated");
        } catch (e) {
          toast.error(getErrorMessage(e));
        }
      })}
    >
      <h1 className="font-display text-[26px] font-semibold">My profile</h1>
      <div>
        <Label>Full name</Label>
        <Input {...form.register("fullName")} />
      </div>
      <div>
        <Label>Phone</Label>
        <Input {...form.register("phone")} />
      </div>
      <p className="text-sm text-ink-2">Email and role cannot be changed here.</p>
      <Button type="submit">Save</Button>
    </form>
  );
}
