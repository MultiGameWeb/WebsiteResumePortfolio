// Online payment (Razorpay) for BotCraft: build plans, the yearly renewal and reply recharge packs.
//
//   POST /api/botcraft/pay/order    { shopId, item }                         -> { orderId, amount, keyId }
//   POST /api/botcraft/pay/verify   { shopId, orderId, paymentId, signature } -> what was added
//   POST /api/botcraft/pay/recover  { shopId, orderId }                       (paid, but the page closed)
//   POST /api/botcraft/pay/webhook  from Razorpay (events payment.captured and order.paid)
//
// Secrets: RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET, and RAZORPAY_WEBHOOK_SECRET for the webhook.
// The price always comes from botcraft-packs.js, never from the browser. A payment gives its replies exactly once:
// the order is marked paid in the same database transaction that adds them.

import { activatePaidShop, allowedOrigins, paidUntil, paymentsReady } from "./botcraft-builder.js";
import { PACKS, PLANS, RENEWAL } from "./botcraft-packs.js";
import { freeRepliesFor, loadSettings, replyStatus, shopExists } from "./botcraft-store.js";

const PREFIX = "/api/botcraft/pay/";
const SHOP_ID = /^[A-Za-z0-9-]{16,64}$/;
const ORDER_ID = /^order_[A-Za-z0-9]{8,40}$/;
const PAYMENT_ID = /^pay_[A-Za-z0-9]{8,40}$/;

const TABLE = `CREATE TABLE IF NOT EXISTS botcraft_payments (
  order_id TEXT PRIMARY KEY,
  shop_id TEXT NOT NULL,
  item TEXT NOT NULL,
  amount INTEGER NOT NULL,
  replies INTEGER NOT NULL DEFAULT 0,
  years INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'created',
  applied INTEGER NOT NULL DEFAULT 0,
  hosting_until TEXT,
  payment_id TEXT,
  created_at TEXT NOT NULL,
  paid_at TEXT
)`;

const headers = origin => ({ "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", Vary: "Origin", ...(origin ? { "Access-Control-Allow-Origin": origin, "Access-Control-Allow-Methods": "POST, OPTIONS", "Access-Control-Allow-Headers": "Content-Type" } : {}) });
const reply = (body, status = 200, origin = "") => new Response(JSON.stringify(body), { status, headers: headers(origin) });

export async function hmacHex(secret, message) {
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const signature = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(message));
  return [...new Uint8Array(signature)].map(b => b.toString(16).padStart(2, "0")).join("");
}
const same = (a, b) => {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
};

async function razorpay(env, path, init = {}) {
  const auth = btoa(`${env.RAZORPAY_KEY_ID}:${env.RAZORPAY_KEY_SECRET}`);
  const response = await fetch(`https://api.razorpay.com/v1${path}`, { ...init, headers: { Authorization: `Basic ${auth}`, "Content-Type": "application/json" }, signal: AbortSignal.timeout(15000) });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(`Razorpay HTTP ${response.status}: ${data?.error?.description || ""}`);
  return data;
}

// What can be bought, and whether this shop may buy it: a build plan once, then renewals; packs any time.
export function itemFor(id, settings) {
  const pack = PACKS.find(p => p.id === id);
  if (pack) return { id: pack.id, price: pack.price, replies: pack.replies, years: 0, label: `${pack.replies} AI replies` };
  const plan = PLANS.find(p => p.id === id);
  if (plan) return settings.paid ? { error: "This shop already has a plan. You can recharge replies or renew the hosting." } : { id: plan.id, price: plan.price, replies: plan.replies, years: plan.years, label: `${plan.years}-year plan` };
  if (id === RENEWAL.id) return settings.paid ? { id: RENEWAL.id, price: RENEWAL.price, replies: 0, years: RENEWAL.years, label: "1-year renewal" } : { error: "Choose a plan first." };
  return { error: "Unknown item." };
}

