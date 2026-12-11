"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { MessageCircle, Send, X } from "lucide-react";
import { FormEvent, useEffect, useRef, useState } from "react";
import toast from "react-hot-toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { api, getData, getErrorMessage } from "@/services/api";
import { useAuthStore } from "@/store/auth-store";
import type { ChatMessage } from "@/types/api";

export function OrderChatButton({
  orderId,
  title,
  label = "Chat",
  className,
}: {
  orderId: string;
  title: string;
  label?: string;
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button variant="outline" size="sm" className={className} onClick={() => setOpen(true)}>
        <MessageCircle className="h-4 w-4" /> {label}
      </Button>
      {open && <OrderChatPanel orderId={orderId} title={title} onClose={() => setOpen(false)} />}
    </>
  );
}

function OrderChatPanel({
  orderId,
  title,
  onClose,
}: {
  orderId: string;
  title: string;
  onClose: () => void;
}) {
  const qc = useQueryClient();
  const user = useAuthStore((s) => s.user);
  const myId = user?._id || user?.id || "";
  const [text, setText] = useState("");
  const endRef = useRef<HTMLDivElement>(null);

  const q = useQuery({
    queryKey: ["chat", orderId],
    queryFn: () => getData<ChatMessage[]>(`/orders/${orderId}/chat/messages`),
    refetchOnMount: "always",
  });
  const messages = q.data?.data || [];

  const send = useMutation({
    mutationFn: (body: string) => api.post(`/orders/${orderId}/chat/messages`, { body }),
    onSuccess: (res) => {
      const message = res.data.data as ChatMessage;
      qc.setQueryData<ChatMessage[]>(["chat", orderId], (old = []) =>
        old.some((m) => m._id === message._id) ? old : [...old, message],
      );
      setText("");
    },
    onError: (e) => toast.error(getErrorMessage(e)),
  });

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages.length]);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose]);

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    const body = text.trim();
    if (body && !send.isPending) send.mutate(body);
  }

  return (
    <div
      className="fixed inset-0 z-[70] flex items-end justify-center bg-ink/40 sm:items-center sm:p-4"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={`Chat with ${title}`}
        className="flex h-[85dvh] w-full flex-col overflow-hidden rounded-t-[20px] bg-surface shadow-2xl sm:h-[34rem] sm:max-w-md sm:rounded-[20px]"
      >
        <header className="flex items-center justify-between border-b border-line px-4 py-3">
          <div>
            <p className="font-display text-sm font-semibold">{title}</p>
            <p className="text-[11px] text-ink-3">Order chat · replies in real time</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close chat"
            className="rounded-full p-2 hover:bg-cream"
          >
            <X className="h-4 w-4" />
          </button>
        </header>

        <div className="flex-1 overflow-y-auto px-4 py-4">
          {q.isLoading && <p className="text-center text-xs text-ink-3">Loading messages…</p>}
          {!q.isLoading && !messages.length && (
            <p className="mt-8 text-center text-xs text-ink-3">Say hello to start the conversation.</p>
          )}
          <div className="grid gap-3">
            {messages.map((m) => {
              const mine = String(m.senderId) === myId;
              return (
                <div key={m._id} className={cn("flex", mine ? "justify-end" : "justify-start")}>
                  <div
                    className={cn(
                      "max-w-[80%] rounded-2xl px-3.5 py-2 text-sm",
                      mine ? "bg-plum text-white" : "bg-cream text-ink",
                    )}
                  >
                    {!mine && (
                      <p className="mb-0.5 text-[10px] font-semibold uppercase tracking-wide text-ink-3">
                        {m.senderName}
                      </p>
                    )}
                    <p className="whitespace-pre-wrap break-words">{m.body}</p>
                    <p className={cn("mt-1 text-[10px]", mine ? "text-white/60" : "text-ink-3")}>
                      {new Date(m.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
          <div ref={endRef} />
        </div>

        <form onSubmit={onSubmit} className="flex items-center gap-2 border-t border-line p-3">
          <Input
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Type a message…"
            maxLength={1000}
            className="flex-1"
            autoFocus
          />
          <Button type="submit" size="icon" disabled={!text.trim() || send.isPending} aria-label="Send message">
            <Send className="h-4 w-4" />
          </Button>
        </form>
      </div>
    </div>
  );
}
