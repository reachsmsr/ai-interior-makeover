import { VOICE_TEXT_LIMIT } from "@/lib/voice-limits";
import { BUDGET_OPTIONS } from "@/data/sampleRooms";
import { rasterImage, readRequest, RENTER_CONSTRAINT, textInput } from "@/lib/openai";
import { editRoom, getProvider } from "@/lib/ai-providers";

export const maxDuration = 180;

export async function POST(request: Request) {
  const body = await readRequest(request);
  if (!body) return Response.json({ warning: "Invalid redesign request." }, { status: 400 });

  const provider = getProvider();
  if (!provider.key) return Response.json({ source: "no_key", warning: `Add a ${provider.label} API key to render a live makeover.` });

  const room = rasterImage(body.roomImage);
  const moodboard = rasterImage(body.pinterestVibeImage);
  if (!room || (body.pinterestVibeImage && !moodboard)) {
    return Response.json({ warning: "Use a supported room and moodboard image within the upload limit." }, { status: 400 });
  }

  const budget = BUDGET_OPTIONS.find((option) => option.id === body.budgetTier) ?? BUDGET_OPTIONS[1];
  const tweak = textInput(body.tweak, VOICE_TEXT_LIMIT);
  const prompt = [
    "Edit the first image into a photorealistic interior design photograph of the same room.",
    "Preserve the original camera angle, framing, window positions, doorways, and architectural layout.",
    moodboard ? "Use the second image only as a reference for mood, texture, and palette." : "",
    `Room: ${textInput(body.roomName, 120) || "Interior room"}.`,
    `Aesthetic: ${textInput(body.styleLabel, 100)}. Budget: ${budget.label} (${budget.range}).`,
    `Design direction: ${textInput(body.imageGenerationPrompt, 2200)}`,
    `Design brief: ${textInput(body.voicePrompt, VOICE_TEXT_LIMIT)}`,
    tweak ? `Apply this refinement and preserve the rest of the current design wherever possible: ${tweak}` : "",
    body.renterMode !== false ? RENTER_CONSTRAINT : "",
  ].join("\n");

  try {
    const { model, imageDataUrl } = await editRoom(provider, prompt, room, moodboard);
    return Response.json({ source: provider.id, model, imageDataUrl });
  } catch (error) {
    return Response.json({ source: "fallback", warning: error instanceof Error ? error.message : "The live image edit could not be completed." });
  }
}
