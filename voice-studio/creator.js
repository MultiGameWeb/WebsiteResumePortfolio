// Reels & YouTube tools for a finished voice: speed (same pitch), background music and SRT captions.
// Everything happens in the browser; no words are used and nothing is uploaded.
(() => {
  'use strict';
  const $ = (s) => document.querySelector(s);
  const GAP = 0.4; // seconds between parts, the same as "Merge into one file"
  const urls = [];

  const say = (text, kind) => {
    const el = $('#creatorStatus');
    el.textContent = text || '';
    el.classList.toggle('error', kind === 'error');
    el.classList.toggle('ok', kind === 'ok');
  };
  const baseName = () => (($('#fileName').value || '').trim() || 'voice').replace(/\.wav$/i, '').replace(/[\\/:*?"<>|#%]+/g, '').replace(/\s+/g, '-').slice(0, 60) || 'voice';

  // ---------- audio ----------

  function samplesOf(buffer) {
    const view = new DataView(buffer);
    let at = 12;
    let rate = 0;
    while (at + 8 <= view.byteLength) {
      const id = String.fromCharCode(view.getUint8(at), view.getUint8(at + 1), view.getUint8(at + 2), view.getUint8(at + 3));
      const size = view.getUint32(at + 4, true);
      if (id === 'fmt ') {
        if (view.getUint16(at + 8, true) !== 1 || view.getUint16(at + 10, true) !== 1 || view.getUint16(at + 22, true) !== 16) throw new Error('format');
        rate = view.getUint32(at + 12, true);
      }
      if (id === 'data' && rate) {
        const count = Math.floor(Math.min(size, view.byteLength - at - 8) / 2);
        const out = new Float32Array(count);
        for (let i = 0; i < count; i += 1) out[i] = view.getInt16(at + 8 + i * 2, true) / 32768;
        return { samples: out, rate };
      }
      at += 8 + size + (size % 2);
    }
    throw new Error('format');
  }

  async function loadVoice() {
    const job = window.SiteCraftVoiceJob?.();
    if (!job || !job.parts.length || job.parts.some((p) => !p.url)) throw new Error('Make the voice first. All parts must be ready.');
    const parts = [];
    for (const part of job.parts) parts.push({ ...samplesOf(await (await fetch(part.url)).arrayBuffer()), job: part });
    const rate = parts[0].rate;
    if (parts.some((p) => p.rate !== rate)) throw new Error('The parts have different audio formats.');
    const gap = Math.round(rate * GAP);
    const all = new Float32Array(parts.reduce((sum, p) => sum + p.samples.length, 0) + gap * (parts.length - 1));
    let at = 0;
    parts.forEach((p) => { p.start = at / rate; all.set(p.samples, at); at += p.samples.length + gap; });
    return { parts, samples: all, rate };
  }

  // Faster or slower without changing the pitch (WSOLA: overlap small pieces where they match best).
  function stretch(input, rate, speed) {
    if (speed === 1) return input;
    const frame = Math.round(rate * 0.03) & ~1;
    const hop = frame / 2;
    const seek = Math.round(rate * 0.01);
    const out = new Float32Array(Math.ceil(input.length / speed) + frame);
    const win = new Float32Array(frame);
    for (let i = 0; i < frame; i += 1) win[i] = 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / frame);
    let previous = 0;
    for (let n = 0; ; n += 1) {
      const target = Math.round(n * hop * speed);
      if (target + frame + seek >= input.length || n * hop + frame >= out.length) break;
      let best = target;
      if (n > 0) {
        const natural = previous + hop;
        let bestScore = -Infinity;
        for (let c = Math.max(0, target - seek); c <= target + seek; c += 3) {
          let dot = 0;
          let energy = 1e-9;
          for (let i = 0; i < hop; i += 4) { dot += input[c + i] * input[natural + i]; energy += input[c + i] * input[c + i]; }
          const score = dot / Math.sqrt(energy);
          if (score > bestScore) { bestScore = score; best = c; }
        }
      }
      for (let i = 0; i < frame; i += 1) out[n * hop + i] += input[best + i] * (n === 0 && i < hop ? 1 : win[i]);
      previous = best;
    }
    return out.subarray(0, Math.round(input.length / speed));
  }

  async function addMusic(voice, rate, file, volume) {
    const Context = window.AudioContext || window.webkitAudioContext;
    const context = new Context();
    let music;
    try { music = await context.decodeAudioData(await file.arrayBuffer()); } catch { throw new Error('This music file could not be read. Try an MP3 or WAV file.'); } finally { context.close(); }
    const outRate = 44100;
    const seconds = voice.length / rate + 1.5; // the music fades out after the last word
    const offline = new OfflineAudioContext(2, Math.ceil(seconds * outRate), outRate);
    const speech = offline.createBuffer(1, voice.length, rate);
    speech.getChannelData(0).set(voice);
    const speechSource = offline.createBufferSource();
    speechSource.buffer = speech;
    speechSource.connect(offline.destination);
    const musicSource = offline.createBufferSource();
    musicSource.buffer = music;
    musicSource.loop = true;
    const gain = offline.createGain();
    gain.gain.setValueAtTime(volume, 0);
    gain.gain.setValueAtTime(volume, Math.max(0, seconds - 1.5));
    gain.gain.linearRampToValueAtTime(0, seconds);
    musicSource.connect(gain);
    gain.connect(offline.destination);
    speechSource.start();
    musicSource.start();
    const rendered = await offline.startRendering();
    return { channels: [rendered.getChannelData(0), rendered.getChannelData(1)], rate: outRate };
  }

  function wavBlob(channels, rate) {
    const count = channels.length;
    const length = channels[0].length;
    let peak = 1;
    for (const c of channels) for (let i = 0; i < length; i += 1) peak = Math.max(peak, Math.abs(c[i]));
    const buffer = new ArrayBuffer(44 + length * count * 2);
    const view = new DataView(buffer);
    const word = (at, text) => { for (let i = 0; i < 4; i += 1) view.setUint8(at + i, text.charCodeAt(i)); };
    word(0, 'RIFF'); view.setUint32(4, 36 + length * count * 2, true); word(8, 'WAVE'); word(12, 'fmt ');
    view.setUint32(16, 16, true); view.setUint16(20, 1, true); view.setUint16(22, count, true);
    view.setUint32(24, rate, true); view.setUint32(28, rate * count * 2, true); view.setUint16(32, count * 2, true); view.setUint16(34, 16, true);
    word(36, 'data'); view.setUint32(40, length * count * 2, true);
    let at = 44;
    for (let i = 0; i < length; i += 1) for (let c = 0; c < count; c += 1) { view.setInt16(at, Math.round((channels[c][i] / peak) * 32767), true); at += 2; }
    return new Blob([buffer], { type: 'audio/wav' });
  }

  // ---------- captions ----------

  // Short captions: at sentence ends and commas, and no longer than about 7 words.
  function captionPieces(text) {
    const pieces = [];
    String(text || '').split(/\n+/).forEach((line) => {
      (line.match(/[^.!?,;।॥…]+[.!?,;।॥…]*["”’)]*/g) || [line]).forEach((phrase) => {
        let current = [];
        phrase.trim().split(/\s+/).filter(Boolean).forEach((w) => {
          if (current.length && (current.length >= 7 || current.join(' ').length + w.length > 42)) { pieces.push(current.join(' ')); current = []; }
          current.push(w);
        });
        if (current.length) pieces.push(current.join(' '));
      });
    });
    return pieces.filter((p) => /[\p{L}\p{N}]/u.test(p));
  }

  // Where the speaker pauses, so captions can change there.
  function pausesIn(samples, rate) {
    const block = Math.round(rate * 0.02);
    const loud = [];
    for (let at = 0; at < samples.length; at += block) {
      let sum = 0;
      for (let i = at; i < Math.min(at + block, samples.length); i += 1) sum += samples[i] * samples[i];
      loud.push(Math.sqrt(sum / block));
    }
    const limit = Math.max(0.006, Math.max(...loud) * 0.04);
    const quiet = loud.map((v) => v < limit);
    let first = quiet.indexOf(false);
    let last = quiet.lastIndexOf(false);
    if (first < 0) { first = 0; last = loud.length - 1; }
    const pauses = [];
    for (let i = first; i <= last; i += 1) {
      if (!quiet[i]) continue;
      let j = i;
      while (quiet[j]) j += 1;
      if (j - i >= 9) pauses.push({ from: (i * block) / rate, to: (j * block) / rate });
      i = j;
    }
    return { from: (first * block) / rate, to: Math.min(samples.length, (last + 1) * block) / rate, pauses };
  }

  function cuesFor(part, rate) {
    const job = part.job;
    const pieces = (job.lines ? job.lines.map((l) => l.text) : [job.text]).flatMap(captionPieces);
    if (!pieces.length) return [];
    const { from, to, pauses } = pausesIn(part.samples, rate);
    const weights = pieces.map((p) => p.replace(/\s+/g, '').length + 1);
    const total = weights.reduce((a, b) => a + b, 0);
    let done = 0;
    let start = from;
    return pieces.map((text, i) => {
      done += weights[i];
      let end = from + ((to - from) * done) / total;
      let next = end;
      if (i === pieces.length - 1) end = to;
      else {
        const near = pauses.filter((p) => p.from > start + 0.3 && Math.abs((p.from + p.to) / 2 - end) < 1.2)
          .sort((a, b) => Math.abs((a.from + a.to) / 2 - end) - Math.abs((b.from + b.to) / 2 - end))[0];
        if (near) { end = near.from; next = near.to; } else next = end;
      }
      const cue = { text, start: part.start + start, end: part.start + Math.max(end, start + 0.2) };
      start = Math.max(next, start + 0.2);
      return cue;
    });
  }

  const stamp = (seconds) => {
    const ms = Math.max(0, Math.round(seconds * 1000));
    const two = (n) => String(n).padStart(2, '0');
    return `${two(Math.floor(ms / 3600000))}:${two(Math.floor(ms / 60000) % 60)}:${two(Math.floor(ms / 1000) % 60)},${String(ms % 1000).padStart(3, '0')}`;
  };

  // ---------- buttons ----------

  function save(blob, name) {
    const url = URL.createObjectURL(blob);
    urls.push(url);
    const link = Object.assign(document.createElement('a'), { href: url, download: name });
    document.body.append(link);
    link.click();
    link.remove();
    return url;
  }

  const speedValue = () => Number($('#speed').value) || 1;

  async function run(button, work) {
    button.disabled = true;
    try { await work(); } catch (error) { say(error.message === 'format' ? 'This audio format cannot be edited here.' : error.message || 'Could not do that on this device.', 'error'); } finally { button.disabled = false; }
  }

  $('#makeAudio').addEventListener('click', (event) => run(event.currentTarget, async () => {
    say('Preparing your audio…');
    const voice = await loadVoice();
    await new Promise((r) => setTimeout(r, 30));
    const changed = stretch(voice.samples, voice.rate, speedValue());
    const file = $('#music').files[0];
    const mix = file ? await addMusic(changed, voice.rate, file, Number($('#musicVolume').value) / 100) : { channels: [changed], rate: voice.rate };
    const blob = wavBlob(mix.channels, mix.rate);
    urls.splice(0).forEach((u) => URL.revokeObjectURL(u));
    const url = save(blob, `${baseName()}-${file ? 'music' : 'final'}.wav`);
    const player = $('#creatorPlayer');
    player.src = url;
    player.hidden = false;
    say(`Done ✓ ${speedValue()}x${file ? ', with music' : ''} (${(blob.size / 1048576).toFixed(1)} MB).`, 'ok');
  }));

  $('#makeSrt').addEventListener('click', (event) => run(event.currentTarget, async () => {
    const voice = await loadVoice();
    // The same speed as the audio, so the captions stay in step.
    const scale = 1 / speedValue();
    const cues = voice.parts.flatMap((part) => cuesFor(part, voice.rate));
    if (!cues.length) throw new Error('No words to make captions from.');
    const srt = cues.map((c, i) => `${i + 1}\n${stamp(c.start * scale)} --> ${stamp(c.end * scale)}\n${c.text}\n`).join('\n');
    save(new Blob([srt], { type: 'application/x-subrip;charset=utf-8' }), `${baseName()}.srt`);
    say(`Captions ✓ ${cues.length} lines at ${speedValue()}x. Timing is close; check it in your editor.`, 'ok');
  }));

  $('#musicVolume').addEventListener('input', () => { $('#musicVolumeValue').textContent = `${$('#musicVolume').value}%`; });
  // A new voice makes the old preview out of date.
  $('#generateBtn').addEventListener('click', () => { $('#creatorPlayer').hidden = true; say(''); });
})();
