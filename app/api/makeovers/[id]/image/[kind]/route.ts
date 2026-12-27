import { imagePath, supabaseConfig, supabaseFetch, validId } from "@/lib/supabase-makeovers";

export async function GET(_request: Request, { params }: { params: Promise<{ id: string; kind: string }> }) {
  const { id, kind } = await params;
  if (!validId(id) || (kind !== "before" && kind !== "after")) return new Response(null, { status: 404 });
  if (!supabaseConfig()) return new Response(null, { status: 503 });
  try {
    const response = await supabaseFetch(imagePath(id, kind));
    if (!response.ok) return new Response(null, { status: 404 });
    return new Response(response.body, { headers: { "Content-Type": "image/jpeg", "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff" } });
  } catch { return new Response(null, { status: 502 }); }
}
