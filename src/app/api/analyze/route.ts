import { NextResponse } from "next/server";
import type { ActionItem, BudgetTier, RoomAuditScore } from "@/types/makeover";

interface AnalyzeRequestBody {
  roomImage?: string | null;
  pinterestVibeImage?: string | null;
  roomName?: string;
  styleLabel?: string;
  budgetTier?: BudgetTier;
  renterMode?: boolean;
  voicePrompt?: string;
}

interface GeminiAnalysisPayload {
  summary: string;
  overallScoreBefore: number;
  overallScoreAfter: number;
  auditScores: RoomAuditScore[];
  diagnosis: string[];
  currentPalette: string[];
  recommendedPalette: string[];
  actionPlan: ActionItem[];
  imageGenerationPrompt?: string;
}

function parseDataUrl(dataUrl: string): { mimeType: string; data: string } | null {
  const match = dataUrl.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/);
  if (!match) return null;
  return { mimeType: match[1], data: match[2] };
}

function budgetDescription(tier: BudgetTier): string {
  if (tier === "student") return "Tight / Essential (under ₹5,000 / $60 total)";
  if (tier === "luxury") return "Full Refresh (₹60,000+ / $800+ total)";
  return "Balanced (₹15,000–25,000 / $200–300 total)";
}

function extractJsonObject(raw: string): GeminiAnalysisPayload {
  const cleaned = raw
    .trim()
    .replace(/^```json\s*/i, "")
    .replace(/^```\s*/i, "")
    .replace(/\s*```$/, "")
    .trim();
  return JSON.parse(cleaned) as GeminiAnalysisPayload;
}

export async function POST(req: Request) {
  let body: AnalyzeRequestBody;
  try {
    body = (await req.json()) as AnalyzeRequestBody;
  } catch {
    return NextResponse.json({ error: "Invalid JSON request body." }, { status: 400 });
  }

  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === "your_gemini_api_key_here") {
    return NextResponse.json({
      source: "no_key",
      warning:
        "GEMINI_API_KEY is not set in .env.local yet. Showing curated preview audit until you add your free Google AI Studio key.",
    });
  }

  const preferredModel = process.env.GEMINI_VISION_MODEL?.trim() || "gemini-2.5-flash";
  const candidateModels = Array.from(
    new Set([preferredModel, "gemini-2.5-flash", "gemini-2.0-flash"])
  );

  const styleLabel = body.styleLabel || "Modern Tradition";
  const budgetTier: BudgetTier = body.budgetTier || "mid";
  const renterMode = body.renterMode !== false;
  const roomName = body.roomName || "Living Space";
  const voicePrompt = body.voicePrompt?.trim() || "";

  const roomPart =
    body.roomImage && body.roomImage.startsWith("data:image/")
      ? parseDataUrl(body.roomImage)
      : null;
  const vibePart =
    body.pinterestVibeImage && body.pinterestVibeImage.startsWith("data:image/")
      ? parseDataUrl(body.pinterestVibeImage)
      : null;

  const promptText = `You are a senior architectural interior designer specializing in warm, lived-in, practical makeovers.
Analyze the user's room${roomPart ? " photo" : ` description ("${roomName}")`}${
    vibePart ? " and extract the color/lighting/material mood from the attached Pinterest inspiration photo" : ""
  }.

CONSTRAINTS:
- Target aesthetic: ${styleLabel}
- Budget tier: ${budgetDescription(budgetTier)}
- Renter-Safe Mode: ${
    renterMode
      ? "ON — Strictly NO wall painting, NO drilling, NO permanent structural changes. Focus on rugs, lighting, curtains, plants, peel-and-stick/adhesive art, throws, and furniture rearrangement."
      : "OFF — Paint, shelving, and larger furniture upgrades are allowed."
  }
${voicePrompt ? `- User's voice/written request: "${voicePrompt}"` : ""}

Return ONLY valid JSON matching this exact structure (no markdown fences, no commentary):
{
  "summary": "2 concise warm editorial sentences summarizing the makeover.",
  "overallScoreBefore": 48,
  "overallScoreAfter": 91,
  "auditScores": [
    { "label": "Lighting Warmth", "score": 42, "note": "Specific 1-sentence observation from the photo." },
    { "label": "Flow & Clutter", "score": 55, "note": "Specific 1-sentence observation from the photo." },
    { "label": "Color Harmony", "score": 48, "note": "Specific 1-sentence observation from the photo." }
  ],
  "diagnosis": [
    "Concrete observation & fix #1 based on what is actually visible",
    "Concrete observation & fix #2",
    "Concrete observation & fix #3"
  ],
  "currentPalette": ["#HEX1", "#HEX2", "#HEX3", "#HEX4"],
  "recommendedPalette": ["#HEX1", "#HEX2", "#HEX3", "#HEX4"],
  "actionPlan": [
    {
      "id": "item-1",
      "category": "keep",
      "title": "Short specific title",
      "reason": "Why it works or how it helps",
      "estimatedCost": "₹0",
      "renterSafe": true,
      "pinterestQuery": "short searchable pinterest query"
    }
  ],
  "imageGenerationPrompt": "One detailed prompt describing how to restyle this exact room photo while preserving windows and layout."
}

Include 5 to 6 realistic actionPlan items covering "keep" (1 item), "move" (1-2 items, ₹0), and "buy" (3 items strictly within the budget tier, formatted like "₹1,450 / $18"). All hex codes must be valid 6-digit hex colors. Never reference specific countries or regions in copy unless asked.`;

  const parts: Array<
    { text: string } | { inline_data: { mime_type: string; data: string } }
  > = [{ text: promptText }];

  if (roomPart) {
    parts.push({
      inline_data: { mime_type: roomPart.mimeType, data: roomPart.data },
    });
  }
  if (vibePart) {
    parts.push({
      text: "Below is the attached Pinterest inspiration / moodboard image to draw colors, lighting, and textures from:",
    });
    parts.push({
      inline_data: { mime_type: vibePart.mimeType, data: vibePart.data },
    });
  }

  let lastError = "Unable to reach Gemini API.";

  for (const model of candidateModels) {
    try {
      const response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
          model
        )}:generateContent?key=${encodeURIComponent(apiKey)}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            contents: [{ role: "user", parts }],
            generationConfig: {
              temperature: 0.45,
              responseMimeType: "application/json",
            },
          }),
        }
      );

      if (!response.ok) {
        const errPayload = await response.text();
        lastError = `Gemini (${model}) returned ${response.status}: ${errPayload.slice(0, 220)}`;
        if (response.status === 404) continue;
        break;
      }

      const data = await response.json();
      const text: string | undefined =
        data?.candidates?.[0]?.content?.parts?.[0]?.text;

      if (!text) {
        lastError = `Gemini (${model}) returned an empty response.`;
        continue;
      }

      const parsed = extractJsonObject(text);

      // Basic sanity defaults so the UI never crashes on minor field drift
      const analysis: GeminiAnalysisPayload = {
        summary: parsed.summary || "Tailored makeover plan generated by Gemini.",
        overallScoreBefore: Math.max(
          10,
          Math.min(95, Number(parsed.overallScoreBefore) || 48)
        ),
        overallScoreAfter: Math.max(
          60,
          Math.min(99, Number(parsed.overallScoreAfter) || 91)
        ),
        auditScores:
          Array.isArray(parsed.auditScores) && parsed.auditScores.length > 0
            ? parsed.auditScores.slice(0, 3)
            : [
                {
                  label: "Lighting Warmth",
                  score: 48,
                  note: "Layer warm 2700K lamps to soften shadows.",
                },
                {
                  label: "Flow & Clutter",
                  score: 56,
                  note: "Define zones clearly with a grounded area rug.",
                },
                {
                  label: "Color Harmony",
                  score: 52,
                  note: "Balance neutrals with natural wood and linen.",
                },
              ],
        diagnosis: Array.isArray(parsed.diagnosis) ? parsed.diagnosis.slice(0, 4) : [],
        currentPalette:
          Array.isArray(parsed.currentPalette) && parsed.currentPalette.length >= 3
            ? parsed.currentPalette.slice(0, 4)
            : ["#CBD5E1", "#94A3B8", "#64748B", "#334155"],
        recommendedPalette:
          Array.isArray(parsed.recommendedPalette) &&
          parsed.recommendedPalette.length >= 3
            ? parsed.recommendedPalette.slice(0, 4)
            : ["#EDE4D8", "#B08968", "#593C2C", "#3E4642"],
        actionPlan: Array.isArray(parsed.actionPlan)
          ? parsed.actionPlan.map((item, idx) => ({
              id: item.id || `gem-${idx + 1}`,
              category:
                item.category === "keep" ||
                item.category === "move" ||
                item.category === "buy"
                  ? item.category
                  : "buy",
              title: item.title || "Curated Upgrade",
              reason: item.reason || "",
              estimatedCost: item.estimatedCost || "₹0",
              renterSafe: renterMode ? true : item.renterSafe !== false,
              pinterestQuery: item.pinterestQuery || item.title || styleLabel,
            }))
          : [],
        imageGenerationPrompt: parsed.imageGenerationPrompt,
      };

      return NextResponse.json({
        source: "gemini",
        model,
        usedRoomPhoto: Boolean(roomPart),
        usedMoodboard: Boolean(vibePart),
        analysis,
      });
    } catch (err) {
      lastError =
        err instanceof Error ? err.message : "Failed to parse Gemini response.";
    }
  }

  return NextResponse.json({
    source: "fallback",
    warning: lastError,
  });
}
