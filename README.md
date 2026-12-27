# Artisloft · Interior Makeover Demo

A guided room makeover studio with photo uploads, voice or written briefs, renter-safe mode, budgets, style presets and optional Pinterest moodboards. The reveal includes a before/after slider, room audit and Keep / Move / Buy checklist.

## Run locally

```sh
npm ci
cp .env.example .env.local
npm run dev
```

If you already have an `.env.local`, edit it instead of copying over it. Open [localhost:3000/#studio](http://localhost:3000/#studio). Choose a bundled living room, kitchen or bedroom photo and continue to style it. These unfurnished images are stored in `public/samples/rooms`. Select **View Finished Example** for a prebuilt walkthrough without API credentials. Live customization requires the configured AI provider.

## Choose an AI provider

Set `AI_PROVIDER` and the matching key in `.env.local`. Restart the development server after changes. Only the selected provider is called.

| Provider | Setting | Key |
| --- | --- | --- |
| Google AI Studio (default) | `AI_PROVIDER=gemini` | `GEMINI_API_KEY` |
| OpenAI | `AI_PROVIDER=openai` | `OPENAI_API_KEY` |
| OpenRouter | `AI_PROVIDER=openrouter` | `OPENROUTER_API_KEY` |

For example, set `AI_PROVIDER=gemini` and `GEMINI_API_KEY` to your Google AI Studio key. Get a key from [Google AI Studio](https://aistudio.google.com/apikey), [OpenAI Platform](https://platform.openai.com/api-keys), or [OpenRouter](https://openrouter.ai/settings/keys). Keep keys out of source control and browser code.

Each provider has separate vision and image model settings in `.env.example`. Copy the model settings into `.env.local` or Vercel environment variables. The selected provider requires both model settings. Vision models must accept images and return structured JSON. Image models must support editing reference images. OpenRouter uses its chat API for audits and dedicated Images API for edits. Provider availability, quotas and prices vary by account and model. Google image generation may require a billing-enabled project even when text or vision requests have free quota. OpenRouter and OpenAI may require credits or model access. Check the provider dashboards before live use.

- [Google image generation](https://ai.google.dev/gemini-api/docs/image-generation)
- [OpenAI image edits](https://developers.openai.com/api/reference/resources/images/methods/edit)
- [OpenRouter image generation](https://openrouter.ai/docs/guides/overview/multimodal/image-generation)

Choose a sample or upload a JPG, PNG or WebP, then select **Continue to Style → Generate Makeover**. **Tweak This** edits the latest render. Browser speech recognition depends on browser support and microphone permission. When unavailable, the mic records up to two minutes and transcribes English locally in overlapping chunks with Whisper Tiny. The model downloads on first use from Hugging Face and is cached by the browser. Local transcription requires no API key or credits. Microphone capture requires HTTPS or localhost. Typed briefs remain available.

The example OpenRouter image model is Google Gemini 3.1 Flash Image. Set `OPENROUTER_IMAGE_MODEL` to another editing model if needed. `OPENROUTER_IMAGE_QUALITY` applies to GPT Image 2 models. [OpenRouter cost comparison](https://openrouter.ai/blog/insights/image-generation-models-compared/)

## Export and email

**Download JSON backup** saves the images, audit, action plan and links in a portable file. It can be archived or consumed by another application.

**Email makeover summary** sends the kit and recipient to the configured n8n workflow. The included [email workflow](workflows/artisloft-email.json) sends an HTML email containing the room summary, audit scores and Keep / Move / Buy recommendations with Pinterest and shopping links.

1. Import the workflow into n8n.
2. In the **Email makeover summary** node, set your sender address and select an SMTP credential.
3. Activate the workflow and copy the production URL from **Receive makeover kit**.
4. Set `N8N_WEBHOOK_URL` to that URL in `.env.local` or Vercel and restart or redeploy.

The webhook receives the full kit including images. The webhook also receives `emailHtml`, a formatted email with the room summary, scores and shopping links. Set the n8n Send Email node to HTML and its HTML field to `={{ $json.body.emailHtml }}`. Keep the webhook private and restrict access before exposing the app publicly. Email delivery depends on the configured SMTP service.

## Build and host

```sh
npm run lint
npm run build
npm start
```

See [the Vercel deployment guide](VERCEL_DEPLOYMENT.md) for setup and a release checklist. Keep the demo deployment private when enabling paid credentials. Bundled samples work without environment variables. The checklist uses browser-local storage. Supabase is optional for saved makeovers and sharing.

See [the implementation plan](IMPLEMENTATION_PLAN.md) for the walkthrough.

## Save, share and gallery with Supabase

These features are optional. Without Supabase, the studio still works and the save/gallery endpoints show a setup message.

1. Create a project in [Supabase](https://supabase.com/dashboard).
2. Run [supabase/schema.sql](supabase/schema.sql) in the project's SQL Editor. It creates the makeovers table and a private image bucket.
3. Set `SUPABASE_URL` to the project URL and `SUPABASE_SERVICE_ROLE_KEY` to the server's secret key (or legacy service_role key) in `.env.local`. Never use a publishable/anon key here or expose the secret in a `NEXT_PUBLIC_` variable. See [Supabase API keys](https://supabase.com/docs/guides/getting-started/api-keys).
4. Restart the server. On Vercel, set both variables in the project's Environment Variables and redeploy.

At the reveal, choose **Save / Share**, then **Save and create link**. Anyone with the link can view both photos, the audit and action plan. The link is unlisted by default. Select the gallery checkbox before saving to publish it at [the gallery](/gallery). The gallery shows the 24 most recent published makeovers. The **Saved on this browser** tab remembers up to 50 links locally.

This demo has no accounts or access control for creating saves. Keep the deployment private or add authentication, rate limiting and moderation before opening it to the public. Photos are stored in Supabase and remain there until removed. Unlisted links can be forwarded.

For a local integration check without Supabase credentials, run `npm run build` followed by `node scripts/test-makeover-storage.mjs`. This uses a local mock and does not verify your hosted Supabase project.

### Makeover links in email

In **Send Kit**, select **Include a shareable makeover link**. An existing saved makeover is reused, or an unlisted one is saved before the email is sent. Anyone with the link can view the photos. The n8n webhook receives `makeoverUrl` and the existing `emailHtml` includes a **View your makeover** button. Keep the n8n Send Email node in HTML mode with `={{ $json.body.emailHtml }}` as its HTML field.

Set `ARTISLOFT_PUBLIC_URL` to the deployed site's origin in your server environment for links recipients can open. Without it the request origin is used, so local emails can contain a localhost link that other people cannot open.
