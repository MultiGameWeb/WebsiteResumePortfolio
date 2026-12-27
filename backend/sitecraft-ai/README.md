# SiteCraft AI + Website Data Backend

This backend is the shared API layer for customer websites.

## Storage model

- D1: customer/site data, leads, appointments and metadata.
- R2: images, PDFs/files and uploaded website media.
- Direct video uploads are limited to 50 MB per video.
- Website storage plans are separate from the platform products (Resume, Portfolio, PDF and PPT).
- Initial plan: 5 GB for ₹119/year.
- Storage validity: 365 days.
- Grace period: 7 days.
- After the grace period, stored website data/media can be automatically deleted according to the customer-facing policy. No recovery should be promised after deletion.

## Tenant isolation

Every customer record and asset is keyed by `site_id`. Never run cross-tenant queries. Public website forms may write only to the site's own lead endpoint. Admin operations must be authenticated before production launch.

## Cloudflare bindings

Add these bindings to the deployed Worker:

- D1 binding: `DB`
- R2 binding: `MEDIA_BUCKET`

Secrets/vars:

- `GEMINI_API_KEY` as a secret
- `SITE_API_TOKEN` only for the current prototype upload endpoints; replace with proper per-site authorization before production.

## API

- `GET /api/health`
- `POST /api/ai/generate`
- `GET /api/sites/:siteId/storage`
- `POST /api/sites/:siteId/leads`
- `POST /api/sites/:siteId/assets?kind=image|video`
- `DELETE /api/sites/:siteId/assets/:assetId`

The asset endpoint uses the site's storage quota and rejects direct video uploads over 50 MB.

## Important production hardening before real customer launch

Add authenticated customer/admin sessions, per-site write credentials, rate limiting/abuse protection, virus scanning or safe file policies, automated expiry cleanup, payment webhook handling, backups/export, and a proper public website origin allowlist.

## AI Website Generator (separate from templates)

The AI website generator is a second, independent customer path. It does NOT select or reuse the prebuilt template marketplace.

Flow:

1. Customer enters a plain-language request, for example: "Create a photography website for me."
2. Key 1 (Master) identifies the business and returns the dynamic details form.
3. Customer fills the required details.
4. Key 1 creates the design/site manifest.
5. Keys 2, 3 and 4 generate independent base parts with a small stagger so the three worker calls can run concurrently.
6. The backend assembles the site and Key 5 performs QA and returns the first feature suggestions.
7. The customer can add one feature at a time. The selected worker creates only the new feature package; the site is patched instead of regenerated from scratch.
8. Key 5 checks the updated version and supplies more suggestions.
9. Suggestions are filtered by backend state so installed or previously shown features are never repeated.
10. The backend, not Gemini, owns feature prices and the current customer total.

### Five Gemini secrets

Create five API keys in the same Google AI Studio project and store their values only as Cloudflare Worker secrets:

- GEMINI_API_KEY_1 — Master planner/intake
- GEMINI_API_KEY_2 — UI/Home specialist
- GEMINI_API_KEY_3 — Sections/content specialist
- GEMINI_API_KEY_4 — Functions/integrations specialist
- GEMINI_API_KEY_5 — QA/recommendations

Never commit the secret values to GitHub. The five keys are role-separated credentials; they do not create five independent project-level quota pools.

For a Cloudflare Worker, configure them with the secret mechanism (for example, `wrangler secret put GEMINI_API_KEY_1`) rather than putting the values in `wrangler.toml`.

### AI builder endpoints

- `GET /api/ai-builder/health`
- `POST /api/ai-builder/analyze` — prompt → dynamic intake form + job ID
- `POST /api/ai-builder/build-base` — details → base site + preview + first suggestions
- `GET /api/ai-builder/status/:jobId` — current version/price/state
- `POST /api/ai-builder/add-feature` — add one feature incrementally
- `POST /api/ai-builder/suggestions` — request the next non-repeating suggestions

### Pricing control

