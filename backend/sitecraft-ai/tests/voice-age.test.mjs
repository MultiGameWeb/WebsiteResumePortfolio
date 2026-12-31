// Text to Voice: voice ages, world languages and how their words are counted.
import { AGES, CHARACTERS, DIALECTS, INTENSITIES, STYLES, billableWords, chargedWords, chooseStyle, wordMultipliers, detectLanguage, guessStyle, planLine, planVoice, readBrief, synthesize } from '../voice-studio.js';
let pass = 0, fail = 0;
const ok = (name, cond, extra = '') => { cond ? pass++ : fail++; console.log(`${cond ? 'PASS' : 'FAIL'}  ${name}${cond ? '' : '  -> ' + extra}`); };
const both = { sarvam: true, gemini: true };
const plan = (o) => planVoice({ style: 'normal', voice: 'female', dialect: 'none', lang: 'te-IN', available: both, ...o });

ok('five ages: child, teen, young, adult, senior', Object.keys(AGES).join() === 'child,teen,young,adult,senior');
const adult = plan({});
ok('adult keeps the old behaviour (Sarvam for Telugu, the same voice names)', adult.engine === 'sarvam' && adult.voiceName === 'priya' && adult.age === 'adult' && plan({ voice: 'male' }).voiceName === 'shubh' && plan({ lang: '' }).voiceName === 'Kore' && plan({ lang: '', voice: 'male' }).voiceName === 'Charon');
for (const age of ['child', 'teen', 'young', 'senior']) for (const voice of ['female', 'male']) {
  const p = plan({ age, voice });
  ok(`${age} ${voice}: the acting engine, its own voice, a description of the age, and the adult voice kept as fallback`, p.engine === 'gemini-flash' && p.voiceName && p.voiceName !== p.fallbackVoiceName && /Speak (exactly )?like/.test(p.prompt) && p.fallbackVoiceName === (voice === 'male' ? 'Charon' : 'Kore'), JSON.stringify(p));
}
ok('child girl and child boy are described differently', /girl/.test(plan({ age: 'child' }).prompt) && /boy/.test(plan({ age: 'child', voice: 'male' }).prompt));
ok('senior man and senior woman are described differently', /elderly woman/.test(plan({ age: 'senior' }).prompt) && /elderly man/.test(plan({ age: 'senior', voice: 'male' }).prompt));
ok('an age is combined with the style and the accent', /Speak like an elderly/.test(plan({ age: 'senior', style: 'emotional', dialect: 'telangana' }).prompt) && /heartfelt/.test(plan({ age: 'senior', style: 'emotional', dialect: 'telangana' }).prompt) && /Telangana/.test(plan({ age: 'senior', style: 'emotional', dialect: 'telangana' }).prompt));
ok('without the Gemini engine an age voice is refused (never a wrong adult voice)', plan({ age: 'child', available: { sarvam: true, gemini: false } }) === null);
ok('an unknown age is treated as adult', plan({ age: 'martian' }).age === 'adult');

ok('Russian and Chinese are in the accent list', DIALECTS.ru_standard && DIALECTS.mandarin && DIALECTS.cantonese && DIALECTS.es_mexico && DIALECTS.ar_gulf && DIALECTS.ja_tokyo && DIALECTS.ko_seoul);
ok('Russian and Chinese text goes to Gemini (it finds the language itself)', detectLanguage('Привет, добро пожаловать') === '' && detectLanguage('你好，欢迎光临') === '' && plan({ lang: detectLanguage('Привет, добро пожаловать') }).engine === 'gemini-lite');
ok('Russian text is counted by words', billableWords('Привет, добро пожаловать в наш магазин') === 6);
const chinese = '你好，欢迎来到我们的商店，今天有很多优惠。'; // 17 characters
ok('Chinese is counted by 2 characters a word, not 8 (so it is not undercharged)', billableWords(chinese) >= 9 && billableWords('今天天气很好我们去公园玩吧') === 7, `${billableWords(chinese)} ${billableWords('今天天气很好我们去公园玩吧')}`);
ok('Japanese, Korean and Thai are counted that way too', billableWords('こんにちは今日はいい天気ですね') >= 7 && billableWords('안녕하세요 오늘 날씨가 좋네요') >= 6 && billableWords('สวัสดีครับวันนี้อากาศดีมาก') >= 7);
ok('English counting is unchanged', billableWords('hello world this is a test') === 6 && billableWords('extraordinarilylongwordwithoutspacesxx') === 5);

