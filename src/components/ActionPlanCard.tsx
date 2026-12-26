"use client";

import { useEffect, useState } from "react";
import { Check, ExternalLink, ShieldCheck, ShoppingBag } from "lucide-react";
import { ActionItem } from "@/types/makeover";

interface ActionPlanCardProps {
  items: ActionItem[];
  roomKey: string;
}

const CATEGORY_META = {
  keep: { label: "Keep", style: "text-[#3E4642] border-[#3E4642]/30 bg-[#3E4642]/5" },
  move: { label: "Rearrange · Free", style: "text-[#593C2C] border-[#593C2C]/30 bg-[#593C2C]/5" },
  buy: { label: "Source / Buy", style: "text-[#2E2925] border-[#B89364]/60 bg-[#B89364]/15" },
};

export function ActionPlanCard({ items, roomKey }: ActionPlanCardProps) {
  const [filter, setFilter] = useState<"all" | "keep" | "move" | "buy">("all");
  const [checkedIds, setCheckedIds] = useState<Record<string, boolean>>({});

  useEffect(() => {
    try {
      const saved = localStorage.getItem(`atelier-checklist-${roomKey}`);
      if (saved) setCheckedIds(JSON.parse(saved));
      else setCheckedIds({});
    } catch {
      setCheckedIds({});
    }
  }, [roomKey]);

  const toggleItem = (id: string) => {
    setCheckedIds((prev) => {
      const next = { ...prev, [id]: !prev[id] };
      try {
        localStorage.setItem(`atelier-checklist-${roomKey}`, JSON.stringify(next));
      } catch {
        // ignore storage quota
      }
      return next;
    });
  };

  const visibleItems =
    filter === "all" ? items : items.filter((item) => item.category === filter);

  const completedCount = items.filter((item) => checkedIds[item.id]).length;

  return (
    <div className="border border-[#2E2925]/12 bg-[#FCF9F6] p-6 sm:p-7 space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#2E2925]/10 pb-4">
        <div>
          <p className="text-[10px] font-medium tracking-[0.22em] text-[#6C635A] uppercase">
            Curated Specification · {completedCount} of {items.length} Done
          </p>
          <h3 className="font-editorial mt-1 text-2xl sm:text-3xl text-[#2E2925]">
            Keep, Move &amp; <span className="italic">Source</span>
          </h3>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {(["all", "keep", "move", "buy"] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setFilter(tab)}
              className={`border px-3.5 py-1.5 text-[10px] font-medium tracking-[0.18em] uppercase transition-colors ${
                filter === tab
                  ? "border-[#3E4642] bg-[#3E4642] text-[#F5F0EA]"
                  : "border-[#2E2925]/15 bg-transparent text-[#6C635A] hover:border-[#3E4642] hover:text-[#2E2925]"
              }`}
            >
              {tab}
            </button>
          ))}
        </div>
      </div>

      <div className="divide-y divide-[#2E2925]/10">
        {visibleItems.map((item) => {
          const done = Boolean(checkedIds[item.id]);
          const meta = CATEGORY_META[item.category];
          const pinterestUrl = `https://www.pinterest.com/search/pins/?q=${encodeURIComponent(
            item.pinterestQuery
          )}`;
          const shopUrl = `https://www.google.com/search?tbm=shop&q=${encodeURIComponent(
            item.title
          )}`;

          return (
            <div
              key={item.id}
              className={`flex flex-col justify-between gap-4 py-4 transition-opacity sm:flex-row sm:items-center ${
                done ? "opacity-55" : ""
              }`}
            >
              <div className="flex items-start gap-3.5">
                <button
                  type="button"
                  onClick={() => toggleItem(item.id)}
                  className={`mt-1 flex h-5 w-5 shrink-0 items-center justify-center border transition-colors ${
                    done
                      ? "border-[#3E4642] bg-[#3E4642] text-[#F5F0EA]"
                      : "border-[#2E2925]/30 bg-transparent hover:border-[#3E4642]"
                  }`}
                  aria-label={`Mark ${item.title} done`}
                >
                  {done && <Check className="h-3 w-3" />}
                </button>

                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`border px-2 py-0.5 text-[9px] font-medium tracking-[0.16em] uppercase ${meta.style}`}
                    >
                      {meta.label}
                    </span>
                    <span
                      className={`font-editorial text-lg text-[#2E2925] ${
                        done ? "line-through" : ""
                      }`}
                    >
                      {item.title}
                    </span>
                    {item.renterSafe && (
                      <span className="inline-flex items-center gap-1 text-[10px] tracking-[0.1em] text-[#3E4642] uppercase">
                        <ShieldCheck className="h-3 w-3" />
                        No-Drill
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-[#6C635A]">{item.reason}</p>
                </div>
              </div>

              <div className="flex shrink-0 flex-wrap items-center gap-2 pl-8 sm:pl-0">
                <span className="border border-[#2E2925]/15 bg-[#F4EFEA] px-3 py-1.5 text-[11px] font-medium text-[#593C2C]">
                  {item.estimatedCost}
                </span>
                <a
                  href={pinterestUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 border border-[#593C2C]/30 px-3 py-1.5 text-[10px] font-medium tracking-[0.14em] text-[#593C2C] uppercase hover:bg-[#593C2C] hover:text-[#F5F0EA] transition-colors"
                >
                  Pinterest
                  <ExternalLink className="h-3 w-3" />
                </a>
                {item.category === "buy" && (
                  <a
                    href={shopUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 border border-[#3E4642]/35 px-3 py-1.5 text-[10px] font-medium tracking-[0.14em] text-[#3E4642] uppercase hover:bg-[#3E4642] hover:text-[#F5F0EA] transition-colors"
                  >
                    <ShoppingBag className="h-3 w-3" />
                    Shop
                  </a>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