Base AI website price is currently `₹499`. Add-on prices are defined only in `ai-feature-catalog.js`. Gemini may recommend feature IDs, but it cannot set or modify prices.

The current catalog contains 50+ configurable features and can be edited without changing the core generation flow.

### Important deployment note

The code is pushed as the backend architecture and remains safe to deploy without API keys, but the Worker will report missing Gemini/D1 bindings until the Cloudflare secrets and D1 migration are configured.

The existing template marketplace remains a separate path in the frontend. Do not replace its template registry or rendering engine with this AI workflow.

## Resume AI ("Create with AI" in the Resume Builder)

Reads an old resume (PDF, photo or pasted text) and returns the details in the shape the Resume Builder uses. The builder's own templates do the design; the AI only copies facts and never invents them. The file is sent to Gemini to be read and is not stored.

Routes (`resume-ai.js`):

- `GET /api/resume-ai/health` shows which settings exist (true/false only, never the values).
- `POST /api/resume-ai/import` with `{ text?, file?: { mimeType, data } }` and header `X-AI-Token`.

Worker secrets and variables:

| Name | Kind | Purpose |
|---|---|---|
| `RESUME_GEMINI_API_KEY` | secret | Gemini key used only for this feature, so its cost is separate |
| `AI_TEST_TOKEN` | secret | Access code while testing. If it is not set, the AI stays switched off |
| `RESUME_AI_DAILY_LIMIT` | variable | Calls per day across everyone, default 50 |
| `RESUME_GEMINI_MODEL` | variable | Optional model name (default: cheap model first, a stronger one as fallback) |
| `RESUME_AI_ALLOWED_ORIGINS` | variable | Optional, comma separated allowed sites |

Set the secrets in Cloudflare (Worker, Settings, Variables and Secrets) or with `wrangler secret put RESUME_GEMINI_API_KEY`. Never commit a key. For local runs put them in `.dev.vars`, which is git-ignored.

Daily calls are counted in D1 (table `resume_ai_usage`, created on first use). Without the `DB` binding the AI refuses to run, so a missing counter can never mean unlimited spending.

Access is decided in one function, `checkAiAccess` in `resume-ai.js`. When login and payment exist, replace it (check the signed-in user and take a credit); the rest of the file stays the same.

To test: set the three secrets, open `/api/resume-ai/health` and check all values are `true`, then open the Resume Builder, choose "Create with AI" and enter the access code.

## AI Text to Voice (`voice-studio.html`)

Telugu-first text to speech for creators. The voice comes out in the language the user pastes. Code: `voice-studio.js`, routes under `/api/voice/`.

- `GET /api/voice/config` styles, accents, packs, whether payments are on
- `POST /api/voice/wallet` `{ token?, lookupOnly? }` gets or creates the browser's wallet (new wallets get free words)
- `POST /api/voice/generate` `{ token, text, style, voice, dialect }` returns `audio/wav`; headers `X-Words-Used`, `X-Words-Left`
- `POST /api/voice/rewrite` / `translate` free text tools (40 per wallet per day)
- `POST /api/voice/report` saves a report about a voice (Play Store AI content rule)
- `POST /api/voice/order` / `verify` / `recover` Razorpay word packs
- `POST /api/voice/grant` (`Authorization: Bearer ADMIN_TOKEN`) `{ token?, words }` adds words, e.g. after a WhatsApp/UPI payment

Engines: Normal, Narration and News use Sarvam Bulbul for Indian scripts; acting styles and accents use Gemini 3.8 Flash TTS; English/other scripts use Gemini Flash-Lite TTS. If one key is missing the other engine is used where it can. If a Gemini model fails (busy, down, no audio), the other Gemini TTS model (Flash ↔ Flash-Lite, separate limits) makes that chunk. When credits run out it stops at once instead of retrying. Wallets in `VOICE_TEST_WALLETS` see an owner banner with problems from the last 24 hours.

