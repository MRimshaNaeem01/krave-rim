"use client";

import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Bot, Send, Sparkles, Trash2, Utensils, Wallet } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import toast from "react-hot-toast";
import { AiFoodCard } from "@/components/ai/ai-food-card";
import { MealPlanCard } from "@/components/ai/meal-plan-card";
import { MiniFoodRow } from "@/components/ai/mini-food-row";
import { SmartReorderButton } from "@/components/ai/smart-reorder-button";
import { CustomerShell } from "@/components/layout/customer-shell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardBody } from "@/components/ui/card";
import { Input, Label, Select, Textarea } from "@/components/ui/input";
import { EmptyState, ErrorState, Skeleton } from "@/components/ui/skeleton";
import { formatPkr } from "@/lib/utils";
import { getData, getErrorMessage, mutateData } from "@/services/api";
import { useAuthStore } from "@/store/auth-store";
import type {
  AiChatHistoryMessage,
  AiChatResult,
  AiFoodItem,
  AiLanguage,
  AiMealPlannerResult,
  AiMealType,
  AiRecommendationResult,
  AiReorderPreview,
} from "@/types/api";

type Tab = "chat" | "planner";

type LiveEntry = {
  id: string;
  role: "user" | "assistant";
  content: string;
  items?: AiFoodItem[];
  mealPlan?: AiMealPlannerResult;
  reorder?: AiReorderPreview;
  error?: boolean;
};

const DEFAULT_SUGGESTIONS: Record<AiLanguage, string[]> = {
  en: [
    "Find me a burger under Rs. 700",
    "Dinner for two under Rs. 1,500",
    "Suggest something spicy for dinner",
    "Show my previous orders for reorder",
  ],
  ur: [
    "مجھے 700 روپے سے کم میں برگر دکھاؤ",
    "دو افراد کے لیے 1500 روپے میں ڈنر تجویز کرو",
    "کوئی اچھا تیز مصالحہ والا چکن بتاؤ",
    "میرا پچھلا آرڈر دوبارہ دکھاؤ",
  ],
  "roman-ur": [
    "Mujhe 700 rupay se kam mein burger dikhao",
    "Do logon ke liye 1500 rupay ka dinner suggest karo",
    "Koi acha spicy chicken suggest karo",
    "Mera pichla order dobara dikhao",
  ],
};

const PLACEHOLDER: Record<"auto" | AiLanguage, string> = {
  auto: "Ask in English, Urdu or Roman Urdu…",
  en: "Try: spicy chicken under Rs. 800",
  ur: "لکھیں: 800 روپے میں تیز چکن",
  "roman-ur": "Likhein: 800 rupay mein spicy chicken",
};

let entrySeq = 0;
function nextId(prefix: string) {
  entrySeq += 1;
  return `${prefix}-${Date.now()}-${entrySeq}`;
}

