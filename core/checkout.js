// Checkout (step 4): domain help, online payment for the customer's own customers,
// one year of hosting, and the Razorpay payment. Until payment is switched on at the server,
// customers order on WhatsApp.
(() => {
  const s = Store.read();
  const id = new URLSearchParams(location.search).get('template') || s.templateId || 'restaurant-01';
  const t = getTemplate(id);
  if (!t) { location.href = 'index.html'; return; }
  if (s.templateId !== id) Store.update({ templateId: id });

  const BASE_PRICE = 599; // the server charges its own copy of this price (backend/sitecraft-ai/site-pay.js)
  const API = (window.SITECRAFT_API_BASE || 'https://sitecraft-ai.kammarivinaykumar216.workers.dev').replace(/\/+$/, '') + '/api/site/pay/';
  const WHATSAPP = '917981587505';
  // ?test=on on this device allows a no-money order while payment is off, for development.
  let testing = false;
  try {
    const want = new URLSearchParams(location.search).get('test');
    if (want === 'on') localStorage.setItem('sc-test-mode', '1');
    if (want === 'off') localStorage.removeItem('sc-test-mode');
    testing = localStorage.getItem('sc-test-mode') === '1';
  } catch {}

  const q = sel => document.querySelector(sel);
  const rupees = n => '₹' + Number(n).toLocaleString('en-IN');
  let domain = s.domainWanted || 'no';
  let online = s.customerOnlinePayment || 'no';
  let gateway = 'loading'; // loading | on | off | error
  let busy = false;
  const details = s.data || {};
  const phoneInput = q('#callPhone');
  if (phoneInput && !phoneInput.value) phoneInput.value = s.callbackPhone || (details.contact && (details.contact.phone || details.contact.whatsapp)) || '';

  const needsCall = () => domain === 'yes' || online === 'yes';
  const phoneOk = () => String(phoneInput ? phoneInput.value : '').replace(/[^\d]/g, '').length >= 10;
  // A paid order for this template. A test order only counts while real payment is off.
  const paidReceipt = () => {
    const r = SiteCraftReceipt.get(id);
    return r && r.paid && (r.orderId || (testing && gateway !== 'on')) ? r : null;
  };

  function save(extra) {
    Store.update({
      domainWanted: domain, customerOnlinePayment: online, storageWanted: 'no', storagePlanId: null,
      websitePrice: BASE_PRICE, hostingPrice: 0, storagePrice: 0,
      totalPrice: BASE_PRICE, hostingIncluded: true, hostingYears: 1,
      callbackPhone: needsCall() && phoneInput ? phoneInput.value.trim() : (s.callbackPhone || ''),
      ...extra
    });
  }

  function message(text, kind) {
    const note = q('#payStatus');
    note.textContent = text || '';
    note.className = 'demo-note' + (kind ? ' ' + kind : '');
    note.hidden = !text;
  }

  function sync() {
    document.querySelectorAll('[data-domain]').forEach(b => b.classList.toggle('active', b.dataset.domain === domain));
    document.querySelectorAll('[data-online-payment]').forEach(b => b.classList.toggle('active', b.dataset.onlinePayment === online));
    q('#executiveMessage').hidden = !needsCall();
    q('#executiveMessage strong').textContent = 'After you download, our executive will call you within 20 minutes.';
    q('#executiveMessage span').textContent = domain === 'yes' && online === 'yes'
      ? 'They will set up your domain and online payments. Domain charges and our service charge are extra; the executive will tell you the exact amount first.'
      : domain === 'yes'
        ? 'They will help you choose and connect your domain. Domain charges and our service charge are extra; the executive will tell you the exact amount first.'
        : 'They will help you set up online payments. Our service charge is extra; the executive will tell you the exact amount first.';
    q('#checkoutPrice').textContent = rupees(BASE_PRICE);
    q('#hostingPrice').textContent = 'Included';
    q('#grandTotal').textContent = rupees(BASE_PRICE);

    const paid = paidReceipt();
    const pending = SiteCraftReceipt.get(id);
    const whatsapp = !paid && !testing && (gateway === 'off' || gateway === 'error');
    q('#payBtn').textContent = paid ? 'Continue (already paid)'
      : gateway === 'loading' ? 'Checking payment…'
      : gateway === 'on' ? 'Pay ' + rupees(BASE_PRICE) + ' & continue'
      : testing ? 'Test order (no money)'
      : 'Order on WhatsApp';
    q('#recoverBtn').hidden = !(gateway === 'on' && !paid && pending && pending.orderId);
    q('#buyAgainBtn').hidden = !paid;
    if (!busy) {
      if (paid) message('You have already paid for this website. You will not be charged again.');
      else if (gateway === 'on') message('Secure payment by Razorpay: UPI, card or net banking.');
      else if (gateway === 'off') message(testing ? 'Test mode: online payment is off. No money is taken.' : 'Online payment starts soon. To order today, message us on WhatsApp.');
      else if (gateway === 'error') message('Could not reach the payment service. Please check your internet and reload this page.', 'error');
      else message('');
    }

    const agreed = Boolean(q('#agreeTerms') && q('#agreeTerms').checked);
    const blocked = busy || (!paid && gateway === 'loading') || (needsCall() && !phoneOk()) || !agreed;
    q('#callPhoneError').hidden = !(needsCall() && !phoneOk()) || !phoneInput.value;
    q('#payBtn').disabled = blocked;
    q('#payBtn').dataset.mode = paid ? 'paid' : gateway === 'on' ? 'pay' : whatsapp ? 'whatsapp' : testing ? 'test' : '';
    save();
  }

  async function call(action, body) {
    const response = await fetch(API + action, { method: body ? 'POST' : 'GET', headers: body ? { 'Content-Type': 'application/json' } : undefined, body: body ? JSON.stringify(body) : undefined });
    const data = await response.json().catch(() => ({}));
    if (!response.ok || !data.ok) { const error = new Error(data.error || 'The payment service is busy. Please try again.'); error.status = response.status; throw error; }
    return data;
  }

  function finish(receipt) {
    if (receipt) SiteCraftReceipt.set(id, receipt);
    save({ paid: true, paidAt: new Date().toISOString(), paymentMethod: receipt && receipt.orderId ? 'Razorpay' : receipt ? 'Test order' : s.paymentMethod, callbackSent: false, agreedNoRefundAt: new Date().toISOString() });
    location.href = 'success.html';
  }

  function loadRazorpay() {
    if (window.Razorpay) return Promise.resolve();
    return new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = 'https://checkout.razorpay.com/v1/checkout.js';
      script.onload = resolve;
      script.onerror = () => { script.remove(); reject(new Error('Could not open the payment window. Please check your internet and try again.')); };
      document.head.appendChild(script);
    });
  }

  function failed(error) {
    busy = false;
    sync();
    message(error.message, 'error');
  }

  async function pay() {
    busy = true;
    sync();
    message('Opening payment…');
    try {
      await loadRazorpay();
      const order = await call('order', { templateId: id });
      // Kept before paying, so a payment is not lost if this page closes.
      SiteCraftReceipt.set(id, { orderId: order.orderId, paid: false });
      new window.Razorpay({
        key: order.keyId, order_id: order.orderId, amount: order.amount, currency: order.currency,
        name: 'SiteCraft', description: t.name + ' website, 1 year hosting',
        prefill: { contact: phoneInput ? phoneInput.value : '' },
        theme: { color: '#8b5cf6' },
        handler: async r => {
          message('Confirming your payment…');
          try {
            await call('verify', { orderId: r.razorpay_order_id, paymentId: r.razorpay_payment_id, signature: r.razorpay_signature });
            finish({ orderId: r.razorpay_order_id, paid: true });
          } catch (error) { failed(error); }
        },
        modal: { ondismiss: () => { busy = false; sync(); } }
      }).open();
    } catch (error) { failed(error); }
  }

  // Asks the server whether the pending order was paid (the page closed before it heard back).
  async function recover(quiet) {
    const pending = SiteCraftReceipt.get(id);
    if (!pending || !pending.orderId || pending.paid) return;
    try {
      await call('recover', { orderId: pending.orderId });
      SiteCraftReceipt.set(id, { orderId: pending.orderId, paid: true });
      sync();
    } catch (error) { if (!quiet) failed(error); }
  }

  document.querySelectorAll('[data-domain]').forEach(b => b.onclick = () => { domain = b.dataset.domain; sync(); });
  document.querySelectorAll('[data-online-payment]').forEach(b => b.onclick = () => { online = b.dataset.onlinePayment; sync(); });
  if (phoneInput) phoneInput.addEventListener('input', sync);
  if (q('#agreeTerms')) q('#agreeTerms').addEventListener('change', sync);
  q('#recoverBtn').onclick = () => recover(false);
  q('#buyAgainBtn').onclick = () => { SiteCraftReceipt.clear(id); sync(); };

  q('#payBtn').onclick = () => {
    if (needsCall() && !phoneOk()) { q('#callPhoneError').hidden = false; phoneInput.focus(); return; }
    if (!q('#agreeTerms').checked) { q('#agreeTerms').focus(); return; }
    const mode = q('#payBtn').dataset.mode;
    if (mode === 'paid') finish(null);
    else if (mode === 'pay') pay();
    else if (mode === 'test') finish({ paid: true, test: true });
    else if (mode === 'whatsapp') {
      const text = 'Hi SiteCraft, I want to buy the ' + t.name + ' website (' + rupees(BASE_PRICE) + ', 1 year hosting).'
        + (domain === 'yes' ? ' I also need a domain.' : '') + (online === 'yes' ? ' I also need online payments.' : '');
      window.open('https://wa.me/' + WHATSAPP + '?text=' + encodeURIComponent(text), '_blank', 'noopener');
    }
  };
  q('#checkoutName').textContent = t.name;
  sync();
  call('config').then(config => { gateway = config.enabled ? 'on' : 'off'; sync(); if (gateway === 'on') recover(true); })
    .catch(error => { gateway = error.status === 404 ? 'off' : 'error'; sync(); });
})();