// Money must be captured, not only authorised, before anything is given.
async function capturedPayment(env, payment, order) {
  if (!payment || payment.order_id !== order.order_id || Number(payment.amount) !== order.amount * 100) return null;
  if (payment.status === "captured") return payment;
  if (payment.status !== "authorized") return null;
  const done = await razorpay(env, `/payments/${payment.id}/capture`, { method: "POST", body: JSON.stringify({ amount: order.amount * 100, currency: "INR" }) });
  return done.status === "captured" ? done : null;
}

export async function fulfilOrder(env, request, orderId, paymentId) {
  const db = env.BOTCRAFT_DB;
  let order = await db.prepare("SELECT * FROM botcraft_payments WHERE order_id = ?").bind(orderId).first();
  if (!order) return null;
  const exists = await shopExists(env, order.shop_id);
  if (order.status !== "paid") {
    const settings = exists ? await loadSettings(env, order.shop_id) : {};
    const until = order.years && exists ? paidUntil(settings, order.years) : null;
    if (exists) await replyStatus(env, order.shop_id, freeRepliesFor(env)); // makes sure the reply tables exist
    const now = new Date().toISOString();
    const free = freeRepliesFor(env);
    const statements = [];
    if (exists && order.replies) {
      statements.push(db.prepare("INSERT OR IGNORE INTO botcraft_replies (shop_id, balance, granted, used, updated_at) VALUES (?, ?, ?, 0, ?)").bind(order.shop_id, free, free, now));
      // Adds only while the order is still unpaid; the next statement, in the same transaction, marks it paid.
      statements.push(db.prepare("UPDATE botcraft_replies SET balance = balance + ?, granted = granted + ?, updated_at = ? WHERE shop_id = ? AND EXISTS (SELECT 1 FROM botcraft_payments WHERE order_id = ? AND status != 'paid')")
        .bind(order.replies, order.replies, now, order.shop_id, orderId));
    }
    statements.push(db.prepare("UPDATE botcraft_payments SET status = 'paid', payment_id = ?, paid_at = ?, hosting_until = ? WHERE order_id = ? AND status != 'paid'").bind(paymentId || null, now, until, orderId));
    await db.batch(statements);
    order = await db.prepare("SELECT * FROM botcraft_payments WHERE order_id = ?").bind(orderId).first();
  }
  let live = {};
  if (order.years && !order.applied && exists) {
    live = await activatePaidShop(env, request, order.shop_id, { planId: order.item, until: order.hosting_until || paidUntil({}, order.years) });
    // A page that could not be published is tried again on the next verify, recover or webhook.
    if (!live.publishFailed) await db.prepare("UPDATE botcraft_payments SET applied = 1 WHERE order_id = ?").bind(orderId).run();
  }
  if (!exists) console.error("BotCraft payment for a deleted bot; refund it in Razorpay", orderId);
  return { ok: true, item: order.item, replies: order.replies, years: order.years, botDeleted: !exists, pageLive: Boolean(live.pageSlug) };
}

async function webhook(request, env) {
  if (!env.RAZORPAY_WEBHOOK_SECRET || !paymentsReady(env)) return reply({ ok: false, error: "Webhook is not set up." }, 503);
  const raw = await request.text();
  if (raw.length > 100000) return reply({ ok: false }, 413);
  if (!same(await hmacHex(env.RAZORPAY_WEBHOOK_SECRET, raw), String(request.headers.get("X-Razorpay-Signature") || ""))) return reply({ ok: false, error: "Bad signature." }, 401);
  let event;
  try { event = JSON.parse(raw); } catch { return reply({ ok: false }, 400); }
  const payment = event?.payload?.payment?.entity;
  if (!["payment.captured", "order.paid"].includes(event?.event) || !ORDER_ID.test(String(payment?.order_id || ""))) return reply({ ok: true, ignored: true });
  await env.BOTCRAFT_DB.prepare(TABLE).run();
  const order = await env.BOTCRAFT_DB.prepare("SELECT * FROM botcraft_payments WHERE order_id = ?").bind(payment.order_id).first();
  // Orders of Text to Voice and AI video use the same account; they are not ours.
  if (!order) return reply({ ok: true, ignored: true });
  const captured = await capturedPayment(env, payment, order);
  if (captured) await fulfilOrder(env, request, order.order_id, captured.id);
  return reply({ ok: true });
}