| Name | Kind | Purpose |
|---|---|---|
| `SARVAM_API_KEY` | secret | Sarvam Bulbul voice |
| `VOICE_GEMINI_API_KEY` | secret | Gemini voice + rewrite/translate (separate key so its cost is separate) |
| `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET` | secret | buying packs (free words work without them) |
| `VOICE_FREE_WORDS` | variable | free words per new wallet, default 300 |
| `VOICE_DAILY_WORD_LIMIT` | variable | words per day across everyone, default 20000 (spending cap) |
| `ELEVENLABS_API_KEY` | secret | ElevenLabs key for the premium owner voice (BotCraft). Without it the owner mic uses the phone voice typing |
| `ELEVENLABS_STT_MODEL` | variable | optional, default `scribe_v1` |
| `ELEVENLABS_DAILY_LIMIT` | variable | owner voice messages per shop per day, default 150 (spending cap) |
| `BOTCRAFT_IMAGE_GEMINI_API_KEY` | secret | Optional key for the BotCraft photo studio (clean studio photos). Falls back to `BOTCRAFT_GEMINI_API_KEY` |
| `BOTCRAFT_IMAGE_MODEL` | variable | optional, default `gemini-2.5-flash-image` |
| `BOTCRAFT_STUDIO_DAILY_LIMIT` | variable | clean-ups per shop per day, default 20 (spending cap) |
| `BOTCRAFT_FREE_REPLIES` | variable | free AI replies for every new shop, default 200. Set 0 to give none |
| `BOTCRAFT_VOICE_REPLY` | variable | set to `off` to stop the spoken answer in the customer voice chat (the text answer still comes). The spoken answer uses `VOICE_GEMINI_API_KEY` (or `BOTCRAFT_GEMINI_API_KEY` when it is not set) and, for Indian languages, `SARVAM_API_KEY` when set |
| `BOTCRAFT_SHOP_DAILY_REPLIES` | variable | customer AI questions per shop per day, default 500 (abuse protection) |
| `BOTCRAFT_VISITOR_DAILY_REPLIES` | variable | customer AI questions per visitor per shop per day, default 40 |
| `VOICE_FREE_WALLETS_PER_IP` | variable | free wallets per IP per day, default 2 |
| `VOICE_DISABLED` | variable | `true` switches the studio off |
| `VOICE_PAYMENTS` | variable | `off` holds buying packs while testing (free words and `/grant` still work) |
| `VOICE_TEST_WALLETS` | variable | wallet codes (comma separated) whose "Buy" adds the pack free, for the owner's testing |
| `TELEGRAM_BOT_TOKEN`, `TELEGRAM_CHAT_ID` | secret | optional: voice problems (credits ran out, rate limit, Google down) are sent to Telegram, at most every 30 min per kind |
| `VOICE_TTS_MODEL_FLASH`, `VOICE_TTS_MODEL_LITE`, `VOICE_TEXT_MODEL`, `SARVAM_TTS_MODEL` | variable | optional model overrides |