export default function KraveMatePage() {
  const { user, accessToken, hydrated } = useAuthStore();
  const isCustomer = Boolean(user && accessToken && user.role === "CUSTOMER");
  const [tab, setTab] = useState<Tab>("chat");
  const [language, setLanguage] = useState<"auto" | AiLanguage>("auto");
  const [input, setInput] = useState("");
  const [live, setLive] = useState<LiveEntry[]>([]);
  const [suggestions, setSuggestions] = useState<string[]>(DEFAULT_SUGGESTIONS.en);
  const messagesEnd = useRef<HTMLDivElement>(null);
  const qc = useQueryClient();

  const history = useQuery({
    queryKey: ["ai-chat-history"],
    queryFn: () => getData<AiChatHistoryMessage[]>("/ai/chat/history"),
    enabled: isCustomer,
  });

  const recommendations = useQuery({
    queryKey: ["ai-recommendations", 6],
    queryFn: () => getData<AiRecommendationResult>("/ai/recommendations", { limit: 6 }),
  });

  const chat = useMutation({
    mutationFn: (payload: { message: string; language: "auto" | AiLanguage }) =>
      mutateData<AiChatResult>("post", "/ai/chat", payload),
    onSuccess: (res) => {
      const result = res.data;
      setLive((prev) => [
        ...prev,
        {
          id: nextId("assistant"),
          role: "assistant",
          content: result.reply,
          items: result.items,
          mealPlan: result.mealPlan,
          reorder: result.reorder,
        },
      ]);
      if (result.suggestions?.length) setSuggestions(result.suggestions);
    },
    onError: (error) => {
      setLive((prev) => [
        ...prev,
        {
          id: nextId("assistant"),
          role: "assistant",
          content: getErrorMessage(error),
          error: true,
        },
      ]);
    },
  });

  const clear = useMutation({
    mutationFn: () => mutateData<{ deleted: number }>("delete", "/ai/chat/history"),
    onSuccess: (res) => {
      setLive([]);
      qc.setQueryData(["ai-chat-history"], []);
      toast.success(res.data.deleted ? "Chat cleared" : "Chat is already empty");
    },
    onError: (error) => toast.error(getErrorMessage(error)),
  });

  useEffect(() => {
    messagesEnd.current?.scrollIntoView({ block: "end", behavior: "smooth" });
  }, [history.data, live, chat.isPending]);

  function send(text: string) {
    const message = text.trim();
    if (!message || chat.isPending) return;
    setLive((prev) => [...prev, { id: nextId("user"), role: "user", content: message }]);
    setInput("");
    chat.mutate({ message, language });
  }

  if (!hydrated) {
    return (
      <CustomerShell>
        <div className="container-kr py-10">
          <Skeleton className="h-72" />
        </div>
      </CustomerShell>
    );
  }

  return (
    <CustomerShell>
      <main className="container-kr py-6 pb-28 lg:pb-10">
        <section className="hero-mesh relative overflow-hidden rounded-[26px] p-6 text-white sm:p-8">
          <div className="flex flex-wrap items-center gap-3">
            <span className="grid h-11 w-11 place-items-center rounded-2xl bg-coral/20 text-coral">
              <Sparkles className="h-6 w-6" />
            </span>
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-coral">KraveMate</p>
              <h1 className="font-display text-[30px] font-semibold leading-tight sm:text-[36px]">
                Your rim-side food guide.
              </h1>
            </div>
          </div>
          <p className="mt-3 max-w-2xl text-sm text-white/75">
            Ask in English, Urdu or Roman Urdu. KraveMate searches live menus, builds budget meals and
            finds your old favourites. Prices and availability always come from KraveRim.
          </p>
          <div className="mt-4 flex flex-wrap gap-2 text-[11px] font-medium">
            <span className="rounded-full bg-white/10 px-3 py-1">Live menu prices</span>
            <span className="rounded-full bg-white/10 px-3 py-1">One kitchen per cart</span>
            <span className="rounded-full bg-white/10 px-3 py-1">You always checkout</span>
          </div>
        </section>

        {!isCustomer ? (
          <Card className="mt-5">
            <CardBody className="py-10 text-center">
              <span className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-lilac-soft text-plum">
                <Bot className="h-6 w-6" />
              </span>
              <h2 className="mt-3 font-display text-xl font-semibold">
                {user ? "KraveMate is for customer accounts" : "Sign in to chat with KraveMate"}
              </h2>
              <p className="mx-auto mt-2 max-w-md text-sm text-ink-2">
                {user
                  ? "Switch to a customer account to use chat, budget meals and smart reorder."
                  : "Your chat history, budget meals and smart reorder are saved to your KraveRim customer account."}
              </p>
              <div className="mt-5 flex justify-center gap-2">
                {user ? (
                  <Link href="/">
                    <Button variant="outline">Back to home</Button>
                  </Link>
                ) : (
                  <Link href="/login?next=%2Fkravemate">
                    <Button variant="coral">Sign in</Button>
                  </Link>
                )}
              </div>
            </CardBody>
          </Card>
        ) : (
          <>
            <div className="mt-5 flex gap-2 rounded-full bg-surface p-1 ring-1 ring-line">
              <button
                type="button"
                onClick={() => setTab("chat")}
                className={`flex flex-1 items-center justify-center gap-2 rounded-full px-3 py-2 text-sm font-semibold transition ${
                  tab === "chat" ? "bg-plum text-white" : "text-ink-2 hover:bg-lilac-soft"
                }`}
              >
                <Utensils className="h-4 w-4" /> Chat
              </button>
              <button
                type="button"
                onClick={() => setTab("planner")}
                className={`flex flex-1 items-center justify-center gap-2 rounded-full px-3 py-2 text-sm font-semibold transition ${
                  tab === "planner" ? "bg-plum text-white" : "text-ink-2 hover:bg-lilac-soft"
                }`}
              >
                <Wallet className="h-4 w-4" /> Budget meal finder
              </button>
            </div>

            {tab === "chat" ? (
              <Card className="mt-4 overflow-hidden">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line p-3 sm:px-4">
                  <div className="flex items-center gap-2">
                    <span className="grid h-8 w-8 place-items-center rounded-full bg-coral/15 text-coral">
                      <Bot className="h-5 w-5" />
                    </span>
                    <div>
                      <p className="text-sm font-semibold">KraveMate</p>
                      <p className="text-[11px] text-ink-2">Live menu assistant</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Select
                      aria-label="Reply language"
                      className="h-9 w-[118px] text-[12px]"
                      value={language}
                      onChange={(e) => setLanguage(e.target.value as "auto" | AiLanguage)}
                    >
                      <option value="auto">Auto detect</option>
                      <option value="en">English</option>
                      <option value="ur">اردو</option>
                      <option value="roman-ur">Roman Urdu</option>
                    </Select>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => clear.mutate()}
                      disabled={clear.isPending}
                      aria-label="Clear chat"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>

                <div className="max-h-[56vh] min-h-[340px] space-y-4 overflow-y-auto p-3 sm:p-4">
                  {history.isLoading && (
                    <div className="space-y-2">
                      <Skeleton className="h-14 w-3/4" />
                      <Skeleton className="ml-auto h-10 w-1/2" />
                    </div>
                  )}
                  {history.isError && (
                    <ErrorState message="Could not load your chat history." onRetry={() => history.refetch()} />
                  )}

                  {history.data?.data.map((message) => (
                    <div
                      key={message._id}
                      className={`flex ${message.role === "user" ? "justify-end" : "justify-start"}`}
                    >
                      <div className={`max-w-[92%] ${message.role === "user" ? "items-end" : "items-start"}`}>
                        <div
                          className={`whitespace-pre-line rounded-[16px] px-3.5 py-2.5 text-sm ${
                            message.role === "user"
                              ? "bg-plum text-white"
                              : "border border-line bg-cream text-ink"
                          }`}
                        >
                          {message.content}
                        </div>
                        {message.role === "assistant" && message.items.length > 0 && (
                          <div className="mt-2 grid gap-2 sm:grid-cols-2">
                            {message.items.map((item) => (
                              <MiniFoodRow key={item.menuItemId} item={item} />
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  ))}

                  {live.map((entry) => (
                    <div
                      key={entry.id}
                      className={`flex ${entry.role === "user" ? "justify-end" : "justify-start"}`}
                    >
                      <div className={`w-full max-w-[92%] ${entry.role === "user" ? "sm:max-w-[75%]" : ""}`}>
                        <div
                          className={`whitespace-pre-line rounded-[16px] px-3.5 py-2.5 text-sm ${
                            entry.role === "user"
                              ? "ml-auto w-fit max-w-full bg-plum text-white"
                              : entry.error
                                ? "border border-danger/25 bg-[#FDECEC] text-danger"
                                : "border border-line bg-cream text-ink"
                          }`}
                        >
                          {entry.content}
                        </div>

                        {entry.role === "assistant" && entry.mealPlan && (
                          <div className="mt-2 grid gap-2">
                            {entry.mealPlan.plans.map((plan) => (
                              <MealPlanCard key={`${plan.restaurantId}-${plan.total}`} plan={plan} />
                            ))}
                            {entry.mealPlan.alternatives.map((plan) => (
                              <MealPlanCard
                                key={`alt-${plan.restaurantId}-${plan.total}`}
                                plan={plan}
                                alternative
                              />
                            ))}
                          </div>
                        )}

                        {entry.role === "assistant" && entry.reorder && (
                          <div className="mt-2 rounded-[14px] border border-line bg-surface p-3">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <div>
                                <p className="text-sm font-semibold">{entry.reorder.orderNumber}</p>
                                <p className="text-[12px] text-ink-2">{entry.reorder.restaurantName}</p>
                              </div>
                              <Badge tone={entry.reorder.canReorder ? "open" : "closed"}>
                                {entry.reorder.canReorder ? "Available" : "Unavailable"}
                              </Badge>
                            </div>
                            <p className="mt-1 text-[12px] text-ink-2">{entry.reorder.message}</p>
                            {entry.reorder.canReorder && (
                              <div className="mt-2">
                                <SmartReorderButton
                                  orderId={entry.reorder.orderId}
                                  label="Review and add to cart"
                                  variant="coral"
                                />
                              </div>
                            )}
                          </div>
                        )}

                        {entry.role === "assistant" &&
                          !entry.mealPlan &&
                          !entry.reorder &&
                          !!entry.items?.length && (
                            <div className="mt-2 grid gap-3 sm:grid-cols-2">
                              {entry.items.map((item) => (
                                <AiFoodCard key={item.menuItemId} item={item} />
                              ))}
                            </div>
                          )}
                      </div>
                    </div>
                  ))}

                  {!history.isLoading && !live.length && !history.data?.data.length && (
                    <div>
                      <div className="rounded-[18px] border border-dashed border-line bg-cream p-4">
                        <p className="font-display text-lg font-semibold">Assalam-o-alaikum! I am KraveMate.</p>
                        <p className="mt-1 text-sm text-ink-2">
                          Tell me your budget, craving, cuisine or meal type. I will only suggest dishes
                          that are live and available right now.
                        </p>
                      </div>

                      <h3 className="mt-5 text-[11px] font-bold uppercase tracking-[0.16em] text-coral">
                        Popular right now
                      </h3>
                      {recommendations.isLoading ? (
                        <div className="mt-2 grid gap-3 sm:grid-cols-2">
                          {Array.from({ length: 4 }).map((_, index) => (
                            <Skeleton key={index} className="h-64" />
                          ))}
                        </div>
                      ) : recommendations.isError ? (
                        <div className="mt-2">
                          <ErrorState
                            message="Could not load recommendations."
                            onRetry={() => recommendations.refetch()}
                          />
                        </div>
                      ) : (
                        <div className="mt-2 grid gap-3 sm:grid-cols-2">
                          {(recommendations.data?.data.items || []).slice(0, 4).map((item) => (
                            <AiFoodCard key={item.menuItemId} item={item} />
                          ))}
                        </div>
                      )}
                    </div>
                  )}

                  {chat.isPending && (
                    <div className="flex justify-start">
                      <div className="rounded-[16px] border border-line bg-cream px-3.5 py-2.5 text-sm text-ink-2">
                        <span className="inline-flex items-center gap-2">
                          <Bot className="h-4 w-4 animate-pulse text-coral" /> Searching live menus…
                        </span>
                      </div>
                    </div>
                  )}
                  <div ref={messagesEnd} />
                </div>

                <div className="border-t border-line p-3 sm:p-4">
                  <div className="no-scrollbar mb-2 flex gap-2 overflow-x-auto">
                    {suggestions.map((suggestion) => (
                      <button
                        key={suggestion}
                        type="button"
                        onClick={() => send(suggestion)}
                        disabled={chat.isPending}
                        className="shrink-0 rounded-full border border-line bg-surface px-3 py-1.5 text-[12px] text-ink-2 transition hover:border-brand/30 hover:bg-lilac-soft/60 disabled:opacity-50"
                      >
                        {suggestion}
                      </button>
                    ))}
                  </div>
                  <form
                    className="flex items-end gap-2"
                    onSubmit={(e) => {
                      e.preventDefault();
                      send(input);
                    }}
                  >
                    <Textarea
                      value={input}
                      onChange={(e) => setInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" && !e.shiftKey) {
                          e.preventDefault();
                          send(input);
                        }
                      }}
                      placeholder={PLACEHOLDER[language]}
                      maxLength={500}
                      className="min-h-11 max-h-32 flex-1 resize-none py-2.5"
                      aria-label="Message KraveMate"
                    />
                    <Button
                      type="submit"
                      size="icon"
                      variant="coral"
                      className="shrink-0"
                      disabled={chat.isPending || !input.trim()}
                      aria-label="Send message"
                    >
                      <Send className="h-5 w-5" />
                    </Button>
                  </form>
                  <p className="mt-2 text-[10px] text-ink-3">
                    KraveMate uses live menu data. Final prices, discounts and totals are confirmed at
                    checkout.
                  </p>
                </div>
              </Card>
            ) : (
              <PlannerPanel />
            )}
          </>
        )}
      </main>
    </CustomerShell>
  );
}

function PlannerPanel() {
  const [form, setForm] = useState({
    budget: 1500,
    people: 2,
    mealType: "dinner" as AiMealType,
    preference: "",
    cuisine: "",
    language: "en" as AiLanguage,
  });

  const planner = useMutation({
    mutationFn: () =>
      mutateData<AiMealPlannerResult>("post", "/ai/meal-planner", {
        budget: Number(form.budget),
        people: Number(form.people),
        mealType: form.mealType,
        language: form.language,
        ...(form.preference.trim() ? { preference: form.preference.trim() } : {}),
        ...(form.cuisine ? { cuisine: form.cuisine } : {}),
      }),
    onError: (error) => toast.error(getErrorMessage(error)),
  });

  const result = planner.data?.data;

  return (
    <div className="mt-4 grid gap-4 lg:grid-cols-[340px_minmax(0,1fr)]">
      <Card>
        <CardBody>
          <h2 className="font-display text-xl font-semibold">Budget meal finder</h2>
          <p className="mt-1 text-[13px] text-ink-2">
            Tell us your budget and group size. We build real combinations from available menus and
            estimate the total including delivery.
          </p>
          <form
            className="mt-4 grid gap-3"
            onSubmit={(e) => {
              e.preventDefault();
              planner.mutate();
            }}
          >
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label htmlFor="planner-budget">Budget (PKR)</Label>
                <Input
                  id="planner-budget"
                  type="number"
                  min={100}
                  max={100000}
                  value={form.budget}
                  onChange={(e) => setForm({ ...form, budget: Number(e.target.value) })}
                  required
                />
              </div>
              <div>
                <Label htmlFor="planner-people">People</Label>
                <Input
                  id="planner-people"
                  type="number"
                  min={1}
                  max={20}
                  value={form.people}
                  onChange={(e) => setForm({ ...form, people: Number(e.target.value) })}
                  required
                />
              </div>
            </div>
            <div>
              <Label htmlFor="planner-meal">Meal</Label>
              <Select
                id="planner-meal"
                value={form.mealType}
                onChange={(e) => setForm({ ...form, mealType: e.target.value as AiMealType })}
              >
                <option value="any">Any time</option>
                <option value="breakfast">Breakfast</option>
                <option value="lunch">Lunch</option>
                <option value="dinner">Dinner</option>
                <option value="snack">Snack</option>
              </Select>
            </div>
            <div>
              <Label htmlFor="planner-pref">Preference (optional)</Label>
              <Input
                id="planner-pref"
                value={form.preference}
                onChange={(e) => setForm({ ...form, preference: e.target.value })}
                placeholder="chicken, vegetarian, spicy…"
                maxLength={80}
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label htmlFor="planner-cuisine">Cuisine</Label>
                <Select
                  id="planner-cuisine"
                  value={form.cuisine}
                  onChange={(e) => setForm({ ...form, cuisine: e.target.value })}
                >
                  <option value="">Any</option>
                  <option value="Pakistani">Pakistani</option>
                  <option value="BBQ">BBQ</option>
                  <option value="Biryani">Biryani</option>
                  <option value="Fast Food">Fast Food</option>
                  <option value="Burgers">Burgers</option>
                  <option value="Desserts">Desserts</option>
                  <option value="Bakery">Bakery</option>
                </Select>
              </div>
              <div>
                <Label htmlFor="planner-language">Reply language</Label>
                <Select
                  id="planner-language"
                  value={form.language}
                  onChange={(e) => setForm({ ...form, language: e.target.value as AiLanguage })}
                >
                  <option value="en">English</option>
                  <option value="ur">اردو</option>
                  <option value="roman-ur">Roman Urdu</option>
                </Select>
              </div>
            </div>
            <Button type="submit" variant="coral" disabled={planner.isPending}>
              {planner.isPending ? "Building meals…" : "Find meals"}
            </Button>
          </form>
          <p className="mt-3 text-[11px] text-ink-3">
            Estimates use live menu prices and your default address delivery zone. KraveRim confirms the
            final total at checkout.
          </p>
        </CardBody>
      </Card>

      <div>
        {planner.isError && (
          <ErrorState message={getErrorMessage(planner.error)} onRetry={() => planner.mutate()} />
        )}
        {!planner.isError && !result && (
          <EmptyState
            title="A meal that fits your budget"
            description="Enter a budget and group size to see live combinations, estimated totals and how much budget is left."
          />
        )}
        {result && (
          <div className="grid gap-3">
            <p className="text-sm text-ink-2">{result.message}</p>
            {result.plans.map((plan) => (
              <MealPlanCard key={`${plan.restaurantId}-${plan.total}`} plan={plan} />
            ))}
            {result.alternatives.length > 0 && (
              <>
                <h3 className="mt-2 text-[11px] font-bold uppercase tracking-[0.16em] text-coral">
                  Alternatives close to your budget
                </h3>
                {result.alternatives.map((plan) => (
                  <MealPlanCard key={`alt-${plan.restaurantId}-${plan.total}`} plan={plan} alternative />
                ))}
              </>
            )}
            {!result.plans.length && !result.alternatives.length && (
              <EmptyState
                title="No meal fit this budget"
                description={`We could not build a meal for ${result.requirements.people} people within ${formatPkr(
                  result.requirements.budget,
                )}. Try a higher budget or fewer people.`}
              />
            )}
          </div>
        )}
      </div>
    </div>
  );
}
