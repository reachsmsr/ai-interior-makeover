# Deploy Artisloft to Vercel

## Before deploying

1. Run `npm ci`, `npm run lint`, and `npm run build` from the repository root.
2. Run `node scripts/test-makeover-storage.mjs` after building to check the local mock storage and email integration.
3. Confirm `.env.local`, `.env.rtf`, and other secret files are ignored and have never been committed. Rotate any keys that were committed previously. Commit the application, lockfile, `.npmrc`, and `.env.example` only with blank example secrets.

## Vercel setup

1. Push the repository to your Git provider. In Vercel, choose **Add New → Project**, import the repository and select the repository root.
2. Choose **Next.js** as the framework. Use the default build command `npm run build` and install command `npm ci`. Keep `.npmrc` in the repository. Select Node.js 26.x to match the tested local major version.
3. Add the following server-side Environment Variables for Production and, if testing previews, Preview. Use your own values. Never prefix secrets with `NEXT_PUBLIC_`.

   | Variable | Value |
   | --- | --- |
   | `AI_PROVIDER` | `openrouter` |
   | `OPENROUTER_API_KEY` | Your OpenRouter key |
   | `OPENROUTER_VISION_MODEL` | `google/gemini-3.1-flash-lite` |
   | `OPENROUTER_IMAGE_MODEL` | `google/gemini-3.1-flash-image` |
   | `SUPABASE_URL` | Your Supabase project URL |
   | `SUPABASE_SERVICE_ROLE_KEY` | Supabase secret or legacy service_role key |
   | `N8N_WEBHOOK_URL` | Active n8n production webhook URL |
   | `ARTISLOFT_PUBLIC_URL` | Full public site origin, such as `https://your-project.vercel.app` |

4. Run `supabase/schema.sql` in the Supabase SQL Editor if it has not already been run. Confirm the `makeovers` table and private `makeover-images` bucket exist.
5. Deploy. After the domain is assigned, set `ARTISLOFT_PUBLIC_URL` to the final origin and redeploy. Email links use this value. If using a custom domain, update it again.
6. The hackathon demo is publicly accessible. Set an OpenRouter key spending limit and monitor usage during judging.

## Verify the deployment

- Open `/#studio`, upload a room, generate an audit and image, and confirm the live provider is shown.
- Save an unlisted makeover, open its link in a second browser, and optionally publish a separate test to `/gallery`.
- Open **Send Kit** on both the studio and shared page. Send a test to an authorized address and verify the email link opens the deployed site.
- Test microphone permission over HTTPS and the typed brief fallback. Local transcription downloads a model on first use.
- Check Vercel Function Logs and n8n executions if a request fails.

## Limits and precautions

Vercel Functions normally accept up to 4.5 MB per request. The app compresses photos and caps each image data URL at 1.95 million characters. Large uploads can still fail during processing. Image generation can take up to 150 seconds in the provider client and the redesign route requests a 180-second maximum. Check the project's function limits and Fluid compute settings. Provider credits, quotas and model access are separate from Vercel.

API endpoints are public and can consume paid AI credits, write storage or trigger email. OpenRouter spending limits cover AI usage only. Monitor Supabase and n8n usage too. Add rate limiting and appropriate abuse controls for a broader launch. Unlisted links allow anyone who possesses the link to view the saved photos.

Vercel Hobby is intended for personal or non-commercial use. Check the current plan terms and usage limits for your project.
