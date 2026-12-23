// BotCraft online payment, with Razorpay stubbed and the databases on real SQLite through a small stand-in for D1.
import { DatabaseSync } from 'node:sqlite';
import { handleBotcraftPayRoute, hmacHex, itemFor } from '../botcraft-pay.js';
import { CORE_QUESTIONS } from '../botcraft-question-bank.js';
import { loadSettings, replyStatus, saveTurn } from '../botcraft-store.js';
let pass = 0, fail = 0;
const ok = (name, cond, extra = '') => { cond ? pass++ : fail++; console.log(`${cond ? 'PASS' : 'FAIL'}  ${name}${cond ? '' : '  -> ' + extra}`); };
function d1() {
  const sqlite = new DatabaseSync(':memory:');
  const statement = (sql, binds = []) => ({
    bind: (...values) => statement(sql, values),
    run: async () => { const r = sqlite.prepare(sql).run(...binds); return { meta: { changes: Number(r.changes) } }; },
    first: async () => sqlite.prepare(sql).get(...binds) ?? null,
    all: async () => ({ results: sqlite.prepare(sql).all(...binds) })
  });
  return { prepare: sql => statement(sql), batch: async list => { for (const item of list) await item.run(); return []; }, sqlite };
}
const ORIGIN = 'https://site.example';
const env = { BOTCRAFT_DB: d1(), DB: d1(), BOTCRAFT_ALLOWED_ORIGINS: ORIGIN, RAZORPAY_KEY_ID: 'rzp_test_x', BOTCRAFT_PAYMENTS: 'on', RAZORPAY_KEY_SECRET: 'secret', RAZORPAY_WEBHOOK_SECRET: 'hook', BOTCRAFT_FREE_REPLIES: '20', HOSTING_SOURCE_BASE: 'https://source.example/' };

// ---- stand-in for Razorpay (and for the page source used when publishing) ----
let orders = 0; const payments = new Map(); const captures = [];
globalThis.fetch = async (input, init = {}) => {
  const url = String(input?.url || input);
  if (url.startsWith('https://source.example/')) return new Response('<html><head><title>x</title></head><body></body></html>', { status: 200 });
  const path = url.replace('https://api.razorpay.com/v1', '');
  const json = body => new Response(JSON.stringify(body), { status: 200 });
  if (path === '/orders') return json({ id: `order_TEST${String(++orders).padStart(10, '0')}` });
  let m;
  if ((m = path.match(/^\/payments\/(pay_\w+)\/capture$/))) { captures.push(m[1]); const p = payments.get(m[1]); p.status = 'captured'; return json(p); }
  if ((m = path.match(/^\/payments\/(pay_\w+)$/))) return json(payments.get(m[1]));
  if ((m = path.match(/^\/orders\/(order_\w+)\/payments$/))) return json({ items: [...payments.values()].filter(p => p.order_id === m[1]) });
  throw new Error(`unexpected fetch ${url}`);
};
const call = async (action, body, extra = {}, useEnv = env) => {
  const request = new Request(`https://worker.example/api/botcraft/pay/${action}`, { method: 'POST', headers: { Origin: ORIGIN, 'Content-Type': 'application/json', ...extra }, body: typeof body === 'string' ? body : JSON.stringify(body) });
  const response = await handleBotcraftPayRoute(request, useEnv, new URL(request.url));
  return { status: response.status, ...(await response.json()) };
};
const paymentFor = (id, orderId, amount, status = 'captured') => payments.set(id, { id, order_id: orderId, amount, status });
const sign = (orderId, paymentId) => hmacHex('secret', `${orderId}|${paymentId}`);
const balance = async shop => (await replyStatus(env, shop, 20)).balance;

const shopA = 'shop-aaaaaaaaaaaaaaaa', shopB = 'shop-bbbbbbbbbbbbbbbb';
const facts = { ...Object.fromEntries(CORE_QUESTIONS.map(q => [q.key, 'skipped'])), shop_name: 'Sri Balaji Electronics', shop_type: 'electronics_store', address: 'Main road', timings: '10 to 9', weekly_holiday: 'Sunday', call_number: '9876543210', whatsapp_number: '9876543210', owner_name: 'Ravi' };
for (const id of [shopA, shopB]) await saveTurn(env, id, { facts, notes: [], answers: {}, resetAnswers: false, items: [], ownerText: 'hi', botText: 'hello' });

ok('prices come from the server: plans once, renewal only for a paid shop, packs any time', itemFor('starter', {}).price === 1099 && itemFor('pro', {}).price === 2299 && itemFor('renewal', {}).error && itemFor('renewal', { paid: true }).price === 199 && itemFor('starter', { paid: true }).error && itemFor('replies-5000', { paid: true }).price === 1010 && itemFor('gold', {}).error);
let r = await call('order', { shopId: shopA, item: 'starter' }, {}, { ...env, RAZORPAY_KEY_SECRET: '' });
ok('without the keys payment is off', r.status === 503 && r.code === 'PAYMENTS_OFF');
r = await call('order', { shopId: shopA, item: 'starter' }, {}, { ...env, BOTCRAFT_PAYMENTS: undefined });
ok('the keys alone do not switch it on: BOTCRAFT_PAYMENTS must be "on"', r.status === 503 && r.code === 'PAYMENTS_OFF');
r = await call('order', { shopId: shopA, item: 'starter' }, { Origin: 'https://evil.example' });
ok('another website cannot make orders', r.status === 403);
r = await call('order', { shopId: 'shop-zzzzzzzzzzzzzzzz', item: 'starter' });
ok('an unknown bot cannot make orders', r.status === 404);
r = await call('order', { shopId: shopA, item: 'starter', amount: 1 });
const orderA = r.orderId;
ok('a plan order is Rs 1,099 whatever the browser says', r.ok && r.amount === 109900 && r.keyId === 'rzp_test_x', JSON.stringify(r));

