// AI Text to Voice page. Talks to the Worker routes in backend/sitecraft-ai/voice-studio.js.
(function () {
  'use strict';
  const API = (window.SITECRAFT_API_BASE || 'https://sitecraft-ai.kammarivinaykumar216.workers.dev').replace(/\/+$/, '') + '/api/voice/';
  const WALLET_KEY = 'sc_voice_wallet';
  const ORDER_KEY = 'sc_voice_last_order';
  const $ = (sel) => document.querySelector(sel);

  const store = {
    get(key) { try { return localStorage.getItem(key) || ''; } catch { return ''; } },
    set(key, value) { try { value ? localStorage.setItem(key, value) : localStorage.removeItem(key); } catch {} },
  };

  // Shown before the config loads, and if it cannot load.
  const FALLBACK = {
    multipliers: { flash: 1.5, lite: 1, sarvam: 1 },
    enabled: false, textTools: false, freeWords: 300, maxWordsPerGeneration: 800, payments: false,
    styles: [
      { id: 'auto', label: '✨ Auto', note: 'AI picks the style' }, { id: 'normal', label: 'Normal' }, { id: 'narration', label: 'Narration' }, { id: 'news', label: 'News' },
      { id: 'conversational', label: 'Conversational', acting: true }, { id: 'emotional', label: 'Emotional', acting: true },
      { id: 'comedy', label: 'Comedy', acting: true }, { id: 'motivational', label: 'Motivational', acting: true },
      { id: 'whisper', label: 'Whisper', acting: true },
    ],
    dialects: [{ id: 'none', label: 'Standard' }, { id: 'telangana', label: 'Telangana' }, { id: 'andhra', label: 'Godavari / Coastal Andhra' }, { id: 'rayalaseema', label: 'Rayalaseema' }, { id: 'hyderabadi', label: 'Hyderabadi' }],
    currency: 'INR',
    packs: [
      { id: 'w1k', words: 1000, amount: 4900, currency: 'INR', label: '1K words' }, { id: 'w2k', words: 2000, amount: 7900, currency: 'INR', label: '2K words' },
      { id: 'w5k', words: 5000, amount: 17900, currency: 'INR', label: '5K words', badge: 'Most popular' },
      { id: 'w10k', words: 10000, amount: 34900, currency: 'INR', label: '10K words' }, { id: 'w25k', words: 25000, amount: 84900, currency: 'INR', label: '25K words', badge: 'Best value' },
    ],
  };

  const state = { config: FALLBACK, token: store.get(WALLET_KEY), words: null, urls: [], job: null, running: false, stop: false, lastText: '', undoText: '',
    direction: '', readText: '', briefScript: '', beforeBrief: null, reading: false };
  // ~5–6 minutes of speech per part; must stay under the server's 800-word limit.
  const PART_WORDS = 750;
  const AUTO_RETRIES = 3;

  // Same rule as the server: each word once, 8 letters count as at least one word, and every 2 characters of
  // Chinese, Japanese, Korean or Thai (written without spaces) count as a word.
  const CJK_THAI = /[\u0e00-\u0e7f\u3040-\u30ff\u3400-\u4dbf\u4e00-\u9fff\uac00-\ud7af\uf900-\ufaff]/gu;
  function billableWords(text) {
    const t = String(text || '').trim();
    if (!t) return 0;
    const cjk = (t.match(CJK_THAI) || []).length;
    const rest = t.replace(CJK_THAI, ' ');
    const words = rest.split(/\s+/).filter(Boolean).length;
    const letters = rest.replace(/\s+/g, '').length;
    return Math.max(words, Math.ceil(letters / 8)) + Math.ceil(cjk / 2);
  }

  // Words charged: the stronger voice engine (acting styles, accents, ages) uses more words per word, plain styles
  // in Indian languages (Sarvam) use 1. The server decides; this estimate follows the same rule.
  function rateFor(text, style, age, dialect, character = selected('character')) {
    const m = state.config.multipliers || { flash: 1.5, lite: 1 };
    const acting = Boolean(state.config.styles.find((item) => item.id === style)?.acting);
    if (acting || state.direction || (character && character !== 'none') || (age && age !== 'adult') || (dialect && dialect !== 'none')) return m.flash;
    const indic = (String(text).match(/[\u0900-\u0d7f]/g) || []).length;
    const latin = (String(text).match(/[A-Za-z]/g) || []).length;
    return indic > latin ? 1 : m.lite;
  }
  const chargedWords = (text, style, age, dialect) => Math.ceil(billableWords(text) * rateFor(text, style, age, dialect));

  // Your own Gemini keys (shown to the owner, or at voice-studio.html#mykey). They stay in this browser.
  // The first one is in use; a key that fails goes to the end of the list.
  const OWN_KEY = 'sitecraft-voice-own-key';
  const KEY_PATTERN = /^[A-Za-z0-9._-]{20,200}$/;
  // What Google says when the trouble is the key, so another key may work.
  const KEY_TROUBLE = /quota|credit|billing|prepa|exhaust|rate limit|api[ _]?key|permission|denied|suspended|disabled|leaked|has not been used|check the key/i;
  const ownKeys = () => store.get(OWN_KEY).split(/\s+/).filter((key) => KEY_PATTERN.test(key));
  const saveKeys = (keys) => store.set(OWN_KEY, keys.join('\n'));
  const ownKey = () => ownKeys()[0] || '';
  function nextKey() {
    const keys = ownKeys();
    saveKeys([...keys.slice(1), keys[0]]);
    showKeys();
  }
  const requestHeaders = () => ({ 'Content-Type': 'application/json', ...(ownKey() ? { 'X-Gemini-Key': ownKey() } : {}) });

  async function post(action, body) {
    const response = await fetch(API + action, { method: 'POST', headers: requestHeaders(), body: JSON.stringify(body || {}) });
    const data = await response.json().catch(() => ({ ok: false, error: 'Unexpected reply from the server.' }));
    return { status: response.status, ...data };
  }

  function say(el, text, kind) {
    el.textContent = text || '';
    el.classList.toggle('error', kind === 'error');
    el.classList.toggle('ok', kind === 'ok');
  }
  const status = (text, kind) => say($('#status'), text, kind);
  const payStatus = (text, kind) => say($('#payStatus'), text, kind);

  function setWords(words) {
    state.words = Number.isFinite(Number(words)) ? Number(words) : null;
    $('#wordsLeft').textContent = state.words === null ? '—' : state.words.toLocaleString('en-IN');
    updateCount();
  }

  function setToken(token) {
    state.token = token;
    store.set(WALLET_KEY, token);
    $('#walletCode').textContent = token || '—';
  }

  // ---------- render ----------

  function renderStyles() {
    const box = $('#styles');
    const current = box.querySelector('input:checked')?.value || 'normal';
    box.innerHTML = '';
    let group = null;
    let grid = null;
    state.config.styles.forEach((s) => {
      if (!grid || (s.group || '') !== group) {
        group = s.group || '';
        if (group) {
          const head = document.createElement('p');
          head.className = 'vs-style-group';
          head.textContent = group;
          box.append(head);
        }
        grid = document.createElement('div');
        grid.className = 'vs-styles';
        box.append(grid);
      }
      const label = document.createElement('label');
      label.className = 'vs-style';
      const input = Object.assign(document.createElement('input'), { type: 'radio', name: 'style', value: s.id, checked: s.id === current });
      const span = document.createElement('span');
      span.append(s.label);
      const small = document.createElement('small');
      small.textContent = s.note || '';
      span.append(small);
      label.append(input, span);
      grid.append(label);
    });
  }

  function renderDialects() {
    const select = $('#dialect');
    const current = select.value || 'none';
    select.innerHTML = '';
    const groups = new Map();
    state.config.dialects.forEach((d) => {
      const option = new Option(d.label, d.id, false, d.id === current);
      if (!d.group) { select.append(option); return; }
      if (!groups.has(d.group)) {
        const og = document.createElement('optgroup');
        og.label = d.group;
        groups.set(d.group, og);
        select.append(og);
      }
      groups.get(d.group).append(option);
    });
  }

  // amount is in the smallest unit of the currency (1/100).
  function money(amount, currency) {
    const value = amount / 100;
    try {
      return new Intl.NumberFormat(currency === 'INR' ? 'en-IN' : 'en', { style: 'currency', currency, minimumFractionDigits: currency === 'INR' ? 0 : 2, maximumFractionDigits: 2 }).format(value);
    } catch {
      return `${currency} ${value.toFixed(2)}`;
    }
  }

  function renderPacks() {
    const grid = $('#packGrid');
    grid.innerHTML = '';
    const base = state.config.packs[0];
    const basePer1k = base ? base.amount / (base.words / 1000) : 0;
    state.config.packs.forEach((p) => {
      const per1k = p.amount / (p.words / 1000);
      const save = basePer1k && per1k < basePer1k ? Math.round((1 - per1k / basePer1k) * 100) : 0;
      const card = document.createElement('div');
      card.className = 'vs-pack' + (p.badge === 'Most popular' ? ' hot' : '');
      card.innerHTML = (p.badge ? '<span class="badge"></span>' : '') + '<h3></h3><div class="price"></div><div class="per"></div><div class="save"></div><button type="button" class="vs-btn primary">Buy</button>';
      if (p.badge) card.querySelector('.badge').textContent = p.badge;
      card.querySelector('h3').textContent = p.label;
      card.querySelector('.price').textContent = money(p.amount, p.currency);
      card.querySelector('.per').textContent = money(Math.round(per1k), p.currency) + ' per 1K words';
      card.querySelector('.save').textContent = save ? `Save ${save}%` : '';
      const button = card.querySelector('button');
      button.dataset.pack = p.id;
      button.setAttribute('aria-label', `Buy ${p.label} for ${money(p.amount, p.currency)}`);
      button.addEventListener('click', () => buy(p, button));
      grid.append(card);
    });
  }

  const fmt = (n) => Number(n).toLocaleString('en-IN');

  function updateCount() {
    const text = $('#script').value;
    renderCast();
    const cast = activeCast(text);
    const dialogue = cast ? castParts(cast) : null;
    const words = dialogue ? dialogue.reduce((sum, lines) => sum + castWords(lines), 0) : chargedWords(text, selected('style'), selected('age'), $('#dialect').value);
    const parts = dialogue ? dialogue.length : words ? splitParts(text).length : 0;
    const info = $('#wordInfo');
    info.textContent = !words ? '0 words' : parts > 1 ? `${fmt(words)} words · ${parts} parts${dialogue ? '' : ' (~5–6 min each)'}` : `${fmt(words)} word${words === 1 ? '' : 's'}`;
    const btn = $('#generateBtn');
    if (state.running || state.reading) return;
    btn.textContent = !words ? '🎙️ Make voice' : parts > 1 ? `🎙️ Make ${parts} parts · uses ${fmt(words)} words` : `🎙️ Make voice · uses ${fmt(words)} word${words === 1 ? '' : 's'}`;
    if (ownKey() && words) btn.textContent = parts > 1 ? `🎙️ Make ${parts} parts · your key` : '🎙️ Make voice · your key';
    btn.disabled = !state.config.enabled || !words;
  }

  function applyConfig() {
    const c = state.config;
    $('#freeWordsChip').textContent = c.freeWords;
    renderStyles();
    renderDialects();
    renderPacks();
    $('#textTools').hidden = !c.textTools;
    const m = c.multipliers || { flash: 1.5, lite: 1 };
    const hint = $('#rateHint');
    hint.hidden = m.flash <= 1 && m.lite <= 1;
    hint.textContent = `Words used: acting styles (Emotional, Horror, Comedy…), accents and Child, Teen, Young or Senior voices need the stronger voice engine, so each word counts as ${m.flash} words. Plain styles in Indian languages count 1 word per word${m.lite > 1 ? `; plain styles in other languages count ${m.lite}` : ''}. The button shows the exact number before you make the voice.`;
    const banner = $('#offBanner');
    banner.hidden = c.enabled;
    banner.textContent = c.enabled ? '' : 'Text to Voice is opening very soon. You can try the page now; making voices will switch on shortly.';
    updateCount();
  }

  // ---------- wallet ----------

  // Only wallets listed in VOICE_TEST_WALLETS get `owner` and `health` back.
  function renderOwner(result) {
    const box = $('#ownerBanner');
    state.owner = Boolean(result && result.owner);
    showKeys();
    if (!state.owner) { box.hidden = true; return; }
    box.hidden = false;
    box.innerHTML = '';
    const head = document.createElement('strong');
    const list = Array.isArray(result.health) ? result.health : [];
    head.textContent = list.length ? '⚠ Owner alert (last 24 hours)' : '✓ Owner: no voice problems in the last 24 hours';
    box.append(head);
    box.classList.toggle('ok', !list.length);
    list.forEach((h) => {
      const line = document.createElement('div');
      const mins = Math.max(1, Math.round((Date.now() - Date.parse(h.lastAt)) / 60000));
      const ago = mins < 60 ? `${mins} min ago` : `${Math.round(mins / 60)} h ago`;
      line.textContent = `${h.message} Failed voices today: ${h.count}. Last: ${ago}.`;
      box.append(line);
    });
  }

  async function loadWallet(token) {
    const result = await post('wallet', { token });
    if (!result.ok) { setWords(null); return false; }
    setToken(result.token);
    setWords(result.words);
    renderOwner(result);
    if (result.isNew && result.freeGiven) status(`Welcome! ${result.words} free words are added. Try it now.`, 'ok');
    return true;
  }

  // ---------- keep the current job across refreshes (IndexedDB) ----------
  // Finished parts are saved with their audio, so a refresh or closed tab
  // never loses them; Continue makes only the parts that are left.

  function idb() {
    return new Promise((resolve, reject) => {
      const req = indexedDB.open('sc_voice', 1);
      req.onupgradeneeded = () => req.result.createObjectStore('kv');
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }
  async function idbDo(mode, fn) {
    const db = await idb();
    return new Promise((resolve, reject) => {
      const tx = db.transaction('kv', mode);
      const req = fn(tx.objectStore('kv'));
      tx.oncomplete = () => { db.close(); resolve(req?.result); };
      tx.onerror = () => { db.close(); reject(tx.error); };
    });
  }
  const idbGet = (key) => idbDo('readonly', (st) => st.get(key));
  const idbSet = (key, value) => idbDo('readwrite', (st) => st.put(value, key));
  const idbDel = (key) => idbDo('readwrite', (st) => st.delete(key));

  async function saveJob(job) {
    try {
      await idbSet('job', {
        savedAt: Date.now(), fullText: job.fullText, base: job.base, style: job.style, voice: job.voice, age: job.age, character: job.character, intensity: job.intensity, dialect: job.dialect, direction: job.direction,
        parts: job.parts.map((p) => ({ text: p.text, lines: p.lines, words: p.words, fileName: p.fileName, done: p.done, blob: p.blob || null })),
      });
    } catch { /* private mode or storage full: the job still works, it just is not kept */ }
  }

  function buildRows(job) {
    const list = $('#parts');
    list.innerHTML = '';
    job.rows = [];
    job.parts.forEach((p, i) => { const row = partRow(job, i); job.rows.push(row); list.append(row); setPartState(job, i, p.done ? 'Ready ✓' : 'Waiting', p.done ? 'ok' : ''); });
    $('#result').hidden = false;
    $('#reportForm').hidden = true;
    $('#mergedBox').hidden = true;
  }

  async function restoreJob() {
    let saved;
    try { saved = await idbGet('job'); } catch { return; }
    if (!saved || !Array.isArray(saved.parts) || !saved.parts.length) return;
    const job = { ...saved, parts: saved.parts.map((p) => ({ ...p, done: Boolean(p.done && p.blob) })), rows: [] };
    if (!$('#script').value && job.fullText) $('#script').value = job.fullText;
    if (!$('#fileName').value && job.base && job.base !== 'voice') $('#fileName').value = job.base;
    const styleInput = document.querySelector(`input[name="style"][value="${job.style}"]`);
    if (styleInput) styleInput.checked = true;
    const voiceInput = document.querySelector(`input[name="voice"][value="${job.voice}"]`);
    if (voiceInput) voiceInput.checked = true;
    const characterInput = document.querySelector(`input[name="character"][value="${job.character || 'none'}"]`);
    if (characterInput) characterInput.checked = true;
    const ageInput = document.querySelector(`input[name="age"][value="${job.age || 'adult'}"]`);
    if (ageInput) ageInput.checked = true;
    const intensityInput = document.querySelector(`input[name="intensity"][value="${selected('intensity') || 'natural'}"]`);
    if (intensityInput) intensityInput.checked = true;
    if (job.dialect) $('#dialect').value = job.dialect;
    if (job.direction && $('#script').value.trim() === String(job.fullText || '').trim()) {
      state.direction = job.direction;
      state.briefScript = state.readText = $('#script').value.trim();
      showBrief();
    }
    buildRows(job);
    job.parts.forEach((p, i) => { if (p.done) showPartReady(job, i, p.blob); });
    state.job = job;
    state.lastText = String(job.fullText || '').slice(0, 2000);
    const ready = job.parts.filter((p) => p.done).length;
    const allDone = ready === job.parts.length;
    $('#downloadAll').hidden = !allDone || job.parts.length < 2;
    $('#mergeBtn').hidden = !allDone || job.parts.length < 2;
    $('#clearJob').hidden = false;
    if (!allDone) {
      showContinue(job);
      status(`Welcome back! Your last script has ${ready} of ${job.parts.length} parts ready. Tap “Continue” to make the rest.`, 'ok');
    }
    updateCount();
  }

  function showKeys(note) {
    const keys = ownKeys();
    $('#ownKeyBox').hidden = !(keys.length || state.owner || location.hash === '#mykey');
    const list = $('#ownKeyList');
    list.innerHTML = '';
    keys.forEach((key, i) => {
      const row = document.createElement('div');
      row.className = 'vs-code-row';
      const name = document.createElement('code');
      name.textContent = `Key ${i + 1} ····${key.slice(-4)}${i ? '' : ' · in use'}`;
      const remove = document.createElement('button');
      remove.type = 'button';
      remove.className = 'vs-btn small ghost';
      remove.textContent = 'Remove';
      remove.addEventListener('click', () => { saveKeys(ownKeys().filter((k) => k !== key)); keysChanged('Key removed.'); });
      row.append(name, remove);
      list.append(row);
    });
    $('#ownKeyState').textContent = note || (keys.length ? 'Voices are made with your key. No words are used.' : '');
  }

  // Switches the page between your keys and the site's own voices, without a reload.
  function keysChanged(note) {
    const usable = state.serverEnabled || Boolean(ownKey());
    state.config.enabled = usable;
    state.config.textTools = state.serverTextTools || Boolean(ownKey());
    $('#textTools').hidden = !state.config.textTools;
    $('#offBanner').hidden = usable;
    showKeys(note);
    updateCount();
  }

  function addKeys(text) {
    const found = String(text).split(/[\s,;'"]+/).filter((key) => KEY_PATTERN.test(key));
    if (!found.length) { showKeys('That does not look like a Gemini key.'); return; }
    const first = !ownKey();
    saveKeys([...new Set([...ownKeys(), ...found])]);
    $('#ownKeyInput').value = '';
    const count = ownKeys().length;
    keysChanged(`Saved. ${count} key${count === 1 ? '' : 's'} ready. No words are used.`);
    if (first && state.words === null) loadWallet(state.token).catch(() => {});
  }

  function setupOwnKey() {
    const input = $('#ownKeyInput');
    $('#ownKeySave').addEventListener('click', () => addKeys(input.value));
    input.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); addKeys(input.value); } });
    // A pasted list would lose its line breaks in the box, so several keys are taken straight from the clipboard.
    input.addEventListener('paste', (e) => {
      const text = e.clipboardData?.getData('text') || '';
      if (text.trim().split(/[\s,;]+/).length < 2) return;
      e.preventDefault();
      addKeys(text);
    });
    window.addEventListener('hashchange', () => showKeys());
    showKeys();
  }

  async function init() {
    setupOwnKey();
    renderStyles(); renderDialects(); renderPacks(); updateCount();
    $('#walletCode').textContent = state.token || '—';
    try {
      const response = await fetch(API + 'config');
      const config = await response.json();
      if (config.ok) state.config = { ...FALLBACK, ...config };
    } catch {}
    state.serverEnabled = state.config.enabled;
    state.serverTextTools = state.config.textTools;
    if (ownKey()) Object.assign(state.config, { enabled: true, textTools: true });
    applyConfig();
    if (state.config.enabled) {
      try { await loadWallet(state.token); } catch { setWords(null); status('Could not reach the server. Please check your internet.', 'error'); }
    } else {
      setWords(null);
    }
    await restoreJob();
  }

  // ---------- actions ----------

  const selected = (name) => document.querySelector(`input[name="${name}"]:checked`)?.value;

  // ---------- dialogue: lines like "Ramesh: ..." get their own voices ----------

  const CAST_KEY = 'sitecraft-voice-cast';
  const MAX_SPEAKERS = 8;
  const LINES_PER_PART = 10;
  const NARRATOR = 'Narrator';
  const SPEAKER_LINE = /^\s*\**([^:：\n.!?,;"“”]{1,24}?)\**\s*[:：]\**(?!\/\/)\s*(.*)$/;
  const PEOPLE = [['adult', 'Adult'], ['child', 'Child'], ['teen', 'Teen'], ['young', 'Young'], ['senior', 'Senior']];
  const ANIMALS = [['parrot', 'Parrot', /parrot|చిలుక|तोता/i], ['dog', 'Dog', /dog|puppy|కుక్క|कुत्ता/i], ['cat', 'Cat', /\bcat\b|kitten|పిల్లి|बिल्ली/i],
    ['lion', 'Lion', /lion|సింహం|शेर/i], ['elephant', 'Elephant', /elephant|ఏనుగు|हाथी/i], ['monkey', 'Monkey', /monkey|కోతి|बंदर/i],
    ['rabbit', 'Rabbit', /rabbit|కుందేలు|खरगोश/i], ['cow', 'Cow', /\bcow\b|ఆవు|गाय/i]];
  const castChoices = (() => { try { return JSON.parse(store.get(CAST_KEY)) || {}; } catch { return {}; } })();

  // Returns { turns: [{ name, text }], names } when two or more names speak, otherwise null.
  function parseCast(text) {
    const turns = [];
    String(text || '').split(/\r?\n/).forEach((line) => {
      const match = SPEAKER_LINE.exec(line);
      const name = match?.[1].trim();
      if (name && /\p{L}/u.test(name) && name.split(/\s+/).length <= 3) turns.push({ name, text: match[2].trim() });
      else if (line.trim()) {
        if (turns.length) turns[turns.length - 1].text += `\n${line.trim()}`;
        else turns.push({ name: NARRATOR, text: line.trim() });
      }
    });
    const spoken = turns.map((t) => ({ name: t.name, text: t.text.trim() })).filter((t) => billableWords(t.text) > 0);
    const names = [...new Set(spoken.map((t) => t.name))];
    return names.filter((n) => n !== NARRATOR).length >= 2 ? { turns: spoken, names } : null;
  }

  function defaultChoice(name, index, names) {
    const animal = ANIMALS.find(([, , pattern]) => pattern.test(name));
    // A name does not tell the voice, so people just take turns male / female; the narrator starts female.
    const n = names.filter((x) => x !== NARRATOR).indexOf(name);
    return { kind: animal ? animal[0] : 'adult', voice: n < 0 || n % 2 ? 'female' : 'male', variant: n < 0 ? 1 : 1 + (Math.floor(n / 2) % 4) };
  }

  function activeCast(text) {
    const cast = parseCast(text);
    return cast && cast.names.length <= MAX_SPEAKERS && $('#castOn').checked ? cast : null;
  }

  function renderCast() {
    const cast = parseCast($('#script').value);
    $('#castBox').hidden = !cast;
    if (!cast) return;
    const tooMany = cast.names.length > MAX_SPEAKERS;
    $('#castNote').textContent = tooMany ? `This script has ${cast.names.length} names. Up to ${MAX_SPEAKERS} can have their own voice.`
      : $('#castOn').checked ? 'Check the voice picked for each name. Names are not read out. Voice, Character and Age on the right are set here instead.' : 'One voice reads the whole script, names included.';
    const rows = $('#castRows');
    const key = JSON.stringify(cast.names);
    rows.hidden = tooMany || !$('#castOn').checked;
    if (rows.dataset.names === key) return;
    rows.dataset.names = key;
    rows.innerHTML = '';
    cast.names.forEach((name, index) => {
      const choice = castChoices[name] || (castChoices[name] = defaultChoice(name, index, cast.names));
      const row = document.createElement('div');
      row.className = 'vs-cast-row';
      const title = Object.assign(document.createElement('strong'), { textContent: name });
      const kind = document.createElement('select');
      kind.setAttribute('aria-label', `${name}: who`);
      PEOPLE.forEach(([id, label]) => kind.append(new Option(label, id)));
      ANIMALS.forEach(([id, label]) => kind.append(new Option(label, id)));
      kind.value = choice.kind;
      const voice = document.createElement('select');
      voice.setAttribute('aria-label', `${name}: voice`);
      ['female', 'male'].forEach((g) => [1, 2, 3, 4].forEach((v) => voice.append(new Option(`${g === 'female' ? 'Female' : 'Male'} ${v}`, `${g}:${v}`))));
      voice.value = `${choice.voice}:${choice.variant}`;
      const save = () => {
        const [g, v] = voice.value.split(':');
        castChoices[name] = { kind: kind.value, voice: g, variant: Number(v) };
        store.set(CAST_KEY, JSON.stringify(castChoices));
      };
      kind.addEventListener('change', save);
      voice.addEventListener('change', save);
      row.append(title, kind, voice);
      rows.append(row);
    });
  }

  // Groups the lines into parts of at most LINES_PER_PART lines and the word limit.
  function castParts(cast) {
    const parts = [];
    let lines = [];
    let words = 0;
    cast.turns.forEach((turn) => {
      splitParts(turn.text).forEach((text) => {
        const count = billableWords(text);
        if (lines.length && (lines.length >= LINES_PER_PART || words + count > state.config.maxWordsPerGeneration)) { parts.push(lines); lines = []; words = 0; }
        lines.push({ name: turn.name, text });
        words += count;
      });
    });
    if (lines.length) parts.push(lines);
    return parts;
  }
  const castWords = (lines) => Math.max(1, Math.ceil(lines.reduce((sum, l) => sum + billableWords(l.text), 0) * (state.config.multipliers?.flash || 1.5)));
  const castLine = (line, index, names) => {
    const choice = castChoices[line.name] || defaultChoice(line.name, names.indexOf(line.name), names);
    const person = PEOPLE.some(([id]) => id === choice.kind);
    return { text: line.text, voice: choice.voice, variant: choice.variant, age: person ? choice.kind : 'adult', character: person ? 'none' : choice.kind };
  };

  // ---------- long scripts: split into ~5–6 minute parts ----------

  // Splits at sentence ends (then spaces) so each part stays under PART_WORDS.
  function splitParts(text) {
    const t = String(text || '').trim();
    if (!t) return [];
    if (billableWords(t) <= state.config.maxWordsPerGeneration) return [t];
    const limit = PART_WORDS;
    const sentences = t.match(/[^.!?।॥\n]+[.!?।॥]*\s*|\n+/g) || [t];
    const pieces = [];
    sentences.forEach((sentence) => {
      if (billableWords(sentence) <= limit) { pieces.push(sentence); return; }
      let current = '';
      sentence.split(/(\s+)/).forEach((w) => {
        if (current && billableWords(current + w) > limit) { pieces.push(current); current = ''; }
        current += w;
      });
      if (current) pieces.push(current);
    });
    const parts = [];
    let current = '';
    pieces.forEach((piece) => {
      if (current.trim() && billableWords(current + piece) > limit) { parts.push(current.trim()); current = ''; }
      current += piece;
    });
    if (current.trim()) parts.push(current.trim());
    return parts.filter((p) => billableWords(p) > 0);
  }

  function fileBase() {
    const raw = ($('#fileName').value || '').trim() || 'voice';
    return raw.replace(/\.wav$/i, '').replace(/[\\/:*?"<>|#%]+/g, '').replace(/\s+/g, '-').slice(0, 60) || 'voice';
  }

  function partRow(job, index) {
    const row = document.createElement('div');
    row.className = 'vs-part';
    row.innerHTML = '<div class="vs-part-head"><strong></strong><span class="vs-part-state"></span></div><audio controls preload="none" hidden></audio><a class="vs-btn small" hidden>⬇ Download</a>';
    row.querySelector('strong').textContent = job.parts.length > 1 ? `Part ${index + 1} of ${job.parts.length}` : 'Your voice';
    return row;
  }

  function setPartState(job, index, text, kind) {
    const el = job.rows[index].querySelector('.vs-part-state');
    el.textContent = text;
    el.className = 'vs-part-state' + (kind ? ' ' + kind : '');
  }

  async function makePart(job, index) {
    const part = job.parts[index];
    let response;
    // With several keys of your own, each gets one try before giving up.
    for (let tries = ownKeys().length; ; tries -= 1) {
      try {
        response = await fetch(API + 'generate', {
          method: 'POST', headers: requestHeaders(),
          body: JSON.stringify({ token: state.token, text: part.text, lines: part.lines, style: job.style, voice: job.voice, age: job.age, character: job.character, intensity: job.intensity, dialect: job.dialect, direction: job.direction }),
        });
      } catch {
        throw Object.assign(new Error('Could not reach the server.'), { code: 'NETWORK' });
      }
      const type = response.headers.get('Content-Type') || '';
      if (response.ok && type.includes('audio')) break;
      const data = await response.json().catch(() => ({}));
      if (data.code === 'OWN_KEY' && tries > 1 && KEY_TROUBLE.test(data.error || '')) {
        nextKey();
        status('That key did not work. Trying your next key…');
        continue;
      }
      if (data.code === 'NO_WORDS') setWords(data.words);
      // "Too many requests" from the site itself: wait and try again.
      const code = data.code || (response.status === 429 && ownKey() ? 'BUSY' : undefined);
      throw Object.assign(new Error(data.error || 'The voice could not be made.'), { code });
    }
    const blob = await response.blob();
    part.blob = blob;
    part.done = true;
    showPartReady(job, index, blob);
    setWords(response.headers.get('X-Words-Left'));
    part.words = Number(response.headers.get('X-Words-Used')) || part.words;
    await saveJob(job);
  }

  function showPartReady(job, index, blob) {
    const part = job.parts[index];
    part.url = URL.createObjectURL(blob);
    state.urls.push(part.url);
    const row = job.rows[index];
    const audio = row.querySelector('audio');
    audio.src = part.url;
    audio.hidden = false;
    const link = row.querySelector('a');
    link.href = part.url;
    link.download = part.fileName;
    link.textContent = `⬇ ${part.fileName}`;
    link.hidden = false;
    setPartState(job, index, 'Ready ✓', 'ok');
    audio.addEventListener('loadedmetadata', () => {
      const m = Math.floor(audio.duration / 60);
      const sec = String(Math.round(audio.duration % 60)).padStart(2, '0');
      if (Number.isFinite(audio.duration)) setPartState(job, index, `Ready ✓ ${m}:${sec}`, 'ok');
    }, { once: true });
  }

  async function runJob(job) {
    state.running = true;
    state.stop = false;
    $('#continueBtn').hidden = true;
    $('#stopBtn').hidden = job.parts.length < 2;
    const btn = $('#generateBtn');
    btn.disabled = true;
    try {
      for (let i = 0; i < job.parts.length; i += 1) {
        const part = job.parts[i];
        if (part.done) continue;
        if (state.stop) { status(`Stopped. ${job.parts.filter((p) => p.done).length} of ${job.parts.length} parts are ready.`, 'error'); showContinue(job); return; }
        const label = job.parts.length > 1 ? `Making part ${i + 1} of ${job.parts.length}…` : 'Making your voice…';
        btn.textContent = '⏳ ' + label;
        status(label + ' This can take 10–60 seconds.');
        setPartState(job, i, 'Making…');
        try {
          await makePart(job, i);
          if (i === 0) job.rows[0].querySelector('audio').play().catch(() => {});
          part.retries = 0;
        } catch (error) {
          // Busy or a hiccup: wait and try the same part again, up to 3 times.
          if (state.owner) post('wallet', { token: state.token }).then(renderOwner).catch(() => {});
          if ((error.code === 'BUSY' || error.code === 'FAILED' || error.code === 'NETWORK') && (part.retries || 0) < AUTO_RETRIES && !state.stop) {
            part.retries = (part.retries || 0) + 1;
            const wait = error.code === 'BUSY' ? 30 : 15;
            for (let left = wait; left > 0 && !state.stop; left -= 1) {
              setPartState(job, i, `Retrying in ${left}s`);
              status(`Part ${i + 1} hit a hiccup. Trying again automatically in ${left}s (try ${part.retries} of ${AUTO_RETRIES})…`);
              await new Promise((r) => setTimeout(r, 1000));
            }
            i -= 1; // run this part again
            continue;
          }
          setPartState(job, i, 'Not made', 'error');
          status(error.code === 'NO_WORDS'
            ? `Words finished at part ${i + 1}. Buy a pack, then tap “Continue”.`
            : `${error.message || 'Part ' + (i + 1) + ' failed.'} Tap “Continue” to try again from part ${i + 1}.`, 'error');
          showContinue(job);
          if (error.code === 'NO_WORDS') $('#packs').scrollIntoView({ behavior: 'smooth' });
          return;
        }
      }
      const total = job.parts.reduce((sum, p) => sum + p.words, 0);
      const used = ownKey() ? 'Made with your own key.' : `Used ${fmt(total)} words.`;
      status(job.parts.length > 1 ? `All ${job.parts.length} parts are ready ✓ ${used}` : `Done ✓ ${used}`, 'ok');
      $('#downloadAll').hidden = job.parts.length < 2;
      $('#mergeBtn').hidden = job.parts.length < 2;
    } finally {
      state.running = false;
      $('#stopBtn').hidden = true;
      updateCount();
    }
  }

  function showContinue(job) {
    state.job = job;
    $('#continueBtn').hidden = false;
  }

  // ---------- a prompt: what to say and how it should sound ----------

  // Words that suggest the box holds wishes about the voice, not only the words to speak.
  // The AI then decides; a plain script is left as it is.
  const PROMPT_CUES = /voice|narrat|\btone\b|\bscript\b|accent|\b(fe)?male\b|\bprompt\b|\bspeak\b|\bsay this\b|\bread (this|the|it)\b|\bstyle\b|\bemotion|\bpace\b|వాయిస్|గొంతు|స్వరం|టోన్|స్క్రిప్ట్|యాసలో|ఆడియో|आवाज़|आवाज|वॉइस|स्क्रिप्ट/i;

  const choose = (name, value) => {
    const input = value && document.querySelector(`input[name="${name}"][value="${value}"]`);
    if (input) input.checked = true;
  };

  function showBrief() {
    const box = $('#briefBox');
    box.hidden = !state.direction;
    $('#briefText').textContent = state.direction;
  }

  const settingsNow = () => ({ style: selected('style'), voice: selected('voice'), intensity: selected('intensity'), character: selected('character'), age: selected('age'), dialect: $('#dialect').value });

  // Puts the voice controls back as they were before a prompt set them.
  function dropBrief() {
    const before = state.beforeBrief;
    if (before) {
      for (const name of ['style', 'voice', 'intensity', 'character', 'age']) choose(name, before[name]);
      $('#dialect').value = before.dialect;
    }
    state.beforeBrief = null;
    state.direction = '';
    state.briefScript = '';
    showBrief();
  }

  function applyBrief(brief, original) {
    state.beforeBrief = settingsNow();
    state.undoText = original;
    $('#script').value = brief.script;
    $('#undoBtn').hidden = false;
    choose('style', brief.style);
    choose('voice', brief.voice);
    choose('intensity', brief.intensity);
    choose('character', brief.character);
    choose('age', brief.age);
    if (brief.dialect && [...$('#dialect').options].some((o) => o.value === brief.dialect)) $('#dialect').value = brief.dialect;
    state.direction = brief.direction || '';
    state.briefScript = state.readText = brief.script.trim();
    showBrief();
  }

  // Returns true when the voice can be made straight away.
  async function readPrompt(text) {
    const btn = $('#generateBtn');
    state.reading = true;
    btn.disabled = true;
    btn.textContent = '⏳ Reading your prompt…';
    status('Reading your prompt to find the voice-over words and how you want them…');
    let brief;
    try {
      // With several keys of your own, each gets one try.
      for (let tries = ownKeys().length; ; tries -= 1) {
        brief = await post('brief', { token: state.token, text });
        if (brief.code === 'OWN_KEY' && tries > 1 && KEY_TROUBLE.test(brief.error || '')) { nextKey(); continue; }
        break;
      }
    } catch {
      brief = { ok: false, error: 'Could not reach the server.' };
    } finally {
      state.reading = false;
    }
    if (!brief.ok) {
      state.readText = text;
      updateCount();
      status(`${brief.error || 'Could not read your prompt.'} Tap “Make voice” again to read the whole text as it is.`, 'error');
      return false;
    }
    if (!brief.isPrompt) {
      state.readText = text;
      updateCount();
      status('This is a plain script, so it is read as it is.');
      return true;
    }
    dropBrief();
    applyBrief(brief, text);
    updateCount();
    if (!brief.exact) {
      status(brief.written ? 'I wrote the voice-over from your prompt. Check it, then tap “Make voice”.' : 'Check the voice-over words, then tap “Make voice”.', 'ok');
      return false;
    }
    status('Only your voice-over words are kept in the box; the rest sets the voice. “Undo” brings your prompt back.', 'ok');
    return true;
  }

  async function generate() {
    if (state.running || state.reading) return;
    let text = $('#script').value.trim();
    if (!text) { status('Please type or paste some text first.', 'error'); return; }
    if (state.config.textTools && text !== state.readText && PROMPT_CUES.test(text)) {
      if (!(await readPrompt(text))) return;
      text = $('#script').value.trim();
    }
    const cast = activeCast(text);
    const dialogue = cast ? castParts(cast) : null;
    const texts = dialogue ? dialogue.map((lines) => lines.map((l) => l.text).join('\n')) : splitParts(text);
    const cost = (t, style = selected('style'), i = texts.indexOf(t)) => (dialogue ? castWords(dialogue[i]) : chargedWords(t, style, selected('age'), $('#dialect').value));
    const total = texts.reduce((sum, t, i) => sum + cost(t, undefined, i), 0);
    if (!ownKey() && state.words !== null && total > state.words) {
      let fitCount = 0;
      texts.reduce((sum, t, i) => { sum += cost(t, undefined, i); if (sum <= state.words) fitCount += 1; return sum; }, 0);
      const fit = texts.length > 1 && fitCount ? ` (enough for ${fitCount} part${fitCount === 1 ? '' : 's'})` : '';
      status(`This needs ${fmt(total)} words but you have ${fmt(state.words)}${fit}. Buy a pack below to continue.`, 'error');
      $('#packs').scrollIntoView({ behavior: 'smooth' });
      return;
    }
    state.urls.forEach((u) => URL.revokeObjectURL(u));
    state.urls = [];
    const base = fileBase();
    // Auto: the AI reads the text once and picks the style (and how strongly to act it) for every part.
    let style = selected('style');
    let intensity = selected('intensity') || 'natural';
    if (style === 'auto') {
      status('Reading your text to choose the best style…');
      try {
        const chosen = await post('auto', { token: state.token, text: text.slice(0, 2000) });
        if (!chosen.ok || !chosen.style) throw new Error(chosen.error || 'no style');
        style = chosen.style;
        intensity = chosen.intensity || 'natural';
        const label = state.config.styles.find((item) => item.id === style)?.label || style;
        status(`Auto chose: ${label}${chosen.reason ? ` (${chosen.reason})` : ''}. Making your voice…`);
      } catch {
        style = text.length > 400 ? 'narration' : 'normal';
        status('Could not read the text, so a plain style was used. Making your voice…');
      }
    }
    const job = {
      fullText: text, base,
      style, voice: selected('voice'), age: selected('age'), character: selected('character'), intensity, dialect: $('#dialect').value, direction: state.direction,
      parts: texts.map((t, i) => ({ text: t, lines: dialogue ? dialogue[i].map((l, n) => castLine(l, n, cast.names)) : undefined, words: cost(t, style, i), done: false, fileName: texts.length > 1 ? `${base}-${i + 1}.wav` : `${base}.wav` })),
      rows: [],
    };
    buildRows(job);
    $('#downloadAll').hidden = true;
    $('#mergeBtn').hidden = true;
    $('#continueBtn').hidden = true;
    $('#clearJob').hidden = false;
    state.lastText = text.slice(0, 2000);
    state.job = job;
    await saveJob(job);
    await runJob(job);
  }

  // ---------- merge parts into one WAV (in the browser, free) ----------

  function readWav(buffer) {
    const bytes = new Uint8Array(buffer);
    const view = new DataView(buffer);
    const tag = (at) => String.fromCharCode(bytes[at], bytes[at + 1], bytes[at + 2], bytes[at + 3]);
    if (tag(0) !== 'RIFF' || tag(8) !== 'WAVE') throw new Error('not wav');
    let at = 12;
    let fmt = null;
    while (at + 8 <= bytes.length) {
      const id = tag(at);
      let size = view.getUint32(at + 4, true);
      const start = at + 8;
      if (id === 'fmt ') fmt = { audioFormat: view.getUint16(start, true), channels: view.getUint16(start + 2, true), sampleRate: view.getUint32(start + 4, true), bitsPerSample: view.getUint16(start + 14, true) };
      if (id === 'data' && fmt) {
        if (start + size > bytes.length) size = bytes.length - start;
        return { ...fmt, data: bytes.subarray(start, start + size) };
      }
      at = start + size + (size % 2);
    }
    throw new Error('no data');
  }

  function buildWav(parts, gapMs) {
    const { audioFormat, channels, sampleRate, bitsPerSample } = parts[0];
    if (parts.some((p) => p.sampleRate !== sampleRate || p.channels !== channels || p.bitsPerSample !== bitsPerSample)) throw new Error('format');
    const block = channels * (bitsPerSample / 8);
    const gap = Math.round((sampleRate * gapMs) / 1000) * block;
    const size = parts.reduce((sum, p) => sum + p.data.length, 0) + gap * (parts.length - 1);
    const header = new ArrayBuffer(44);
    const v = new DataView(header);
    const w = (at, t) => { for (let i = 0; i < 4; i += 1) v.setUint8(at + i, t.charCodeAt(i)); };
    w(0, 'RIFF'); v.setUint32(4, 36 + size, true); w(8, 'WAVE'); w(12, 'fmt ');
    v.setUint32(16, 16, true); v.setUint16(20, audioFormat, true); v.setUint16(22, channels, true);
    v.setUint32(24, sampleRate, true); v.setUint32(28, sampleRate * block, true);
    v.setUint16(32, block, true); v.setUint16(34, bitsPerSample, true); w(36, 'data'); v.setUint32(40, size, true);
    const pieces = [header];
    const silence = new Uint8Array(gap);
    parts.forEach((p, i) => { pieces.push(p.data); if (i < parts.length - 1) pieces.push(silence); });
    return new Blob(pieces, { type: 'audio/wav' });
  }

  async function mergeParts() {
    const job = state.job;
    if (!job || job.parts.some((p) => !p.url)) { status('All parts must be ready before merging.', 'error'); return; }
    const btn = $('#mergeBtn');
    btn.disabled = true;
    status('Joining all parts into one file…');
    try {
      const parts = [];
      for (const part of job.parts) parts.push(readWav(await (await fetch(part.url)).arrayBuffer()));
      const blob = buildWav(parts, 400);
      const url = URL.createObjectURL(blob);
      state.urls.push(url);
      const name = `${fileBase()}-full.wav`;
      const box = $('#mergedBox');
      box.querySelector('audio').src = url;
      const link = box.querySelector('a');
      link.href = url;
      link.download = name;
      link.textContent = `⬇ ${name}`;
      box.hidden = false;
      status(`Merged ✓ One file with all ${parts.length} parts (${(blob.size / 1048576).toFixed(1)} MB).`, 'ok');
    } catch {
      status('Could not join the parts on this device. Please download them one by one.', 'error');
    } finally {
      btn.disabled = false;
    }
  }

  async function downloadAll() {
    const job = state.job;
    if (!job) return;
    for (const part of job.parts.filter((p) => p.url)) {
      const a = Object.assign(document.createElement('a'), { href: part.url, download: part.fileName });
      document.body.append(a); a.click(); a.remove();
      await new Promise((r) => setTimeout(r, 700));
    }
  }

  async function textTool(action, button) {
    const text = $('#script').value.trim();
    if (!text) { status('Please type or paste some text first.', 'error'); return; }
    if (text.length > 8000) { status('Text tools work on about 1,000 words at a time. Paste a shorter part, use the tool, then add the rest.', 'error'); return; }
    button.disabled = true;
    status(action === 'rewrite' ? 'Making it sound spoken…' : 'Translating…');
    try {
      const result = await post(action, { token: state.token, text, dialect: $('#dialect').value, to: $('#translateTo').value });
      if (!result.ok) { status(result.error || 'Could not do that right now.', 'error'); return; }
      state.undoText = $('#script').value;
      $('#script').value = result.text;
      $('#undoBtn').hidden = false;
      updateCount();
      status('Done ✓ Check the text, then make the voice.', 'ok');
    } catch {
      status('Could not reach the server. Please try again.', 'error');
    } finally {
      button.disabled = false;
    }
  }

  async function report(event) {
    event.preventDefault();
    const result = await post('report', { token: state.token, reason: $('#reportReason').value, text: state.lastText }).catch(() => ({ ok: false }));
    $('#reportForm').hidden = true;
    status(result.ok ? 'Thanks. We will review this voice.' : 'Could not send the report. Please try again.', result.ok ? 'ok' : 'error');
  }

  function loadCheckout() {
    if (window.Razorpay) return Promise.resolve();
    return new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = 'https://checkout.razorpay.com/v1/checkout.js';
      script.onload = resolve;
      script.onerror = () => reject(new Error('checkout'));
      document.head.append(script);
    });
  }

  function whatsappBuy(pack) {
    payStatus('Online payment starts very soon. To buy words today, ', 'error');
    const link = Object.assign(document.createElement('a'), {
      href: 'https://wa.me/917981587505?text=' + encodeURIComponent(`Hi SiteCraft, I want to buy the Text to Voice ${pack.label} pack (${money(pack.amount, pack.currency)}). My wallet code: ${state.token}`),
      target: '_blank', rel: 'noopener noreferrer', textContent: 'message us on WhatsApp ↗',
    });
    link.style.color = '#fcd34d';
    $('#payStatus').append(link);
  }

  async function buy(pack, button) {
    if (!state.token) { payStatus('Please reload the page and try again.', 'error'); return; }
    button.disabled = true;
    payStatus('Opening payment…');
    try {
      const order = await post('order', { token: state.token, pack: pack.id });
      if (order.ok && order.test) {
        setWords(order.words);
        payStatus(`Test purchase ✓ Added ${fmt(order.added)} words, no money charged. You now have ${fmt(order.words)} words.`, 'ok');
        return;
      }
      if (order.code === 'PAYMENTS_OFF') { whatsappBuy(pack); return; }
      if (!order.ok) { payStatus(order.error || 'Payments are not available right now.', 'error'); return; }
      store.set(ORDER_KEY, order.orderId);
      await loadCheckout();
      new window.Razorpay({
        key: order.keyId, amount: order.amount, currency: order.currency, order_id: order.orderId,
        name: 'SiteCraft', description: `Text to Voice · ${pack.label}`,
        handler: async (r) => {
          payStatus('Confirming your payment…');
          const done = await post('verify', { token: state.token, orderId: r.razorpay_order_id, paymentId: r.razorpay_payment_id, signature: r.razorpay_signature });
          if (done.ok) { setWords(done.words); store.set(ORDER_KEY, ''); payStatus(`Payment received ✓ You now have ${done.words.toLocaleString('en-IN')} words.`, 'ok'); return; }
          payStatus(done.error || 'We could not confirm the payment. Tap “I paid but words did not come”.', 'error');
        },
        modal: { ondismiss: () => payStatus('') },
        theme: { color: '#f59e0b' },
      }).open();
    } catch {
      payStatus('Payment could not start. Please check your internet and try again.', 'error');
    } finally {
      button.disabled = false;
    }
  }

  async function recover() {
    const orderId = store.get(ORDER_KEY);
    if (!orderId) { payStatus('No recent payment found on this device. Please send your payment details on WhatsApp.', 'error'); return; }
    payStatus('Checking your payment…');
    try {
      const result = await post('recover', { token: state.token, orderId });
      if (result.ok) { setWords(result.words); store.set(ORDER_KEY, ''); payStatus(`Found your payment ✓ You have ${result.words.toLocaleString('en-IN')} words.`, 'ok'); return; }
      payStatus(result.error || 'No payment found yet.', 'error');
    } catch { payStatus('Could not reach the server. Please try again.', 'error'); }
  }

  async function useCode() {
    const code = $('#useCode').value.trim().toLowerCase();
    if (!/^[a-f0-9]{32}$/.test(code)) { status('A wallet code has 32 letters and numbers. Please check it.', 'error'); return; }
    try {
      const result = await post('wallet', { token: code, lookupOnly: true });
      if (result.ok) {
        setToken(code); setWords(result.words); $('#useCode').value = '';
        status(`Wallet switched ✓ ${result.words} words.`, 'ok');
      } else {
        status(result.error || 'That code was not found.', 'error');
      }
    } catch { status('Could not reach the server. Please try again.', 'error'); }
  }

  // ---------- events ----------

  $('#script').addEventListener('input', () => {
    // The wishes belong to their script: a different one starts without them.
    const value = $('#script').value;
    const mine = state.briefScript;
    if (mine && (!value.trim() || (mine && !value.includes(mine.slice(0, 15)) && !value.includes(mine.slice(-15))))) dropBrief();
    updateCount();
  });
  $('#briefRemove').addEventListener('click', () => { state.direction = ''; showBrief(); updateCount(); });
  $('#briefBtn').addEventListener('click', async () => {
    const text = $('#script').value.trim();
    if (state.running || state.reading) return;
    if (!text) { status('Please type or paste some text first.', 'error'); return; }
    if (await readPrompt(text)) status($('#status').textContent + ' Tap “Make voice” when ready.', 'ok');
  });
  $('#castOn').addEventListener('change', updateCount);
  $('#generateBtn').addEventListener('click', generate);
  for (const selector of ['#styles', '#characters', '#ages', '#dialect']) $(selector).addEventListener('change', updateCount);
  $('#stopBtn').addEventListener('click', () => { state.stop = true; status('Stopping after this part…'); });
  $('#continueBtn').addEventListener('click', () => { if (state.job && !state.running) { state.job.parts.forEach((p) => { p.retries = 0; }); runJob(state.job); } });
  $('#downloadAll').addEventListener('click', downloadAll);
  $('#mergeBtn').addEventListener('click', mergeParts);
  $('#clearJob').addEventListener('click', async () => {
    if (state.running) return;
    try { await idbDel('job'); } catch {}
    state.urls.forEach((u) => URL.revokeObjectURL(u));
    state.urls = [];
    state.job = null;
    dropBrief();
    $('#parts').innerHTML = '';
    $('#result').hidden = true;
    $('#continueBtn').hidden = true;
    $('#clearJob').hidden = true;
    status('Cleared. Paste a new script to start.');
  });
  $('#rewriteBtn').addEventListener('click', (e) => textTool('rewrite', e.currentTarget));
  $('#translateBtn').addEventListener('click', (e) => textTool('translate', e.currentTarget));
  $('#undoBtn').addEventListener('click', () => {
    $('#script').value = state.undoText;
    $('#undoBtn').hidden = true;
    // Back to the prompt as typed: "Make voice" now reads it as it is.
    state.readText = state.undoText.trim();
    dropBrief();
    updateCount();
    status('');
  });
  $('#reportToggle').addEventListener('click', () => { const f = $('#reportForm'); f.hidden = !f.hidden; });
  $('#reportForm').addEventListener('submit', report);
  $('#recoverBtn').addEventListener('click', recover);
  $('#applyCode').addEventListener('click', useCode);
  $('#copyCode').addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(state.token); status('Wallet code copied ✓', 'ok'); } catch { status('Select the code and copy it.', 'error'); }
  });

  // The Reels & YouTube tools (creator.js) work on the finished parts.
  window.SiteCraftVoiceJob = () => state.job;

  init();
})();