export async function handleBotcraftPayRoute(request, env, url) {
  const path = url.pathname.replace(/\/+$/, "");
  if (!path.startsWith(PREFIX)) return null;
  const action = path.slice(PREFIX.length);
  if (action === "webhook") {
    if (request.method !== "POST" || !env.BOTCRAFT_DB) return reply({ ok: false }, 404);
    try { return await webhook(request, env); } catch (error) { console.error("BotCraft payment webhook failed", error); return reply({ ok: false }, 500); }
  }
  const origin = request.headers.get("Origin") || "";
  if (!allowedOrigins(env).has(origin)) return reply({ ok: false, error: "Origin not allowed." }, 403);
  if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: headers(origin) });
  if (request.method !== "POST") return reply({ ok: false, error: "Use POST." }, 405, origin);
  if (!env.BOTCRAFT_DB || !paymentsReady(env)) return reply({ ok: false, code: "PAYMENTS_OFF", error: "Online payment is not switched on yet." }, 503, origin);
  let body;
  try { body = await request.json(); } catch { body = {}; }
  const shopId = String(body?.shopId || "");
  try {
    if (!SHOP_ID.test(shopId) || !(await shopExists(env, shopId))) return reply({ ok: false, error: "Your bot was not found in this browser." }, 404, origin);
    await env.BOTCRAFT_DB.prepare(TABLE).run();

    if (action === "order") {
      const item = itemFor(String(body?.item || ""), await loadSettings(env, shopId));
      if (item.error) return reply({ ok: false, error: item.error }, 400, origin);
      const order = await razorpay(env, "/orders", { method: "POST", body: JSON.stringify({ amount: item.price * 100, currency: "INR", receipt: `bc_${Date.now().toString(36)}`, payment_capture: 1, notes: { product: "botcraft", item: item.id } }) });
      await env.BOTCRAFT_DB.prepare("INSERT INTO botcraft_payments (order_id, shop_id, item, amount, replies, years, status, created_at) VALUES (?, ?, ?, ?, ?, ?, 'created', ?)")
        .bind(order.id, shopId, item.id, item.price, item.replies, item.years, new Date().toISOString()).run();
      return reply({ ok: true, orderId: order.id, amount: item.price * 100, currency: "INR", keyId: env.RAZORPAY_KEY_ID, label: item.label }, 200, origin);
    }

    if (action === "verify" || action === "recover") {
      const orderId = String(body?.orderId || "");
      const order = ORDER_ID.test(orderId) ? await env.BOTCRAFT_DB.prepare("SELECT * FROM botcraft_payments WHERE order_id = ? AND shop_id = ?").bind(orderId, shopId).first() : null;
      if (!order) return reply({ ok: false, error: "Order not found." }, 404, origin);
      if (order.status === "paid") return reply(await fulfilOrder(env, request, orderId, order.payment_id), 200, origin);
      let payment = null;
      if (action === "verify") {
        const paymentId = String(body?.paymentId || "");
        const signature = String(body?.signature || "");
        // Razorpay signs "order_id|payment_id" with the key secret.
        if (!PAYMENT_ID.test(paymentId) || !same(await hmacHex(env.RAZORPAY_KEY_SECRET, `${orderId}|${paymentId}`), signature)) return reply({ ok: false, error: "We could not confirm this payment. If money was deducted, tap “I already paid”." }, 400, origin);
        payment = await capturedPayment(env, await razorpay(env, `/payments/${paymentId}`), order);
      } else {
        const list = await razorpay(env, `/orders/${orderId}/payments`);
        for (const item of list.items || []) { payment = await capturedPayment(env, item, order); if (payment) break; }
      }
      if (!payment) return reply({ ok: false, code: "NOT_PAID", error: "No completed payment found yet. Please wait a minute and tap “I already paid”." }, 402, origin);
      return reply(await fulfilOrder(env, request, orderId, payment.id), 200, origin);
    }
  } catch (error) {
    console.error("BotCraft pay failed", action, error);
    return reply({ ok: false, error: "The payment service is busy. If money was deducted, tap “I already paid” in a minute." }, 502, origin);
  }
  return reply({ ok: false, error: "Unknown route." }, 404, origin);
}
