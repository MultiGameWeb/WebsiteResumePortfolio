// Photo Video Maker: turns the user's photos into a short video ad, all in the
// browser. Photos are drawn on a canvas with template colours, motion and
// text; "Make my video" records the canvas (and optional music) in real time
// with MediaRecorder. Nothing is uploaded.
(function () {
  'use strict';

  const FORMATS = { story: [720, 1280], square: [1080, 1080], wide: [1280, 720] };
  const MAX_PHOTOS = 10;
  const MAX_SIDE = 1600;
  const INTRO = 2.6;
  const OUTRO = 3.2;
  const FADE = 0.6;
  const FPS = 30;
  const WATERMARK = 'Made with SiteCraft';
  const SANS = 'Poppins, "Noto Sans Telugu", "Noto Sans Devanagari", sans-serif';
  const SERIF = '"Playfair Display", "Noto Sans Telugu", "Noto Sans Devanagari", serif';
  const LUXE = '"Cormorant Garamond", "Noto Sans Telugu", "Noto Sans Devanagari", serif';
  const CLEAN = 'Jost, "Noto Sans Telugu", "Noto Sans Devanagari", sans-serif';
  const IMPACT = 'Anton, "Noto Sans Telugu", "Noto Sans Devanagari", sans-serif';
  const ROUND = 'Fredoka, Poppins, "Noto Sans Telugu", "Noto Sans Devanagari", sans-serif';

  // Each template: colours, the fonts, how photos move, and a decoration.
  const TEMPLATES = [
    // The ten ad templates (video-maker/styles.js), built on the editing
    // techniques most used in social media ads. per = ideal seconds a scene.
    { id: 'ad-sale', group: 'ad', name: 'Flash Sale · offers and discounts', spot: 'sale', per: 2.5, bg: '#1a0006', bg2: '#ff1744', accent: '#ffd600', text: '#ffffff', font: IMPACT },
    { id: 'ad-beat', group: 'ad', name: 'Beat Montage · fast cuts', spot: 'beat', per: 2.6, bg: '#000000', bg2: '#121212', accent: '#ffea00', text: '#ffffff', font: IMPACT },
    { id: 'ad-product', group: 'ad', name: 'Product Spotlight · features', spot: 'product', per: 4, bg: '#05070d', bg2: '#0b2540', accent: '#38bdf8', text: '#ffffff', font: SANS },
    { id: 'ad-compare', group: 'ad', name: 'Before / After · slider', spot: 'compare', per: 4, bg: '#000000', bg2: '#334155', accent: '#22d3ee', text: '#ffffff', font: IMPACT },
    { id: 'ad-review', group: 'ad', name: 'Customer Love · real reviews', spot: 'review', per: 4.5, bg: '#fdf2f8', bg2: '#f9a8d4', accent: '#f472b6', text: '#1f1235', font: SANS },
    { id: 'ad-countdown', group: 'ad', name: 'Top 5 Countdown · reasons', spot: 'countdown', per: 3, bg: '#0b0b0f', bg2: '#1f2937', accent: '#a3e635', text: '#ffffff', font: IMPACT },
    { id: 'ad-story', group: 'ad', name: 'Story Ad · stickers and poll', spot: 'story', per: 3.5, bg: '#feda75', bg2: '#e1306c', accent: '#4f5bd5', text: '#ffffff', font: SANS },
    { id: 'ad-cinema', group: 'ad', name: 'Cinematic Luxury · film look', spot: 'cinema', per: 4.5, bg: '#000000', bg2: '#3b2a0a', accent: '#e9c46a', text: '#ffffff', font: LUXE },
    { id: 'ad-kinetic', group: 'ad', name: 'Kinetic Text · words in motion', spot: 'kinetic', per: 3, bg: '#6d28d9', bg2: '#4c1d95', accent: '#fde047', text: '#ffffff', font: IMPACT },
    { id: 'ad-event', group: 'ad', name: 'Grand Opening · events', spot: 'event', per: 3.5, bg: '#05050a', bg2: '#dc2626', accent: '#fbbf24', text: '#ffffff', font: IMPACT },
    { id: 'offer', name: 'Shop offer', bg: '#111111', bg2: '#2a2100', accent: '#ffcc00', text: '#ffffff', font: SANS, motion: 'zoom', deco: 'burst' },
    { id: 'product', name: 'Product showcase', bg: '#0b1222', bg2: '#12324a', accent: '#38bdf8', text: '#f8fafc', font: SANS, motion: 'pan', deco: 'lines' },
    { id: 'wedding', name: 'Wedding / function', bg: '#3b0d1e', bg2: '#5c1a30', accent: '#f5c97a', text: '#fff7e6', font: SERIF, motion: 'zoom', deco: 'frame' },
    { id: 'birthday', name: 'Birthday', bg: '#1e1b4b', bg2: '#4c1d95', accent: '#f472b6', text: '#ffffff', font: SANS, motion: 'slide', deco: 'dots' },
    { id: 'property', name: 'Real estate', bg: '#0b2e2a', bg2: '#134e4a', accent: '#5eead4', text: '#f0fdfa', font: SANS, motion: 'pan', deco: 'lines' },
    { id: 'food', name: 'Restaurant & food', bg: '#2b1408', bg2: '#5a2a0f', accent: '#fb923c', text: '#fff7ed', font: SANS, motion: 'zoom', deco: 'burst' },
    // Premium cinematic templates, in the style of the AI Ad Videos samples.
    { id: 'jewel', name: 'Jewellery luxe', premium: true, cinema: 'jewel', bg: '#050505', bg2: '#17120a', accent: '#d4af37', text: '#fdf6e3', font: LUXE, motion: 'zoom', deco: 'none' },
    { id: 'gym', name: 'Gym power', premium: true, cinema: 'gym', bg: '#0a0a0a', bg2: '#2a0c06', accent: '#ff4d1f', text: '#ffffff', font: IMPACT, motion: 'zoom', deco: 'none' },
    { id: 'royal', name: 'Royal wedding', premium: true, cinema: 'royal', bg: '#1a0306', bg2: '#4a0d18', accent: '#f2c46d', text: '#fff4e0', font: LUXE, motion: 'pan', deco: 'none' },
    // AI-style designs (video-maker/styles.js), one per kind of business; AI videos pick the fitting one.
    { group: 'ai', id: 'ai-playful', name: 'AI style · Playful (schools, kids)', spot: 'playful', bg: '#0b4fc0', bg2: '#041a44', accent: '#ffc92e', text: '#ffffff', font: ROUND },
    { group: 'ai', id: 'ai-luxe', name: 'AI style · Luxe (jewellery, weddings)', spot: 'luxe', bg: '#0b0906', bg2: '#2b1d05', accent: '#d4af37', text: '#ffffff', font: LUXE },
    { group: 'ai', id: 'ai-bold', name: 'AI style · Bold (gym, sale)', spot: 'bold', bg: '#0a0a0a', bg2: '#2a0c06', accent: '#ff4d1f', text: '#ffffff', font: IMPACT },
    { group: 'ai', id: 'ai-fresh', name: 'AI style · Fresh (food)', spot: 'fresh', bg: '#fffaf3', bg2: '#ffedd5', accent: '#ff7a1a', text: '#3b1300', font: SANS },
    { group: 'ai', id: 'ai-clean', name: 'AI style · Clean (property, products)', spot: 'clean', bg: '#0f172a', bg2: '#334155', accent: '#2dd4bf', text: '#ffffff', font: CLEAN },
    { group: 'ai', id: 'ai-editor', name: 'Editor reveal · before → after (makeovers)', spot: 'editor', bg: '#121212', bg2: '#1e1e1e', accent: '#00e5ff', text: '#ffffff', font: IMPACT },
    { group: 'ai', id: 'ai-beat', name: 'Beat drop · fast cuts and shake', spot: 'beat', bg: '#000000', bg2: '#121212', accent: '#ffea00', text: '#ffffff', font: IMPACT },
    { group: 'ai', id: 'ai-parallax', name: '3D pop · photo cards with depth', spot: 'parallax', bg: '#121212', bg2: '#334155', accent: '#00e5ff', text: '#ffffff', font: IMPACT },
    { group: 'ai', id: 'ai-stack', name: 'Layer build-up · elements stack on', spot: 'stack', bg: '#121212', bg2: '#1e1e1e', accent: '#ffea00', text: '#ffffff', font: IMPACT },
    { group: 'ai', id: 'ai-slide', name: 'Slide cut-in · photo slides in and lands', spot: 'slide', bg: '#000000', bg2: '#1e1e1e', accent: '#00e5ff', text: '#ffffff', font: IMPACT },
    { group: 'ai', id: 'ai-frame', name: 'Golden frame · anniversary, wedding, birthday wishes', spot: 'frame', bg: '#1a1206', bg2: '#3b2a0a', accent: '#d4af37', text: '#fffdd0', font: LUXE },
    { group: 'ai', id: 'ai-invite', name: 'Festive invite · half saree, functions, house warming', spot: 'invite', bg: '#ffc107', bg2: '#b0003a', accent: '#d4af37', text: '#fff8e1', font: SERIF },
  ];

  const $ = (selector) => document.querySelector(selector);
  const canvas = $('#stage');
  const ctx = canvas.getContext('2d');
  const state = { photos: [], template: TEMPLATES[0], format: 'story', perPhoto: 3, music: null, playing: false, recording: false, spotStyle: 'default', design: null, length: 0, userPer: 3, slots: 0, musicStyle: 'auto', clean: false, pass: null };
  let frameRequest = 0;
  let example = null; // the template example playing on the stage, if any
  let audioContext = null;

  // ---- Helpers ----

  const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
  const ease = (x) => 1 - Math.pow(1 - clamp(x, 0, 1), 3);
  const text = (id) => ($(id)?.value || '').trim();

  function setStatus(message) { $('#status').textContent = message; }

  // While a video is being recorded every frame is drawn from the current
  // settings, so nothing may change until it is done (a change would switch
  // the design half-way through the video).
  function lockEditor(locked) {
    for (const node of document.querySelectorAll('.vm-controls, #templateList, #lookBtn, #formatList')) node.inert = locked;
  }
  function busyRecording() {
    if (!state.recording) return false;
    setStatus('Please wait — your video is being made. You can change it when it is done.');
    return true;
  }

  // Video length: Auto (seconds per photo from the slider) or a fixed 15,
  // 30, 45 or 60 seconds. With a fixed length an ad template repeats the
  // photos at its own rhythm to fill the time, so 5 photos can make a
  // 1-minute video.
  function applyLength() {
    const n = Math.max(1, state.photos.length);
    if (!state.length) { state.slots = n; state.perPhoto = state.userPer; return; }
    const body = Math.max(3, state.length - INTRO - OUTRO);
    if (state.template.spot) {
      const ideal = state.template.per || 3.5;
      state.slots = Math.max(1, Math.round(body / ideal), Math.min(n, Math.floor(body / 1.2)));
    } else {
      state.slots = n;
    }
    state.perPhoto = body / state.slots;
  }

  function totalSeconds() {
    return INTRO + Math.max(1, state.slots || state.photos.length) * state.perPhoto + OUTRO;
  }

  function sizeCanvas() {
    const [width, height] = FORMATS[state.format];
    if (canvas.width !== width || canvas.height !== height) { canvas.width = width; canvas.height = height; }
  }

  // Splits text into lines that fit the width (words for most scripts).
  function wrap(line, maxWidth, maxLines) {
    const words = String(line).split(/\s+/).filter(Boolean);
    const lines = [];
    let current = '';
    for (const word of words) {
      const next = current ? `${current} ${word}` : word;
      if (ctx.measureText(next).width <= maxWidth || !current) current = next;
      else { lines.push(current); current = word; }
    }
    if (current) lines.push(current);
    if (lines.length > maxLines) {
      lines.length = maxLines;
      lines[maxLines - 1] = `${lines[maxLines - 1].replace(/\s*\S*$/, '')}…`;
    }
    return lines;
  }

  // Draws centred (or left-aligned) wrapped text; returns the height used.
  function drawText(value, { x, y, size, weight = 800, color, maxWidth, align = 'center', alpha = 1, maxLines = 3, font = state.template.font, shadow = true }) {
    if (!value) return 0;
    ctx.save();
    ctx.globalAlpha *= alpha;
    ctx.font = `${weight} ${size}px ${font}`;
    ctx.fillStyle = color;
    ctx.textAlign = align;
    ctx.textBaseline = 'top';
    if (shadow) { ctx.shadowColor = 'rgba(0,0,0,.55)'; ctx.shadowBlur = size * 0.25; ctx.shadowOffsetY = size * 0.06; }
    const lines = wrap(value, maxWidth, maxLines);
    const lineHeight = size * 1.18;
    lines.forEach((lineText, index) => ctx.fillText(lineText, x, y + index * lineHeight));
    ctx.restore();
    return lines.length * lineHeight;
  }

  // Draws a photo to cover the frame, with the template's motion.
  function drawPhoto(photo, progress, alpha = 1, slideFrom = 0) {
    const W = canvas.width;
    const H = canvas.height;
    const img = photo.bitmap;
    const motion = state.template.motion;
    let scale = Math.max(W / img.width, H / img.height);
    let dx = 0;
    if (motion === 'zoom') scale *= 1.04 + 0.12 * progress;
    else if (motion === 'pan') { scale *= 1.14; dx = (progress - 0.5) * 0.1 * W; }
    else scale *= 1.06 + 0.05 * progress;
    const w = img.width * scale;
    const h = img.height * scale;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.drawImage(img, (W - w) / 2 + dx + slideFrom * W, (H - h) / 2, w, h);
    ctx.restore();
  }

  function background(alphaPhoto) {
    const W = canvas.width;
    const H = canvas.height;
    const t = state.template;
    const gradient = ctx.createLinearGradient(0, 0, W, H);
    gradient.addColorStop(0, t.bg);
    gradient.addColorStop(1, t.bg2);
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, W, H);
    if (alphaPhoto && state.photos[0]) {
      drawPhoto(state.photos[0], 0.5, alphaPhoto);
      ctx.fillStyle = 'rgba(0,0,0,.45)';
      ctx.fillRect(0, 0, W, H);
    }
  }

  // Template decorations, animated by the time since the scene started.
  function decoration(local) {
    const W = canvas.width;
    const H = canvas.height;
    const u = Math.min(W, H) / 100;
    const t = state.template;
    ctx.save();
    ctx.strokeStyle = t.accent;
    ctx.fillStyle = t.accent;
    if (t.deco === 'burst') {
      ctx.globalAlpha = 0.18;
      const r = ease(local / 1.2) * Math.max(W, H) * 0.75;
      for (let i = 0; i < 16; i += 1) {
        const angle = (i / 16) * Math.PI * 2 + local * 0.15;
        ctx.beginPath();
        ctx.moveTo(W / 2, H / 2);
        ctx.lineTo(W / 2 + Math.cos(angle) * r, H / 2 + Math.sin(angle) * r);
        ctx.lineTo(W / 2 + Math.cos(angle + 0.12) * r, H / 2 + Math.sin(angle + 0.12) * r);
        ctx.fill();
      }
    } else if (t.deco === 'lines') {
      ctx.globalAlpha = 0.5;
      ctx.lineWidth = u * 0.6;
      const len = ease(local / 1) * W * 0.6;
      ctx.beginPath(); ctx.moveTo(u * 6, u * 8); ctx.lineTo(u * 6 + len, u * 8); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(W - u * 6, H - u * 8); ctx.lineTo(W - u * 6 - len, H - u * 8); ctx.stroke();
    } else if (t.deco === 'frame') {
      ctx.globalAlpha = 0.85 * ease(local / 1);
      ctx.lineWidth = u * 0.5;
      ctx.strokeRect(u * 4, u * 4, W - u * 8, H - u * 8);
      ctx.lineWidth = u * 0.2;
      ctx.strokeRect(u * 5.5, u * 5.5, W - u * 11, H - u * 11);
    } else if (t.deco === 'dots') {
      for (let i = 0; i < 26; i += 1) {
        const seed = Math.sin(i * 91.7) * 0.5 + 0.5;
        const seed2 = Math.sin(i * 37.3) * 0.5 + 0.5;
        ctx.globalAlpha = 0.35;
        ctx.fillStyle = i % 2 ? t.accent : '#facc15';
        ctx.beginPath();
        ctx.arc(seed * W, ((seed2 * H) + local * u * 12 * (1 + seed)) % H, u * (0.6 + seed * 1.2), 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  function watermark() {
    const W = canvas.width;
    const H = canvas.height;
    const size = Math.round(Math.min(W, H) * 0.028);
    ctx.save();
    ctx.font = `600 ${size}px ${SANS}`;
    ctx.textAlign = 'right';
    ctx.textBaseline = 'bottom';
    ctx.globalAlpha = 0.75;
    ctx.fillStyle = '#ffffff';
    ctx.shadowColor = 'rgba(0,0,0,.6)';
    ctx.shadowBlur = size * 0.4;
    ctx.fillText(WATERMARK, W - size, H - size * 0.8);
    ctx.restore();
  }

  // ---- Scenes ----

  function introScene(local) {
    const W = canvas.width;
    const H = canvas.height;
    const u = Math.min(W, H) / 100;
    const t = state.template;
    background(0.55);
    decoration(local);
    const title = text('#titleInput') || 'Your business name';
    const subtitle = text('#subtitleInput');
    const rise = (1 - ease(local / 0.9)) * u * 6;
    const top = H * (state.format === 'wide' ? 0.3 : 0.36) + rise;
    const used = drawText(title, { x: W / 2, y: top, size: u * 9, color: t.text, maxWidth: W * 0.86, alpha: ease(local / 0.7) });
    if (subtitle) {
      const delay = clamp((local - 0.5) / 0.7, 0, 1);
      const size = u * 5;
      ctx.save();
      ctx.font = `800 ${size}px ${t.font}`;
      const lines = wrap(subtitle, W * 0.78, 2);
      const boxW = Math.min(W * 0.9, Math.max(...lines.map((l) => ctx.measureText(l).width)) + size * 1.6);
      const boxH = lines.length * size * 1.18 + size * 0.9;
      const y = top + used + u * 4;
      ctx.globalAlpha = ease(delay);
      ctx.fillStyle = t.accent;
      ctx.beginPath();
      ctx.roundRect((W - boxW) / 2, y, boxW, boxH, size * 0.5);
      ctx.fill();
      ctx.restore();
      drawText(subtitle, { x: W / 2, y: y + size * 0.45, size, color: '#111111', maxWidth: W * 0.78, maxLines: 2, alpha: ease(delay), shadow: false });
    }
  }

  function photoScene(index, local) {
    const W = canvas.width;
    const H = canvas.height;
    const u = Math.min(W, H) / 100;
    const t = state.template;
    const photo = state.photos[index];
    const progress = local / state.perPhoto;
    ctx.fillStyle = t.bg;
    ctx.fillRect(0, 0, W, H);
    const previous = index > 0 ? state.photos[index - 1] : null;
    const fade = clamp(local / FADE, 0, 1);
    if (previous && fade < 1) drawPhoto(previous, 1, 1);
    if (t.motion === 'slide' && previous) drawPhoto(photo, progress, 1, (1 - ease(fade)) * 1);
    else drawPhoto(photo, progress, previous ? fade : 1);

    // Caption band and price tag.
    if (photo.caption || photo.price) {
      const appear = ease((local - 0.35) / 0.5);
      const band = ctx.createLinearGradient(0, H * 0.55, 0, H);
      band.addColorStop(0, 'rgba(0,0,0,0)');
      band.addColorStop(1, 'rgba(0,0,0,.78)');
      ctx.save();
      ctx.globalAlpha = appear;
      ctx.fillStyle = band;
      ctx.fillRect(0, H * 0.55, W, H * 0.45);
      ctx.restore();
      const captionSize = u * 6;
      const bottom = H - u * 12;
      let y = bottom;
      if (photo.price) {
        const size = u * 6.5;
        ctx.save();
        ctx.font = `800 ${size}px ${SANS}`;
        const tagW = ctx.measureText(photo.price).width + size * 1.2;
        const tagH = size * 1.5;
        y = bottom - tagH;
        const x = u * 6 - (1 - appear) * u * 12;
        ctx.globalAlpha = appear;
        ctx.fillStyle = t.accent;
        ctx.beginPath();
        ctx.roundRect(x, y, tagW, tagH, size * 0.35);
        ctx.fill();
        ctx.fillStyle = '#111111';
        ctx.textBaseline = 'middle';
        ctx.fillText(photo.price, x + size * 0.6, y + tagH / 2 + size * 0.05);
        ctx.restore();
      }
      if (photo.caption) {
        ctx.save();
        ctx.font = `800 ${captionSize}px ${t.font}`;
        const lines = wrap(photo.caption, W - u * 12, 2);
        ctx.restore();
        const height = lines.length * captionSize * 1.18;
        drawText(photo.caption, { x: u * 6, y: y - height - u * 2.5, size: captionSize, color: '#ffffff', maxWidth: W - u * 12, align: 'left', alpha: appear, maxLines: 2 });
      }
    }
  }

  function outroScene(local) {
    const W = canvas.width;
    const H = canvas.height;
    const u = Math.min(W, H) / 100;
    const t = state.template;
    background(0.35);
    decoration(local);
    const title = text('#titleInput') || 'Your business name';
    const closing = text('#closingInput');
    const contact = text('#contactInput');
    let y = H * (state.format === 'wide' ? 0.26 : 0.34);
    y += drawText(closing, { x: W / 2, y, size: u * 5.5, weight: 600, color: t.accent, maxWidth: W * 0.84, alpha: ease(local / 0.6), maxLines: 2 }) + u * 2;
    y += drawText(title, { x: W / 2, y, size: u * 8.5, color: t.text, maxWidth: W * 0.86, alpha: ease((local - 0.2) / 0.7) }) + u * 4;
    if (contact) {
      const size = u * 5.5;
      const appear = ease((local - 0.6) / 0.6);
      ctx.save();
      ctx.font = `800 ${size}px ${SANS}`;
      const label = `📞 ${contact}`;
      const boxW = ctx.measureText(label).width + size * 1.6;
      const boxH = size * 1.7;
      ctx.globalAlpha = appear;
      ctx.fillStyle = t.accent;
      ctx.beginPath();
      ctx.roundRect((W - boxW) / 2, y, boxW, boxH, boxH / 2);
      ctx.fill();
      ctx.fillStyle = '#111111';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, W / 2, y + boxH / 2 + size * 0.05);
      ctx.restore();
    }
  }

  // ---- Premium cinematic templates ----
  // Full-bleed photos with a dark grade, a brand bar, a scene counter and a
  // progress line, big scene headlines, and a template effect (gold dust,
  // corner brackets, falling petals).

  function cinemaEffect(t, local) {
    const W = canvas.width;
    const H = canvas.height;
    const u = Math.min(W, H) / 100;
    const tpl = state.template;
    ctx.save();
    if (tpl.cinema === 'jewel') {
      for (let i = 0; i < 34; i += 1) {
        const a = Math.sin(i * 12.9898) * 43758.5453 % 1;
        const b = Math.sin(i * 78.233) * 12345.678 % 1;
        const x = Math.abs(a) * W;
        const y = (Math.abs(b) * H - t * u * (2 + Math.abs(a) * 3)) % H;
        const twinkle = 0.35 + 0.65 * Math.abs(Math.sin(t * 2 + i));
        ctx.globalAlpha = 0.55 * twinkle;
        ctx.fillStyle = tpl.accent;
        ctx.shadowColor = tpl.accent;
        ctx.shadowBlur = u * 1.5;
        ctx.beginPath();
        ctx.arc(x, y < 0 ? y + H : y, u * (0.25 + Math.abs(b) * 0.45), 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (tpl.cinema === 'gym') {
      const k = u * 6;
      const pad = u * 5;
      const open = ease(local / 0.5);
      ctx.strokeStyle = 'rgba(255,255,255,.85)';
      ctx.lineWidth = u * 0.45;
      const corners = [[pad, pad + u * 9, 1, 1], [W - pad, pad + u * 9, -1, 1], [pad, H - pad - u * 4, 1, -1], [W - pad, H - pad - u * 4, -1, -1]];
      for (const [x, y, dx, dy] of corners) {
        ctx.globalAlpha = open;
        ctx.beginPath();
        ctx.moveTo(x, y + dy * k * open);
        ctx.lineTo(x, y);
        ctx.lineTo(x + dx * k * open, y);
        ctx.stroke();
      }
      ctx.globalAlpha = 0.18 + 0.1 * Math.sin(t * 6);
      const glow = ctx.createRadialGradient(W * 0.8, H * 0.15, 0, W * 0.8, H * 0.15, W * 0.7);
      glow.addColorStop(0, tpl.accent);
      glow.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, W, H);
    } else if (tpl.cinema === 'royal') {
      for (let i = 0; i < 22; i += 1) {
        const a = Math.abs(Math.sin(i * 91.7));
        const b = Math.abs(Math.sin(i * 37.3));
        const fall = (b * H + t * u * (5 + a * 6)) % (H + u * 10) - u * 5;
        const sway = Math.sin(t * 1.4 + i) * u * 4;
        ctx.save();
        ctx.translate(a * W + sway, fall);
        ctx.rotate(t * (0.8 + a) + i);
        ctx.globalAlpha = 0.75;
        ctx.fillStyle = i % 3 ? '#f4a3b5' : '#ffd1dc';
        ctx.beginPath();
        ctx.ellipse(0, 0, u * 1.6, u * 0.9, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }
    ctx.restore();
  }

  function cinemaGrade() {
    const W = canvas.width;
    const H = canvas.height;
    const top = ctx.createLinearGradient(0, 0, 0, H * 0.3);
    top.addColorStop(0, 'rgba(0,0,0,.65)');
    top.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = top;
    ctx.fillRect(0, 0, W, H * 0.3);
    const bottom = ctx.createLinearGradient(0, H * 0.45, 0, H);
    bottom.addColorStop(0, 'rgba(0,0,0,0)');
    bottom.addColorStop(1, 'rgba(0,0,0,.88)');
    ctx.fillStyle = bottom;
    ctx.fillRect(0, H * 0.45, W, H * 0.55);
    const vignette = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.35, W / 2, H / 2, Math.max(W, H) * 0.75);
    vignette.addColorStop(0, 'rgba(0,0,0,0)');
    vignette.addColorStop(1, 'rgba(0,0,0,.55)');
    ctx.fillStyle = vignette;
    ctx.fillRect(0, 0, W, H);
  }

  // Brand bar, scene counter and progress line.
  function cinemaChrome(t, sceneLabel) {
    const W = canvas.width;
    const H = canvas.height;
    const u = Math.min(W, H) / 100;
    const tpl = state.template;
    const name = text('#titleInput') || 'Your business';
    const contact = text('#contactInput');
    const y = u * 6;
    ctx.save();
    if (tpl.cinema === 'royal') {
      ctx.strokeStyle = tpl.accent;
      ctx.lineWidth = u * 0.25;
      ctx.globalAlpha = 0.9;
      ctx.beginPath(); ctx.moveTo(W / 2 - u * 14, y); ctx.lineTo(W / 2 - u * 3, y); ctx.moveTo(W / 2 + u * 3, y); ctx.lineTo(W / 2 + u * 14, y); ctx.stroke();
      ctx.fillStyle = tpl.accent;
      ctx.font = `600 ${u * 3}px ${SANS}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('✦', W / 2, y);
      ctx.font = `600 ${u * 2.8}px ${CLEAN}`;
      ctx.fillStyle = '#fff4e0';
      ctx.fillText(name.toUpperCase().split('').join(' ').slice(0, 60), W / 2, y + u * 4.5);
    } else {
      const r = u * 3.2;
      ctx.fillStyle = tpl.cinema === 'gym' ? tpl.accent : 'rgba(0,0,0,.35)';
      ctx.strokeStyle = tpl.accent;
      ctx.lineWidth = u * 0.3;
      ctx.beginPath(); ctx.arc(u * 5 + r, y, r, 0, Math.PI * 2); ctx.fill(); if (tpl.cinema !== 'gym') ctx.stroke();
      ctx.fillStyle = tpl.cinema === 'gym' ? '#ffffff' : tpl.accent;
      ctx.font = `700 ${r * 1.1}px ${tpl.cinema === 'jewel' ? LUXE : SANS}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText((name.trim()[0] || 'S').toUpperCase(), u * 5 + r, y + r * 0.06);
      ctx.textAlign = 'left';
      ctx.fillStyle = '#ffffff';
      ctx.font = `${tpl.cinema === 'jewel' ? 600 : 800} ${u * 3}px ${tpl.cinema === 'jewel' ? LUXE : SANS}`;
      ctx.fillText((tpl.cinema === 'jewel' ? name.toUpperCase().split('').join(' ') : name.toUpperCase()).slice(0, 34), u * 5 + r * 2 + u * 2, y);
      if (contact) {
        ctx.font = `700 ${u * 2.3}px ${SANS}`;
        ctx.textAlign = 'right';
        const label = `CALL ${contact}`;
        const w = ctx.measureText(label).width + u * 3;
        ctx.strokeStyle = 'rgba(255,255,255,.35)';
        ctx.lineWidth = u * 0.2;
        ctx.beginPath(); ctx.roundRect(W - u * 5 - w, y - u * 2.2, w, u * 4.4, u * 2.2); ctx.stroke();
        ctx.fillStyle = '#ffffff';
        ctx.fillText(label, W - u * 5 - u * 1.5, y + u * 0.1);
      }
    }
    // Progress line and scene label at the bottom.
    const total = totalSeconds();
    const barY = H - u * 4.5;
    ctx.globalAlpha = 0.9;
    ctx.fillStyle = 'rgba(255,255,255,.18)';
    ctx.fillRect(u * 5, barY, W - u * 10, u * 0.45);
    ctx.fillStyle = tpl.accent;
    ctx.fillRect(u * 5, barY, (W - u * 10) * clamp(t / total, 0, 1), u * 0.45);
    if (sceneLabel) {
      ctx.font = `700 ${u * 2.2}px ${SANS}`;
      ctx.fillStyle = 'rgba(255,255,255,.8)';
      ctx.textAlign = 'right';
      ctx.textBaseline = 'bottom';
      ctx.fillText(sceneLabel, W - u * 5, barY - u * 1.2);
    }
    ctx.restore();
  }

  // A big headline, styled per template, rising in.
  function cinemaHeadline(value, y, local, size) {
    const W = canvas.width;
    const u = Math.min(W, canvas.height) / 100;
    const tpl = state.template;
    const appear = ease((local - 0.25) / 0.7);
    const rise = (1 - appear) * u * 5;
    if (tpl.cinema === 'gym') {
      return drawText(value.toUpperCase(), { x: u * 6, y: y + rise, size: size * 1.35, weight: 400, color: '#ffffff', maxWidth: W - u * 12, align: 'left', alpha: appear, maxLines: 2, font: IMPACT });
    }
    if (tpl.cinema === 'jewel') {
      return drawText(value, { x: W / 2, y: y + rise, size: size * 1.15, weight: 'italic 600', color: tpl.accent, maxWidth: W * 0.86, alpha: appear, maxLines: 2, font: LUXE });
    }
    return drawText(value, { x: W / 2, y: y + rise, size: size * 1.1, weight: 700, color: '#fff4e0', maxWidth: W * 0.86, alpha: appear, maxLines: 2, font: LUXE });
  }

  function cinemaIntro(t) {
    const W = canvas.width;
    const H = canvas.height;
    const u = Math.min(W, H) / 100;
    const tpl = state.template;
    background(0.6);
    cinemaGrade();
    cinemaEffect(t, t);
    const title = text('#titleInput') || 'Your business name';
    const subtitle = text('#subtitleInput');
    const top = H * (state.format === 'wide' ? 0.3 : 0.38);
    const used = cinemaHeadline(title, top, t, u * 8);
    if (subtitle) {
      const appear = ease((t - 0.8) / 0.7);
      if (tpl.cinema === 'gym') {
        ctx.save(); ctx.globalAlpha = appear; ctx.fillStyle = tpl.accent; ctx.fillRect(u * 6, top + used + u * 2, u * 14, u * 0.8); ctx.restore();
        drawText(subtitle.toUpperCase(), { x: u * 6, y: top + used + u * 4.5, size: u * 3.6, weight: 800, color: tpl.accent, maxWidth: W - u * 12, align: 'left', alpha: appear, maxLines: 2, font: SANS });
      } else {
        drawText(subtitle, { x: W / 2, y: top + used + u * 3, size: u * 4, weight: 400, color: '#ffffff', maxWidth: W * 0.8, alpha: appear, maxLines: 2, font: CLEAN });
      }
    }
    cinemaChrome(t, '');
  }

  function cinemaPhoto(index, local, t) {
    const W = canvas.width;
    const H = canvas.height;
    const u = Math.min(W, H) / 100;
    const tpl = state.template;
    const photo = state.photos[index];
    const previous = index > 0 ? state.photos[index - 1] : null;
    const fade = clamp(local / 0.9, 0, 1);
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, W, H);
    if (previous && fade < 1) drawPhoto(previous, 1, 1);
    drawPhoto(photo, local / state.perPhoto, previous ? fade : 1);
    cinemaGrade();
    cinemaEffect(t, local);
    const number = String(index + 1).padStart(2, '0');
    const headline = photo.caption || '';
    const line = photo.price || '';
    const base = H * (state.format === 'wide' ? 0.56 : 0.64);
    const appear = ease((local - 0.15) / 0.5);
    if (tpl.cinema === 'gym') {
      drawText(`${number} • ${line ? line.toUpperCase() : 'TRAIN HARD'}`, { x: u * 6, y: base - u * 5, size: u * 2.6, weight: 800, color: tpl.accent, maxWidth: W - u * 12, align: 'left', alpha: appear, maxLines: 1, font: SANS, shadow: false });
      cinemaHeadline(headline || 'PUSH', base, local, u * 10);
    } else {
      const chip = `${number}${line ? ` / ${line}` : ''}`;
      ctx.save();
      ctx.font = `700 ${u * 2.6}px ${SANS}`;
      const w = ctx.measureText(chip).width + u * 3.2;
      ctx.globalAlpha = appear;
      ctx.fillStyle = tpl.accent;
      ctx.beginPath(); ctx.roundRect((W - w) / 2, base - u * 7, w, u * 4.4, u * 2.2); ctx.fill();
      ctx.fillStyle = '#1a1206';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(chip, W / 2, base - u * 7 + u * 2.3);
      ctx.restore();
      if (headline) cinemaHeadline(headline, base, local, u * 7.5);
    }
    cinemaChrome(t, `SCENE ${index + 1} / ${state.photos.length}`);
  }

  function cinemaOutro(local, t) {
    const W = canvas.width;
    const H = canvas.height;
    const u = Math.min(W, H) / 100;
    const tpl = state.template;
    background(0.4);
    cinemaGrade();
    cinemaEffect(t, local);
    const closing = text('#closingInput') || 'Visit us today';
    const title = text('#titleInput') || 'Your business name';
    const contact = text('#contactInput');
    let y = H * (state.format === 'wide' ? 0.26 : 0.36);
    y += drawText(closing.toUpperCase(), { x: W / 2, y, size: u * 2.8, weight: 700, color: tpl.accent, maxWidth: W * 0.84, alpha: ease(local / 0.6), maxLines: 2, font: SANS }) + u * 2;
    y += drawText(tpl.cinema === 'gym' ? title.toUpperCase() : title, { x: W / 2, y, size: tpl.cinema === 'gym' ? u * 11 : u * 9, weight: tpl.cinema === 'gym' ? 400 : 700, color: '#ffffff', maxWidth: W * 0.88, alpha: ease((local - 0.2) / 0.7), font: tpl.font }) + u * 4;
    if (contact) {
      const appear = ease((local - 0.6) / 0.6);
      const boxW = W * 0.72;
      const boxH = u * 13;
      ctx.save();
      ctx.globalAlpha = appear;
      ctx.fillStyle = 'rgba(0,0,0,.45)';
      ctx.strokeStyle = tpl.accent;
      ctx.lineWidth = u * 0.3;
      ctx.beginPath(); ctx.roundRect((W - boxW) / 2, y, boxW, boxH, u * 2.5); ctx.fill(); ctx.stroke();
      ctx.fillStyle = tpl.accent;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.font = `700 ${u * 2.6}px ${SANS}`;
      ctx.fillText('CALL NOW', W / 2, y + u * 2);
      ctx.fillStyle = '#ffffff';
      ctx.font = `800 ${u * 6}px ${SANS}`;
      ctx.fillText(contact, W / 2, y + u * 5.5);
      ctx.restore();
    }
    cinemaChrome(t, '');
  }

  // ---- AI-style designs (video-maker/styles.js) ----
  // The same drawing code makes the preview, the MP4 and the HTML video.
  const STYLES = window.SiteCraftStyles;
  const DEFAULT_STYLE = { playful: 'default', luxe: 'jewel', bold: 'gym', fresh: 'food', clean: 'property', sale: 'offer', product: 'product', compare: 'default', review: 'default', countdown: 'default', story: 'default', cinema: 'jewel', kinetic: 'default', event: 'default', editor: 'default', beat: 'default', parallax: 'default', stack: 'default', slide: 'default', frame: 'wedding', invite: 'wedding' };

  function spotData(images) {
    const [w, h] = FORMATS[state.format];
    return {
      layout: state.template.spot, style: state.spotStyle, design: state.design, w, h, intro: INTRO, per: state.perPhoto, outro: OUTRO,
      title: text('#titleInput') || 'Your business name', subtitle: text('#subtitleInput'), contact: text('#contactInput'),
      closing: text('#closingInput') || 'Visit us today', badge: text('#badgeInput'),
      watermark: Boolean(images) && !state.clean,
      details: text('#detailsInput').split(/\n+/).map((line) => line.trim()).filter(Boolean).slice(0, 4),
      // One entry per scene; repeated photos keep their label and line but not
      // the headline, so the text does not repeat word for word.
      photos: Array.from({ length: Math.max(1, state.slots || state.photos.length) }, (_, i) => {
        const n = Math.max(1, state.photos.length);
        const photo = state.photos[i % n];
        if (!photo) return { img: null, label: '', head: '', line: '' };
        const first = i < n;
        return { img: images ? images[i % n] : photo.bitmap, look: photo.bitmap.__look || null, label: photo.label || '', head: first ? photo.caption || '' : '', line: photo.price || '' };
      }),
    };
  }

  // ---- Looks made by code: colours from the photos plus a random mix ----
  // Finds the strongest colours in the photos (12 hue groups, weighted by
  // how bright and colourful each pixel is).
  function photoColours() {
    const bins = Array.from({ length: 12 }, () => ({ w: 0, r: 0, g: 0, b: 0 }));
    const c = document.createElement('canvas');
    c.width = 24; c.height = 24;
    const x = c.getContext('2d', { willReadFrequently: true });
    for (const photo of state.photos.slice(0, 6)) {
      x.drawImage(photo.bitmap, 0, 0, 24, 24);
      const px = x.getImageData(0, 0, 24, 24).data;
      for (let i = 0; i < px.length; i += 4) {
        const r = px[i] / 255; const g = px[i + 1] / 255; const b = px[i + 2] / 255;
        const max = Math.max(r, g, b); const min = Math.min(r, g, b);
        const sat = max ? (max - min) / max : 0;
        if (sat < 0.3 || max < 0.3) continue;
        let hue = max === r ? (g - b) / (max - min) : max === g ? 2 + (b - r) / (max - min) : 4 + (r - g) / (max - min);
        hue = ((hue * 60) + 360) % 360;
        const bin = bins[Math.floor(hue / 30) % 12];
        const weight = sat * max;
        bin.w += weight; bin.r += r * weight; bin.g += g * weight; bin.b += b * weight;
      }
    }
    return bins.filter((bin) => bin.w > 0).sort((a, b) => b.w - a.w).slice(0, 3).map((bin) => {
      // Brighter and more colourful than the average, so it works as an accent.
      const c3 = [bin.r / bin.w, bin.g / bin.w, bin.b / bin.w];
      const max = Math.max(...c3);
      const min = Math.min(...c3);
      const boosted = c3.map((v) => clamp((min + (v - min) * 1.35) / max * 0.95, 0, 1));
      return `#${boosted.map((v) => Math.round(v * 255).toString(16).padStart(2, '0')).join('')}`;
    });
  }

  const DEFAULT_ACCENTS = ['#ffc92e', '#ff7a1a', '#2dd4bf', '#f472b6', '#38bdf8', '#d4af37', '#22c55e', '#a78bfa', '#ef4444'];
  const pickOne = (list) => list[Math.floor(Math.random() * list.length)];

  function randomLook(layout) {
    const fonts = { playful: ['round', 'sans'], luxe: ['serif', 'play'], bold: ['impact', 'sans'], fresh: ['sans', 'round', 'play'], clean: ['jost', 'sans'], editor: ['impact', 'sans'], beat: ['impact'], parallax: ['impact', 'sans'], stack: ['impact', 'sans'], slide: ['impact', 'sans'], frame: ['serif', 'play'], invite: ['play', 'serif'] }[layout] || ['impact', 'sans', 'serif', 'round'];
    const decos = { playful: ['none', 'confetti', 'bubbles'], luxe: ['sparkles', 'petals', 'bokeh'], bold: ['streaks', 'none', 'confetti'], fresh: ['none', 'bubbles', 'bokeh'], clean: ['none', 'bokeh', 'streaks'], editor: ['none'], beat: ['none'], parallax: ['none'], stack: ['none'], slide: ['none'], frame: ['none'], invite: ['none'] }[layout] || ['none'];
    const colours = photoColours();
    return {
      layout,
      accent: pickOne(colours.length ? colours : DEFAULT_ACCENTS),
      dark: '',
      font: pickOne(fonts),
      motion: pickOne(STYLES.CHOICES.motion),
      transition: pickOne(STYLES.CHOICES.transition),
      deco: pickOne(decos),
    };
  }

  // A stand-alone HTML video: the photos and the drawing code are inside the
  // file, so it plays in any browser. No key or account is in it.
  async function spotHtml() {
    const images = state.photos.map((photo) => {
      const scale = Math.min(1, 1080 / Math.max(photo.bitmap.width, photo.bitmap.height));
      const c = document.createElement('canvas');
      c.width = Math.round(photo.bitmap.width * scale);
      c.height = Math.round(photo.bitmap.height * scale);
      c.getContext('2d').drawImage(photo.bitmap, 0, 0, c.width, c.height);
      return c.toDataURL('image/jpeg', 0.85);
    });
    const code = await (await fetch(document.querySelector('script[src*="video-maker/styles.js"]').src)).text();
    const data = spotData(images);
    // The music goes inside the file too (a mono WAV, loops with the video).
    let audio = '';
    const choice = musicChoice();
    if (choice && !(choice.kind === 'file' && state.music.file.size > 6e6)) {
      try {
        const buffer = await musicBuffer(choice);
        const bytes = new Uint8Array(MUSIC.toWav(buffer));
        let binary = '';
        for (let i = 0; i < bytes.length; i += 0x8000) binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
        audio = `data:audio/wav;base64,${btoa(binary)}`;
      } catch { audio = ''; }
    }
    const json = JSON.stringify(data).replace(/</g, '\\u003c');
    const title = data.title.replace(/[<&"]/g, '');
    return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${title} — video</title>
<link href="${STYLES.fontsUrl}" rel="stylesheet">
<style>
*{box-sizing:border-box}body{margin:0;min-height:100vh;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;padding:16px;background:#0f0f14;font-family:Poppins,sans-serif}
canvas{display:block;width:min(100%,calc((100vh - 110px) * ${data.w} / ${data.h}));height:auto;border-radius:22px;box-shadow:0 24px 60px rgba(0,0,0,.45);background:#000}
.ctl{display:flex;gap:10px}.ctl button{font:inherit;font-weight:700;padding:.7em 1.4em;border-radius:99px;border:0;cursor:pointer}
</style></head><body>
<canvas id="v" width="${data.w}" height="${data.h}" aria-label="${title} video"></canvas>
${audio ? `<audio id="au" src="${audio}" loop preload="auto"></audio>` : ''}
<div class="ctl"><button id="pp">Pause</button><button id="rs">Restart</button>${audio ? '<button id="sn">🔇 Sound</button>' : ''}</div>
<script>
if(!CanvasRenderingContext2D.prototype.roundRect){CanvasRenderingContext2D.prototype.roundRect=function(x,y,w,h){this.rect(x,y,w,h)}}
${code}
</script>
<script>
const D=${json};
const S=window.SiteCraftStyles,c=document.getElementById('v'),x=c.getContext('2d'),T=S.total(D);
let t=0,last=0,on=true;
Promise.all(D.photos.map(p=>new Promise(r=>{const i=new Image();i.onload=i.onerror=()=>r(i);i.src=p.img;if(p.look)i.__look=p.look;p.img=i}))).then(()=>document.fonts.ready).then(()=>{
function loop(now){if(last&&on)t=(t+(now-last)/1000)%T;last=now;x.clearRect(0,0,D.w,D.h);S.frame(x,t,D);requestAnimationFrame(loop)}requestAnimationFrame(loop)});
const au=document.getElementById('au'),sn=document.getElementById('sn'),sync=()=>{if(!au)return;if(on&&sn.dataset.on){au.currentTime=t%au.duration||0;au.play().catch(()=>{})}else au.pause()};
if(sn)sn.onclick=()=>{sn.dataset.on=sn.dataset.on?'':'1';sn.textContent=sn.dataset.on?'🔊 Sound on':'🔇 Sound';sync()};
document.getElementById('pp').onclick=e=>{on=!on;e.target.textContent=on?'Pause':'Play';sync()};
document.getElementById('rs').onclick=()=>{t=0;on=true;document.getElementById('pp').textContent='Pause';sync()};
if(au)setInterval(()=>{if(on&&sn.dataset.on&&Math.abs(au.currentTime-t%au.duration)>0.4)au.currentTime=t%au.duration},2000);
</script></body></html>`;
  }

  // Draws the frame at time t (seconds from the start).
  function drawFrame(t) {
    sizeCanvas();
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    const photosEnd = INTRO + state.photos.length * state.perPhoto;
    if (state.template.spot) {
      STYLES.frame(ctx, t, spotData());
    } else if (state.template.cinema) {
      if (t < INTRO || !state.photos.length) {
        if (t < INTRO) cinemaIntro(t);
        else cinemaOutro(t - INTRO - state.perPhoto, t);
      } else if (t < photosEnd) {
        const index = Math.min(state.photos.length - 1, Math.floor((t - INTRO) / state.perPhoto));
        cinemaPhoto(index, t - INTRO - index * state.perPhoto, t);
      } else {
        cinemaOutro(t - photosEnd, t);
      }
    } else if (t < INTRO || !state.photos.length) {
      if (t < INTRO) introScene(t);
      else outroScene(t - INTRO - state.perPhoto);
    } else if (t < photosEnd) {
      const index = Math.min(state.photos.length - 1, Math.floor((t - INTRO) / state.perPhoto));
      photoScene(index, t - INTRO - index * state.perPhoto);
    } else {
      outroScene(t - photosEnd);
    }
    // Fade in from black and out to black.
    const total = totalSeconds();
    const edge = Math.max(clamp(1 - t / 0.4, 0, 1), clamp((t - (total - 0.6)) / 0.6, 0, 1));
    if (edge > 0) { ctx.fillStyle = `rgba(0,0,0,${edge})`; ctx.fillRect(0, 0, canvas.width, canvas.height); }
    if (!state.clean) watermark();
  }

  function showPoster() {
    if (!state.recording) applyLength();
    const htmlBtn = $('#htmlBtn');
    if (htmlBtn) htmlBtn.hidden = !state.template.spot || !state.photos.length;
    if (state.playing || state.recording) return;
    drawFrame(state.photos.length ? INTRO + state.perPhoto * 0.8 : 1.6);
    const seconds = Math.round(totalSeconds());
    $('#lengthNote').textContent = state.photos.length
      ? `${state.photos.length} photo${state.photos.length === 1 ? '' : 's'} · about ${seconds} seconds · ${FORMATS[state.format].join(' × ')}`
      : 'Add photos to start. The preview updates as you type.';
  }

  // ---- Playback and recording ----

  // Which music plays: the customer's own file, a made-in-code style (Auto
  // picks one that suits the template) or none. The made-in-code track is
  // rendered for the exact length of the video and cached per style and length.
  const MUSIC = window.SiteCraftMusic;
  const musicCache = new Map();

  function musicChoice() {
    if (state.music?.file) return { kind: 'file' };
    const pick = state.musicStyle;
    if (!MUSIC || pick === 'off') return null;
    const id = pick === 'auto' ? MUSIC.forTemplate(state.template.spot || state.template.id) : pick;
    return { kind: 'style', id };
  }

  async function musicBuffer(choice) {
    audioContext = audioContext || new (window.AudioContext || window.webkitAudioContext)();
    if (choice.kind === 'file') {
      if (!state.music.buffer) state.music.buffer = await audioContext.decodeAudioData(await state.music.file.arrayBuffer());
      return state.music.buffer;
    }
    const seconds = Math.ceil(totalSeconds());
    const key = `${choice.id}:${seconds}`;
    if (!musicCache.has(key)) musicCache.set(key, MUSIC.render(choice.id, seconds, audioContext, 11));
    return musicCache.get(key);
  }

  async function musicSource(destination) {
    const choice = musicChoice();
    if (!choice) return null;
    audioContext = audioContext || new (window.AudioContext || window.webkitAudioContext)();
    if (audioContext.state === 'suspended') await audioContext.resume();
    const buffer = await musicBuffer(choice);
    const source = audioContext.createBufferSource();
    source.buffer = buffer;
    source.loop = choice.kind === 'file';
    const gain = audioContext.createGain();
    const total = totalSeconds();
    const now = audioContext.currentTime;
    gain.gain.setValueAtTime(0, now);
    gain.gain.linearRampToValueAtTime(0.9, now + 0.6);
    gain.gain.setValueAtTime(0.9, now + Math.max(0.7, total - 1.2));
    gain.gain.linearRampToValueAtTime(0, now + total);
    source.connect(gain);
    gain.connect(destination || audioContext.destination);
    source.start();
    return source;
  }

  function stopPlayback() {
    cancelAnimationFrame(frameRequest);
    state.playing = false;
    $('#playBtn').textContent = '▶ Preview';
  }

  // Runs the animation in real time; resolves when it ends.
  function run(onFrame) {
    return new Promise((resolve) => {
      const start = performance.now();
      const total = totalSeconds();
      const tick = (now) => {
        const t = (now - start) / 1000;
        drawFrame(Math.min(t, total));
        onFrame?.(t, total);
        if (t >= total || (!state.playing && !state.recording)) { resolve(); return; }
        frameRequest = requestAnimationFrame(tick);
      };
      frameRequest = requestAnimationFrame(tick);
    });
  }

  async function preview() {
    stopExample();
    applyLength();
    if (state.recording) return;
    if (state.playing) { stopPlayback(); showPoster(); return; }
    if (!state.photos.length) { setStatus('Add at least one photo first.'); return; }
    await fontsReady();
    state.playing = true;
    $('#playBtn').textContent = '■ Stop';
    let source = null;
    try { source = await musicSource(); } catch { setStatus('This music file could not be played.'); }
    await run();
    try { source?.stop(); } catch {}
    stopPlayback();
    showPoster();
  }

  function pickType() {
    const types = ['video/mp4;codecs=avc1.42E01E,mp4a.40.2', 'video/mp4;codecs=avc1', 'video/mp4', 'video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm'];
    return types.find((type) => window.MediaRecorder?.isTypeSupported?.(type)) || '';
  }

  async function fontsReady() {
    const font = state.template.font;
    const loads = [`800 40px ${font}`, `400 40px ${font}`, `600 40px ${SANS}`, `800 40px ${SANS}`];
    if (state.template.spot) loads.push(...STYLES.fonts);
    if (state.template.cinema) loads.push(`italic 600 40px ${LUXE}`, `700 40px ${LUXE}`, `400 40px ${CLEAN}`, `600 40px ${CLEAN}`, `400 40px ${IMPACT}`);
    try { await Promise.all([...loads.map((spec) => document.fonts.load(spec)), document.fonts.ready]); } catch {}
  }

  async function makeVideo() {
    stopExample();
    applyLength();
    await PASS.beginExport();
    if (state.recording) return;
    if (!state.photos.length) { setStatus('Add at least one photo first.'); return; }
    if (!window.MediaRecorder || !canvas.captureStream) { setStatus('This browser cannot make videos. Please use Chrome on Android or a computer.'); return; }
    stopPlayback();
    await fontsReady();
    const type = pickType();
    const stream = canvas.captureStream(FPS);
    let source = null;
    if (musicChoice()) {
      try {
        audioContext = audioContext || new (window.AudioContext || window.webkitAudioContext)();
        const destination = audioContext.createMediaStreamDestination();
        source = await musicSource(destination);
        destination.stream.getAudioTracks().forEach((track) => stream.addTrack(track));
      } catch { setStatus('The music could not be added; making the video without music.'); }
    }
    const chunks = [];
    const recorder = new MediaRecorder(stream, { ...(type ? { mimeType: type } : {}), videoBitsPerSecond: state.format === 'square' ? 6_000_000 : 5_000_000 });
    recorder.ondataavailable = (event) => { if (event.data.size) chunks.push(event.data); };
    const stopped = new Promise((resolve) => { recorder.onstop = resolve; });
    state.recording = true;
    lockEditor(true);
    $('#makeBtn').disabled = true;
    $('#playBtn').disabled = true;
    $('#result').hidden = true;
    recorder.start(250);
    await run((t, total) => setStatus(`Making your video… ${Math.min(100, Math.round((t / total) * 100))}% — keep this screen open`));
    try { source?.stop(); } catch {}
    recorder.stop();
    await stopped;
    stream.getTracks().forEach((track) => track.stop());
    state.recording = false;
    lockEditor(false);
    $('#makeBtn').disabled = false;
    $('#playBtn').disabled = false;
    const mime = recorder.mimeType || type || 'video/webm';
    const blob = new Blob(chunks, { type: mime });
    const url = URL.createObjectURL(blob);
    const ext = mime.includes('mp4') ? 'mp4' : 'webm';
    const name = (text('#titleInput') || 'my-video').replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '').slice(0, 40) || 'my-video';
    $('#resultVideo').src = url;
    $('#downloadLink').href = url;
    $('#downloadLink').download = `${name}.${ext}`;
    shareState.file = new File([blob], `${name}.${ext}`, { type: mime.split(';')[0] });
    shareState.title = text('#titleInput') || 'My video';
    shareState.contact = text('#contactInput');
    $('#shareNote').textContent = '';
    $('#result').hidden = false;
    PASS.afterExport();
    setStatus(ext === 'mp4' ? 'Your video is ready ✓' : 'Your video is ready ✓ (WebM format: if WhatsApp does not accept it, open this page in the latest Chrome for MP4.)');
    showPoster();
  }

  // ---- Watermark-free pass (₹99) ----
  // Free videos carry a small mark. A pass (paid with Razorpay, or a code the
  // owner gives) allows watermark-free exports for a day. The page only talks
  // to the server when a pass is in use or the person opens the unlock panel,
  // so the free tools still work fully offline.
  const API_BASE = window.SITECRAFT_API_BASE || 'https://sitecraft-ai.kammarivinaykumar216.workers.dev';
  const PASS_KEY = 'sitecraft_video_pass';
  const ORDER_KEY = 'sitecraft_video_order';
  const store = {
    get(key) { try { return localStorage.getItem(key) || ''; } catch { return ''; } },
    set(key, value) { try { if (value) localStorage.setItem(key, value); else localStorage.removeItem(key); } catch {} },
  };
  const api = async (path, body) => {
    const response = await fetch(`${API_BASE}/api/aivideo/pay/${path}`, body === undefined ? {} : { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    const data = await response.json().catch(() => ({}));
    return { status: response.status, ...data };
  };

  const PASS = {
    config: null,
    async loadConfig() {
      if (this.config) return this.config;
      try { this.config = await api('config'); } catch { this.config = { enabled: false, amount: 9900, exports: 5, hours: 24 }; }
      return this.config;
    },
    show(message) { const note = $('#unlockNote'); if (note) note.textContent = message || ''; },
    render() {
      const box = $('#unlockBox');
      if (!box) return;
      const pass = state.pass;
      $('#unlockStatus').textContent = pass?.valid ? `✓ Watermark-free · ${pass.left} export${pass.left === 1 ? '' : 's'} left · valid ${hoursLeft(pass.expiresAt)}` : 'Free videos carry a small “Made with SiteCraft” mark.';
      $('#unlockPay').hidden = Boolean(pass?.valid);
      $('#unlockPay').textContent = `🔓 Remove watermark · ₹${Math.round((this.config?.amount || 9900) / 100)}`;
      $('#unlockMore').hidden = Boolean(pass?.valid);
    },
    // Checks the saved pass with the server (only when one is saved).
    async refresh() {
      const token = store.get(PASS_KEY);
      if (!token) { state.pass = null; state.clean = false; this.render(); return; }
      try {
        const status = await api('status', { token });
        state.pass = status.valid ? { token, valid: true, left: status.left, expiresAt: status.expiresAt } : null;
        if (!status.valid && status.ok) store.set(PASS_KEY, '');
      } catch { /* offline: keep the free watermark */ state.pass = null; }
      state.clean = Boolean(state.pass?.valid);
      this.render();
      showPoster();
    },
    // Counts one export for a pass; without a valid pass the video is free
    // (with the mark). The mark stays on while the export is recorded.
    async beginExport() {
      state.clean = false;
      const token = store.get(PASS_KEY);
      if (!token || !state.pass?.valid) { this.exporting = false; return; }
      try {
        const result = await api('redeem', { token });
        if (result.ok) { state.pass.left = result.left; state.clean = true; this.exporting = true; return; }
        this.show(result.error || 'This pass cannot be used.');
        state.pass = null; store.set(PASS_KEY, '');
      } catch { this.show('Could not reach the server, so this video has the free mark.'); }
      this.exporting = false;
    },
    afterExport() {
      if (this.exporting) {
        this.exporting = false;
        if (state.pass.left <= 0) { state.pass = null; store.set(PASS_KEY, ''); state.clean = false; }
      }
      state.clean = Boolean(state.pass?.valid);
      this.render();
    },
    async apply(token, message) {
      const status = await api('status', { token });
      if (!status.valid) { this.show('That code is not valid, or it is used up or has expired.'); return false; }
      store.set(PASS_KEY, token);
      state.pass = { token, valid: true, left: status.left, expiresAt: status.expiresAt };
      state.clean = true;
      this.show(message || '');
      this.render();
      showPoster();
      return true;
    },
    async applyCode() {
      const code = ($('#unlockCode').value || '').trim().toLowerCase();
      if (!/^[a-f0-9]{32}$/.test(code)) { this.show('Please enter the 32-character code you received.'); return; }
      this.show('Checking…');
      try { if (await this.apply(code, 'Unlocked ✓')) $('#unlockCode').value = ''; } catch { this.show('Could not reach the server. Please try again.'); }
    },
    loadCheckout() {
      if (window.Razorpay) return Promise.resolve();
      return new Promise((resolve, reject) => {
        const script = document.createElement('script');
        script.src = 'https://checkout.razorpay.com/v1/checkout.js';
        script.onload = resolve;
        script.onerror = () => reject(new Error('checkout'));
        document.head.append(script);
      });
    },
    async pay() {
      const button = $('#unlockPay');
      button.disabled = true;
      this.show('Opening payment…');
      try {
        await this.loadConfig();
        if (!this.config.enabled) {
          this.show('Online payment starts very soon. If you already have a code from us, enter it below.');
          $('#unlockCodeBox').hidden = false;
          return;
        }
        const order = await api('order', {});
        if (!order.ok) { this.show(order.error || 'Payments are not available right now.'); return; }
        store.set(ORDER_KEY, order.orderId);
        await this.loadCheckout();
        const checkout = new window.Razorpay({
          key: order.keyId, amount: order.amount, currency: order.currency, order_id: order.orderId,
          name: 'SiteCraft', description: 'Watermark-free video pass',
          handler: async (response) => {
            this.show('Confirming your payment…');
            const done = await api('verify', { orderId: response.razorpay_order_id, paymentId: response.razorpay_payment_id, signature: response.razorpay_signature });
            if (done.ok && await this.apply(done.token, 'Payment received ✓ Watermark-free exports are on.')) { store.set(ORDER_KEY, ''); return; }
            this.show(done.error || 'We could not confirm the payment. Tap “I paid but it is not unlocked”.');
          },
          modal: { ondismiss: () => this.show('') },
          theme: { color: '#ec4899' },
        });
        checkout.open();
      } catch { this.show('Payment could not start. Please check your internet and try again.'); } finally { button.disabled = false; }
    },
    async recover() {
      const orderId = store.get(ORDER_KEY);
      if (!orderId) { this.show('No recent payment found on this device. Please send your payment details on WhatsApp.'); return; }
      this.show('Checking your payment…');
      try {
        const result = await api('recover', { orderId });
        if (result.ok && await this.apply(result.token, 'Found your payment ✓ Watermark-free exports are on.')) { store.set(ORDER_KEY, ''); return; }
        this.show(result.error || 'No payment found yet.');
      } catch { this.show('Could not reach the server. Please try again.'); }
    },
  };
  const hoursLeft = (iso) => { const h = Math.max(0, Math.round((new Date(iso).getTime() - Date.now()) / 3600000)); return h >= 1 ? `for ${h} more hour${h === 1 ? '' : 's'}` : 'for under an hour'; };
  $('#unlockPay')?.addEventListener('click', () => PASS.pay());
  $('#unlockApply')?.addEventListener('click', () => PASS.applyCode());
  $('#unlockRecover')?.addEventListener('click', () => PASS.recover());
  $('#unlockToggle')?.addEventListener('click', () => { const row = $('#unlockCodeBox'); row.hidden = !row.hidden; });
  PASS.render();
  PASS.refresh();

  // ---- Share on WhatsApp ----
  // On phones the share sheet takes the video file itself, so it lands in
  // WhatsApp (a chat, a group or Status) with no download step. Where files
  // cannot be shared, the video is downloaded and WhatsApp opens with a ready
  // message to attach it to.
  const shareState = { file: null, title: '', contact: '' };

  async function shareOnWhatsApp() {
    const note = $('#shareNote');
    const file = shareState.file;
    if (!file) { note.textContent = 'Make your video first.'; return; }
    const message = [shareState.title, shareState.contact ? `📞 ${shareState.contact}` : ''].filter(Boolean).join('\n');
    try {
      if (navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file], title: shareState.title, text: message });
        note.textContent = 'Shared ✓';
        return;
      }
    } catch (error) {
      if (error?.name === 'AbortError') return; // the person closed the share sheet
    }
    // Fallback: save the file, then open WhatsApp with the message.
    const link = $('#downloadLink');
    link.click();
    window.open(`https://wa.me/?text=${encodeURIComponent(message)}`, '_blank', 'noopener');
    note.textContent = 'Your video was downloaded. In WhatsApp, tap 📎 and attach it (WhatsApp Status: open Status → My status → pick the video).';
  }
  $('#shareBtn')?.addEventListener('click', shareOnWhatsApp);

  // ---- Template examples ----
  // Sample photos and text for each ad template, played on the stage so
  // people can see what a template does before adding their own photos.
  const EXAMPLE_DIR = 'assets/video-examples/';
  const EXAMPLES = {
    'ad-sale': {
      title: 'Zariya Fashions', subtitle: 'Festive Flash Sale', contact: '98765 43210', closing: 'Shop today!', badge: 'Up to 50% off · 3 days',
      scenes: [
        { img: 'sale-1.webp', label: 'Sarees & kurtas', head: 'Festive collection', line: 'Up to 50% off' },
        { img: 'sale-2.webp', label: 'Happy shoppers', head: 'Shop more, save more', line: 'Extra 10% off' },
        { img: 'sale-3.webp', label: 'Bags & footwear', head: 'Bags and shoes', line: 'From ₹499' },
      ],
    },
    'ad-beat': {
      title: 'Urban Kicks', subtitle: 'New street collection', contact: '98765 43210', closing: 'Grab yours now', badge: 'Drop 02',
      scenes: [
        { img: 'beat-1.webp', label: 'Street style', head: 'Own the street', line: '' },
        { img: 'beat-2.webp', label: 'New sneakers', head: 'Fresh kicks', line: '₹1,999' },
        { img: 'beat-3.webp', label: 'Squad goals', head: 'Made for the crew', line: '' },
      ],
    },
    'ad-product': {
      title: 'Nova Electronics', subtitle: 'Festive tech deals', contact: '98765 43210', closing: 'Order today', badge: 'New arrivals',
      scenes: [
        { img: 'product-1.webp', label: '108MP camera', head: 'Nova X5 smartphone', line: 'From ₹13,999' },
        { img: 'product-2.webp', label: '40h battery', head: 'Bass Pro headphones', line: '₹2,499' },
        { img: 'product-3.webp', label: 'Health tracking', head: 'Fit smartwatch', line: '₹3,299' },
      ],
    },
    'ad-compare': {
      title: 'SparkleClean Services', subtitle: 'See the difference', contact: '98765 43210', closing: 'Book a makeover', badge: 'Home & salon',
      scenes: [
        { img: 'compare-1.webp', label: 'Deep home cleaning', head: '', line: '' },
        { img: 'compare-2.webp', label: '', head: 'Spotless in 3 hours', line: 'From ₹999' },
        { img: 'compare-3.webp', label: 'Hair spa & styling', head: '', line: '' },
        { img: 'compare-4.webp', label: '', head: 'Salon-smooth hair', line: '₹1,499' },
      ],
    },
    'ad-review': {
      title: 'GlowRenew Skincare', subtitle: 'Loved by 10,000+ customers', contact: '98765 43210', closing: 'Try it yourself', badge: 'Rated 4.9★',
      scenes: [
        { img: 'review-1.webp', label: 'Priya', line: 'Hyderabad', head: 'My skin has never felt this fresh. Ordering again!' },
        { img: 'review-2.webp', label: 'The Sharma family', line: 'Regulars', head: 'Every weekend ends here. The kids love it!' },
        { img: 'review-3.webp', label: 'Ravi', line: 'Happy customer', head: 'Best price in town and genuine service.' },
      ],
    },
    'ad-story': {
      title: 'Brew & Bloom Cafe', subtitle: 'Your new coffee spot ☕', contact: '98765 43210', closing: 'Come say hi!', badge: 'Now open',
      scenes: [
        { img: 'story-1.webp', label: 'Fresh every morning', head: 'Latte with love', line: '₹149' },
        { img: 'story-2.webp', label: 'Cozy corners', head: 'Catch up over coffee', line: 'Free wifi' },
        { img: 'story-3.webp', label: 'Baked today', head: 'Croissants & more', line: 'From ₹79' },
      ],
    },
    'ad-countdown': {
      title: 'Success Coaching', subtitle: 'Reasons toppers choose us', contact: '98765 43210', closing: 'Admissions open', badge: 'JEE · NEET',
      scenes: [
        { img: 'countdown-1.webp', label: 'Smart classrooms', head: 'Focused batches', line: 'Only 30 students' },
        { img: 'countdown-2.webp', label: 'Expert faculty', head: 'Teachers who care', line: 'Daily doubt sessions' },
        { img: 'countdown-3.webp', label: 'Proven results', head: 'Toppers every year', line: '98.6 percentile' },
      ],
    },
    'ad-cinema': {
      title: 'Aarna Jewels', subtitle: 'The heritage collection', contact: '98765 43210', closing: 'Crafted for forever', badge: '',
      scenes: [
        { img: 'cinema-1.webp', label: 'Ruby heritage', head: 'Where rubies meet gold', line: 'Handcrafted since 1962' },
        { img: 'cinema-2.webp', label: 'The bridal edit', head: 'Made for her moment', line: 'Kundan & pearl sets' },
        { img: 'cinema-3.webp', label: 'The showroom', head: 'An experience in gold', line: 'Visit us in Jubilee Hills' },
      ],
    },
    'ad-kinetic': {
      title: 'PixelRise Digital', subtitle: 'Grow your business online', contact: '98765 43210', closing: 'Let us build your brand', badge: '',
      scenes: [
        { img: 'kinetic-1.webp', label: 'Results that show', head: 'Double your sales', line: '+18.5% growth for our clients' },
        { img: 'kinetic-2.webp', label: 'A team that cares', head: 'Ideas that work', line: 'Strategy, design and ads' },
        { img: 'kinetic-3.webp', label: 'Happy clients', head: 'Leads on your phone', line: 'Reports every week' },
      ],
    },
    'ad-event': {
      title: 'Annapurna Supermarket', subtitle: 'Now open in your neighbourhood', contact: '98765 43210', closing: 'Visit us this weekend', badge: 'Grand opening',
      details: ['Sunday, 24 Nov', '9:00 AM onwards', 'Main Road, Warangal'],
      scenes: [
        { img: 'event-1.webp', label: 'We are open!', head: 'A new store for your family', line: '20% off today' },
        { img: 'event-2.webp', label: 'The big moment', head: 'Celebrate with us', line: 'Free samples & sweets' },
        { img: 'event-3.webp', label: 'Everything fresh', head: 'Groceries to gifts', line: 'Weekly savings' },
      ],
    },
  };
  const exampleImages = new Map();
  function exampleImage(name) {
    if (!exampleImages.has(name)) {
      exampleImages.set(name, new Promise((resolve, reject) => {
        const img = new Image();
        img.onload = () => resolve(img);
        img.onerror = () => { exampleImages.delete(name); reject(new Error('The example could not be loaded. Please try again.')); };
        img.src = EXAMPLE_DIR + name;
      }));
    }
    return exampleImages.get(name);
  }

  function stopExample() {
    if (!example) return;
    cancelAnimationFrame(example.request);
    example.button.textContent = '▶ Example';
    example.canvas.hidden = true;
    example = null;
  }

  // Plays right in the template list, on the card's own small canvas, so it
  // is visible where the person taps it (important on phones).
  async function playExample(template, button, inline) {
    if (busyRecording()) return;
    const same = example?.template === template;
    stopExample();
    if (same) return;
    const data = EXAMPLES[template.id];
    button.textContent = 'Loading…';
    let images;
    try {
      images = await Promise.all(data.scenes.map((scene) => exampleImage(scene.img)));
      await Promise.all(STYLES.fonts.map((spec) => document.fonts.load(spec))).catch(() => {});
    } catch (error) {
      button.textContent = '▶ Example';
      setStatus(error.message);
      return;
    }
    const n = data.scenes.length;
    const body = 15 - INTRO - OUTRO;
    const slots = Math.max(n, Math.round(body / (template.per || 3.5)));
    const d = {
      layout: template.spot, style: DEFAULT_STYLE[template.spot] || 'default', design: null, w: 720, h: 1280, intro: INTRO, per: body / slots, outro: OUTRO,
      title: data.title, subtitle: data.subtitle, contact: data.contact, closing: data.closing, badge: data.badge, details: data.details || [],
      photos: Array.from({ length: slots }, (_, i) => { const scene = data.scenes[i % n]; return { img: images[i % n], label: scene.label, head: i < n ? scene.head : '', line: scene.line }; }),
    };
    example = { template, button, canvas: inline, request: 0 };
    button.textContent = '■ Stop';
    inline.width = d.w; inline.height = d.h;
    inline.hidden = false;
    const ictx = inline.getContext('2d');
    const total = STYLES.total(d);
    const start = performance.now();
    const tick = (now) => {
      if (example?.template !== template) return;
      const t = ((now - start) / 1000) % total;
      ictx.clearRect(0, 0, d.w, d.h);
      STYLES.frame(ictx, t, d);
      // An "Example" tag so it is not mistaken for the user's own video.
      ictx.save();
      ictx.font = `800 ${d.w * 0.028}px ${SANS}`;
      ictx.fillStyle = 'rgba(0,0,0,.55)';
      ictx.beginPath(); ictx.roundRect(d.w / 2 - d.w * 0.09, d.h - d.w * 0.12, d.w * 0.18, d.w * 0.05, d.w * 0.025); ictx.fill();
      ictx.fillStyle = '#fff'; ictx.textAlign = 'center'; ictx.textBaseline = 'middle';
      ictx.fillText('EXAMPLE', d.w / 2, d.h - d.w * 0.095);
      ictx.restore();
      example.request = requestAnimationFrame(tick);
    };
    example.request = requestAnimationFrame(tick);
  }

  // ---- Inputs ----

  async function loadPhoto(file) {
    const source = await createImageBitmap(file);
    const scale = Math.min(1, MAX_SIDE / Math.max(source.width, source.height));
    if (scale === 1) return { bitmap: source, url: URL.createObjectURL(file) };
    const bitmap = await createImageBitmap(source, { resizeWidth: Math.round(source.width * scale), resizeHeight: Math.round(source.height * scale), resizeQuality: 'high' });
    source.close?.();
    return { bitmap, url: URL.createObjectURL(file) };
  }

  // Puts another picture in one photo's place; its captions stay as they are.
  async function swapPicture(photo, blob, look) {
    const next = await loadPhoto(blob);
    // Frames are drawn from the photos while recording, so wait for it to end.
    while (state.recording) await new Promise((resolve) => setTimeout(resolve, 500));
    if (look) next.bitmap.__look = look;
    photo.bitmap = next.bitmap;
    photo.url = next.url;
    if (!state.photos.includes(photo)) return;
    stopPlayback();
    paintPicture(photo);
    showPoster();
  }

  // Updates one row in place, so typing in another row is not interrupted.
  function paintPicture(photo) {
    const ui = photo.ui;
    if (!ui) return;
    ui.img.src = photo.url;
    ui.note.textContent = photo.note || '';
    ui.note.hidden = !photo.note;
    if (ui.redo) {
      ui.redo.disabled = !!photo.busy;
      ui.redo.textContent = photo.busy ? 'Creating…' : '✨ New AI picture';
    }
  }

  async function newAiPicture(photo) {
    if (photo.busy || busyRecording()) return;
    photo.busy = true;
    photo.note = '';
    paintPicture(photo);
    try {
      const picture = await window.SiteCraftVideoAI.newPicture(photo.scene, photo.change, state.format);
      await swapPicture(photo, picture.blob, picture.look);
      photo.note = 'New picture added ✓';
    } catch (error) {
      photo.note = error.message;
    }
    photo.busy = false;
    paintPicture(photo);
  }

  function pictureActions(photo, index) {
    const actions = document.createElement('div');
    actions.className = 'vm-photo-actions';
    let redo = null;
    if (photo.scene?.imagePrompt && window.SiteCraftVideoAI) {
      const change = document.createElement('input');
      change.placeholder = 'What to change? e.g. add flowers';
      change.maxLength = 150;
      change.value = photo.change || '';
      change.setAttribute('aria-label', `What to change in photo ${index + 1}`);
      change.addEventListener('input', () => { photo.change = change.value; });
      redo = document.createElement('button');
      redo.type = 'button';
      redo.className = 'vm-small';
      redo.addEventListener('click', () => newAiPicture(photo));
      actions.append(change, redo);
    }
    const own = document.createElement('label');
    own.className = 'vm-small';
    own.textContent = '🖼️ Use my photo';
    const picker = document.createElement('input');
    picker.type = 'file';
    picker.accept = 'image/*';
    picker.hidden = true;
    picker.setAttribute('aria-label', `Replace photo ${index + 1} with my photo`);
    picker.addEventListener('change', async () => {
      const file = picker.files?.[0];
      picker.value = '';
      if (!file || busyRecording()) return;
      try {
        await swapPicture(photo, file);
        photo.note = '';
      } catch {
        photo.note = 'That photo could not be read. Please try another one.';
      }
      paintPicture(photo);
    });
    own.append(picker);
    const note = document.createElement('p');
    note.className = 'vm-photo-note';
    note.setAttribute('role', 'status');
    actions.append(own, note);
    return { actions, redo, note };
  }

  function renderPhotos() {
    const list = $('#photoList');
    list.replaceChildren(...state.photos.map((photo, index) => {
      const row = document.createElement('div');
      row.className = 'vm-photo';
      const img = document.createElement('img');
      img.src = photo.url;
      img.alt = `Photo ${index + 1}`;
      const fields = document.createElement('div');
      fields.className = 'vm-photo-fields';
      const caption = document.createElement('input');
      caption.placeholder = state.template.cinema ? 'Big headline, e.g. PUSH or Bridal sets' : 'Caption (optional)';
      caption.maxLength = 50;
      caption.value = photo.caption;
      caption.setAttribute('aria-label', `Caption for photo ${index + 1}`);
      caption.addEventListener('input', () => { photo.caption = caption.value.trim(); showPoster(); });
      const price = document.createElement('input');
      price.placeholder = state.template.cinema ? 'Small line, e.g. ₹499 or Cardio' : 'Price, e.g. ₹499';
      price.maxLength = 20;
      price.value = photo.price;
      price.setAttribute('aria-label', `Price for photo ${index + 1}`);
      price.addEventListener('input', () => { photo.price = price.value.trim(); showPoster(); });
      fields.append(caption, price);
      if (state.template.spot) {
        const label = document.createElement('input');
        label.placeholder = 'Small label on top, e.g. SMART CLASSES';
        label.maxLength = 40;
        label.value = photo.label || '';
        label.setAttribute('aria-label', `Label for photo ${index + 1}`);
        label.addEventListener('input', () => { photo.label = label.value.trim(); showPoster(); });
        fields.prepend(label);
      }
      const tools = document.createElement('div');
      tools.className = 'vm-photo-tools';
      const tool = (label, title, action, disabled) => {
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'vm-icon';
        button.textContent = label;
        button.title = title;
        button.setAttribute('aria-label', `${title} (photo ${index + 1})`);
        button.disabled = disabled;
        button.addEventListener('click', action);
        return button;
      };
      tools.append(
        tool('↑', 'Move up', () => { if (busyRecording()) return; [state.photos[index - 1], state.photos[index]] = [state.photos[index], state.photos[index - 1]]; renderPhotos(); }, index === 0),
        tool('↓', 'Move down', () => { if (busyRecording()) return; [state.photos[index], state.photos[index + 1]] = [state.photos[index + 1], state.photos[index]]; renderPhotos(); }, index === state.photos.length - 1),
        tool('✕', 'Remove', () => { if (busyRecording()) return; state.photos.splice(index, 1); renderPhotos(); }, false),
      );
      const { actions, redo, note } = pictureActions(photo, index);
      photo.ui = { img, redo, note };
      paintPicture(photo);
      row.append(img, fields, tools, actions);
      return row;
    }));
    showPoster();
  }

  $('#photoInput').addEventListener('change', async (event) => {
    if (busyRecording()) { event.target.value = ''; return; }
    const files = Array.from(event.target.files || []).slice(0, MAX_PHOTOS - state.photos.length);
    event.target.value = '';
    if (!files.length) { setStatus(`You can add up to ${MAX_PHOTOS} photos.`); return; }
    setStatus('Adding photos…');
    for (const file of files) {
      try { state.photos.push({ ...(await loadPhoto(file)), caption: '', price: '' }); } catch { setStatus('One photo could not be read and was skipped.'); }
    }
    setStatus('');
    renderPhotos();
  });

  const templateList = $('#templateList');
  const templateButtons = () => templateList.querySelectorAll('.vm-template');
  const markTemplate = () => { for (const item of templateButtons()) item.setAttribute('aria-checked', String(item.dataset.id === state.template.id)); };
  const groupTitle = (label) => { const node = document.createElement('p'); node.className = 'vm-template-group'; node.textContent = label; return node; };
  const templateNodes = TEMPLATES.map((template) => {
    const button = document.createElement('button');
    button.dataset.id = template.id;
    button.type = 'button';
    button.className = 'vm-template';
    button.setAttribute('role', 'radio');
    button.setAttribute('aria-checked', String(template === state.template));
    const swatch = document.createElement('span');
    swatch.className = 'vm-swatch';
    swatch.style.background = `linear-gradient(115deg, ${template.bg}, ${template.bg2} 60%, ${template.accent})`;
    button.append(swatch, document.createTextNode(template.name));
    if (template.spot && template.group !== 'ad') {
      const badge = document.createElement('span');
      badge.className = 'vm-premium';
      badge.textContent = '✨ AI style';
      button.append(badge);
    }
    if (template.premium) {
      const badge = document.createElement('span');
      badge.className = 'vm-premium';
      badge.textContent = '★ Premium';
      button.append(badge);
    }
    button.addEventListener('click', () => {
      if (busyRecording()) return;
      stopExample();
      state.template = template;
      if (template.spot && STYLES.layoutFor(state.spotStyle) !== template.spot) state.spotStyle = DEFAULT_STYLE[template.spot];
      if (template.spot && state.design) state.design = { ...state.design, layout: template.spot };
      markTemplate();
      refreshMusicNote?.();
      fontsReady().then(showPoster);
      renderPhotos();
    });
    if (!EXAMPLES[template.id]) return button;
    // A "▶ Example" button next to the template plays a 15-second sample.
    const wrap = document.createElement('div');
    wrap.className = 'vm-template-wrap';
    const play = document.createElement('button');
    play.type = 'button';
    play.className = 'vm-example-btn';
    play.textContent = '▶ Example';
    play.setAttribute('aria-label', `Play an example of ${template.name}`);
    const inline = document.createElement('canvas');
    inline.className = 'vm-example-canvas';
    inline.hidden = true;
    inline.setAttribute('aria-label', `Example of ${template.name}`);
    play.addEventListener('click', () => playExample(template, play, inline));
    wrap.append(button, play, inline);
    return wrap;
  });
  // AI-exclusive designs are offered on the AI page only; the free page has
  // the ten ad templates and the basic ones.
  const onAiPage = Boolean($('#aiCard'));
  templateList.replaceChildren(
    groupTitle('🔥 Ad templates'),
    ...templateNodes.filter((_, i) => TEMPLATES[i].group === 'ad'),
    ...(onAiPage ? [groupTitle('✨ AI exclusive'), ...templateNodes.filter((_, i) => TEMPLATES[i].group === 'ai')] : []),
    groupTitle('More styles'),
    ...templateNodes.filter((_, i) => !TEMPLATES[i].group),
  );

  $('#lengthList')?.addEventListener('click', (event) => {
    const button = event.target.closest('[data-length]');
    if (!button || busyRecording()) return;
    state.length = Number(button.dataset.length);
    for (const item of $('#lengthList').children) item.setAttribute('aria-checked', String(item === button));
    const speed = $('#speedInput').closest('label');
    if (speed) speed.hidden = Boolean(state.length);
    showPoster();
  });

  $('#formatList').addEventListener('click', (event) => {
    const button = event.target.closest('[data-format]');
    if (!button || state.recording) return;
    state.format = button.dataset.format;
    for (const item of $('#formatList').children) item.setAttribute('aria-checked', String(item === button));
    showPoster();
  });

  $('#speedInput').addEventListener('input', (event) => {
    if (busyRecording()) { event.target.value = String(state.perPhoto); return; }
    state.userPer = Number(event.target.value);
    state.perPhoto = state.userPer;
    $('#speedValue').textContent = String(state.perPhoto);
    showPoster();
  });

  $('#musicInput').addEventListener('change', (event) => {
    const file = event.target.files?.[0];
    state.music = file ? { file, buffer: null } : null;
    refreshMusicNote();
  });

  // Music choices: Auto, one of the made-in-code styles, or Off.
  const musicList = $('#musicList');
  function refreshMusicNote() {
    const note = $('#musicNote');
    if (!note) return;
    const choice = musicChoice();
    note.textContent = state.music?.file ? `Using your file “${state.music.file.name}”.`
      : !choice ? 'No music.'
      : `Music: ${MUSIC.STYLES[choice.id].name}, made for this video — no copyright problem.`;
  }
  musicList?.addEventListener('click', (event) => {
    const button = event.target.closest('[data-music]');
    if (!button || busyRecording()) return;
    state.musicStyle = button.dataset.music;
    state.music = null;
    $('#musicInput').value = '';
    for (const item of musicList.children) item.setAttribute('aria-checked', String(item === button));
    refreshMusicNote();
  });
  $('#musicTry')?.addEventListener('click', async () => {
    const button = $('#musicTry');
    if (state.musicAudio) { try { state.musicAudio.stop(); } catch {} state.musicAudio = null; button.textContent = '🔊 Listen'; return; }
    const choice = musicChoice();
    if (!choice) { refreshMusicNote(); return; }
    button.textContent = 'Making…';
    try {
      audioContext = audioContext || new (window.AudioContext || window.webkitAudioContext)();
      if (audioContext.state === 'suspended') await audioContext.resume();
      const buffer = await musicBuffer(choice);
      const source = audioContext.createBufferSource();
      source.buffer = buffer;
      source.connect(audioContext.destination);
      source.onended = () => { state.musicAudio = null; button.textContent = '🔊 Listen'; };
      source.start();
      state.musicAudio = source;
      button.textContent = '■ Stop';
    } catch { button.textContent = '🔊 Listen'; }
  });
  refreshMusicNote();

  for (const id of ['#titleInput', '#subtitleInput', '#contactInput', '#closingInput', '#badgeInput', '#detailsInput']) $(id)?.addEventListener('input', showPoster);
  $('#lookBtn')?.addEventListener('click', async () => {
    if (busyRecording()) return;
    if (!state.template.spot) {
      state.template = TEMPLATES.find((t) => t.spot === 'playful');
      markTemplate();
    }
    state.design = randomLook(state.template.spot);
    await fontsReady();
    renderPhotos();
    setStatus(`New look: ${state.design.font} font, ${state.design.motion} motion, ${state.design.transition} transition${state.design.deco !== 'none' ? `, ${state.design.deco}` : ''}. Tap again for another.`);
    if (state.photos.length) preview();
  });
  $('#htmlBtn')?.addEventListener('click', async () => {
    if (!state.photos.length) { setStatus('Add at least one photo first.'); return; }
    await PASS.beginExport();
    const html = await spotHtml();
    const link = document.createElement('a');
    link.href = URL.createObjectURL(new Blob([html], { type: 'text/html' }));
    link.download = `${(text('#titleInput') || 'my-video').replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '').slice(0, 40) || 'my-video'}.html`;
    link.click();
    PASS.afterExport();
    setStatus('HTML video downloaded ✓ Open it in any browser — the photos are inside the file.');
  });
  $('#playBtn').addEventListener('click', preview);
  $('#makeBtn').addEventListener('click', makeVideo);

  // Older browsers without roundRect get a simple rectangle.
  if (!CanvasRenderingContext2D.prototype.roundRect) {
    CanvasRenderingContext2D.prototype.roundRect = function (x, y, w, h) { this.rect(x, y, w, h); };
  }

  // Lets the AI chat (video-maker/ai.js) fill the editor with its plan and
  // pictures. images: Blobs, one per scene.
  window.SiteCraftVideoMaker = {
    // The data for a small live preview of a version (AI page), using the
    // same timing as the real video.
    variantData(plan, bitmaps, layout, design) {
      const template = TEMPLATES.find((t) => t.spot === layout) || TEMPLATES[0];
      const n = Math.max(1, bitmaps.length);
      const length = clamp(Math.round(Number(plan.seconds) || 30), 10, 60);
      const body = Math.max(3, length - INTRO - OUTRO);
      const slots = Math.max(1, Math.round(body / (template.per || 3.5)), Math.min(n, Math.floor(body / 1.2)));
      const [w, h] = FORMATS[plan.format] || FORMATS.story;
      return {
        layout, style: plan.style || 'default', design, w, h, intro: INTRO, per: body / slots, outro: OUTRO,
        title: plan.title || 'Your business', subtitle: plan.subtitle || '', contact: plan.contact || '', closing: plan.closing || 'Visit us today', badge: plan.badge || '',
        details: String(plan.details || '').split('|').map((line) => line.trim()).filter(Boolean).slice(0, 4),
        photos: Array.from({ length: slots }, (_, i) => { const scene = plan.scenes[i % n] || {}; return { img: bitmaps[i % n], label: scene.eyebrow || '', head: i < n ? scene.headline || '' : '', line: scene.line || '' }; }),
      };
    },
    // Another of the AI's versions: a new design over the text and photos
    // already in the editor.
    setLook(layout, design) {
      if (state.recording) throw new Error('Please wait — your video is being made. Try again when it is done.');
      stopPlayback();
      state.template = TEMPLATES.find((t) => t.spot === layout) || state.template;
      state.design = design ? { ...design, layout } : randomLook(layout);
      markTemplate();
      renderPhotos();
      $('.vm-stage').scrollIntoView({ behavior: 'smooth', block: 'start' });
      preview();
    },
    // A scene's picture was changed from the chat. False when the customer
    // has removed that photo from the editor.
    async replacePicture(key, blob, look) {
      const photo = state.photos.find((item) => item.scene?.key === key);
      if (!photo) return false;
      photo.note = '';
      await swapPicture(photo, blob, look);
      return true;
    },
    templateName: (layout) => (TEMPLATES.find((t) => t.spot === layout)?.name || layout).replace(/^AI style · /, '').split(' · ')[0].replace(/\s*\(.*\)$/, ''),
    async loadPlan(plan, images) {
      if (state.recording) throw new Error('Please wait — your video is being made. Try again when it is done.');
      stopPlayback();
      // AI videos use the AI-style design that fits the business type.
      // The AI's design (layout, colours, font, motion, transition, effect)
      // when it gave one; else the layout for the business type and, once
      // the photos are in, a look made from their colours.
      state.spotStyle = plan.style || 'default';
      const layout = STYLES.CHOICES.layout.includes(plan.design?.layout) ? plan.design.layout : STYLES.layoutFor(state.spotStyle);
      state.template = TEMPLATES.find((t) => t.spot === layout);
      state.design = plan.design?.layout ? { ...plan.design, layout } : null;
      markTemplate();
      state.format = FORMATS[plan.format] ? plan.format : 'story';
      for (const item of $('#formatList').children) item.setAttribute('aria-checked', String(item.dataset.format === state.format));
      // The length the customer asked for, filled at the template's rhythm.
      state.length = clamp(Math.round(Number(plan.seconds) || 30), 10, 60);
      for (const item of $('#lengthList')?.children || []) item.setAttribute('aria-checked', String(Number(item.dataset.length) === state.length));
      if ($('#speedInput').closest('label')) $('#speedInput').closest('label').hidden = true;
      $('#titleInput').value = plan.title || '';
      $('#subtitleInput').value = plan.subtitle || '';
      $('#contactInput').value = plan.contact || '';
      $('#closingInput').value = plan.closing || '';
      if ($('#badgeInput')) $('#badgeInput').value = plan.badge || '';
      if ($('#detailsInput')) $('#detailsInput').value = String(plan.details || '').split('|').map((line) => line.trim()).filter(Boolean).join('\n');
      state.photos = [];
      for (const [index, blob] of images.entries()) {
        const scene = plan.scenes[index] || {};
        const photo = await loadPhoto(blob);
        if (scene.look) photo.bitmap.__look = scene.look;
        state.photos.push({ ...photo, caption: scene.headline || '', price: scene.line || '', label: scene.eyebrow || '', scene: scene.imagePrompt ? { key: scene.key, imagePrompt: scene.imagePrompt } : null });
      }
      if (!state.design) state.design = randomLook(layout);
      await fontsReady();
      renderPhotos();
      $('.vm-stage').scrollIntoView({ behavior: 'smooth', block: 'start' });
      preview();
    },
  };

  fontsReady().then(showPoster);
  showPoster();
})();
