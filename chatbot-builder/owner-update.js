// Owner Update mode: the owner types, speaks or sends photos ("Gold chain price
// 52000", "paneer out of stock", "new bangles arrived") and BotCraft shows what
// it will change. Nothing is saved until the owner taps Confirm.
//
// The plan comes from the AI helper on the server. If that is not available
// (no key yet, offline, busy, or demo mode) the rule-based planner in
// update-planner.js is used instead, and the screen says so.

import { applyPlan, runUndo } from './plan-apply.js?v=9';
import { describeOp, planLocally } from './update-planner.js?v=8';
import { premiumRecordingSupported, startRecording } from './premium-voice.js?v=1';

const GENERAL_EXAMPLES = ['Timings 10 am to 8 pm', 'Closed on Sunday'];

// Suggestions use the shop's own items, so an electronics shop never sees jewellery examples.
function examplesFor(view) {
  const names = ((view && view.products) || []).filter((item) => item.stock_status !== 'hidden').map((item) => item.name).filter(Boolean);
  if (!names.length) return ['Add first item and price', ...GENERAL_EXAMPLES];
  const pick = (index) => names[index % names.length];
  const step = Math.max(1, Math.floor(names.length / 3));
  return [`Sold 1 ${pick(0)}`, 'Today sales', `${pick(step)} out of stock`, `${pick(step)} price `, ...GENERAL_EXAMPLES];
}
const LANGS = [['te-IN', 'Telugu'], ['en-IN', 'English'], ['hi-IN', 'Hindi'], ['ta-IN', 'Tamil'], ['kn-IN', 'Kannada']];
const LANG_KEY = 'botcraft:ownerVoiceLang';

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text) node.textContent = text;
  return node;
}

// "Today sales?", "how much sale this week", "ఈరోజు సేల్స్": answered from the saved sales, no AI needed.
const SALES_QUESTION = /^\s*(?:(?:what|how|show|tell|give|today'?s?|this|my|total|sales?|report|which|ఈరోజు|ఇవాళ)\b[^]*\b(?:sales?|sold|revenue|collection)\b|[^]*\b(?:sales? (?:report|today|total|summary)|today'?s? sales?|sales? (?:this|last) (?:week|month))\b[^]*|[^]*(?:సేల్స్|అమ్మకాలు|बिक्री)[^]*)\s*\??\s*$/i;
const UPDATE_VERB = /\b(sold|sale)\s+\d|\bsold\s+(?:one|two|three|an?|the)\b/i;

export function salesReport(sales, text = '') {
  if (!sales) return 'Sales records are not available right now.';
  const period = /\b(month|30)\b|నెల/i.test(text) ? 'month' : /\b(week|7)\b|వారం/i.test(text) ? 'week' : 'today';
  const label = { today: 'Today', week: 'In the last 7 days', month: 'In the last 30 days' }[period];
  const data = sales[period];
  if (!data.sales) return `${label}: no sales recorded yet. Tell me what you sold, for example “Sold 2 iPhone 15”.`;
  const money = (n) => `₹${Number(n || 0).toLocaleString('en-IN')}`;
  const lines = [`${label}: ${data.sales} sale${data.sales === 1 ? '' : 's'}, ${data.qty} item${data.qty === 1 ? '' : 's'}, total ${money(data.total)}.`];
  if (period === 'today') {
    for (const item of sales.todayItems.slice(0, 8)) lines.push(`• ${item.qty} × ${item.name} — ${money(item.total)}`);
    const pay = Object.entries(sales.todayByPayment || {}).filter(([, a]) => a).map(([how, a]) => `${how === 'other' ? 'Not said' : how.toUpperCase()} ${money(a)}`);
    if (pay.length) lines.push(`Paid by: ${pay.join(', ')}`);
  }
  if (data.unpriced) lines.push(`${data.unpriced} sale${data.unpriced === 1 ? ' has' : 's have'} no price, so ${data.unpriced === 1 ? 'it is' : 'they are'} counted as ₹0. Set the item price to fix future sales.`);
  return lines.join('\n');
}