// ---- horror and suspense are calmer; acting strength; Auto ----
ok('horror and suspense are described as calm and restrained, not as spooky or dramatic acting', /calm/.test(STYLES.horror.prompt) && /no exaggerated/.test(STYLES.horror.prompt) && /never theatrical/.test(STYLES.suspense.prompt) && !/dramatic pauses and rising tension|spooky and eerie, slow and chilling/.test(STYLES.horror.prompt + STYLES.suspense.prompt));
ok('three acting strengths: subtle, natural (adds nothing), strong', Object.keys(INTENSITIES).join() === 'subtle,natural,strong' && INTENSITIES.natural.prompt === '');
const horrorNatural = plan({ style: 'horror', lang: '' }), horrorSubtle = plan({ style: 'horror', lang: '', intensity: 'subtle' }), horrorStrong = plan({ style: 'horror', lang: '', intensity: 'strong' });
ok('subtle and strong change an acting style; natural leaves it as it is', /subtle and understated/.test(horrorSubtle.prompt) && /bold, expressive/.test(horrorStrong.prompt) && horrorNatural.prompt === STYLES.horror.prompt && plan({ style: 'horror', lang: '', intensity: 'natural' }).prompt === STYLES.horror.prompt);
const normalStrong = plan({ style: 'normal', intensity: 'strong' });
ok('a plain style (Normal) is not changed by the strength, and still uses Sarvam for Telugu', normalStrong.engine === 'sarvam' && normalStrong.prompt === STYLES.normal.prompt);
ok('an unknown strength is ignored', plan({ style: 'comedy', lang: '', intensity: 'extreme' }).prompt === STYLES.comedy.prompt);

const samples = [
  ['The ghost walked through the haunted graveyard at midnight.', 'horror'], ['The detective found a clue and the suspect vanished.', 'suspense'],
  ['Breaking news: the minister said the government will announce it.', 'news'], ['Order now! Limited time offer, free delivery on every sale.', 'ad'],
  ['Once upon a time a little rabbit lived in a kingdom of carrots.', 'kids'], ['Never give up on your dream. Success needs hard work and discipline.', 'motivational'],
  ['Today we will learn how to make tea, step by step.', 'explainer'], ['దేవుడు మనల్ని కాపాడుతాడు. ప్రార్థన చేద్దాం.', 'devotional'], ['అనగనగా ఒక రాజు ఉండేవాడు.', 'kids'], ['यह भूत की कहानी है।', 'horror'],
];
for (const [text, expected] of samples) ok(`Auto without the AI: "${text.slice(0, 40)}…" is ${expected}`, guessStyle(text).style === expected, guessStyle(text).style);
ok('Auto without the AI: ordinary short text is Normal, a long ordinary text is Narration', guessStyle('Hello, how are you today?').style === 'normal' && guessStyle('The river runs slowly through the old town. '.repeat(15)).style === 'narration');
ok('horror and suspense start subtle, other styles natural', guessStyle('The ghost walked in the graveyard.').intensity === 'subtle' && guessStyle('Order now, big sale!').intensity === 'natural');
let aiCalls = 0;
const viaAi = await chooseStyle({}, 'A long quiet story about a village and its river.', async (env, key, request) => { aiCalls++; ok('the AI is told the styles, in what language to read and how to answer', /narration: Narration/.test(request.system) && /any language/.test(request.system) && request.schema.required.includes('style'), request.system.slice(0, 80)); return { style: 'documentary', intensity: 'subtle', reason: 'calm factual story' }; });
ok('Auto with the AI: its style, strength and reason are used', viaAi.style === 'documentary' && viaAi.intensity === 'subtle' && viaAi.by === 'ai' && viaAi.reason === 'calm factual story');
ok('Auto with the AI: a style that does not exist falls back to the word check', (await chooseStyle({}, 'The ghost walked in the graveyard.', async () => ({ style: 'made_up', intensity: 'strong', reason: 'x' }))).by === 'words');
ok('Auto with the AI: an AI failure falls back to the word check', (await chooseStyle({}, 'Order now, big sale!', async () => { throw new Error('busy'); })).style === 'ad');
ok('Auto with the AI: an unknown strength becomes natural', (await chooseStyle({}, 'text', async () => ({ style: 'news', intensity: 'loudest', reason: '' }))).intensity === 'natural');

