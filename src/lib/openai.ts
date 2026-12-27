export function openAIHeaders() {
  const key = process.env.OPENAI_API_KEY?.trim();
  if (!key) return null;
  return { Authorization: `Bearer ${key}` };
}

export function openAIError(status: number, activity: string) {
  if (status === 429) return "OpenAI is rate limited or the project is out of credits. Try again after checking API usage and billing.";
  if (status === 401 || status === 403 || status === 404) {
    return `OpenAI ${activity} is unavailable. Check the API key and model access.`;
  }
  return `OpenAI could not complete the ${activity}. Please try again.`;
}

export async function readRequest(request: Request): Promise<Record<string, unknown> | null> {
  const body = await request.json().catch(() => null);
  return body && typeof body === "object" && !Array.isArray(body) ? body : null;
}

export function textInput(value: unknown, maxLength: number) {
  return typeof value === "string" ? value.trim().slice(0, maxLength) : "";
}

export function rasterImage(value: unknown) {
  if (typeof value !== "string" || value.length > 1_950_000) return null;
  const match = /^data:image\/(jpeg|png|webp);base64,([A-Za-z0-9+/]+={0,2})$/.exec(value);
  if (!match) return null;
  const [, format, base64] = match;
  return { url: value, format, base64 };
}

export const RENTER_CONSTRAINT = "Use only reversible changes. No painting, drilling, permanent installations, or structural changes.";
