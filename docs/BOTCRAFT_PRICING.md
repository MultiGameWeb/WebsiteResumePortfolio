# BotCraft + website pricing (decided November 2026)

Older rule (cost plus 40%, then 40% again, x 1.96) was replaced in November 2026 by direct package prices and a cost + 30% rule for reply packs, below.

## Our cost per website
- Chatbot and web page creation: Rs 599, once.
- R2 storage (5 GB) and Cloudflare hosting: Rs 101 per year (a safe estimate; Cloudflare has no per-site fee, see below).

## Packages (website, chatbot, QR poster, owner chat and voice updates, hosting, 5 GB storage, AI replies included) (final, November 2026)
The owner of SiteCraft decided: the price of the build includes some AI replies, called "included replies" in marketing, so a new owner can try the assistant with real customers instead of buying a pack first. The cost of those replies is paid by the price: build price (Rs 999 / 1,499 / 1,999) plus the replies at Rs 0.20 each (our cost + about 30%).
| Package | Customer price | Build price | Included replies | Value at Rs 0.20 | Our cost of the replies |
|---|---|---|---|---|---|
| Starter, 1 year | Rs 1,099 | Rs 999 | 500 | Rs 100 | Rs 78 |
| Growth, 2 years (recommended) | Rs 1,699 | Rs 1,499 | 1,000 | Rs 200 | Rs 155 |
| Pro, 3 years | Rs 2,299 | Rs 1,999 | 1,500 | Rs 300 | Rs 233 |

Our cost of the build and hosting: Rs 700 / 801 / 902 (see above), so the margin on the build is unchanged (Rs 299 / 698 / 1,097) and the replies add about 30%.
Renewal after the term: Rs 199 per year (hosting and storage; our cost Rs 101).
Defined in backend/sitecraft-ai/botcraft-packs.js (PLANS) and checked by tests/pricing.test.mjs.
There is no online payment yet. After a shop pays, the admin adds the included replies to it (admin bot panel, add replies). Until then a new shop starts with a 20-reply test allowance (BOTCRAFT_FREE_REPLIES, default 20, about Rs 3 of AI) so the owner can try the assistant; it is not advertised.
Included replies are used like bought ones: text 1, photo or file 2, voice 3.

## Reply recharge packs (rule changed: our Gemini cost + 30%, rounded up to the next Rs 10)
Replies are not a subscription. They are usage packs the shop recharges when they run out. The owner page lists the packs and each Recharge button opens a WhatsApp message to SiteCraft (the replies are added by admin until online payment exists).

| Pack | Our estimated cost | Price |
|---|---|---|
| 5,000 replies | Rs 775 | Rs 1,010 |
| 10,000 replies | Rs 1,550 | Rs 2,020 |
| 25,000 replies | Rs 3,875 | Rs 5,040 |