Prices are set only in `PRICES` in `voice-studio.js`, per currency: India pays INR, the UK GBP, EU/EEA countries EUR and everyone else USD (from Cloudflare's visitor country; the server picks it, not the browser). Non-INR payments need International Payments switched on in the Razorpay dashboard. 27 styles in 4 groups and 47 accents (Indian regions, US, UK and more) are listed in `STYLES` and `DIALECTS`. Words: each word counts once, and every 8 letters count as at least one word. Max 800 words per voice. Failed voices give the words back. Tables (`voice_*` in `DB`) are created on first use. The text is not stored, except text attached to a report.

To switch on: `wrangler secret put SARVAM_API_KEY` and `wrangler secret put VOICE_GEMINI_API_KEY`, deploy, then open `/api/voice/config` and check `enabled: true`.

## Auto hosting (customer websites)

`hosting.js` publishes a customer's website from the success page and serves it at
`https://<worker-host>/s/<slug>/`. Uses the existing `DB` (sitecraft-db) binding. Tables
(`hosted_sites`, `hosted_files`, `hosted_publish_log`) are created on first use.

- `POST /api/hosting/publish` `{templateId, data, selected, slug, editKey?}` → `{slug, url, editKey}`.
  The template code is fetched by the Worker from `HOSTING_SOURCE_BASE` (default: this repo's
  `main` branch on raw.githubusercontent.com). The browser never sends HTML or code.
- `GET /api/hosting/check?slug=...` → whether an address is free, with a suggestion.
- Uploaded photos (data: URLs in the details) are stored as files, max 1.9 MB each, 40 files, 20 MB per site.
- First publish returns a secret edit key; only its hash is stored. Updates need the key.

Optional variables:

| Variable | Meaning |
|---|---|
| `HOSTING_DOMAIN` | e.g. `mysites.in`. With a wildcard route `*.mysites.in/*` to this Worker, sites also open at `https://<slug>.mysites.in/`. |
| `HOSTING_DAILY_LIMIT` | New sites per IP per day (default 10). |
| `HOSTING_DISABLED` | `true` switches publishing off. |
| `HOSTING_REQUIRE_PAYMENT` | `true` refuses publishing (402) until payment verification is added. |
| `HOSTING_ALLOWED_ORIGINS` | Extra origins allowed to call the publish API (BotCraft's allowed origins are always allowed). |

Switch a site off or on: owner dashboard (`control/`) → **Published sites** → Switch off / Switch on.

### One-year hosting

Each published site gets `expires_at` = first publish + 365 days. After that the site keeps
working for a 7-day grace week (the customer only learns about the grace week once the year has
ended), then visitors see "not available" and updates are refused until it is renewed. Renew in
the owner dashboard: Published sites → **Extend 1 year** (extends from the later of today or the
current end date). The checkout's hosting price is `HOSTING_COST_PER_YEAR × 1.75` in `core/checkout.js`.

## Executive call requests

`callbacks.js`: `POST /api/requests/callback` is sent by the success page when the customer asked for
a domain or online payments at checkout (and by the renewal button). Owner dashboard → **Call
requests** lists them newest first, refreshes every minute, and shows a count in the tab title.

## Photo storage in R2 (optional)

Photos are stored in the D1 database until an R2 bucket is connected. D1 is fine for testing, but R2 is the place for many shops and the 5 GB per shop in the packages.

1. Create the bucket: `wrangler r2 bucket create botcraft-photos`
2. In `wrangler.toml`, remove the leading `#` from the `[[r2_buckets]]` block (binding `BOTCRAFT_PHOTOS`) and deploy.
3. New photos now go to R2 (the D1 row keeps only the details). Photos already in D1 keep working.
4. Move the old ones with the admin key, repeating until `remaining` is 0 (20 photos per call by default, 50 at most):
   ```bash
   curl -X POST https://<worker>/api/admin/photos -H "Authorization: Bearer <ADMIN_TOKEN>" -H "Origin: <an allowed origin>" -H "Content-Type: application/json" -d '{"action":"migrate"}'
   ```
   `GET /api/admin/photos` shows how many photos are in D1 and in R2. A photo is emptied in D1 only after its file is safely in R2, and the step is safe to repeat.

Deleting a photo, an item, a customer request or replacing a main or owner photo also deletes the file in R2.

## Website template payment

`site-pay.js` takes ₹599 per website through Razorpay. `RAZORPAY_KEY_ID` and `RAZORPAY_KEY_SECRET` (secrets, shared with Text to Voice) switch it on; `SITE_PAYMENTS="off"` holds it. While it is on, `/api/hosting/publish` creates a new website only for a paid order that no other website has used; updates with the edit key stay free. While it is off, the checkout asks customers to order on WhatsApp.

The AI video watermark pass stays off unless `AIVIDEO_PAYMENTS="on"`, and BotCraft payment stays off unless `BOTCRAFT_PAYMENTS="on"`.

Test: `node tests/sitepay.test.mjs`
