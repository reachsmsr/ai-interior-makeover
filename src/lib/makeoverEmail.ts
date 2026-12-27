// Email clients reliably support table layouts and inline styles.
function escapeHtml(value: unknown, limit = 1000) {
  return (typeof value === "string" || typeof value === "number" ? String(value) : "")
    .slice(0, limit)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function entries(value: unknown): Record<string, unknown>[] {
  return Array.isArray(value)
    ? value.slice(0, 12).filter((item) => item && typeof item === "object")
    : [];
}

function searchLink(base: string, query: unknown) {
  return base + encodeURIComponent(typeof query === "string" ? query.slice(0, 200) : "");
}

export function makeoverEmailHtml(kit: Record<string, unknown>, makeoverUrl?: string) {
  const scores = entries(kit.auditScores).map((score) => `
    <tr><td style="padding:12px 0;border-bottom:1px solid #e5ddd3;">
      <strong style="color:#343b36;">${escapeHtml(score.label, 100)}</strong>
      <span style="color:#76583c;"> · ${escapeHtml(score.score, 3)}/100</span>
      <br><span style="font-size:14px;color:#625b53;">${escapeHtml(score.note, 350)}</span>
    </td></tr>`).join("");
  const actions = entries(kit.actionPlan).map((item) => {
    const category = ["keep", "move", "buy"].includes(String(item.category)) ? String(item.category) : "plan";
    const pinterest = searchLink("https://www.pinterest.com/search/pins/?q=", item.pinterestQuery);
    const shop = searchLink("https://www.google.com/search?tbm=shop&q=", item.title);
    return `
      <tr><td style="padding:16px 0;border-bottom:1px solid #e5ddd3;">
        <span style="font-size:11px;letter-spacing:2px;color:#76583c;text-transform:uppercase;">${category}</span>
        <br><strong style="font-size:18px;color:#343b36;">${escapeHtml(item.title, 160)}</strong>
        <br><span style="font-size:14px;color:#625b53;">${escapeHtml(item.reason, 350)}</span>
        <br><span style="font-size:14px;color:#76583c;">${escapeHtml(item.estimatedCost, 80)}</span>
        <br><a style="color:#45594c;text-decoration:underline;" href="${escapeHtml(pinterest, 1000)}">Pinterest inspiration</a>
        ${category === "buy" ? ` &nbsp;·&nbsp; <a style="color:#45594c;text-decoration:underline;" href="${escapeHtml(shop, 1000)}">Shop this item</a>` : ""}
      </td></tr>`;
  }).join("");

  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
<body style="margin:0;padding:0;background-color:#eee8df;font-family:Arial,Helvetica,sans-serif;color:#343b36;">
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#eee8df;">
<tr><td align="center" style="padding:24px 10px;">
<table role="presentation" width="620" cellspacing="0" cellpadding="0" style="width:100%;max-width:620px;background-color:#fffdf9;border:1px solid #ded5c9;">
  <tr><td style="padding:28px 28px 24px;background-color:#3e4642;color:#f5f0ea;">
    <div style="font-size:12px;letter-spacing:4px;">ARTISLOFT</div>
    <h1 style="font-family:Georgia,serif;font-size:30px;font-weight:normal;line-height:1.2;margin:14px 0 6px;">${escapeHtml(kit.roomName, 120)}</h1>
    <div style="font-size:14px;color:#e1d4c2;">${escapeHtml(kit.styleLabel, 120)} · ${escapeHtml(kit.budgetTier, 30)} budget</div>
  </td></tr>
  <tr><td style="padding:24px 28px;">
    <h2 style="font-family:Georgia,serif;font-size:24px;font-weight:normal;margin:0 0 10px;">Your makeover</h2>
    <p style="font-size:16px;line-height:1.6;color:#625b53;margin:0 0 20px;">${escapeHtml(kit.summary, 1500)}</p>
    ${makeoverUrl ? `<p style="margin:0 0 20px;"><a href="${escapeHtml(makeoverUrl, 2000)}" style="display:inline-block;background-color:#3e4642;color:#ffffff;padding:12px 18px;text-decoration:none;font-size:15px;">View your makeover</a></p>` : ""}
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#f3ede4;">
      <tr><td style="padding:14px;font-size:15px;color:#45594c;">Room score &nbsp; <strong>${escapeHtml(kit.overallScoreBefore, 3)} → ${escapeHtml(kit.overallScoreAfter, 3)}/100</strong> &nbsp; <span style="font-size:12px;">Projected</span></td></tr>
    </table>
    <h2 style="font-family:Georgia,serif;font-size:24px;font-weight:normal;margin:24px 0 4px;">Room audit</h2>
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="font-size:16px;line-height:1.5;">${scores}</table>
    <h2 style="font-family:Georgia,serif;font-size:24px;font-weight:normal;margin:24px 0 4px;">Keep, move &amp; buy</h2>
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="font-size:14px;line-height:1.5;">${actions}</table>
  </td></tr>
  <tr><td style="padding:16px 28px;background-color:#f3ede4;font-size:12px;color:#625b53;">Artisloft · Interior Makeover Studio</td></tr>
</table>
</td></tr></table></body></html>`;
}