export function initUpdateChat({ getView, call, prepareImage, apiBase, shopId }) {
  const root = document.querySelector('#updateChat');
  if (!root) return null;
  const log = root.querySelector('.uc-log');
  const form = root.querySelector('.uc-form');
  const input = root.querySelector('.uc-input');
  const fileInput = root.querySelector('.uc-file');
  const tray = root.querySelector('.uc-tray');
  const micButton = root.querySelector('.uc-mic');
  const langSelect = root.querySelector('.uc-lang');
  const sendButton = root.querySelector('.uc-send');
  const chips = root.querySelector('.uc-chips');

  let attached = []; // { file, url, image }
  let pending = null; // { ops, images, card }
  let busy = false;

  const scrollDown = () => { log.scrollTop = log.scrollHeight; };
  function bubble(role, text) {
    const node = el('div', `uc-msg uc-${role}`);
    if (text) node.textContent = text;
    log.append(node);
    scrollDown();
    return node;
  }

  // ---- Photos the owner attaches ----
  function renderTray() {
    tray.replaceChildren(...attached.map((item, index) => {
      const box = el('div', 'uc-thumb');
      const image = el('img');
      image.src = item.url;
      image.alt = `Photo ${index + 1}`;
      const remove = el('button', 'uc-x', '×');
      remove.type = 'button';
      remove.setAttribute('aria-label', `Remove photo ${index + 1}`);
      remove.addEventListener('click', () => { URL.revokeObjectURL(item.url); attached.splice(index, 1); renderTray(); });
      box.append(image, remove);
      return box;
    }));
    tray.hidden = !attached.length;
  }
  fileInput.addEventListener('change', async () => {
    for (const file of [...fileInput.files].slice(0, 3 - attached.length)) {
      try {
        attached.push({ file, url: URL.createObjectURL(file), image: await prepareImage(file) });
      } catch { bubble('bot', 'That photo could not be read. Please choose a JPG or PNG photo.'); }
    }
    fileInput.value = '';
    renderTray();
  });

  // ---- Planning: AI helper first, rules as the fallback ----
  async function requestPlan(text, images) {
    const view = getView();
    let creditNote = '';
    if (!window.BOTCRAFT_DEMO) {
      try {
        const response = await fetch(`${apiBase}/api/botcraft/owner`, {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ shopId, action: 'plan_update', text, images }),
        });
        const data = await response.json();
        if (response.ok && data.ok && data.plan) return { ...data.plan, source: 'ai', credits: data.credits || null };
        // No credits left: say so, then use the basic rules, which cost nothing.
        if (response.status === 402 && data.code === 'no_credits') creditNote = data.error;
      } catch { /* fall through to the basic planner */ }
    }
    const plan = planLocally(text, { products: view.products || [], imageCount: images.length });
    return { ...plan, source: 'basic', creditNote };
  }

  async function submit(textOverride) {
    if (busy) return;
    const text = (textOverride ?? input.value).trim();
    if (!text && !attached.length) return;
    busy = true;
    sendButton.disabled = true;
    const sent = attached.slice();
    const mine = bubble('owner', text);
    for (const item of sent) { const image = el('img', 'uc-sent'); image.src = item.url; mine.append(image); }
    if (!text) mine.prepend(document.createTextNode('📷 '));
    input.value = '';
    attached = [];
    renderTray();
    dropPending();
    if (!sent.length && SALES_QUESTION.test(text) && !UPDATE_VERB.test(text)) { bubble('bot', salesReport(getView().sales, text)); busy = false; sendButton.disabled = false; return; }
    const thinking = bubble('bot', 'Checking…');
    thinking.classList.add('uc-typing');
    const images = sent.map((item) => item.image);
    const plan = await requestPlan(text, images);
    thinking.remove();
    showPlan(plan, images);
    busy = false;
    sendButton.disabled = false;
  }

  function dropPending() {
    if (pending?.card) pending.card.remove();
    pending = null;
  }

  function speak(text) {
    const synth = window.speechSynthesis;
    if (!synth) return;
    synth.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = langSelect.value;
    synth.speak(utterance);
  }

  function showPlan(plan, images) {
    const view = getView();
    const lines = plan.ops.map((op) => describeOp(op, view.products || [], view.info || {}));
    const head = plan.source === 'basic' ? 'I will make these changes (basic mode — please check each line):' : 'I will make these changes:';
    if (!plan.ops.length) {
      bubble('bot', [plan.unclear || plan.summary || 'I could not find a change to make. Try: “Gold chain price 52000”.', plan.creditNote, plan.credits?.used ? `🪙 The AI helper used ${plan.credits.used} credit${plan.credits.used === 1 ? '' : 's'} for this.` : ''].filter(Boolean).join('\n\n'));
      return;
    }
    const card = el('div', 'uc-msg uc-bot uc-plan');
    card.append(el('div', 'uc-plan-head', head));
    const list = el('ul', 'uc-plan-list');
    for (const line of lines) {
      const item = el('li', line.danger ? 'uc-danger' : '');
      item.append(el('span', 'uc-icon', line.icon), document.createTextNode(` ${line.text}`));
      list.append(item);
    }
    card.append(list);
    if (plan.unclear) card.append(el('p', 'uc-note', plan.unclear));
    if (plan.creditNote) card.append(el('p', 'uc-note', plan.creditNote));
    if (plan.credits?.used) card.append(el('p', 'uc-note', `🪙 The AI helper used ${plan.credits.used} credit${plan.credits.used === 1 ? '' : 's'} for this. Changes that need no AI cost nothing.`));
    const actions = el('div', 'uc-actions');
    const confirm = el('button', 'btn uc-confirm', '✅ Confirm & update');
    confirm.type = 'button';
    const cancel = el('button', 'btn btn-light', 'Cancel');
    cancel.type = 'button';
    const read = el('button', 'btn btn-light', '🔊 Read');
    read.type = 'button';
    actions.append(confirm, cancel, read);
    card.append(actions);
    log.append(card);
    scrollDown();
    pending = { ops: plan.ops, images, card };
    cancel.addEventListener('click', () => { dropPending(); bubble('bot', 'Okay, nothing was changed.'); });
    read.addEventListener('click', () => speak(`${head} ${lines.map((line) => line.text).join('. ')}. Say confirm to save.`));
    confirm.addEventListener('click', async () => {
      if (!pending) return;
      const { ops, images: sentImages } = pending;
      actions.querySelectorAll('button').forEach((b) => { b.disabled = true; });
      confirm.textContent = 'Saving…';
      await apply(ops, sentImages, card);
    });
  }

  // ---- Applying a confirmed plan ----
  async function apply(ops, images, card) {
    const { done, failed, undo, undoable } = await applyPlan({ ops, images, call, getView });
    card.remove();
    pending = null;
    const result = el('div', 'uc-msg uc-bot uc-result');
    result.append(el('div', failed ? 'uc-warn' : 'uc-ok', failed
      ? `Saved ${done} change${done === 1 ? '' : 's'}. ${failed} could not be saved — please check the item names.`
      : `✅ Done — ${done} change${done === 1 ? '' : 's'} saved. Your customers see it right away.`));
    const actions = el('div', 'uc-actions');
    const open = document.querySelector('#openBot');
    if (open && !open.hidden) {
      const link = el('a', 'btn btn-light', 'See customer page');
      link.href = open.href;
      link.target = '_blank';
      link.rel = 'noopener';
      actions.append(link);
    }
    if (undoable) {
      const button = el('button', 'btn btn-light', '↩ Undo');
      button.type = 'button';
      button.addEventListener('click', async () => {
        button.disabled = true;
        await runUndo(undo, call);
        result.replaceChildren(el('div', 'uc-ok', '↩ Undone. Everything is back as it was.'));
      });
      actions.append(button);
    }
    if (actions.childNodes.length) result.append(actions);
    log.append(result);
    scrollDown();
  }

  // ---- Voice: speak the change instead of typing it ----
  const PHOTO_WORDS = /\b(photo|photos|picture|pictures|pic|pics|image|images)\b|ఫోటో|ఫొటో|చిత్రం|फोटो|तस्वीर/i;
  const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  let recognizer = null;
  const savedLang = (() => { try { return localStorage.getItem(LANG_KEY); } catch { return null; } })();
  langSelect.replaceChildren(...LANGS.map(([code, label]) => {
    const option = el('option', '', label);
    option.value = code;
    option.selected = code === (savedLang || 'te-IN');
    return option;
  }));
  langSelect.addEventListener('change', () => { try { localStorage.setItem(LANG_KEY, langSelect.value); } catch {} });

  // What the owner said (from either voice engine): send it, or wait for a photo first.
  function handleHeard(heard) {
    if (!heard.trim()) return;
    // "this is the gold chain photo" with no photo yet: keep the words and ask for the photo, so they are sent together.
    if (!attached.length && PHOTO_WORDS.test(heard)) {
      input.value = heard;
      bubble('bot', 'Now tap 📷 to add the photo, then press Check.');
      return;
    }
    submit(heard);
  }

  // Premium voice (ElevenLabs on the server): record, then turn the recording into text.
  // If the server cannot do it, the phone's own voice typing takes over.
  let recording = null;
  let premiumDown = false;
  const usePremium = () => !premiumDown && premiumRecordingSupported() && Boolean(getView().premiumVoice);
  function showListening(on, placeholder) {
    micButton.classList.toggle('uc-listening', on);
    micButton.setAttribute('aria-pressed', String(on));
    input.placeholder = placeholder;
  }
  async function startPremium() {
    window.speechSynthesis?.cancel();
    try {
      recording = await startRecording({ apiBase, shopId });
    } catch {
      bubble('bot', 'Please allow the microphone for this page, then tap the mic again.');
      return;
    }
    showListening(true, 'Recording… tap the mic when you finish');
    const started = recording;
    started.ended.then(() => { if (recording === started) finishPremium(); });
  }
  async function finishPremium() {
    const active = recording;
    recording = null;
    if (!active) return;
    showListening(false, 'Turning your voice into text…');
    const result = await active.stop();
    showListening(false, 'Type or speak a change…');
    if (result.error) {
      bubble('bot', result.error);
      if (result.fallback && Recognition) { premiumDown = true; bubble('bot', 'I will use your phone\'s voice typing now. Tap the mic and speak again.'); }
      return;
    }
    handleHeard(result.text);
  }

  function stopListening() {
    recognizer?.stop();
  }
  function startListening() {
    if (!Recognition) return;
    window.speechSynthesis?.cancel();
    let heard = '';
    recognizer = new Recognition();
    recognizer.lang = langSelect.value;
    recognizer.interimResults = true;
    recognizer.maxAlternatives = 1;
    micButton.classList.add('uc-listening');
    micButton.setAttribute('aria-pressed', 'true');
    input.placeholder = 'Listening… speak now';
    recognizer.onresult = (event) => {
      heard = Array.from(event.results).map((result) => result[0].transcript).join('');
      input.value = heard;
    };
    recognizer.onerror = (event) => {
      if (event.error === 'not-allowed' || event.error === 'service-not-allowed') bubble('bot', 'Please allow the microphone for this page, then tap the mic again.');
    };
    recognizer.onend = () => {
      recognizer = null;
      micButton.classList.remove('uc-listening');
      micButton.setAttribute('aria-pressed', 'false');
      input.placeholder = 'Type or speak a change…';
      handleHeard(heard);
    };
    try { recognizer.start(); } catch { micButton.classList.remove('uc-listening'); }
  }
  if (Recognition || premiumRecordingSupported()) {
    micButton.addEventListener('click', () => {
      if (recording) finishPremium();
      else if (recognizer) stopListening();
      else if (usePremium()) startPremium();
      else startListening();
    });
  } else {
    micButton.hidden = true;
    langSelect.hidden = true;
  }

  // ---- Wiring ----
  form.addEventListener('submit', (event) => { event.preventDefault(); submit(); });
  input.addEventListener('keydown', (event) => { if (event.key === 'Enter' && !event.shiftKey) { event.preventDefault(); submit(); } });
  let chipKey = '';
  const renderChips = () => {
    const examples = examplesFor(getView());
    const key = examples.join('|');
    if (key === chipKey) return;
    chipKey = key;
    chips.replaceChildren(...examples.map((example) => {
      const chip = el('button', 'uc-chip', example.trim());
      chip.type = 'button';
      chip.addEventListener('click', () => { input.value = example; input.focus(); });
      return chip;
    }));
  };
  renderChips();
  document.addEventListener('botcraft:view', renderChips);
  bubble('bot', 'Tell me what changed in your shop — type it, speak it, or send a photo. I will show you the changes first, and nothing is saved until you confirm.');
  return { submit };
}
