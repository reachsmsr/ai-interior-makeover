# Project memory

## Product intent & audience

- Room makeover / interior design app in Next.js ("Makeover Studio"). Users upload a room photo and get an AI room audit plus a redesign.
- Resuming from an external Antigravity plan with checkpoints: CP2 = Gemini Vision audit via `/api/analyze` (done); CP3 = `/api/redesign` "After" image + "Tweak This" loop (done); CP4 = n8n "Send Makeover Kit" hookup (next).
- Audience: consumers/DIY redecorators; features include Renter Mode, budget tier, and voice-prompt input.

## Brand personality & voice

- Helpful, encouraging DIY-assistant tone; guided, action-oriented (audit → diagnosis → Keep/Move/Buy plan).

## Visual design & UX direction

- Studio page: photo upload → audit card (scores, color swatches, diagnosis, Keep/Move/Buy plan with Pinterest/shopping links).
- Compare Before/After slider shows AI-rendered "After" image; spinner veil with "Painting your After image..." while generating (10–20s typical).
- "Tweak This" refine bar under slider re-renders the image with the tweak directly (no full audit rerun); button disables while rendering.
- Graceful fallbacks: sample audit without a Gemini key (with `.env.local` setup banner); sample "After" image with explanatory banner if image generation fails.

## Decisions, constraints & rationale

- AI backend: Google Gemini via Next.js API routes — `/api/analyze` (audit) and `/api/redesign` (image generation + tweaks). Renter-Safe Mode respected in rendering: no permanent wall changes, only reversible items (rugs, lighting, plants, furniture).
- `GEMINI_API_KEY` stored in `.env.local` — never hardcode; uploaded photos go only to Gemini calls.
- User photo is sent to the image model with the audit's design direction; tweaks preserve camera angle and layout.
- CP3 verified to compile; live image generation untested without a user key.

## Open questions & assumptions

- CP3 image flow needs live verification once the user's key is set; watch for preview issues.
- CP4 (n8n "Send Makeover Kit") is next per plan — webhook/automation details not yet specified.
- Voice prompt capture UX details beyond passing text to the API remain unspecified.