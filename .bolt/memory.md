# Project memory

## Product intent & audience

- Room makeover / interior design app built in Next.js ("Makeover Studio"). Users upload a room photo and get an AI-powered room audit and redesign plan.
- Core flow (from an external Antigravity implementation plan the user is resuming): checkpoints — CP2 = live Gemini Vision room audit via `/api/analyze`; CP3 = `/api/redesign` generating an "After" room image with a "Tweak This" follow-up loop.
- Audience: likely consumers/DIY redecorators; features include Renter Mode (no permanent changes), budget tier (budget-aware pricing), and voice-prompt input.

## Brand personality & voice

- Helpful, encouraging DIY-assistant tone; guided, action-oriented (audit → diagnosis → Keep/Move/Buy plan).

## Visual design & UX direction

- Studio page with photo upload → generated audit card showing scores, color swatches, diagnosis, and a Keep/Move/Buy action plan.
- Action plan items include Pinterest inspiration links and shopping links.
- Graceful fallback UX: without a `GEMINI_API_KEY`, the studio renders a curated sample audit with a banner prompting key setup in `.env.local`.
- Interactive "Tweak This" refinement loop planned for the redesign (CP3).

## Decisions, constraints & rationale

- AI backend: Google Gemini Vision via Next.js API routes (`/api/analyze`); key stored in `.env.local` as `GEMINI_API_KEY` — never hardcode; keep secure.
- Renter Mode, budget tier, and voice prompt are all passed into the AI prompt so analysis respects them.
- Checkpoint 2 verified complete (build compiles cleanly); CP3 is the agreed next step.

## Open questions & assumptions

- Assumed user wants to continue from CP2 (done) straight into CP3 (`/api/redesign` + Tweak This loop) — confirmation pending.
- Exact image-generation model/provider for CP3 not yet decided.
- Voice prompt capture UX details beyond passing text to the API are unspecified.