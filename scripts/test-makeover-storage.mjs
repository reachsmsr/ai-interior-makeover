// Run after npm run build. Uses a local Supabase mock and no external credentials.
import assert from "node:assert/strict";
import http from "node:http";
import { spawn } from "node:child_process";
import sharp from "sharp";

const objects = new Map();
const rows = new Map();
let webhookPayload;
const mock = http.createServer(async (req, res) => {
  const url = new URL(req.url, "http://localhost");
  const chunks = [];
  for await (const chunk of req) chunks.push(chunk);
  const body = Buffer.concat(chunks);
  const json = value => { res.setHeader("Content-Type", "application/json"); res.end(JSON.stringify(value)); };
  if (url.pathname === "/test-webhook" && req.method === "POST") {
    webhookPayload = JSON.parse(body);
    return json({ ok: true });
  }
  if (req.headers.apikey !== "sb_secret_test_server_key") { res.statusCode = 401; return res.end(); }
  if (url.pathname === "/rest/v1/makeovers") {
    if (req.method === "POST") { const row = JSON.parse(body); row.created_at = new Date().toISOString(); rows.set(row.id, row); res.statusCode = 201; return res.end(); }
    let result = [...rows.values()];
    const id = url.searchParams.get("id");
    if (id) result = result.filter(row => row.id === id.slice(3));
    if (url.searchParams.has("is_public")) result = result.filter(row => row.is_public);
    return json(result);
  }
  if (url.pathname.startsWith("/storage/v1/object/makeover-images/")) {
    const path = url.pathname;
    if (req.method === "POST") { objects.set(path, body); return json({}); }
    if (!objects.has(path)) { res.statusCode = 404; return res.end(); }
    res.setHeader("Content-Type", "image/jpeg"); return res.end(objects.get(path));
  }
  res.statusCode = 404; res.end();
});
await new Promise(resolve => mock.listen(0, "127.0.0.1", resolve));
const port = mock.address().port;
const appPort = 3199;
const app = spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "-p", String(appPort), "-H", "127.0.0.1"], {
  env: { ...process.env, SUPABASE_URL: `http://127.0.0.1:${port}`, SUPABASE_SERVICE_ROLE_KEY: "sb_secret_test_server_key", N8N_WEBHOOK_URL: `http://127.0.0.1:${port}/test-webhook`, ARTISLOFT_PUBLIC_URL: "https://artisloft.example" },
  stdio: ["ignore", "pipe", "pipe"],
});
let output = "";
app.stdout.on("data", chunk => { output += chunk; });
app.stderr.on("data", chunk => { output += chunk; });
const base = `http://127.0.0.1:${appPort}`;
try {
  let ready = false;
  for (let i = 0; i < 100; i++) {
    try { if ((await fetch(base + "/gallery")).ok) { ready = true; break; } } catch {}
    if (app.exitCode !== null) break;
    await new Promise(resolve => setTimeout(resolve, 150));
  }
  assert.ok(ready, output);
  const image = "data:image/jpeg;base64," + (await sharp({ create: { width: 24, height: 24, channels: 3, background: "#bba090" } }).jpeg().toBuffer()).toString("base64");
  const result = { roomName: "Living room", styleLabel: "Japandi", budgetTier: "mid", beforeImage: image, afterImage: image, summary: "Test", auditScores: [], actionPlan: [] };
  async function save(isPublic) {
    const response = await fetch(base + "/api/makeovers", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ result, isPublic }) });
    assert.equal(response.status, 201, await response.clone().text());
    return (await response.json()).id;
  }
  const unlisted = await save(false);
  const published = await save(true);
  const gallery = await (await fetch(base + "/api/makeovers")).json();
  assert.deepEqual(gallery.items.map(item => item.id), [published]);
  const shared = await (await fetch(base + "/api/makeovers/" + unlisted)).json();
  assert.equal(shared.roomName, "Living room");
  const photo = await fetch(base + shared.afterImage);
  assert.equal(photo.status, 200);
  assert.equal(photo.headers.get("content-type"), "image/jpeg");
  assert.ok((await photo.arrayBuffer()).byteLength > 0);
  assert.equal((await fetch(base + "/api/makeovers/not-a-uuid")).status, 404);
  const email = await fetch(base + "/api/export-n8n", {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ ...result, recipient: "demo@example.com", sharedMakeoverId: unlisted }),
  });
  assert.equal(email.status, 200, await email.clone().text());
  assert.equal(webhookPayload.makeoverUrl, "https://artisloft.example/makeover/" + unlisted);
  assert.ok(webhookPayload.emailHtml.includes(webhookPayload.makeoverUrl));
  console.log("Mock integration passed: save, unlisted link, gallery, image proxy and email link.");
} finally {
  app.kill();
  mock.close();
}
