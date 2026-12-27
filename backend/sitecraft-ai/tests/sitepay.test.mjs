// Website template payment and paid publishing, with Razorpay stubbed and D1 on real SQLite.
//   node backend/sitecraft-ai/tests/sitepay.test.mjs
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { handleSitePayRoute } from '../site-pay.js';
import { handleHostingRoute } from '../hosting.js';
import { hmacHex } from '../botcraft-pay.js';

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
  // Like D1, a batch is one transaction.
  const batch = async list => {
    sqlite.exec('BEGIN');
    try { for (const item of list) await item.run(); sqlite.exec('COMMIT'); } catch (error) { sqlite.exec('ROLLBACK'); throw error; }
    return [];
  };
  return { prepare: sql => statement(sql), batch, sqlite };
}
const ORIGIN = 'https://site.example';
const env = { DB: d1(), BOTCRAFT_ALLOWED_ORIGINS: ORIGIN, RAZORPAY_KEY_ID: 'rzp_test_x', RAZORPAY_KEY_SECRET: 'secret', HOSTING_SOURCE_BASE: 'https://source.example/' };
const off = { ...env, RAZORPAY_KEY_ID: '', RAZORPAY_KEY_SECRET: '' };

let orders = 0; const payments = new Map(); const sent = [];
const root = new URL('../../../', import.meta.url);
globalThis.fetch = async (input, init = {}) => {
  const url = String(input?.url || input);
  if (url.startsWith('https://source.example/')) return new Response(readFileSync(new URL(url.slice('https://source.example/'.length), root)));
  const path = url.replace('https://api.razorpay.com/v1', '');
  const json = body => new Response(JSON.stringify(body));
  if (path === '/orders') { sent.push(JSON.parse(init.body)); return json({ id: `order_TEST${String(++orders).padStart(10, '0')}` }); }
  let m;
  if ((m = path.match(/^\/payments\/(pay_\w+)$/))) return json(payments.get(m[1]));
  if ((m = path.match(/^\/orders\/(order_\w+)\/payments$/))) return json({ items: [...payments.values()].filter(p => p.order_id === m[1]) });
  throw new Error(`unexpected fetch ${url}`);
};

const run = async (handler, path, body, useEnv = env, origin = ORIGIN) => {
  const request = new Request('https://worker.example' + path, { method: body ? 'POST' : 'GET', headers: { Origin: origin, 'Content-Type': 'application/json' }, body: body ? JSON.stringify(body) : undefined });
  const response = await handler(request, useEnv, new URL(request.url));
  return { status: response.status, ...(await response.json()) };
};
const pay = (action, body, useEnv, origin) => run(handleSitePayRoute, '/api/site/pay/' + action, body, useEnv, origin);
const publish = (body, useEnv) => run(handleHostingRoute, '/api/hosting/publish', { templateId: 'restaurant-01', data: { brand: { businessName: 'Sri Tiffins' } }, slug: 'sri-tiffins', ...body }, useEnv);
const paymentFor = (id, orderId, amount = 59900, status = 'captured') => payments.set(id, { id, order_id: orderId, amount, status });
const sign = (orderId, paymentId) => hmacHex('secret', `${orderId}|${paymentId}`);

let r = await pay('config', null, off);
ok('payment is off without keys', r.ok && r.enabled === false, JSON.stringify(r));
r = await pay('order', { templateId: 'restaurant-01' }, off);
ok('no order without keys', r.status === 503 && r.code === 'PAYMENTS_OFF', JSON.stringify(r));
r = await pay('config', null);
ok('with keys payment is on, at the server price', r.enabled && r.test && r.amount === 59900, JSON.stringify(r));
r = await pay('order', { templateId: 'restaurant-01' }, env, 'https://elsewhere.example');
ok('other sites cannot make orders', r.status === 403);
r = await pay('order', { templateId: 'restaurant-01', amount: 100 });
ok('the price never comes from the browser', r.ok && r.amount === 59900 && sent.at(-1).amount === 59900, JSON.stringify(r));
const order = r.orderId;

r = await publish({});
ok('no publishing without payment', r.status === 402 && r.error === 'PAYMENT_REQUIRED', JSON.stringify(r));
r = await publish({ orderId: order });
ok('an unpaid order publishes nothing', r.status === 402, JSON.stringify(r));
paymentFor('pay_AAAAAAAAAA', order);
r = await pay('verify', { orderId: order, paymentId: 'pay_AAAAAAAAAA', signature: 'x'.repeat(64) });
ok('a wrong signature gives nothing', r.status === 400 && (await publish({ orderId: order })).status === 402);
paymentFor('pay_CHEAPCHEAP', order, 100);
r = await pay('verify', { orderId: order, paymentId: 'pay_CHEAPCHEAP', signature: await sign(order, 'pay_CHEAPCHEAP') });
ok('a smaller payment gives nothing', r.status === 402, JSON.stringify(r));
r = await pay('verify', { orderId: order, paymentId: 'pay_AAAAAAAAAA', signature: await sign(order, 'pay_AAAAAAAAAA') });
ok('a good payment is accepted', r.ok, JSON.stringify(r));

r = await publish({ orderId: order });
ok('the paid order publishes a website', r.status === 201 && r.editKey && r.slug === 'sri-tiffins', JSON.stringify(r));
const first = r;
r = await publish({ slug: first.slug, editKey: first.editKey }, env);
ok('updating with the edit key is free', r.status === 200 && r.ok, JSON.stringify(r));
r = await publish({ orderId: order, slug: 'second-shop' });
ok('the same payment cannot make a second website', r.ok && r.slug === first.slug && r.editKey !== first.editKey, JSON.stringify(r));
ok('only one website exists', env.DB.sqlite.prepare('SELECT COUNT(*) n FROM hosted_sites').get().n === 1);
const rekeyed = r.editKey;
ok('the old edit key stops working, the new one works', (await publish({ slug: first.slug, editKey: first.editKey })).status === 403 && (await publish({ slug: first.slug, editKey: rekeyed })).ok);

r = await pay('order', { templateId: 'restaurant-01' });
const second = r.orderId;
paymentFor('pay_BBBBBBBBBB', second);
r = await pay('recover', { orderId: second });
ok('a payment is found again if the page closed', r.ok, JSON.stringify(r));
const [a, b] = await Promise.all([publish({ orderId: second, slug: 'race-one' }), publish({ orderId: second, slug: 'race-two' })]);
ok('two publishes at once still give one website', env.DB.sqlite.prepare('SELECT COUNT(*) n FROM hosted_sites').get().n === 2, JSON.stringify([a.status, b.status]));

r = await publish({ slug: 'free-while-off' }, off);
ok('with payment off publishing works as before', r.status === 201, JSON.stringify(r));

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
