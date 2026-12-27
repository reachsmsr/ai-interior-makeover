import type { MakeoverResult } from "@/types/makeover";

const string = { type: "string" };
const score = { type: "integer", minimum: 0, maximum: 100 };
const palette = {
  type: "array", minItems: 3, maxItems: 5,
  items: { type: "string", pattern: "^#[0-9A-Fa-f]{6}$" },
};

function object(properties: Record<string, object>) {
  return { type: "object", properties, required: Object.keys(properties), additionalProperties: false };
}

export const auditSchema = object({
  summary: string,
  overallScoreBefore: score,
  overallScoreAfter: score,
  auditScores: {
    type: "array", minItems: 3, maxItems: 4,
    items: object({ label: string, score, note: string }),
  },
  diagnosis: { type: "array", minItems: 3, maxItems: 4, items: string },
  currentPalette: palette,
  recommendedPalette: palette,
  actionPlan: {
    type: "array", minItems: 4, maxItems: 7,
    items: object({
      category: { type: "string", enum: ["keep", "move", "buy"] },
      title: string,
      reason: string,
      estimatedCost: string,
      renterSafe: { type: "boolean" },
      pinterestQuery: string,
    }),
  },
  imageGenerationPrompt: string,
});

export type Audit = Pick<MakeoverResult,
  "summary" | "overallScoreBefore" | "overallScoreAfter" | "auditScores" | "diagnosis" |
  "currentPalette" | "recommendedPalette" | "imageGenerationPrompt"
> & { actionPlan: Omit<MakeoverResult["actionPlan"][number], "id">[] };