paymentFor('pay_AAAAAAAAAA01', orderA, 109900);
r = await call('verify', { shopId: shopA, orderId: orderA, paymentId: 'pay_AAAAAAAAAA01', signature: 'f'.repeat(64) });
ok('a wrong signature gives nothing', r.status === 400 && await balance(shopA) === 20 && !(await loadSettings(env, shopA)).paid);
r = await call('verify', { shopId: shopB, orderId: orderA, paymentId: 'pay_AAAAAAAAAA01', signature: await sign(orderA, 'pay_AAAAAAAAAA01') });
ok('another shop cannot use the order', r.status === 404);
r = await call('verify', { shopId: shopA, orderId: orderA, paymentId: 'pay_AAAAAAAAAA01', signature: await sign(orderA, 'pay_AAAAAAAAAA01') });
let settings = await loadSettings(env, shopA);
ok('a good payment adds the plan replies and marks the shop paid', r.ok && r.replies === 500 && await balance(shopA) === 520 && settings.paid && settings.plan === 'starter', JSON.stringify([r, await balance(shopA), settings]));
const site = () => env.DB.sqlite.prepare('SELECT slug, expires_at FROM hosted_sites').all();
const days = date => (Date.parse(date) - Date.now()) / 86400000;
ok('the web page goes live, hosted for the plan year', r.pageLive && site().length === 1 && settings.pageSlug === site()[0].slug && days(site()[0].expires_at) > 364 && days(site()[0].expires_at) < 366, JSON.stringify(site()));
for (const action of ['verify', 'recover']) await call(action, { shopId: shopA, orderId: orderA, paymentId: 'pay_AAAAAAAAAA01', signature: await sign(orderA, 'pay_AAAAAAAAAA01') });
ok('confirming the same payment again adds nothing', await balance(shopA) === 520);

// ---- webhook: the customer closed the page ----
r = await call('order', { shopId: shopB, item: 'growth' });
const orderB = r.orderId;
paymentFor('pay_BBBBBBBBBB01', orderB, 169900);
const event = JSON.stringify({ event: 'payment.captured', payload: { payment: { entity: payments.get('pay_BBBBBBBBBB01') } } });
r = await call('webhook', event, { 'X-Razorpay-Signature': 'bad' });
ok('a webhook with a wrong signature is refused', r.status === 401 && await balance(shopB) === 20);
for (let i = 0; i < 2; i++) r = await call('webhook', event, { 'X-Razorpay-Signature': await hmacHex('hook', event), Origin: '' });
ok('a signed webhook pays the order once, even when sent twice', r.ok && await balance(shopB) === 1020 && (await loadSettings(env, shopB)).plan === 'growth', String(await balance(shopB)));
ok('the two-year plan is hosted for two years', days(site().find(x => x.slug !== settings.pageSlug).expires_at) > 729);
const other = JSON.stringify({ event: 'payment.captured', payload: { payment: { entity: { id: 'pay_VOICE000001', order_id: 'order_VOICE000001', amount: 4900, status: 'captured' } } } });
r = await call('webhook', other, { 'X-Razorpay-Signature': await hmacHex('hook', other) });
ok('payments of other products on the same account are ignored', r.ok && r.ignored);

// ---- recharge, authorised-only money, renewal ----
r = await call('order', { shopId: shopA, item: 'replies-5000' });
const orderC = r.orderId;
r = await call('recover', { shopId: shopA, orderId: orderC });
ok('an unpaid order gives nothing', r.status === 402 && await balance(shopA) === 520);
paymentFor('pay_CCCCCCCCCC01', orderC, 100);
r = await call('recover', { shopId: shopA, orderId: orderC });
ok('a payment of the wrong amount gives nothing', r.status === 402 && await balance(shopA) === 520);
paymentFor('pay_CCCCCCCCCC01', orderC, 101000, 'authorized');
r = await call('recover', { shopId: shopA, orderId: orderC });
ok('money only authorised is captured first, then the replies are added', r.ok && captures.includes('pay_CCCCCCCCCC01') && await balance(shopA) === 5520);
r = await call('order', { shopId: shopA, item: 'renewal' });
paymentFor('pay_DDDDDDDDDD01', r.orderId, 19900);
r = await call('recover', { shopId: shopA, orderId: r.orderId });
settings = await loadSettings(env, shopA);
const siteA = site().find(x => x.slug === settings.pageSlug);
ok('a renewal adds its year after the time already paid, keeps the plan, adds no replies', r.ok && days(siteA.expires_at) > 729 && settings.plan === 'starter' && await balance(shopA) === 5520, JSON.stringify([siteA, settings]));
console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
