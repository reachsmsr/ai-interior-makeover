import { randomUUID } from "node:crypto";
import sharp from "sharp";
import { connection } from "next/server";
import { rasterImage, readRequest } from "@/lib/openai";
import { savedMetadata } from "@/lib/saved-makeover-validation";
import { imagePath, removeImages, rowResult, supabaseConfig, supabaseSetupError, supabaseFetch, type SavedRow } from "@/lib/supabase-makeovers";

const unavailable = () => Response.json({ error: supabaseSetupError() || "Supabase is not configured." }, { status: 503 });

export async function GET() {
  await connection();
  if (!supabaseConfig()) return unavailable();
  try {
    const response = await supabaseFetch("/rest/v1/makeovers?is_public=eq.true&select=id,created_at,is_public,metadata&order=created_at.desc&limit=24");
    if (!response.ok) throw new Error();
    const rows = await response.json() as SavedRow[];
    return Response.json({ items: rows.map(rowResult) }, { headers: { "Cache-Control": "no-store" } });
  } catch { return Response.json({ error: "Could not load the gallery. Check the Supabase schema and credentials." }, { status: 502 }); }
}

export async function POST(request: Request) {
  if (!supabaseConfig()) return unavailable();
  const length = Number(request.headers.get("content-length") || 0);
  if (length > 4_100_000) return Response.json({ error: "Images are too large." }, { status: 413 });
  const body = await readRequest(request);
  const result = body?.result as Record<string, unknown> | undefined;
  const metadata = savedMetadata(result);
  const before = rasterImage(result?.beforeImage), after = rasterImage(result?.afterImage);
  if (!metadata || !before || !after) return Response.json({ error: "A valid makeover and both images are required." }, { status: 400 });
  const id = randomUUID();
  const uploaded: ("before" | "after")[] = [];
  let stage: "images" | "storage" | "database" = "images";
  let status = 0;
  try {
    const images = await Promise.all([before, after].map(image =>
      sharp(Buffer.from(image.base64, "base64"), { limitInputPixels: 25_000_000 })
        .rotate().resize({ width: 1280, height: 1280, fit: "inside", withoutEnlargement: true }).jpeg({ quality: 82 }).toBuffer()
    ));
    stage = "storage";
    for (const [index, kind] of (["before", "after"] as const).entries()) {
      const path = imagePath(id, kind);
      const response = await supabaseFetch(path, { method: "POST", headers: { "Content-Type": "image/jpeg" }, body: new Uint8Array(images[index]) });
      if (!response.ok) { status = response.status; throw new Error(); }
      uploaded.push(kind);
    }
    stage = "database";
    const response = await supabaseFetch("/rest/v1/makeovers", {
      method: "POST", headers: { "Content-Type": "application/json", Prefer: "return=minimal" },
      body: JSON.stringify({ id, is_public: body?.isPublic === true, metadata }),
    });
    if (!response.ok) { status = response.status; throw new Error(); }
    return Response.json({ id }, { status: 201 });
  } catch {
    if (uploaded.length) await removeImages(id, uploaded).catch(() => undefined);
    const error = stage === "images" ? "Could not process the room images. Try generating the makeover again."
      : status === 401 || status === 403 ? "Supabase denied access. Check the server secret key and project URL."
      : stage === "storage" ? "Supabase Storage could not save the photos. Run supabase/schema.sql to create the private makeover-images bucket and verify the project URL."
      : "Supabase could not save the room audit. Run supabase/schema.sql and verify the makeovers table.";
    return Response.json({ error }, { status: 502 });
  }
}
