# Artisloft · Demo implementation plan

The demo uses the existing warm editorial Next.js studio and its three-step flow. Gemini is the default provider, with OpenAI and OpenRouter selectable through server configuration.

| Scope | Implementation |
| --- | --- |
| Instant walkthrough | Three bundled before/after pairs, room audits and fixed action plans. Sample assets are served with the app. |
| Brief | Photo upload and drag-and-drop, text or browser-native dictation, renter-safe mode, budget tiers, style presets and a Pinterest screenshot. |
| Live audit | Selected provider’s vision API with a structured room audit, palettes and budget-aware Keep / Move / Buy suggestions. |
| Live redesign | The selected provider’s image editing API takes the room and optional inspiration photo. Follow-up edits start from the latest render. |
| Results | Pointer and keyboard comparison, action plan with Pinterest and shopping links, and browser-local sample checklist. Unavailable live results show a status and preserve the original photo or previous render. |
| Export | Download the JSON makeover kit locally. Optional n8n POST webhook for downstream delivery. |
| Hosting | Local production build or Vercel. Supabase, accounts, shareable result URLs and a public gallery are outside the demo scope. |

## Two-minute run of show

1. Open the studio, select a sample and click **Preview Sample**. Drag the handle across the room.
2. Open the audit and action plan. Check an item and point out the budget estimates and Pinterest searches.
3. Open **Send Kit** and download the JSON. If an n8n webhook is configured, send the kit when ready.
4. For the live portion, run a room photo and short brief once before presenting to verify credits, model access and timing. Keep the bundled studio open for the on-stage walkthrough.
