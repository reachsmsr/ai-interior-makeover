import sharp from "sharp";
import { auditSchema, type Audit } from "./audit-schema";
import { openAIError, rasterImage } from "./openai";

type ProviderId = "gemini" | "openai" | "openrouter";
type ImageInput = NonNullable<ReturnType<typeof rasterImage>>;

interface Provider {
  id: ProviderId;
  label: string;
  key: string;
  visionModel: string;
  imageModel: string;
}

export function getProvider(): Provider {
  const id = process.env.AI_PROVIDER?.trim().toLowerCase() || "gemini";
  if (id === "openai") return {
    id, label: "OpenAI", key: process.env.OPENAI_API_KEY?.trim() || "",
    visionModel: process.env.OPENAI_VISION_MODEL?.trim() || "",
    imageModel: process.env.OPENAI_IMAGE_MODEL?.trim() || "",
  };
  if (id === "openrouter") return {
    id, label: "OpenRouter", key: process.env.OPENROUTER_API_KEY?.trim() || "",
    visionModel: process.env.OPENROUTER_VISION_MODEL?.trim() || "",
    imageModel: process.env.OPENROUTER_IMAGE_MODEL?.trim() || "",
  };
  if (id !== "gemini") throw new Error("AI_PROVIDER must be gemini, openai, or openrouter.");
  return {
    id, label: "Gemini", key: process.env.GEMINI_API_KEY?.trim() || "",
    visionModel: process.env.GEMINI_VISION_MODEL?.trim() || "",
    imageModel: process.env.GEMINI_IMAGE_MODEL?.trim() || "",
  };
}

// Keep the OpenRouter schema within the common structured-output subset.
function openRouterSchema(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(openRouterSchema);
  if (!value || typeof value !== "object") return value;
  const omitted = new Set(["minimum", "maximum", "minItems", "maxItems", "pattern"]);
  return Object.fromEntries(Object.entries(value)
    .filter(([key]) => !omitted.has(key))
    .map(([key, item]) => [key, openRouterSchema(item)]));
}

async function openRouterError(response: Response, key: string) {
  const body = await response.json().catch(() => null);
  const error = body?.error;
  let message = typeof error?.message === "string" ? error.message : "";
  const raw = error?.metadata?.raw;
  if (typeof raw === "string" && raw.length < 100_000) {
    try {
      const parsed = JSON.parse(raw);
      const detail = parsed?.error?.message ?? parsed?.message;
      if (typeof detail === "string") message = detail;
    } catch { /* Keep the top-level error. */ }
  }
  return message.replaceAll(key, "[redacted]")
    .replace(/data:image\/[a-z0-9.+-]+;base64,[A-Za-z0-9+/=]+/gi, "[image]")
    .replace(/sk-or-[A-Za-z0-9_-]+/g, "[redacted]")
    .replace(/[A-Za-z0-9+/=_-]{80,}/g, "[redacted]")
    .replace(/[\r\n\t]+/g, " ").slice(0, 350);
}

async function providerFetch(provider: Provider, url: string, init: RequestInit, timeout: number) {
  let response: Response;
  try {
    response = await fetch(url, { ...init, signal: AbortSignal.timeout(timeout) });
  } catch {
    throw new Error(`Could not reach ${provider.label}. Please try again.`);
  }
  if (!response.ok) {
    if (provider.id === "openai") throw new Error(openAIError(response.status, "request"));
    if (provider.id === "openrouter" && response.status === 400) {
      const detail = await openRouterError(response, provider.key);
      const activity = url.includes("/images") ? "image edit" : "room audit";
      if (/safety system|safety policy|content policy|moderation/i.test(detail)) {
        const requestId = detail.match(/\breq_[a-zA-Z0-9]+\b/)?.[0];
        throw new Error(`The upstream provider blocked this ${activity} for safety reasons. Review the photo and brief. If this seems mistaken, contact OpenRouter or OpenAI support${requestId ? ` with request ID ${requestId}` : ""}.`);
      }
      throw new Error(`OpenRouter ${activity} rejected (HTTP 400)${detail ? `: ${detail}` : ". Check model parameters."}`);
    }
    if (provider.id === "openrouter" && response.status === 404) {
      throw new Error("OpenRouter has no available endpoint for this model and request. Check OPENROUTER_VISION_MODEL or OPENROUTER_IMAGE_MODEL.");
    }
    if (provider.id === "openrouter" && response.status === 401) {
      throw new Error("OpenRouter rejected the API key. Check OPENROUTER_API_KEY.");
    }
    if (response.status === 429 || response.status === 402) {
      throw new Error(`${provider.label} quota or credits are exhausted. Check billing and rate limits.`);
    }
    if (response.status === 401 || response.status === 403 || response.status === 400 || response.status === 404) {
      throw new Error(`${provider.label} rejected the request (HTTP ${response.status}). Check model availability and supported parameters.`);
    }
    throw new Error(`${provider.label} could not complete the request. Please try again.`);
  }
  return response.json();
}

function jsonHeaders(key: string) {
  return { Authorization: `Bearer ${key}`, "Content-Type": "application/json" };
}

