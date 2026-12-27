import { rasterImage, readRequest } from "@/lib/openai";
import { makeoverEmailHtml } from "@/lib/makeoverEmail";
import { getRow, supabaseConfig, validId } from "@/lib/supabase-makeovers";

export const maxDuration = 20;

export async function GET() {
  return Response.json({ configured: Boolean(process.env.N8N_WEBHOOK_URL?.trim()) });
}

export async function POST(request: Request) {
  const kit = await readRequest(request);
  if (!kit || typeof kit.roomName !== "string" || !Array.isArray(kit.actionPlan)
    || !rasterImage(kit.beforeImage) || (kit.afterImage !== null && !rasterImage(kit.afterImage))
    || typeof kit.recipient !== "string" || kit.recipient.length > 254
    || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(kit.recipient)) {
    return Response.json({ error: "A valid makeover kit and recipient email are required." }, { status: 400 });
  }

  const webhook = process.env.N8N_WEBHOOK_URL?.trim();
  if (!webhook) {
    return Response.json({ error: "Configure the makeover email workflow webhook first." }, { status: 503 });
  }

  let makeoverUrl: string | undefined;
  if (kit.sharedMakeoverId !== undefined) {
    if (typeof kit.sharedMakeoverId !== "string" || !validId(kit.sharedMakeoverId)) {
      return Response.json({ error: "Invalid saved makeover link." }, { status: 400 });
    }
    if (!supabaseConfig()) return Response.json({ error: "Configure Supabase to include a makeover link." }, { status: 503 });
    try {
      if (!await getRow(kit.sharedMakeoverId)) return Response.json({ error: "Saved makeover not found." }, { status: 404 });
      const base = new URL(process.env.ARTISLOFT_PUBLIC_URL?.trim() || request.url);
      if (!["https:", "http:"].includes(base.protocol) || base.username || base.password) throw new Error();
      makeoverUrl = `${base.origin}/makeover/${kit.sharedMakeoverId}`;
    } catch {
      return Response.json({ error: "Could not verify the saved makeover or public URL." }, { status: 502 });
    }
  }

  try {
    const response = await fetch(webhook, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...kit, makeoverUrl, emailHtml: makeoverEmailHtml(kit, makeoverUrl), exportedAt: new Date().toISOString() }),
      signal: AbortSignal.timeout(12000),
    });
    if (response.ok) return Response.json({ message: "Makeover email workflow accepted the kit." });
  } catch {
    // The local download is still available if delivery fails.
  }

  return Response.json({ error: "The makeover email workflow did not accept this kit. Check the webhook." }, { status: 502 });
}
