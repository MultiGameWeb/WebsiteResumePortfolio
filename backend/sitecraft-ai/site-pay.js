// Online payment (Razorpay) for website templates: one payment, one website, one year of hosting.
//
//   GET  /api/site/pay/config    -> { enabled, test, amount, currency }
//   POST /api/site/pay/order     { templateId }                      -> { orderId, amount, currency, keyId }
//   POST /api/site/pay/verify    { orderId, paymentId, signature }   -> { orderId }
//   POST /api/site/pay/recover   { orderId }                         (paid, but the page closed)
//
// Secrets (shared with Text to Voice): RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET. SITE_PAYMENTS="off" holds payment.
// The price is set here, never taken from the browser. Once payment is on, hosting.js publishes a new website only
// for a paid order that no other website has used.

import { allowedOrigins } from "./botcraft-builder.js";
import { hmacHex } from "./botcraft-pay.js";

const PREFIX = "/api/site/pay/";
export const SITE_PRICE_INR = 599;
const TEMPLATE_ID = /^[a-z0-9][a-z0-9-]{1,40}$/;
export const SITE_ORDER_ID = /^order_[A-Za-z0-9]{8,40}$/;
const PAYMENT_ID = /^pay_[A-Za-z0-9]{8,40}$/;

const TABLE = `CREATE TABLE IF NOT EXISTS site_payments (
  order_id TEXT PRIMARY KEY,
  template_id TEXT NOT NULL,
  amount INTEGER NOT NULL,
  status TEXT NOT NULL DEFAULT 'created',
  payment_id TEXT,
  created_at TEXT NOT NULL,
  paid_at TEXT
)`;

// Which website each paid order went to. The primary key lets an order be used only once.
const CLAIMS = `CREATE TABLE IF NOT EXISTS site_claims (
  order_id TEXT PRIMARY KEY,
  slug TEXT NOT NULL
)`;

export const sitePaymentsReady = env => String(env?.SITE_PAYMENTS || "").toLowerCase() !== "off" && Boolean(env?.RAZORPAY_KEY_ID && env?.RAZORPAY_KEY_SECRET && env?.DB);

// A paid order and the website it was used for (slug is null while unused), or null.
export async function paidSiteOrder(env, orderId) {
  if (!SITE_ORDER_ID.test(orderId)) return null;
  await env.DB.prepare(TABLE).run();
  await env.DB.prepare(CLAIMS).run();
  return env.DB.prepare("SELECT p.order_id, c.slug FROM site_payments p LEFT JOIN site_claims c ON c.order_id = p.order_id WHERE p.order_id = ? AND p.status = 'paid'").bind(orderId).first();
}
// Goes in the same transaction as saving the website: it fails, and nothing is saved, if the order is already used.
export const claimSiteOrder = (env, orderId, slug) => env.DB.prepare("INSERT INTO site_claims (order_id, slug) VALUES (?, ?)").bind(orderId, slug);

const headers = origin => ({ "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", Vary: "Origin", ...(origin ? { "Access-Control-Allow-Origin": origin, "Access-Control-Allow-Methods": "GET, POST, OPTIONS", "Access-Control-Allow-Headers": "Content-Type" } : {}) });
const reply = (body, status = 200, origin = "") => new Response(JSON.stringify(body), { status, headers: headers(origin) });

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

// Money must be captured, not only authorised, before anything is given.
async function capturedPayment(env, payment, order) {
  if (!payment || payment.order_id !== order.order_id || Number(payment.amount) !== order.amount * 100) return null;
  if (payment.status === "captured") return payment;
  if (payment.status !== "authorized") return null;
  const done = await razorpay(env, `/payments/${payment.id}/capture`, { method: "POST", body: JSON.stringify({ amount: order.amount * 100, currency: "INR" }) });
  return done.status === "captured" ? done : null;
}

const recent = new Map();
function throttled(ip, limit) {
  const now = Date.now();
  const list = (recent.get(ip) || []).filter(t => now - t < 60000);
  list.push(now);
  recent.set(ip, list);
  if (recent.size > 5000) recent.clear();
  return list.length > limit;
}

