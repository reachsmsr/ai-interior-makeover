import { VOICE_TEXT_LIMIT } from "@/lib/voice-limits";
import { BUDGET_OPTIONS } from "@/data/sampleRooms";
import { rasterImage, readRequest, RENTER_CONSTRAINT, textInput } from "@/lib/openai";
import { analyzeRoom, getProvider } from "@/lib/ai-providers";

export const maxDuration = 60;

export async function POST(request: Request) {
  const body = await readRequest(request);
  if (!body) return Response.json({ warning: "Invalid audit request." }, { status: 400 });

  const provider = getProvider();
  if (!provider.key) return Response.json({ source: "no_key", warning: `Add a ${provider.label} API key to run a live room audit.` });

  const room = rasterImage(body.roomImage);
  const moodboard = rasterImage(body.pinterestVibeImage);
  if (!room || (body.pinterestVibeImage && !moodboard)) {
    return Response.json({ warning: "Use a supported room and moodboard image within the upload limit." }, { status: 400 });
  }

  const renterMode = body.renterMode !== false;
  const budget = BUDGET_OPTIONS.find((option) => option.id === body.budgetTier) ?? BUDGET_OPTIONS[1];
  const prompt = [
    "Audit the first image as an interior designer. Ground observations in visible room details.",
    moodboard ? "The second image is a moodboard. Borrow its colors, textures, and lighting while preserving the first image's room." : "",
    `Room: ${textInput(body.roomName, 120) || "Interior room"}.`,
    `Style: ${textInput(body.styleLabel, 100)}. Budget: ${budget.label} (${budget.range}).`,
    `Design brief: ${textInput(body.voicePrompt, VOICE_TEXT_LIMIT) || "Improve comfort, flow, and warmth."}`,
    renterMode ? RENTER_CONSTRAINT : "Painting, fitted cabinetry and fixture updates are allowed when appropriate to the room and budget. Preserve the structural layout.",
    "Score lighting, flow and clutter, and ergonomics. The after score is a projection.",
    "Include keep, move, and buy actions. Keep the total of all purchases within the budget, with indicative INR and USD costs. Use short product search terms, no URLs.",
    "The image generation prompt should describe the same plan, preserving viewpoint and architecture.",
  ].join("\n");

  try {
    const { audit, model } = await analyzeRoom(provider, prompt, room, moodboard);
    const actionPlan = audit.actionPlan
      .filter((item) => !renterMode || item.renterSafe)
      .map((item, index) => ({ ...item, id: `item-${index + 1}` }));

    return Response.json({
      source: provider.id, model, usedMoodboard: Boolean(moodboard),
      analysis: { ...audit, actionPlan },
    });
  } catch (error) {
    return Response.json({ source: "fallback", warning: error instanceof Error ? error.message : "The live room audit could not be completed." });
  }
}
