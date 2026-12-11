"use client";

import { useMutation } from "@tanstack/react-query";
import { Sparkles } from "lucide-react";
import { useState } from "react";
import toast from "react-hot-toast";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Label, Select, Textarea } from "@/components/ui/input";
import { getErrorMessage, mutateData } from "@/services/api";
import type { AiLanguage, AiMenuDescriptionResult, MenuItem } from "@/types/api";

type Style = "short" | "detailed";

/**
 * Lets a restaurant owner generate, edit and explicitly save a description for
 * one of their own menu items. The backend re-checks ownership and only uses
 * owner-provided facts.
 */
export function MenuDescriptionButton({ item, onSaved }: { item: MenuItem; onSaved?: () => void }) {
  const [open, setOpen] = useState(false);
  const [language, setLanguage] = useState<AiLanguage>("en");
  const [details, setDetails] = useState("");
  const [result, setResult] = useState<AiMenuDescriptionResult | null>(null);
  const [drafts, setDrafts] = useState<Record<Style, string>>({ short: "", detailed: "" });
  const [confirmText, setConfirmText] = useState<string | null>(null);

  const generate = useMutation({
    mutationFn: () =>
      mutateData<AiMenuDescriptionResult>("post", "/ai/menu-description", {
        menuItemId: item._id,
        language,
        details: details.trim() || undefined,
      }),
    onSuccess: (res) => {
      setResult(res.data);
      setDrafts({
        short: res.data.variants.find((v) => v.style === "short")?.text || "",
        detailed: res.data.variants.find((v) => v.style === "detailed")?.text || "",
      });
    },
    onError: (error) => toast.error(getErrorMessage(error)),
  });

  const save = useMutation({
    mutationFn: (description: string) =>
      mutateData<MenuItem>("post", "/ai/menu-description/apply", {
        menuItemId: item._id,
        description,
      }),
    onSuccess: () => {
      toast.success("Description saved to your live menu");
      setConfirmText(null);
      setOpen(false);
      setResult(null);
      onSaved?.();
    },
    onError: (error) => toast.error(getErrorMessage(error)),
  });

  function close() {
    setOpen(false);
    setConfirmText(null);
  }

  return (
    <>
      <Button
        type="button"
        size="sm"
        variant="ghost"
        onClick={() => setOpen(true)}
        className="text-plum"
      >
        <Sparkles className="h-4 w-4" /> AI description
      </Button>

      <Dialog open={open} onClose={close} title={`Description for ${item.name}`} className="max-h-[88vh] max-w-2xl overflow-y-auto">
        <div className="grid gap-3">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label htmlFor={`desc-language-${item._id}`}>Language</Label>
              <Select
                id={`desc-language-${item._id}`}
                value={language}
                onChange={(e) => setLanguage(e.target.value as AiLanguage)}
              >
                <option value="en">English</option>
                <option value="ur">اردو</option>
                <option value="roman-ur">Roman Urdu</option>
              </Select>
            </div>
            <div className="flex items-end">
              <Button
                type="button"
                variant="coral"
                className="w-full"
                onClick={() => generate.mutate()}
                disabled={generate.isPending}
              >
                {generate.isPending ? "Generating…" : result ? "Regenerate" : "Generate descriptions"}
              </Button>
            </div>
          </div>

          <div>
            <Label htmlFor={`desc-details-${item._id}`}>Facts you want included (optional)</Label>
            <Textarea
              id={`desc-details-${item._id}`}
              value={details}
              onChange={(e) => setDetails(e.target.value)}
              maxLength={500}
              placeholder="Example: Cooked in our signature tomato masala. Spice level can be adjusted on request."
              className="min-h-20"
            />
            <p className="mt-1 text-[11px] text-ink-3">
              Only use facts you can confirm. The generator will not add ingredients, allergens,
              nutrition or health claims.
            </p>
          </div>

          {generate.isError && (
            <p className="rounded-[10px] bg-[#FDECEC] p-2 text-[12px] text-danger">
              {getErrorMessage(generate.error)}
            </p>
          )}

          {result && (
            <>
              <div className="flex flex-wrap items-center gap-2">
                <Badge tone={result.usedProvider ? "mint" : "default"}>
                  {result.usedProvider ? "AI generated" : "Built from your item details"}
                </Badge>
                <span className="text-[11px] text-ink-3">{result.disclaimer}</span>
              </div>

              {(["short", "detailed"] as Style[]).map((style) => (
                <div key={style} className="rounded-[14px] border border-line bg-cream p-3">
                  <div className="mb-1 flex items-center justify-between">
                    <Label className="mb-0 capitalize">{style} description</Label>
                    <span className="text-[10px] tabular text-ink-3">{drafts[style].length} chars</span>
                  </div>
                  <Textarea
                    value={drafts[style]}
                    onChange={(e) => setDrafts({ ...drafts, [style]: e.target.value })}
                    maxLength={1000}
                    className="min-h-24 bg-surface"
                    aria-label={`${style} description`}
                  />
                  <div className="mt-2 flex justify-end">
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      disabled={drafts[style].trim().length < 5}
                      onClick={() => setConfirmText(drafts[style].trim())}
                    >
                      Save this version
                    </Button>
                  </div>
                </div>
              ))}
            </>
          )}
        </div>
      </Dialog>

      <Dialog open={Boolean(confirmText)} onClose={() => setConfirmText(null)} title="Save to live menu?">
        <p className="text-sm text-ink-2">
          This description will replace the current description customers see for <strong>{item.name}</strong>.
          Please review it before saving.
        </p>
        <div className="mt-4 flex justify-end gap-2">
          <Button variant="outline" onClick={() => setConfirmText(null)}>
            Keep editing
          </Button>
          <Button
            variant="coral"
            disabled={!confirmText || save.isPending}
            onClick={() => confirmText && save.mutate(confirmText)}
          >
            {save.isPending ? "Saving…" : "Confirm and save"}
          </Button>
        </div>
      </Dialog>
    </>
  );
}
