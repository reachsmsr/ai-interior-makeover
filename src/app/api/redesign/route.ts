import { NextResponse } from "next/server";
import { readFile } from "fs/promises";
import path from "path";

interface RedesignRequestBody {
  roomImage?: string | null;
  imageGenerationPrompt?: string;
  tweak?: string;
  styleLabel?: string;
  renterMode?: boolean;
}

interface ImagePart {
  mimeType: string;
  data: string;
}

const IMAGE_MODEL_CANDIDATES = [
  "gemini-2.5-flash-image",
  "gemini-2.0-flash-preview-image-generation",
];

function parseDataUrl(dataUrl: string): ImagePart | null {
  const match = dataUrl.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/);
  if (!match) return null;
  return { mimeType: match[1], data: match[2] };
}

async function loadImagePart(source: string): Promise<ImagePart | null> {
  if (source.startsWith("data:image/")) return parseDataUrl(source);

  if (source.startsWith("/")) {
    const safePath = path.normalize(source).replace(/^(\.\.[/\\])+/, "");
    const filePath = path.join(process.cwd(), "public", safePath);
    if (!filePath.startsWith(path.join(process.cwd(), "public"))) return null;
    try {
      const buffer = await readFile(filePath);
      const ext = path.extname(filePath).slice(1).toLowerCase();
      const mime = ext === "svg" ? "image/svg+xml" : `image/${ext}`;
      return { mimeType: mime, data: buffer.toString("base64") };
    } catch {
      return null;
    }
  }

  return null;
}

export async function POST(req: Request) {
  let body: RedesignRequestBody;
  try {
    body = (await req.json()) as RedesignRequestBody;
  } catch {
    return NextResponse.json({ error: "Invalid JSON request body." }, { status: 400 });
  }

  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === "your_gemini_api_key_here") {
    return NextResponse.json({
      source: "no_key",
      warning:
        "GEMINI_API_KEY is not set in .env.local yet. Showing curated sample After image until you add your free Google AI Studio key.",
    });
  }

  const roomPart = body.roomImage ? await loadImagePart(body.roomImage) : null;
  if (!roomPart) {
    return NextResponse.json({
      source: "fallback",
      warning: "No valid room photo to restyle.",
    });
  }

  const styleLabel = body.styleLabel || "Modern Tradition";
  const renterMode = body.renterMode !== false;
  const basePrompt = body.imageGenerationPrompt?.trim();
  const tweak = body.tweak?.trim();

  const promptText = `You are a senior interior designer producing a photorealistic "after" makeover rendering of the attached room photo.

INSTRUCTIONS:
${basePrompt ? `- Primary design direction: ${basePrompt}` : `- Target aesthetic: ${styleLabel}`}
${tweak ? `- Apply this follow-up refinement on top: "${tweak}"` : ""}
- Preserve the room's exact camera angle, window positions, doorways, and architectural layout.
- ${renterMode ? "Renter-Safe Mode ON: show ONLY reversible changes (rugs, lighting, plants, throws, adhesive art, furniture rearrangement). Walls keep their current paint." : "Full renovation allowed: paint, shelving, and furniture upgrades are permitted."}
- Photorealistic, warm natural lighting, magazine-quality interior photography.

Return the edited image only.`;

  let lastError = "Unable to reach Gemini image generation.";

  for (const model of IMAGE_MODEL_CANDIDATES) {
    try {
      const response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
          model
        )}:generateContent?key=${encodeURIComponent(apiKey)}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            contents: [
              {
                role: "user",
                parts: [
                  { text: promptText },
                  {
                    inline_data: {
                      mime_type: roomPart.mimeType,
                      data: roomPart.data,
                    },
                  },
                ],
              },
            ],
            generationConfig: {
              responseModalities: ["IMAGE", "TEXT"],
            },
          }),
        }
      );

      if (!response.ok) {
        const errPayload = await response.text();
        lastError = `Gemini (${model}) returned ${response.status}: ${errPayload.slice(0, 200)}`;
        if (response.status === 404) continue;
        break;
      }

      const data = await response.json();
      const parts: Array<{
        inline_data?: { mime_type?: string; data?: string };
        inlineData?: { mimeType?: string; data?: string };
      }> = data?.candidates?.[0]?.content?.parts ?? [];

      for (const part of parts) {
        const inline =
          "inline_data" in part && part.inline_data
            ? { mimeType: part.inline_data.mime_type, data: part.inline_data.data }
            : part.inlineData
            ? { mimeType: part.inlineData.mimeType, data: part.inlineData.data }
            : null;
        if (inline?.mimeType?.startsWith("image/") && inline.data) {
          return NextResponse.json({
            source: "gemini",
            model,
            imageDataUrl: `data:${inline.mimeType};base64,${inline.data}`,
          });
        }
      }

      lastError = `Gemini (${model}) returned no image in its response.`;
    } catch (err) {
      lastError = err instanceof Error ? err.message : "Image generation failed.";
    }
  }

  return NextResponse.json({ source: "fallback", warning: lastError });
}