// ---- words charged: the stronger engine uses more words, so no voice is sold below its cost ----
const m26 = wordMultipliers({}, Date.parse('2026-12-31T00:00:00Z')), m27 = wordMultipliers({}, Date.parse('2027-01-01T00:00:00Z'));
ok('2026: Flash voices count 1.5 words a word, Flash-Lite and Sarvam 1', m26.flash === 1.5 && m26.lite === 1 && m26.sarvam === 1, JSON.stringify(m26));
ok('from 1 January 2027 (Google doubles its voice prices): Flash 2, Flash-Lite 1.25, Sarvam 1', m27.flash === 2 && m27.lite === 1.25 && m27.sarvam === 1, JSON.stringify(m27));
ok('the settings can be overridden, and a bad value is ignored', wordMultipliers({ VOICE_MULT_FLASH: '3', VOICE_MULT_LITE: '1.1' }, Date.parse('2027-06-01T00:00:00Z')).flash === 3 && wordMultipliers({ VOICE_MULT_FLASH: '9' }, 0).flash === 1.5 && wordMultipliers({ VOICE_RATE_RISE_DATE: '2026-06-01' }, Date.parse('2026-07-01T00:00:00Z')).flash === 2);
const t = Date.parse('2026-11-30T00:00:00Z');
ok('1,000 words: Sarvam 1,000; Flash-Lite 1,000; Flash (acting, ages, accents) 1,500', chargedWords(1000, plan({}), {}, t) === 1000 && chargedWords(1000, plan({ lang: '' }), {}, t) === 1000 && chargedWords(1000, plan({ style: 'horror', lang: '' }), {}, t) === 1500 && chargedWords(1000, plan({ age: 'senior' }), {}, t) === 1500 && chargedWords(1000, plan({ dialect: 'telangana' }), {}, t) === 1500);
ok('a part is never charged less than 1 word, and fractions round up', chargedWords(1, plan({ age: 'child' }), {}, t) === 2 && chargedWords(3, plan({ age: 'child' }), {}, t) === 5 && chargedWords(0, plan({}), {}, t) === 1);
ok('after the rise, the worst case (25K pack, Telugu, Flash) still earns: 2 words a word', chargedWords(1000, plan({ age: 'senior' }), {}, Date.parse('2027-02-01T00:00:00Z')) === 2000);

// ---- cartoon animals ----
ok('animal voices: parrot, dog, cat, lion, elephant, monkey, rabbit, cow (and Person)', Object.keys(CHARACTERS).join() === 'none,parrot,dog,cat,lion,elephant,monkey,rabbit,cow');
for (const character of Object.keys(CHARACTERS).slice(1)) {
  const p = plan({ character });
  ok(`${character}: acting engine, a cartoon description, its own voice with the adult voice as fallback`, p.engine === 'gemini-flash' && /cartoon/.test(p.prompt) && p.voiceName !== p.fallbackVoiceName && p.fallbackVoiceName === 'Kore' && chargedWords(100, p, {}, t) === 150, JSON.stringify(p));
}
ok('an animal replaces the age', plan({ character: 'dog', age: 'senior' }).age === 'adult' && !/elderly/.test(plan({ character: 'dog', age: 'senior' }).prompt));
ok('Person or an unknown character changes nothing', plan({ character: 'none' }).engine === 'sarvam' && plan({ character: 'dragon' }).engine === 'sarvam');
ok('without Gemini an animal voice is refused', plan({ character: 'cat', available: { sarvam: true, gemini: false } }) === null);

