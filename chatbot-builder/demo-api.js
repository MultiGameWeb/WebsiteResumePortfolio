// BotCraft demo mode: a fake backend that lives in this browser, so the owner
// page and the customer page can be tried (and tested) without a server, a
// database or an AI key. It is switched on by ?demo=1 and then remembered.
//
// Both pages (same origin) share one state in localStorage, so a change made
// on the owner page shows on the customer page straight away.
//
// Load this as a normal <script> BEFORE the page's module script.
(function () {
  var FLAG = 'botcraft:demo';
  var STATE_KEY = 'botcraft:demo:v1';
  var params = new URLSearchParams(location.search);
  if (params.get('demo') === '0') { try { localStorage.removeItem(FLAG); } catch (e) {} }
  if (params.get('demo') === '1') { try { localStorage.setItem(FLAG, '1'); } catch (e) {} }
  var on = false;
  try { on = localStorage.getItem(FLAG) === '1'; } catch (e) {}
  if (!on) return;

  var BASE = 'https://botcraft-demo.invalid';
  window.BOTCRAFT_DEMO = true;
  window.BOTCRAFT_API_BASE = BASE;
  window.SALESBOT_API_BASE = BASE;
  try { localStorage.setItem('botcraft:shopId', 'demo-shop-private'); } catch (e) {}

  var PUBLIC_ID = 'demo-shop';
  var GALLERY_LIMIT = 10;

  function seed() {
    return {
      facts: {
        shop_name: 'Vinay Jewellers', shop_type: 'jewellery', bot_name: '',
        address: 'Shop 12, Charminar Road, Hyderabad', timings: '10:00 AM – 8:30 PM', weekly_holiday: 'Sunday',
        call_number: '9876543210', whatsapp_number: '9876543210', map_link: 'https://maps.google.com/?q=Charminar+Hyderabad',
        about: 'Family jewellery shop in the old city. Gold, silver and diamond jewellery since 1998, with free cleaning for life.'
      },
      products: [
        { name_key: 'gold-chain-22k', name: 'Gold Chain 22K', price_text: '₹48,500', details: '10 grams, hallmarked, making charges 8%.', stock_status: 'in_stock', photo_id: '' },
        { name_key: 'silver-anklet', name: 'Silver Anklet', price_text: '₹3,200', details: 'Pair, 92.5 purity, 60 grams.', stock_status: 'in_stock', photo_id: '' },
        { name_key: 'diamond-ring', name: 'Diamond Ring', price_text: '₹25,000', details: '0.25 carat, certified.', stock_status: 'out_of_stock', photo_id: '' }
      ],
      photos: [],
      notes: [
        { q: 'Do you exchange old gold?', a: 'Yes, old gold is exchanged at the market rate of the day.' },
        { q: 'Do you give a bill and hallmark certificate?', a: 'Yes, every item comes with a GST bill and a hallmark certificate.' }
      ],
      questions: [], answeredQuestions: [], requests: [], orders: [], sales: [],
      features: { photo: true, preorder: false, orderStatus: true, voice: true, cart: false },
      onboarding: { done: true, step: 8 },
      savedAt: Date.now()
    };
  }

  // A blank shop for trying the setup chat from the start.
  function blank() {
    var s = seed();
    s.facts = { shop_name: '', shop_type: '', bot_name: '', address: '', timings: '', weekly_holiday: '', call_number: '', whatsapp_number: '', map_link: '', about: '' };
    s.products = []; s.photos = []; s.notes = []; s.questions = []; s.answeredQuestions = []; s.requests = []; s.orders = [];
    s.onboarding = { done: false, step: 0 };
    return s;
  }

  function load() {
    try {
      var saved = JSON.parse(localStorage.getItem(STATE_KEY) || 'null');
      if (saved && saved.facts && Array.isArray(saved.products)) return saved;
    } catch (e) {}
    var fresh = seed();
    save(fresh);
    return fresh;
  }
  function save(state) {
    state.savedAt = Date.now();
    try { localStorage.setItem(STATE_KEY, JSON.stringify(state)); }
    catch (e) { throw new Error('This browser has no space left for demo photos. Remove some photos.'); }
  }
  function nameKey(name) {
    return String(name || '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-+|-+$/g, '').slice(0, 140);
  }
  function clip(value, max) { return String(value == null ? '' : value).trim().slice(0, max); }
  function defaultBotName(facts) {
    var cleaned = String(facts.shop_name || 'Shop').replace(/\b(jewellers?|jewellery|store|shop|garments|traders|mart|stores)\b/gi, '').trim() || facts.shop_name || 'Shop';
    return cleaned + ' Assistant';
  }

  function shopDay(ms) { return new Date(ms + 5.5 * 3600000).toISOString().slice(0, 10); }
  function salesSummary(state) {
    var now = Date.now(), today = shopDay(now), weekStart = shopDay(now - 6 * 86400000), monthStart = shopDay(now - 29 * 86400000);
    var blank = function () { return { sales: 0, qty: 0, total: 0, unpriced: 0 }; };
    var out = { day: today, today: blank(), week: blank(), month: blank(), todayItems: [], todayByPayment: {}, recent: [] };
    var items = {};
    (state.sales || []).filter(function (r) { return r.day >= monthStart; }).sort(function (a, b) { return b.at - a.at; }).forEach(function (r) {
      var amount = r.qty * r.unit_price;
      function add(b) { b.sales += 1; b.qty += r.qty; b.total += amount; if (!r.unit_price) b.unpriced += 1; }
      add(out.month); if (r.day >= weekStart) add(out.week);
      if (r.day === today) {
        add(out.today);
        var e = items[r.name_key] || (items[r.name_key] = { name: r.name, qty: 0, total: 0 });
        e.qty += r.qty; e.total += amount;
        var pay = r.payment || 'other'; out.todayByPayment[pay] = (out.todayByPayment[pay] || 0) + amount;
      }
      if (out.recent.length < 20) out.recent.push({ id: r.id, name: r.name, qty: r.qty, unit_price: r.unit_price, total: amount, payment: r.payment, day: r.day, at: new Date(r.at).toISOString() });
    });
    out.todayItems = Object.keys(items).map(function (k) { return items[k]; }).sort(function (a, b) { return b.total - a.total || b.qty - a.qty; });
    return out;
  }

  function addDaysStr(day, n) { return new Date(Date.parse(day + 'T00:00:00Z') + n * 86400000).toISOString().slice(0, 10); }
  function salesReport(state, from, to) {
    var today = shopDay(Date.now());
    if (!/^\d{4}-\d{2}-\d{2}$/.test(from) || !/^\d{4}-\d{2}-\d{2}$/.test(to)) throw new Error('Please choose the dates.');
    if (from > to) { var t = from; from = to; to = t; }
    if (to > today) to = today;
    if (from > to) from = to;
    var rows = (state.sales || []).filter(function (r) { return r.day >= from && r.day <= to; }).sort(function (a, b) { return b.at - a.at; });
    var days = {}, order = [];
    for (var d = from; d <= to; d = addDaysStr(d, 1)) { days[d] = { day: d, sales: 0, qty: 0, total: 0 }; order.push(d); }
    var items = {}, payments = {}, totals = { sales: 0, qty: 0, total: 0, unpriced: 0 };
    rows.forEach(function (r) {
      var amount = r.qty * r.unit_price;
      var dr = days[r.day]; if (dr) { dr.sales += 1; dr.qty += r.qty; dr.total += amount; }
      var it = items[r.name_key] || (items[r.name_key] = { name: r.name, qty: 0, total: 0, sales: 0 });
      it.qty += r.qty; it.total += amount; it.sales += 1;
      var pay = r.payment || 'other'; payments[pay] = (payments[pay] || 0) + amount;
      totals.sales += 1; totals.qty += r.qty; totals.total += amount; if (!r.unit_price) totals.unpriced += 1;
    });
    return { from: from, to: to, today: today, totals: totals, payments: payments, days: order.map(function (k) { return days[k]; }),
      items: Object.keys(items).map(function (k) { return items[k]; }).sort(function (a, b) { return b.total - a.total || b.qty - a.qty; }),
      rows: rows.slice(0, 1000).map(function (r) { return { id: r.id, name: r.name, qty: r.qty, unit_price: r.unit_price, total: r.qty * r.unit_price, payment: r.payment, day: r.day, at: new Date(r.at).toISOString() }; }) };
  }

  function ownerView(state) {
    var f = state.facts;
    return {
      ok: true,
      sales: salesSummary(state),
      shopName: f.shop_name, botName: f.bot_name || defaultBotName(f), defaultBotName: defaultBotName({ shop_name: f.shop_name }),
      customBotName: f.bot_name || '', publicId: PUBLIC_ID,
      products: state.products.map(function (p) { return Object.assign({}, p, { photo_id: p.photo_id || '' }); }),
      photos: state.photos.map(function (p) { return { photo_id: p.photo_id, kind: p.kind, product_key: p.product_key || '' }; }),
      questions: state.questions, answeredQuestions: state.answeredQuestions,
      requests: {
        open: state.requests.filter(function (r) { return r.kind !== 'order' && ['new', 'accepted', 'ready'].indexOf(r.status) !== -1; }),
        closed: state.requests.filter(function (r) { return r.kind !== 'order' && ['done', 'rejected'].indexOf(r.status) !== -1; })
      },
      orders: state.orders, features: state.features, galleryLimit: GALLERY_LIMIT,
      ownerCosts: { update: 1, about: 2, studio: 25 },
      payments: { enabled: false },
      packs: [{ id: 'replies-5000', replies: 5000, price: 1010 }, { id: 'replies-10000', replies: 10000, price: 2020 }, { id: 'replies-25000', replies: 25000, price: 5040 }],
      hiddenSections: state.hiddenSections || [], productPhotoLimit: 5, photoStudio: { available: true, leftToday: 20 }, replies: { balance: 187, granted: 200, used: 13, usedToday: 4, usedMonth: 13, tokens: { in: 0, out: 0, replies: 0 }, low: false },
      info: {
        shop_name: f.shop_name || '', timings: f.timings || '', weekly_holiday: f.weekly_holiday || '', address: f.address || '',
        call_number: f.call_number || '', whatsapp_number: f.whatsapp_number || '', map_link: f.map_link || '', about: f.about || ''
      }
    };
  }

  function photoIdFor(state, kind, productKey) {
    var p = state.photos.find(function (x) { return x.kind === kind && (kind !== 'product' || x.product_key === productKey); });
    return p ? p.photo_id : '';
  }
  function syncProductPhotos(state) {
    state.products.forEach(function (p) { p.photo_id = photoIdFor(state, 'product', p.name_key); });
  }

  function publicView(state) {
    var f = state.facts;
    syncProductPhotos(state);
    var digits = function (v) { return String(v || '').replace(/\D/g, ''); };
    var faqs = [];
    if (f.timings) faqs.push({ q: 'What are your timings?', a: f.timings });
    if (f.weekly_holiday) faqs.push({ q: 'Which day is your weekly holiday?', a: f.weekly_holiday });
    if (f.address) faqs.push({ q: 'Where is your shop?', a: f.address });
    state.notes.forEach(function (n) { faqs.push({ q: n.q, a: n.a }); });
    state.answeredQuestions.forEach(function (q) { faqs.push({ q: q.question, a: q.answer }); });
    var main = state.photos.find(function (p) { return p.kind === 'main'; });
    var owner = state.photos.find(function (p) { return p.kind === 'owner'; });
    return {
      ok: true,
      shop: {
        name: f.shop_name, botName: f.bot_name || defaultBotName(f),
        mainPhoto: main ? main.photo_id : '', ownerPhoto: owner ? owner.photo_id : '',
        gallery: (state.hiddenSections || []).indexOf('gallery') !== -1 ? [] : state.photos.filter(function (p) { return p.kind === 'gallery'; }).map(function (p) { return p.photo_id; }),
        type: 'Jewellery shop', address: f.address || '', timings: f.timings || '', weeklyHoliday: f.weekly_holiday || '',
        about: (state.hiddenSections || []).indexOf('about') !== -1 ? '' : (f.about || ''), call: digits(f.call_number), whatsapp: digits(f.whatsapp_number) || digits(f.call_number),
        mapLink: (state.hiddenSections || []).indexOf('map') !== -1 ? '' : (f.map_link || ''), features: state.features
      },
      offline: {
        faqs: faqs,
        items: state.products.filter(function (p) { return p.stock_status !== 'hidden'; }).map(function (p) {
          return { key: p.name_key, name: p.name, price: p.price_text || '', details: p.details || '', out: p.stock_status === 'out_of_stock', left: p.stock_status !== 'out_of_stock' && typeof p.qty === 'number' && p.qty > 0 && p.qty <= 3 ? p.qty : 0, photo: p.photo_id || '', photos: state.photos.filter(function (x) { return x.kind === 'product' && x.product_key === p.name_key; }).map(function (x) { return x.photo_id; }) };
        }),
        savedAt: new Date(state.savedAt).toISOString()
      }
    };
  }

  // A tiny stand-in for the AI: plain word matching over the shop's data.
  var STOP = ['you','the','are','any','have','can','with','for','this','that','what','how','much','does','did','your','our','and','not','there','get','give','sell','buy','want','need','please','tell','about','show','from','will','shop','store'];
  function words(text) { return String(text).toLowerCase().replace(/[^\p{L}\p{N}\s]/gu, ' ').split(/\s+/).filter(function (w) { return w.length > 2 && STOP.indexOf(w) === -1; }); }
  function demoAnswer(state, text, productKey) {
    var f = state.facts, pub = publicView(state), q = String(text).toLowerCase();
    var line = function (p) { return '• ' + p.name + (p.price ? ' — ' + p.price : '') + (p.out ? ' (out of stock)' : ''); };
    var items = pub.offline.items;
    if (productKey) {
      var it = items.find(function (x) { return x.key === productKey; });
      if (it) return it.name + (it.price ? ' costs ' + it.price + '.' : '.') + (it.details ? ' ' + it.details : '') + (it.out ? ' Sorry, it is out of stock right now.' : '');
    }
    if (/timing|open|close|time|ఎప్పుడు|సమయం|టైమ్/.test(q)) return 'We are open ' + (f.timings || 'daily') + (f.weekly_holiday ? '. Weekly holiday: ' + f.weekly_holiday + '.' : '.');
    if (/address|where|location|map|direction|ఎక్కడ|చిరునామా/.test(q)) return (f.address || 'Please ask at the counter.');
    if (/phone|call|number|whatsapp|contact|నంబర్/.test(q)) return 'You can call or WhatsApp us on ' + (f.call_number || 'the number shown at the top') + '.';
    if (/what.*(sell|have)|items|price list|catalog|products|అన్ని|ధరలు/.test(q)) return items.length ? 'Here is what we have:\n' + items.slice(0, 20).map(line).join('\n') : 'The item list is not ready yet.';
    var asked = words(q);
    var score = function (t) { var target = words(t); return asked.filter(function (w) { return target.some(function (o) { return o.indexOf(w) !== -1 || w.indexOf(o) !== -1; }); }).length; };
    var hits = items.map(function (x) { return { x: x, s: score(x.name + ' ' + x.details) }; }).filter(function (h) { return h.s > 0; }).sort(function (a, b) { return b.s - a.s; }).slice(0, 5);
    if (hits.length) return hits.map(function (h) { return line(h.x) + (h.x.details ? '\n  ' + h.x.details : ''); }).join('\n');
    var faq = pub.offline.faqs.map(function (x) { return { x: x, s: score(x.q) * 2 + score(x.a) }; }).filter(function (h) { return h.s > 0; }).sort(function (a, b) { return b.s - a.s; })[0];
    if (faq) return faq.x.a;
    return null;
  }

  var INFO_KEYS = { shop_name: 80, timings: 120, weekly_holiday: 60, address: 200, call_number: 20, whatsapp_number: 20, map_link: 300, about: 400 };

  function aboutFrom(facts) {
    var name = clip(facts.shop_name, 80);
    if (!name) return '';
    var kind = clip(facts.shop_type, 60).toLowerCase();
    var noun = !kind ? 'local shop' : /shop|store|studio|centre|center|clinic|hotel|hall|garage|academy|salon|parlour|school|institute|kitchen/.test(kind) ? kind : kind + ' shop';
    var area = clip(facts.address, 120).split(',').slice(-2).join(',').trim();
    return name + ' is a ' + noun + (area ? ' in ' + area : '') + '. Ask our assistant about items, prices and timings in your language.';
  }

  // The setup chat, scripted: one question at a time, then the bot is ready.
  var TYPES = ['Jewellery', 'Clothing / Boutique', 'Restaurant', 'Kirana / Grocery', 'Medical / Pharmacy', 'Mobiles / Electronics', 'Other'];
  var DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'No holiday'];
  function parseItems(text) {
    var out = [];
    String(text).split(/\n|;/).forEach(function (line) {
      var m = /^\s*(.+?)[\s:=\-–]*(?:₹|rs\.?|inr)?\s*(\d[\d,]*)\s*$/i.exec(line);
      if (m && m[1].trim()) out.push({ name: clip(m[1].replace(/[,:\-–]+$/, ''), 120), price_text: '₹' + Number(m[2].replace(/,/g, '')).toLocaleString('en-IN') });
    });
    return out;
  }
  function chatStep(state, text) {
    var o = state.onboarding || (state.onboarding = { done: !!state.facts.shop_name, step: 8 });
    var f = state.facts, t = clip(text, 400), reply, options = [], bot = null;
    if (o.done) {
      reply = 'Your shop assistant is ready. Try an update, for example “Gold chain price 52000”, or open the customer page.';
    } else {
      var step = o.step;
      if (step === 0) { reply = 'Great — let’s build your shop assistant. What is your shop’s name?'; o.step = 1; }
      else if (step === 1) { f.shop_name = t; reply = 'Nice name! What kind of shop is it?'; options = TYPES; o.step = 2; }
      else if (step === 2) { f.shop_type = t; reply = 'Where is your shop? Please send the full address with a landmark.'; o.step = 3; }
      else if (step === 3) { f.address = t; reply = 'What are your opening and closing times? For example 10 am to 8:30 pm.'; o.step = 4; }
      else if (step === 4) { f.timings = t; reply = 'Which day is your shop closed every week?'; options = DAYS; o.step = 5; }
      else if (step === 5) { f.weekly_holiday = /no holiday/i.test(t) ? 'No weekly holiday' : t; reply = 'Which phone number should customers call?'; o.step = 6; }
      else if (step === 6) {
        f.call_number = t.replace(/\D/g, '').slice(-10); f.whatsapp_number = f.call_number;
        reply = 'Last step: send your items and prices, one per line, like “Gold chain 48500”. You can add more later by chatting. Type Skip to do it later.'; o.step = 7;
      } else {
        parseItems(t).forEach(function (p) { state.products.unshift({ name_key: nameKey(p.name), name: p.name, price_text: p.price_text, details: '', stock_status: 'in_stock', photo_id: '' }); });
        f.about = aboutFrom(f);
        o.done = true; o.step = 8;
        reply = 'Your shop assistant is ready! 🎉 Open the link to try it like a customer. From now on, just tell me what changes — “Gold chain price 52000”, “Silver anklet out of stock”, “Timings 9 to 9” — and I will update your page and your assistant.';
      }
    }
    if (o.done) bot = { publicId: PUBLIC_ID, name: f.shop_name, botName: f.bot_name || defaultBotName(f), wifi: null, openQuestions: state.questions.length, features: state.features };
    return { ok: true, reply: reply, options: options, questions: [], progress: { answered: Math.min(o.step, 7), total: 7 }, facts: f, answers: {}, bot: bot, bankStatus: 'ready' };
  }

  // A count of 0 marks the item out of stock; a count above 0 brings an out-of-stock item back. Hidden stays hidden.
  function applyQtyStatus(p) {
    if (typeof p.qty !== 'number' || p.stock_status === 'hidden') return;
    if (p.qty === 0) p.stock_status = 'out_of_stock';
    else if (p.stock_status === 'out_of_stock') p.stock_status = 'in_stock';
  }

  function handleOwner(state, body) {
    var action = String(body.action || '');
    if (action === 'save_product') {
      var name = clip(body.name, 120);
      if (!name) throw new Error('Please enter the item name.');
      var key = clip(body.key, 140);
      var newKey = nameKey(name);
      var existing = state.products.find(function (p) { return p.name_key === (key || newKey); });
      var record = { name_key: newKey, name: name, price_text: clip(body.price_text, 80), details: clip(body.details, 600), stock_status: ['out_of_stock', 'hidden'].indexOf(body.stock_status) !== -1 ? body.stock_status : 'in_stock', photo_id: '', qty: existing && typeof existing.qty === 'number' ? existing.qty : null };
      if (body.qty === null || body.qty === '') record.qty = null;
      else if (body.qty !== undefined && isFinite(Number(body.qty)) && !(body.stock_status === 'out_of_stock' && Number(body.qty) > 0)) record.qty = Math.max(0, Math.round(Number(body.qty)));
      applyQtyStatus(record);
      if (existing) {
        state.photos.forEach(function (p) { if (p.kind === 'product' && p.product_key === existing.name_key) p.product_key = newKey; });
        Object.assign(existing, record);
      } else state.products.unshift(record);
      syncProductPhotos(state);
    } else if (action === 'record_sale') {
      var sp = state.products.find(function (p) { return p.name_key === clip(body.key, 140); });
      if (!sp) throw new Error('That item was not found.');
      var priceOf = function (t) { var m = String(t || '').replace(/,/g, '').match(/\d+/); return m ? Number(m[0]) : 0; };
      state.sales = state.sales || [];
      if (typeof sp.qty === 'number') { sp.qty = Math.max(0, sp.qty - (Math.min(Math.max(Math.round(Number(body.quantity)) || 1, 1), 9999))); applyQtyStatus(sp); }
      state.sales.push({ id: 's_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), name_key: sp.name_key, name: sp.name, qty: Math.min(Math.max(Math.round(Number(body.quantity)) || 1, 1), 9999), unit_price: priceOf(body.price) || priceOf(sp.price_text), payment: ['cash', 'upi', 'card', 'other'].indexOf(body.payment) !== -1 ? body.payment : '', day: shopDay(Date.now()), at: Date.now() });
    } else if (action === 'delete_sale') {
      var gone = (state.sales || []).filter(function (r) { return r.id === body.saleId; })[0];
      state.sales = (state.sales || []).filter(function (r) { return r.id !== body.saleId; });
      var back = gone && state.products.filter(function (p) { return p.name_key === gone.name_key; })[0];
      if (back && typeof back.qty === 'number') { back.qty += gone.qty; applyQtyStatus(back); }
    } else if (action === 'set_quantity') {
      var qp = state.products.filter(function (p) { return p.name_key === clip(body.key, 140); })[0];
      if (!qp) throw new Error('That item was not found.');
      if (body.quantity === null) qp.qty = null;
      else if (body.mode === 'add') qp.qty = Math.max(0, (typeof qp.qty === 'number' ? qp.qty : 0) + Math.round(Number(body.quantity)));
      else qp.qty = Math.max(0, Math.round(Number(body.quantity)));
      applyQtyStatus(qp);
    } else if (action === 'delete_product') {
      var dkey = clip(body.key, 140);
      state.products = state.products.filter(function (p) { return p.name_key !== dkey; });
      state.photos = state.photos.filter(function (p) { return !(p.kind === 'product' && p.product_key === dkey); });
    } else if (action === 'upload_photo') {
      var kind = String(body.kind || '');
      if (['main', 'owner', 'gallery', 'product'].indexOf(kind) === -1 || !body.image || !body.image.data) throw new Error('Please choose a JPG, PNG or WebP photo.');
      var id = 'data:' + (body.image.mimeType || 'image/jpeg') + ';base64,' + body.image.data;
      var pk = kind === 'product' ? clip(body.productKey, 140) : '';
      if (kind === 'gallery') {
        if (state.photos.filter(function (p) { return p.kind === 'gallery'; }).length >= GALLERY_LIMIT) throw new Error('The gallery is full. Remove a photo first.');
      } else if (kind === 'product') {
        if (state.photos.filter(function (p) { return p.kind === 'product' && p.product_key === pk; }).length >= 5) throw new Error('An item holds up to 5 photos. Remove one first.');
      } else {
        state.photos = state.photos.filter(function (p) { return !(p.kind === kind); });
      }
      state.photos.push({ photo_id: id, kind: kind, product_key: pk });
      syncProductPhotos(state);
    } else if (action === 'delete_photo') {
      state.photos = state.photos.filter(function (p) { return p.photo_id !== body.photoId; });
      syncProductPhotos(state);
    } else if (action === 'answer_question') {
      var qk = clip(body.qKey, 200), ans = clip(body.answer, 600);
      var q = state.questions.find(function (x) { return x.q_key === qk; });
      if (q) { state.questions = state.questions.filter(function (x) { return x !== q; }); state.answeredQuestions.unshift(Object.assign({}, q, { answer: ans })); }
    } else if (action === 'dismiss_question') {
      state.questions = state.questions.filter(function (x) { return x.q_key !== clip(body.qKey, 200); });
    } else if (action === 'update_request') {
      var r = state.requests.find(function (x) { return x.request_id === body.requestId; });
      if (r) { if (body.status) r.status = body.status; if (body.reply !== undefined) r.reply = clip(body.reply, 600); r.updated_at = new Date().toISOString(); }
    } else if (action === 'delete_request' || action === 'delete_order') {
      state.requests = state.requests.filter(function (x) { return x.request_id !== body.requestId; });
      state.orders = state.orders.filter(function (x) { return x.request_id !== body.requestId; });
    } else if (action === 'save_order') {
      var code = clip(body.code, 40);
      if (!code) throw new Error('Please enter the bill or order number.');
      var o = state.orders.find(function (x) { return x.code === code; });
      if (o) { o.status = body.status; o.reply = clip(body.note, 300); }
      else state.orders.unshift({ request_id: 'o' + Date.now().toString(16) + Math.random().toString(16).slice(2, 10), kind: 'order', code: code, status: body.status, reply: clip(body.note, 300) });
    } else if (action === 'save_features') {
      Object.keys(body.features || {}).forEach(function (k) { if (typeof body.features[k] === 'boolean' && k in state.features) state.features[k] = body.features[k]; });
    } else if (action === 'set_bot_name') {
      state.facts.bot_name = clip(body.name, 40);
    } else if (action === 'save_info') {
      var info = body.info || {};
      Object.keys(INFO_KEYS).forEach(function (k) { if (typeof info[k] === 'string' && !(k === 'shop_name' && !info[k].trim())) state.facts[k] = clip(info[k], INFO_KEYS[k]); });
    } else if (action === 'studio_photo') {
      // Demo only: no AI here, so the "clean" photo is the same photo.
      var found = state.photos.find(function (p) { return p.photo_id === body.photoId && p.kind === 'product'; });
      if (!found) throw new Error('That photo was not found.');
      var parts = /^data:([^;]+);base64,(.*)$/.exec(found.photo_id);
      return { ok: true, image: { mimeType: parts[1], data: parts[2] }, left: 19 };
    } else if (action === 'replace_photo') {
      var old = state.photos.find(function (p) { return p.photo_id === body.photoId && p.kind === 'product'; });
      if (!old || !body.image || !body.image.data) throw new Error('That photo was not found.');
      old.photo_id = 'data:' + (body.image.mimeType || 'image/jpeg') + ';base64,' + body.image.data;
      syncProductPhotos(state);
    } else if (action === 'delete_bot') {
      if (body.confirm !== 'DELETE') throw new Error('Please confirm that you want to delete this bot.');
      return { ok: true, deleted: true };
    } else if (action === 'set_section') {
      var section = String(body.section || '');
      if (['about', 'gallery', 'map'].indexOf(section) === -1) throw new Error('Unknown section.');
      state.hiddenSections = (state.hiddenSections || []).filter(function (x) { return x !== section; });
      if (body.hidden !== false) state.hiddenSections.push(section);
    } else if (action === 'generate_about') {
      state.facts.about = aboutFrom(state.facts);
      if (!state.facts.about) throw new Error('Please add your shop name first.');
    } else if (action === 'sales_report') {
      var rep = salesReport(state, String(body.from || ''), String(body.to || ''));
      var viewWithReport = ownerView(state); viewWithReport.report = rep; return viewWithReport;
    } else if (action === 'plan_update') {
      var err = new Error('The AI helper is not available in the demo.');
      err.status = 501;
      throw err;
    } else if (action !== 'load') {
      throw new Error('Unknown action.');
    }
    return ownerView(state);
  }

  function json(body, status) {
    return new Response(JSON.stringify(body), { status: status || 200, headers: { 'Content-Type': 'application/json' } });
  }

  var realFetch = window.fetch.bind(window);
  window.fetch = function (input, init) {
    var url = typeof input === 'string' ? input : (input && input.url) || '';
    if (url.indexOf(BASE) !== 0) return realFetch(input, init);
    var path = url.slice(BASE.length).split('?')[0];
    var query = new URLSearchParams(url.indexOf('?') === -1 ? '' : url.slice(url.indexOf('?') + 1));
    var body = {};
    try { body = init && init.body ? JSON.parse(init.body) : {}; } catch (e) {}
    return new Promise(function (resolve) {
      window.setTimeout(function () {
        try {
          var state = load();
          if (path === '/api/botcraft/owner') {
            var view = handleOwner(state, body);
            // Deleting the demo bot clears the demo data instead of saving it again.
            if (view && view.deleted) { try { localStorage.removeItem(STATE_KEY); } catch (e) {} } else save(state);
            resolve(json(view));
          } else if (path === '/api/botcraft/chat') {
            var out = chatStep(state, body.text || '');
            save(state);
            resolve(json(out));
          } else if (path === '/api/botcraft/shop') {
            if (state.onboarding && state.onboarding.done) {
              var pubBot = { publicId: PUBLIC_ID, name: state.facts.shop_name, botName: state.facts.bot_name || defaultBotName(state.facts), wifi: null, openQuestions: state.questions.length, features: state.features };
              resolve(json({ ok: true, messages: [{ role: 'botcraft', text: 'Your shop assistant is ready. Tell me what changes — for example “Gold chain price 52000” — and I will update your page and your assistant.', created_at: new Date().toISOString() }], progress: { answered: 7, total: 7 }, bot: pubBot }));
            } else resolve(json({ ok: false, error: 'No saved setup.' }, 404));
          } else if (path === '/api/botcraft/bank') {
            resolve(json({ ok: true, name: 'Demo questions', question_count: 12 }));
          } else if (path === '/api/botcraft/public') {
            if (query.get('s') !== PUBLIC_ID || (state.onboarding && !state.onboarding.done)) { resolve(json({ ok: false, error: 'This shop\'s bot was not found.' }, 404)); return; }
            resolve(json(publicView(state)));
          } else if (path === '/api/botcraft/voice') {
            // Demo only: no AI hears the recording; a fixed question and a short silent "voice" show how it works.
            window.__lastVoice = { start: atob(String((body.audio && body.audio.data) || '').slice(0, 8)).slice(0, 4), chars: String((body.audio && body.audio.data) || '').length, photos: (body.images || []).length };
            var heardText = 'What are your timings?';
            var silent = (function () { var n = 48000, b = new Uint8Array(44 + n * 2), v = new DataView(b.buffer), w = function (o, t) { for (var i = 0; i < t.length; i++) v.setUint8(o + i, t.charCodeAt(i)); }; w(0, 'RIFF'); v.setUint32(4, 36 + n * 2, true); w(8, 'WAVE'); w(12, 'fmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, 16000, true); v.setUint32(28, 32000, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); w(36, 'data'); v.setUint32(40, n * 2, true); var s = ''; for (var i = 0; i < b.length; i++) s += String.fromCharCode(b[i]); return btoa(s); })();
            resolve(json({ ok: true, heard: heardText, reply: demoAnswer(state, heardText, '') || 'Please ask at the counter.', audio: { mimeType: 'audio/wav', data: silent }, suggestions: ['Show items & prices'] }));
          } else if (path === '/api/botcraft/ask') {
            var answer = (body.images && body.images.length) ? 'Demo: I received your photo' + (body.images.length > 1 ? 's' : '') + '. In the real bot the AI looks at the photo and matches it to this shop\'s items.' : demoAnswer(state, body.text || '', body.product || '');
            if (answer === null) {
              var qk = nameKey(body.text || '').slice(0, 200);
              var existing = state.questions.find(function (x) { return x.q_key === qk; });
              if (existing) { existing.times += 1; existing.last_at = new Date().toISOString(); }
              else state.questions.unshift({ q_key: qk, question: clip(body.text, 300), product: '', times: 1, last_at: new Date().toISOString() });
              save(state);
              answer = 'I am not sure about that. Please ask the owner at the counter — I have noted your question for them.';
            }
            resolve(json({ ok: true, reply: answer, suggestions: ['What are your timings?', 'Show items & prices'] }));
          } else if (path === '/api/botcraft/request') {
            var id = Date.now().toString(16).padStart(12, '0') + Math.random().toString(16).slice(2).padEnd(20, '0').slice(0, 20);
            var req = { request_id: id, kind: body.kind, code: String(100 + state.requests.length + 1), message: clip(body.message, 600), pickup: clip(body.pickup, 80), customer_name: clip(body.name, 60), status: 'new', reply: '', created_at: new Date().toISOString(), photo_id: body.image && body.image.data ? 'data:' + body.image.mimeType + ';base64,' + body.image.data : '' };
            state.requests.unshift(req);
            save(state);
            resolve(json({ ok: true, request: { id: id, code: req.code } }));
          } else if (path === '/api/botcraft/requests') {
            var ids = Array.isArray(body.ids) ? body.ids : [];
            resolve(json({ ok: true, requests: state.requests.filter(function (r) { return ids.indexOf(r.request_id) !== -1; }).map(function (r) { return { id: r.request_id, kind: r.kind, code: r.code, message: r.message, pickup: r.pickup, status: r.status, reply: r.reply, updatedAt: r.updated_at || r.created_at }; }) }));
          } else if (path === '/api/botcraft/order') {
            var found = state.orders.find(function (o) { return o.code === String(query.get('code') || '').trim(); });
            resolve(json({ ok: true, order: found ? { code: found.code, status: found.status, note: found.reply, updatedAt: '' } : null }));
          } else if (path === '/api/botcraft/push') {
            resolve(json({ ok: false, error: 'Notifications are not available in the demo.' }, 501));
          } else {
            resolve(json({ ok: false, error: 'Not available in the demo.' }, 404));
          }
        } catch (error) {
          resolve(json({ ok: false, error: error.message || 'Something went wrong.' }, error.status || 400));
        }
      }, 120);
    });
  };

  window.BOTCRAFT_DEMO_RESET = function () { try { localStorage.removeItem(STATE_KEY); } catch (e) {} };
  window.BOTCRAFT_DEMO_START_FRESH = function () { try { localStorage.setItem(STATE_KEY, JSON.stringify(blank())); } catch (e) {} };

  // A small ribbon so nobody mistakes the demo for a real shop.
  document.addEventListener('DOMContentLoaded', function () {
    var bar = document.createElement('div');
    bar.className = 'demo-ribbon';
    bar.innerHTML = 'Demo mode — data stays in this browser, no AI key needed. <a href="' + (location.pathname.indexOf('/salesbot/') !== -1 ? '../chatbot-builder/demo.html' : './demo.html') + '">Demo home</a>';
    document.body.prepend(bar);
  });
})();