export async function handleSitePayRoute(request, env, url) {
  const path = url.pathname.replace(/\/+$/, "");
  if (!path.startsWith(PREFIX)) return null;
  const action = path.slice(PREFIX.length);
  const origin = request.headers.get("Origin") || "";
  if (!allowedOrigins(env).has(origin)) return reply({ ok: false, error: "Origin not allowed." }, 403);
  if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: headers(origin) });
  const ready = sitePaymentsReady(env);
  if (action === "config" && request.method === "GET") {
    return reply({ ok: true, enabled: ready, test: ready && /^rzp_test_/.test(env.RAZORPAY_KEY_ID), amount: SITE_PRICE_INR * 100, currency: "INR" }, 200, origin);
  }
  if (request.method !== "POST") return reply({ ok: false, error: "Use POST." }, 405, origin);
  if (!ready) return reply({ ok: false, code: "PAYMENTS_OFF", error: "Online payment is not switched on yet." }, 503, origin);
  if (throttled(request.headers.get("CF-Connecting-IP") || "unknown", 20)) return reply({ ok: false, error: "Too many requests. Please wait a minute." }, 429, origin);
  let body;
  try { body = await request.json(); } catch { body = {}; }

  try {
    await env.DB.prepare(TABLE).run();

    if (action === "order") {
      const templateId = String(body?.templateId || "");
      if (!TEMPLATE_ID.test(templateId)) return reply({ ok: false, error: "Unknown template." }, 400, origin);
      const order = await razorpay(env, "/orders", { method: "POST", body: JSON.stringify({ amount: SITE_PRICE_INR * 100, currency: "INR", receipt: `web_${Date.now().toString(36)}`, payment_capture: 1, notes: { product: "website", template: templateId } }) });
      await env.DB.prepare("INSERT INTO site_payments (order_id, template_id, amount, status, created_at) VALUES (?, ?, ?, 'created', ?)")
        .bind(order.id, templateId, SITE_PRICE_INR, new Date().toISOString()).run();
      return reply({ ok: true, orderId: order.id, amount: SITE_PRICE_INR * 100, currency: "INR", keyId: env.RAZORPAY_KEY_ID }, 200, origin);
    }

    if (action === "verify" || action === "recover") {
      const orderId = String(body?.orderId || "");
      const order = SITE_ORDER_ID.test(orderId) ? await env.DB.prepare("SELECT * FROM site_payments WHERE order_id = ?").bind(orderId).first() : null;
      if (!order) return reply({ ok: false, error: "Order not found." }, 404, origin);
      if (order.status === "paid") return reply({ ok: true, orderId }, 200, origin);
      let payment = null;
      if (action === "verify") {
        const paymentId = String(body?.paymentId || "");
        // Razorpay signs "order_id|payment_id" with the key secret.
        if (!PAYMENT_ID.test(paymentId) || !same(await hmacHex(env.RAZORPAY_KEY_SECRET, `${orderId}|${paymentId}`), String(body?.signature || ""))) return reply({ ok: false, error: "We could not confirm this payment. If money was deducted, tap “I already paid”." }, 400, origin);
        payment = await capturedPayment(env, await razorpay(env, `/payments/${paymentId}`), order);
      } else {
        const list = await razorpay(env, `/orders/${orderId}/payments`);
        for (const item of list.items || []) { payment = await capturedPayment(env, item, order); if (payment) break; }
      }
      if (!payment) return reply({ ok: false, code: "NOT_PAID", error: "No completed payment found yet. Please wait a minute and tap “I already paid”." }, 402, origin);
      await env.DB.prepare("UPDATE site_payments SET status = 'paid', payment_id = ?, paid_at = ? WHERE order_id = ? AND status != 'paid'").bind(payment.id, new Date().toISOString(), orderId).run();
      return reply({ ok: true, orderId }, 200, origin);
    }
  } catch (error) {
    console.error("Website pay failed", action, error);
    return reply({ ok: false, error: "The payment service is busy. If money was deducted, tap “I already paid” in a minute." }, 502, origin);
  }
  return reply({ ok: false, error: "Unknown route." }, 404, origin);
}