function geminiRequest(provider: Provider, model: string, parts: object[], config: object, timeout: number) {
  return providerFetch(provider,
    `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": provider.key },
      body: JSON.stringify({ contents: [{ role: "user", parts }], generationConfig: config }),
    }, timeout);
}

function geminiParts(images: ImageInput[]) {
  return images.map((image) => ({ inlineData: { mimeType: `image/${image.format}`, data: image.base64 } }));
}

export async function analyzeRoom(provider: Provider, prompt: string, room: ImageInput, moodboard: ImageInput | null) {
  const model = provider.visionModel;
  if (!model) throw new Error(`Set the ${provider.id.toUpperCase()}_VISION_MODEL environment variable.`);
  const images = moodboard ? [room, moodboard] : [room];
  let output: string | undefined;
  if (provider.id === "gemini") {
    const result = await geminiRequest(provider, model, [
      { text: `${prompt}\nReturn JSON matching this schema: ${JSON.stringify(auditSchema)}` },
      ...geminiParts(images),
    ], { responseMimeType: "application/json", maxOutputTokens: 4096 }, 45000);
    output = result.candidates?.[0]?.content?.parts?.filter((part: { thought?: boolean }) => !part.thought)
      .map((part: { text?: string }) => part.text || "").join("");
  } else if (provider.id === "openrouter") {
    const result = await providerFetch(provider, "https://openrouter.ai/api/v1/chat/completions", {
      method: "POST", headers: jsonHeaders(provider.key),
      body: JSON.stringify({
        model, provider: { require_parameters: true },
        messages: [{ role: "user", content: [
          { type: "text", text: `${prompt}\nReturn the required JSON object. Include 3–4 audit scores and diagnoses, 3–5 hex colors in each palette, and 4–7 actions. Scores must be integers from 0 to 100.` },
          ...images.map((image) => ({ type: "image_url", image_url: { url: image.url } })),
        ] }],
        response_format: { type: "json_schema", json_schema: { name: "room_audit", strict: true, schema: openRouterSchema(auditSchema) } },
      }),
    }, 45000);
    output = result.choices?.[0]?.message?.content;
  } else {
    const result = await providerFetch(provider, "https://api.openai.com/v1/responses", {
      method: "POST", headers: jsonHeaders(provider.key),
      body: JSON.stringify({
        model, store: false, max_output_tokens: 4096,
        input: [{ role: "user", content: [
          { type: "input_text", text: prompt },
          ...images.map((image) => ({ type: "input_image", image_url: image.url })),
        ] }],
        text: { format: { type: "json_schema", name: "room_audit", strict: true, schema: auditSchema } },
      }),
    }, 45000);
    if (result.status === "completed") {
      output = result.output?.find((item: { type: string }) => item.type === "message")?.content
        ?.find((item: { type: string }) => item.type === "output_text")?.text;
    }
  }
  try {
    const audit: Audit = JSON.parse(output || "");
    if (typeof audit.summary !== "string" || !Array.isArray(audit.actionPlan)
      || !Array.isArray(audit.auditScores) || !Array.isArray(audit.diagnosis)
      || !Array.isArray(audit.currentPalette) || !Array.isArray(audit.recommendedPalette)) throw new Error();
    return { audit, model };
  } catch {
    throw new Error(`${provider.label} returned an incomplete audit. Try again or select another vision model.`);
  }
}

export async function editRoom(provider: Provider, prompt: string, room: ImageInput, moodboard: ImageInput | null) {
  const model = provider.imageModel;
  if (!model) throw new Error(`Set the ${provider.id.toUpperCase()}_IMAGE_MODEL environment variable.`);
  const images = moodboard ? [room, moodboard] : [room];
  let base64: string | undefined;
  if (provider.id === "gemini") {
    const result = await geminiRequest(provider, model, [
      { text: prompt }, ...geminiParts(images),
    ], { responseModalities: ["TEXT", "IMAGE"] }, 150000);
    base64 = result.candidates?.[0]?.content?.parts?.find(
      (part: { inlineData?: { data?: string }; thought?: boolean }) => part.inlineData?.data && !part.thought
    )?.inlineData?.data;
  } else if (provider.id === "openrouter") {
    const result = await providerFetch(provider, "https://openrouter.ai/api/v1/images", {
      method: "POST", headers: jsonHeaders(provider.key),
      body: JSON.stringify({
        model, prompt, n: 1,
        ...(model.startsWith("openai/gpt-image-2") ? { quality: process.env.OPENROUTER_IMAGE_QUALITY?.trim() || "low" } : {}),
        input_references: images.map((image) => ({ type: "image_url", image_url: { url: image.url } })),
      }),
    }, 150000);
    base64 = result.data?.[0]?.b64_json;
  } else {
    const form = new FormData();
    for (const [name, value] of Object.entries({
      model, prompt, quality: "medium", output_format: "jpeg", output_compression: "80", n: "1",
    })) form.set(name, value);
    images.forEach((image, index) => {
      form.append("image[]", new Blob([Buffer.from(image.base64, "base64")], {
        type: `image/${image.format}`,
      }), `reference-${index}.${image.format}`);
    });
    const result = await providerFetch(provider, "https://api.openai.com/v1/images/edits", {
      method: "POST", headers: { Authorization: `Bearer ${provider.key}` }, body: form,
    }, 150000);
    base64 = result.data?.[0]?.b64_json;
  }
  if (!base64) throw new Error(`${provider.label} returned no image. Check that the image model supports editing.`);
  try {
    const jpeg = await sharp(Buffer.from(base64, "base64"), { limitInputPixels: 40_000_000 })
      .rotate().resize({ width: 1280, height: 1280, fit: "inside", withoutEnlargement: true })
      .jpeg({ quality: 80 }).toBuffer();
    return { model, imageDataUrl: `data:image/jpeg;base64,${jpeg.toString("base64")}` };
  } catch {
    throw new Error(`${provider.label} returned an unreadable image.`);
  }
}
