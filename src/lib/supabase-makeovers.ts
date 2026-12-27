import "server-only";
import type { MakeoverResult } from "@/types/makeover";

const bucket = "makeover-images";
export const validId = (id: string) => /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id);

export function supabaseSetupError(): string | null {
  const url = process.env.SUPABASE_URL?.trim();
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  if (!url || !key) return "Add SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY to the server environment.";
  try {
    const parsed = new URL(url);
    if (parsed.protocol !== "https:" && !(parsed.protocol === "http:" && ["localhost", "127.0.0.1"].includes(parsed.hostname))) {
      return "Use the HTTPS project URL from Supabase.";
    }
  } catch { return "SUPABASE_URL must be a valid project URL."; }
  if (key.startsWith("sb_secret_")) return null;
  if (key.split(".").length === 3) {
    try {
      const payload = JSON.parse(Buffer.from(key.split(".")[1], "base64url").toString());
      if (payload.role === "service_role") return null;
    } catch { /* Invalid JWT. */ }
  }
  return "Use the Supabase secret key or legacy service_role key for SUPABASE_SERVICE_ROLE_KEY. Publishable/anon keys cannot save to private storage.";
}

export function supabaseConfig() {
  if (supabaseSetupError()) return null;
  const url = process.env.SUPABASE_URL!.trim().replace(/\/$/, "");
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY!.trim();
  return { url, headers: { apikey: key, ...(!key.startsWith("sb_secret_") ? { Authorization: `Bearer ${key}` } : {}) } };
}

export type SavedRow = {
  id: string;
  created_at: string;
  is_public: boolean;
  metadata: Omit<MakeoverResult, "id" | "createdAt" | "beforeImage" | "afterImage" | "imageGenerationPrompt">;
};

export function rowResult(row: SavedRow): MakeoverResult {
  return {
    ...row.metadata, id: row.id, createdAt: row.created_at,
    beforeImage: `/api/makeovers/${row.id}/image/before`,
    afterImage: `/api/makeovers/${row.id}/image/after`,
  };
}

export async function supabaseFetch(path: string, init: RequestInit = {}) {
  const config = supabaseConfig();
  if (!config) throw new Error("Supabase is not configured.");
  return fetch(`${config.url}${path}`, {
    ...init, cache: "no-store",
    headers: { ...config.headers, ...Object.fromEntries(new Headers(init.headers).entries()) },
  });
}

export const imagePath = (id: string, kind: "before" | "after") => `/storage/v1/object/${bucket}/${id}/${kind}.jpg`;

export async function getRow(id: string): Promise<SavedRow | null> {
  const response = await supabaseFetch(`/rest/v1/makeovers?id=eq.${id}&select=id,created_at,is_public,metadata&limit=1`);
  if (!response.ok) throw new Error("Could not load makeover.");
  const rows = await response.json() as SavedRow[];
  return rows[0] ?? null;
}

export async function removeImages(id: string, kinds: ("before" | "after")[]) {
  return supabaseFetch(`/storage/v1/object/${bucket}`, {
    method: "DELETE", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ prefixes: kinds.map(kind => `${id}/${kind}.jpg`) }),
  });
}
