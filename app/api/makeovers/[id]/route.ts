import { getRow, rowResult, supabaseConfig, validId } from "@/lib/supabase-makeovers";

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!validId(id)) return Response.json({ error: "Makeover not found." }, { status: 404 });
  if (!supabaseConfig()) return Response.json({ error: "Supabase is not configured." }, { status: 503 });
  try {
    const row = await getRow(id);
    if (!row) return Response.json({ error: "Makeover not found." }, { status: 404 });
    return Response.json(rowResult(row), { headers: { "Cache-Control": "no-store" } });
  } catch { return Response.json({ error: "Could not load makeover." }, { status: 502 }); }
}