How the cost was worked out (an estimate, to check against the real token log after use):
- Model gemini-3.1-flash-lite: $0.25 per 1M input tokens, $1.50 per 1M output tokens (https://ai.google.dev/gemini-api/docs/pricing). Fallback gemini-3.5-flash-lite: $0.30 and $2.50. Rs 90 to the dollar.
- A typical shop (60 items, 50 saved answers) sends about 5,700 tokens in and 200 out per reply, which is about Rs 0.155. A small shop (10 items) costs about Rs 0.08, a big shop (200 items) about Rs 0.30.
- Prices live in one file, backend/sitecraft-ai/botcraft-packs.js (REPLY_COST_RUPEES and PACK_MARGIN).
- Credits per answer: text 1, photo or file 2, voice 3 (BOTCRAFT_COST_PHOTO / _FILE / _VOICE). Voice also pays for speech output; Gemini TTS audio output is $9 (Flash) or $6 (Flash-Lite) per 1M tokens until 31 December 2026 and twice that from 1 January 2027, so the voice credits may need to go up to 4 then.
- Plain timing, address and phone questions are answered on the page for free (no AI).
- A big shop sends much more input per reply. Idea not built yet: send only the items that match the question to cut the cost by about half.
- Owner AI (setup chat, update chat AI helper, About text) is not charged from credits. It is counted and capped per shop per day (80, 40 and 6; BOTCRAFT_OWNER_AI_SETUP / _UPDATE / _ABOUT) and its tokens are saved in botcraft_owner_ai. Setup costs about Rs 15-30 per shop once.

## Not counted yet
- Payment gateway fee and GST.
- Custom domain (separate yearly cost, if the customer wants one).

## Cloudflare notes (checked November 2026)
- Workers paid plan: minimum $5 per month per account, not per website. Static asset requests are free. https://developers.cloudflare.com/workers/platform/pricing/
- R2: $0.015 per GB-month, 10 GB free per account, no egress fee. https://developers.cloudflare.com/r2/pricing

## Still to build
- Reply metering (token usage per reply), reply balance, recharge and the out-of-replies behaviour.
- Payment gate. The landing page (`ai-chatbots.html`) still says "Rs 1,999, 10,000 replies included" and must be updated.

## Premium owner voice (ElevenLabs)
The owner mic uses ElevenLabs Speech to Text when the Worker has the key. Cost is per minute of audio and is not in the package prices yet; it must be added (cost x 1.96) once the real ElevenLabs rate is known. The daily limit per shop (ELEVENLABS_DAILY_LIMIT, default 150) caps spending.

## Photo studio (AI clean studio photo)
Estimated Gemini cost about $0.039 per image (1,290 output tokens at $30 per million; not confirmed on the official page; check before pricing). At Rs 88 per dollar that is about Rs 3.4, so about Rs 7 per photo after the x 1.96 rule. Planned as a separate pack (for example 50 photos Rs 349, 100 photos Rs 699). Until payment exists it is free with a daily cap per shop. Retries cost again and are not in these numbers.

## Reply metering (built)
Each customer AI reply uses one credit; shops start with 200 free (BOTCRAFT_FREE_REPLIES). Tokens used are logged per shop per day (admin bot panel shows average tokens per reply), so the real Gemini cost per reply can be read after a few days of use and the pack prices set (cost x 1.96). Recharge is added by the admin until payment is built. Owner-side AI (setup chat, update chat, photo studio, voice) is not metered and is a cost to us.

## Voice to voice (customer chat)
Each voice exchange has two extra costs not in the token log yet: the recording the AI hears (audio input) and the spoken answer (speech output; Sarvam or Gemini speech). Check both on the official pricing pages and read a few days of real use before setting a price; today one exchange uses one reply credit.

## Optional cheaper AI for text replies (Groq), off by default
Gemini stays the main provider. Groq (an OpenAI-compatible API) can answer plain text questions only when ALL of these are true: the Worker has the secret `GROQ_API_KEY`, `BOTCRAFT_GROQ_MODE` is `english` (only questions that look like English) or `text` (every text-only question), and the question has no photo, file, recording or talk mode. Any Groq problem (error, timeout, bad JSON) makes Gemini answer as before; the customer sees no difference. Optional variable `GROQ_MODEL` (default `openai/gpt-oss-120b`). Voice, photo and file replies always use Gemini. The day's Groq replies are counted in `botcraft_usage.groq_replies`.
Published Groq rates (check the live page): GPT-OSS 120B $0.15 in / $0.60 out per 1M tokens, GPT-OSS 20B $0.075 / $0.30. On the typical reply that is about 45% cheaper than Gemini 3.1 Flash-Lite before reasoning tokens, and less after them.
Quality in Telugu and Hindi is the risk. Decide with the test first, without putting a key into production:
`GEMINI_API_KEY=... GROQ_API_KEY=... node backend/sitecraft-ai/tests/provider-eval.mjs` (a free Groq key is enough). It asks 40 customer questions (English, Telugu script, Telugu and Hindi in English letters, Hindi, an unknown item, an off-topic question, a prompt injection), writes a side-by-side report, and compares facts, language, honesty, tokens, time and cost. Read the Telugu and Hindi answers yourself. Only if Groq matches Gemini, add the key (`wrangler secret put GROQ_API_KEY`) and set `BOTCRAFT_GROQ_MODE`. If Telugu is weaker, use `english`.

## Ways the reply cost is cut without changing the quality (built)
1. Big shops send fewer item details. Over 30 items, only the up to 20 items most related to the question (and the last customer messages) are sent with all their details; every other item is still listed by name and price, so "do you have ...?" and price comparisons work. An item the customer is looking at is always in full. Smaller shops and voice questions are not cut. Measured on test shops: 200 items and 60 saved answers, the prompt is 46% smaller; 60 items and 50 answers, 22% smaller. Fewer tokens in means a lower cost on every reply of a big shop (about Rs 0.30 becomes about Rs 0.17).
2. Repeated first questions are answered from saved AI answers. When a visitor starts a chat with a plain text question that this shop has been asked before (for example "What are your timings?", "Any offers today?"), the saved answer is returned: instant, no Gemini cost and no credit used. The saved answer is tied to the whole prompt (shop information and rules), so any change by the owner makes old answers unused. Answers are kept 30 days, at most 300 per shop. Follow-up questions in a chat and anything with a photo, file or voice are always answered by the AI. Answers where the AI said it did not know are not saved.
3. Plain timings, address and phone questions, and greetings, thanks and goodbyes ("hi", "thank you", "bye", in English, Telugu or Hindi) are answered on the page with no AI and no credit.

## Hosting of a shop page (how it works now)
- There is no payment step yet. When a bot's setup is complete, its web page now goes live by itself, once (the owner gets the link in the chat and can change or unpublish it in "Manage my bot"). Switch off with BOTCRAFT_AUTO_PUBLISH="false". Hosting lasts 365 days from the first publish (HOSTING_DAYS); a 2 or 3 year plan, renewal and expiry handling are not built.
- The address is <shop>.<HOSTING_DOMAIN> when HOSTING_DOMAIN is set and a wildcard route points at the Worker, otherwise <worker address>/s/<shop>/.
- When payment exists: set HOSTING_REQUIRE_PAYMENT="true" so nothing is published before payment, and let the payment success step publish the page, add the plan's included replies and set the hosting years.
- Custom domain (for example balajielectronics.in): not built and not needed now. The shop owner buys it (about Rs 600-1,200 a year, not our cost) and we charge a separate setup fee; we would connect it by hand (Cloudflare custom hostname or DNS) when asked.

## What uses credits (decided November 2026: every AI call that costs us is paid by the shop)
One balance of credits pays for all AI work. Recharging is not only for customer replies.
| Work | Credits |
|---|---|
| Customer answer: text | 1 |
| Customer answer: photo or file | 2 |
| Customer answer: voice | 3 |
| Owner: AI helper in "Update with chat" (one change worked out) | 1 |
| Owner: "Write my About text" with AI | 2 |
| Owner: clean studio photo (AI image) | 25 (Rs 5; our cost Rs 3.5, $0.039 an image at Rs 90, checked on the official price page) |
Free (no AI call, no cost to us): price, stock count, hide or show, delete, rename, timings and shop information, sales, editing a saved answer by hand, simple changes the page works out itself in the update chat (basic mode), plain timing, address and phone questions from customers, greetings, and repeated first questions answered from a saved copy.
Included in the build price: the setup chat (about Rs 15-30 of AI per shop once), capped at 80 messages a day (BOTCRAFT_OWNER_AI_SETUP).
Credits are taken before the AI call and given back when it fails (or when a studio photo could not be made, or the About text was only a plain sentence from the facts). With no credits the owner sees why, and the update chat uses its free basic mode. Costs: BOTCRAFT_COST_OWNER_UPDATE / _ABOUT / _STUDIO. The owner page shows this list in the "AI replies" card, asks before an AI About text or a studio photo, and the update chat says how many credits an AI change used.

## Loss protection (built, November 2026)
Nothing may cost us more than it earns. What is in place, and what to set before real customers:
1. **Abuse before payment.** One internet connection can start 5 new assistants a day (BOTCRAFT_NEW_SHOPS_PER_IP) and send 300 setup messages a day (BOTCRAFT_SETUP_MSGS_PER_IP). The test allowance is 20 replies. Each setup chat is also capped per shop (80 a day).
2. **Launch mode: BOTCRAFT_REQUIRE_PAID="true".** A shop's web page (automatic or by the Publish button) goes live only after the admin marks it paid. Set this before launch. In the admin bot panel, "Mark as paid" with a plan adds the plan's replies, publishes the page (if the setup is complete) and sets the hosting years (1, 2 or 3). Doing it again for a renewal adds the replies again and extends the hosting. Without the setting (the default, for testing) pages still go live for free.
3. **Update helper cost.** Its prompt now sends only the saved answers related to what the owner wrote (at most 25, a few if none match); every item is still listed. A shop with 200 items and 120 answers sends about 40% of the answer text. 1 credit stays enough for a typical shop; the profit report shows if not.
4. **Studio photo: 25 credits (Rs 5).** Gemini 2.5 Flash Image costs $0.039 an image (checked on the official price page), about Rs 3.5, so Rs 5 keeps a margin of about 40% for retries and exchange-rate changes.
5. **PDF limits.** Customers: one PDF at a time, at most 1 MB and 10 pages (counted on the page and again on the server, which refuses a longer one with a clear message). Other file types are read as text (12,000 characters each).
6. **Profit report.** Admin, tab "Profit" (and in each bot's panel): for the last 30 days, credits used, what they are worth (Rs 0.20 each), our estimated AI cost (tokens at the published rates, voice answers Rs 0.25 each, studio photos Rs 3.6 each), the margin, and a LOSS flag, worst shops first. Rates can be changed with PROFIT_USD_TO_INR, PROFIT_IN_USD_PER_M, PROFIT_OUT_USD_PER_M, PROFIT_CREDIT_INR, PROFIT_VOICE_TTS_INR, PROFIT_STUDIO_INR. Replies answered by Groq are priced at Gemini rates (the tokens are not split by provider), which overstates their cost.
Not counted in the profit report: hosting and storage (Rs 101 a year, inside the package price), the payment gateway fee and GST, and the setup chat (inside the build price).
Still open: online payment, the 2027 text-to-speech price rise (voice may need 4 credits then), and checking the real tokens per reply after deployment.

## Text to Voice pricing (checked November 2026)
Packs (INR): 1K words Rs 49, 2K Rs 79, 5K Rs 179, 10K Rs 349, 25K Rs 849 (about Rs 34 to 49 per 1,000 words). 300 free words per wallet, 2 free wallets per internet connection a day, 20,000 words a day across everyone as a spending cap.
Our cost per 1,000 spoken words (Rs 90 to the dollar, 25 to 32 audio tokens a second, English 150 words a minute, Telugu worst case 110): Gemini Flash-Lite TTS $6 per 1M audio tokens until 31 December 2026 (Rs 5.4 to 9.4), Flash $9 (Rs 8.1 to 14.1). From 1 January 2027 Google doubles both (Flash up to Rs 28.3). Sarvam's price was not checked.
To keep a margin, words are charged by the engine a voice needs:
- Plain styles (Normal, Narration, News) in Indian languages use Sarvam: 1 word per word.
- Plain styles in other languages use Flash-Lite: 1 word per word (1.25 from 1 January 2027).
- Acting styles (Emotional, Horror, Comedy ...), accents, and Child, Teen, Young and Senior voices use Flash: 1.5 words per word (2 from 1 January 2027).
- Chinese, Japanese, Korean and Thai count 2 characters as 1 word.
The page shows the exact number of words before Make voice, and the rule in a hint. The rise date and the rates can be changed with VOICE_RATE_RISE_DATE, VOICE_MULT_FLASH and VOICE_MULT_LITE (the server tells the page which rates apply).
Worst case after the rise (25K pack, Telugu, Flash): Rs 34 x 2 = Rs 68 income per 1,000 spoken words against Rs 28.3 cost (about 58% margin before the payment fee). In 2026 the same case earns about 72%.
The auto style, rewrite and translate tools are text calls of a few paise each and stay free (a daily limit per wallet applies).

## Online payment (Razorpay), built December 2026
The owner pays on the owner page ("Manage my bot"): a build plan (once), then the yearly renewal (Rs 199) and reply recharge packs. Prices always come from `botcraft-packs.js`. A payment adds its replies exactly once; a plan also marks the shop paid, puts its page live (when the setup is complete) and hosts it for the plan's years; a renewal adds a year after the time already paid for.

To switch it on (Razorpay account with KYC done):
1. `cd backend/sitecraft-ai`
2. `wrangler secret put RAZORPAY_KEY_ID` and `wrangler secret put RAZORPAY_KEY_SECRET` (start with the test keys, `rzp_test_...`; the page then says TEST MODE).
3. In the Razorpay dashboard, Webhooks: URL `https://<worker address>/api/botcraft/pay/webhook`, events `payment.captured` and `order.paid`, choose a secret, then `wrangler secret put RAZORPAY_WEBHOOK_SECRET` with the same secret.
4. Set `BOTCRAFT_PAYMENTS="on"` (`wrangler secret put BOTCRAFT_PAYMENTS`, value `on`), pay once with a test card or test UPI, check the replies and the page. Then put the live keys.
5. Set `BOTCRAFT_REQUIRE_PAID="true"` so unpaid shops cannot publish.
Without `BOTCRAFT_PAYMENTS="on"` there are no Pay buttons (the WhatsApp Recharge buttons stay). Note: the same RAZORPAY keys also switch on Text to Voice and AI video payments.
Not built: refunds (our policy is no refunds), GST invoices, a payments list in the admin panel (use the Razorpay dashboard).
