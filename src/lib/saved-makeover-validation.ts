import type { MakeoverResult, ActionItem } from "@/types/makeover";

type Metadata = Omit<MakeoverResult, "id" | "createdAt" | "beforeImage" | "afterImage" | "imageGenerationPrompt">;
const record = (v: unknown): Record<string, unknown> => v && typeof v === "object" && !Array.isArray(v) ? v as Record<string, unknown> : {};
const text = (v: unknown, max = 1000) => typeof v === "string" ? v.trim().slice(0, max) : "";
const score = (v: unknown) => typeof v === "number" && Number.isFinite(v) ? Math.max(0, Math.min(100, Math.round(v))) : 0;
const list = (v: unknown) => Array.isArray(v) ? v.slice(0, 12).map(x => text(x, 500)).filter(Boolean) : [];

export function savedMetadata(value: unknown): Metadata | null {
  const v = record(value);
  const roomName = text(v.roomName, 120), styleLabel = text(v.styleLabel, 120);
  if (!roomName || !styleLabel || !["student", "mid", "luxury"].includes(String(v.budgetTier))) return null;
  const auditScores = Array.isArray(v.auditScores) ? v.auditScores.slice(0, 8).map(item => {
    const a = record(item);
    return { label: text(a.label, 100), score: score(a.score), note: text(a.note) };
  }).filter(a => a.label) : [];
  const actionPlan: ActionItem[] = Array.isArray(v.actionPlan) ? v.actionPlan.slice(0, 20).flatMap((item, index) => {
    const a = record(item);
    if (!["keep", "move", "buy"].includes(String(a.category)) || !text(a.title)) return [];
    return [{ id: `item-${index}`, category: a.category as ActionItem["category"], title: text(a.title, 200),
      reason: text(a.reason), estimatedCost: text(a.estimatedCost, 100), renterSafe: a.renterSafe === true,
      pinterestQuery: text(a.pinterestQuery, 200) }];
  }) : [];
  return {
    roomName, styleLabel, renterMode: v.renterMode === true, budgetTier: v.budgetTier as Metadata["budgetTier"],
    summary: text(v.summary, 3000), overallScoreBefore: score(v.overallScoreBefore), overallScoreAfter: score(v.overallScoreAfter),
    auditScores, diagnosis: list(v.diagnosis), currentPalette: list(v.currentPalette), recommendedPalette: list(v.recommendedPalette), actionPlan,
  };
}