// A made-up WAV (one second of silence) to stand in for Google's answer
const wav = (() => { const data = new Uint8Array(48000), b = new Uint8Array(44 + data.length), v = new DataView(b.buffer); const w = (at, t) => { for (let i = 0; i < 4; i++) b[at + i] = t.charCodeAt(i); }; w(0, 'RIFF'); v.setUint32(4, 36 + data.length, true); w(8, 'WAVE'); w(12, 'fmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, 24000, true); v.setUint32(28, 48000, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); w(36, 'data'); v.setUint32(40, data.length, true); b.set(data, 44); return Buffer.from(b).toString('base64'); })();
const realFetch = globalThis.fetch; const sent = [];
globalThis.fetch = async (url, init) => { const body = JSON.parse(init.body); sent.push(body.generationConfig.speechConfig.voiceConfig.voice); if (body.generationConfig.speechConfig.voiceConfig.voice === 'Algenib') return new Response('{"error":{"message":"Voice not found"}}', { status: 400 }); return new Response(JSON.stringify({ candidates: [{ content: { parts: [{ inlineData: { mimeType: 'audio/wav', data: wav } }] } }] }), { status: 200 }); };
const senior = plan({ age: 'senior', voice: 'male', lang: '' });
const out = await synthesize({ VOICE_GEMINI_API_KEY: 'k' }, senior, 'Hello there.');
ok('if Google refuses the senior voice name, the adult voice is used with the same description', sent.join() === 'Algenib,Charon' && senior.voiceFellBack === true && out && out.length > 44, sent.join());
sent.length = 0;
const girl = plan({ age: 'child', voice: 'female', lang: '' });
await synthesize({ VOICE_GEMINI_API_KEY: 'k' }, girl, 'Hi!');
ok('a working age voice is used as chosen', sent.join() === 'Leda' && !girl.voiceFellBack, sent.join());
globalThis.fetch = realFetch;

// ---- a prompt: the words are read out, the wishes set the voice ----
const promptText = 'Make a soft young female voice, slow, Telangana accent.\nVoice over: "నమస్కారం మిత్రులారా. ఈ రోజు ఒక కథ."';
const answer = { isPrompt: true, script: 'నమస్కారం మిత్రులారా. ఈ రోజు ఒక కథ.', written: false, style: 'narration', intensity: 'subtle', voice: 'female', age: 'young', character: '', dialect: 'telangana', direction: 'Speak softly and slowly.' };
const brief = await readBrief({}, promptText, async (env, key, request) => {
  ok('the AI gets the whole prompt and the lists of styles and accents', request.prompt === promptText && /narration \(Narration\)/.test(request.system) && /telangana \(Telangana\)/.test(request.system));
  return answer;
});
ok('only the words come back as the script, with the voice settings', brief.isPrompt && brief.exact && brief.script === answer.script && brief.voice === 'female' && brief.age === 'young' && brief.dialect === 'telangana' && brief.style === 'narration' && brief.direction === 'Speak softly and slowly', JSON.stringify(brief));
ok('words the AI changed are flagged for checking', (await readBrief({}, promptText, async () => ({ ...answer, script: 'నమస్కారం అందరికీ.' }))).exact === false);
const written = await readBrief({}, 'Write a short shop advert and say it happily.', async () => ({ isPrompt: true, written: true, script: 'Visit our shop today!' }));
ok('a voice-over the AI wrote is flagged for checking', written.written && written.exact === false);
ok('a plain script stays as it is', (await readBrief({}, 'Once upon a time.', async () => ({ isPrompt: false, script: 'x' }))).isPrompt === false);
const odd = await readBrief({}, 'voice: hi', async () => ({ isPrompt: true, script: 'hi', style: 'toString', age: 'martian', voice: 'robot', dialect: '__proto__', direction: 'a\nb'.repeat(400) }));
ok('unknown choices are dropped and the direction is kept short', !odd.style && !odd.age && !odd.voice && !odd.dialect && odd.direction.length <= 300 && !odd.direction.includes('\n'), JSON.stringify(odd));
ok('a prompt with no words is refused', await readBrief({}, 'voice please', async () => ({ isPrompt: true, script: '' })).then(() => false, () => true));
const wished = plan({ direction: 'Speak softly and slowly.' });
ok('a direction needs the acting engine and is added to the style', wished.engine === 'gemini-flash' && /Speak softly and slowly$/.test(wished.prompt) && plan({}).engine === 'sarvam');
ok('a direction reaches dialogue lines too', /whisper it/.test(planLine({ voice: 'male' }, { style: 'normal', lang: '', available: both, direction: 'whisper it' }).prompt));
sent.length = 0;
let speech = null;
globalThis.fetch = async (url, init) => { speech = JSON.parse(init.body).contents[0].parts[0]; return new Response(JSON.stringify({ candidates: [{ content: { parts: [{ inlineData: { mimeType: 'audio/wav', data: wav } }] } }] }), { status: 200 }); };
await synthesize({ VOICE_GEMINI_API_KEY: 'k' }, plan({ lang: '', direction: 'Speak softly' }), brief.script);
ok('Google is given only the words as text; the wishes go as the style, so they are not read out', speech.text === brief.script && /Speak softly/.test(speech.speech_metadata.style), JSON.stringify(speech));
globalThis.fetch = realFetch;
console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
