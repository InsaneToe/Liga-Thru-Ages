/**
 * Voiced casters (optional): turns a broadcast line into speech with the person's own voice service, from the main process
 * so that browser rules (CORS) don't block it and a local server works too. The audio is handed to the overlay server
 * (StreamHub.addClip), which plays it in the OBS browser source, so the voices go out on stream like any other sound.
 *
 * Two request shapes:
 *  - ElevenLabs: POST https://api.elevenlabs.io/v1/text-to-speech/{voice_id}, key in the xi-api-key header.
 *  - OpenAI-compatible speech: POST {base}/audio/speech with {model, voice, input}. OpenRouter and local servers (Kokoro and
 *    others) speak it. (OpenAI's own speech models are being retired by OpenAI.)
 * The API key comes with each request from the app's local storage; it is never written to disk here.
 */
const TIMEOUT_MS = 25000;
const ELEVEN = 'https://api.elevenlabs.io';

function cleanBase(b) {
  return String(b || '').trim().replace(/\/+$/, '');
}

function checkUrl(base) {
  let u;
  try {
    u = new URL(base);
  } catch (_) {
    throw new Error('The voice service address is not a valid URL: ' + base);
  }
  if (u.protocol !== 'https:' && u.protocol !== 'http:') throw new Error('The voice service address must start with https:// or http://');
  // a key must never travel unencrypted across the internet; plain http is only for a service on this computer or network
  if (u.protocol === 'http:' && !/^(localhost|127\.|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.|\[::1\])/.test(u.hostname)) throw new Error('Use https:// for a voice service on the internet.');
  return u;
}

async function errText(r) {
  const text = await r.text().catch(() => '');
  let j = null;
  try {
    j = JSON.parse(text);
  } catch (_) {}
  const d = j && (j.detail || j.error || j.message);
  const msg = d ? (typeof d === 'string' ? d : d.message || d.status || JSON.stringify(d)) : text.slice(0, 200) || r.statusText;
  return 'The voice service answered ' + r.status + ': ' + String(msg).slice(0, 300);
}

async function fetchT(url, opts) {
  const ctl = new AbortController();
  const t = setTimeout(() => ctl.abort(), TIMEOUT_MS);
  try {
    return await fetch(url, { ...opts, signal: ctl.signal });
  } finally {
    clearTimeout(t);
  }
}

/**
 * @param {object} req { provider:'eleven'|'oai', key, base, model, voice, text, style }
 * @returns {Promise<{ok:boolean,buf?:Buffer,error?:string}>}
 */
async function say(req) {
  try {
    const text = String(req.text || '').trim().slice(0, 600);
    if (!text) return { ok: false, error: 'Nothing to say.' };
    if (!req.voice) return { ok: false, error: 'No voice picked.' };
    let r;
    if (req.provider === 'eleven') {
      if (!req.key) return { ok: false, error: 'No ElevenLabs API key.' };
      r = await fetchT(`${ELEVEN}/v1/text-to-speech/${encodeURIComponent(req.voice)}?output_format=mp3_44100_128`, {
        method: 'POST',
        headers: { 'xi-api-key': req.key, 'Content-Type': 'application/json', Accept: 'audio/mpeg' },
        body: JSON.stringify({ text, model_id: req.model || 'eleven_flash_v2_5' }),
      });
    } else {
      const base = cleanBase(req.base);
      checkUrl(base);
      if (!req.model) return { ok: false, error: 'No voice model is set.' };
      const headers = { 'Content-Type': 'application/json' };
      if (req.key) headers.Authorization = 'Bearer ' + req.key;
      const body = { model: req.model, voice: req.voice, input: text, response_format: 'mp3' };
      if (req.style) body.instructions = String(req.style).slice(0, 300);
      r = await fetchT(base + '/audio/speech', { method: 'POST', headers, body: JSON.stringify(body) });
    }
    if (!r.ok) return { ok: false, error: await errText(r) };
    const buf = Buffer.from(await r.arrayBuffer());
    if (buf.length < 200) return { ok: false, error: 'The voice service sent no audio.' };
    return { ok: true, buf };
  } catch (e) {
    return { ok: false, error: e.name === 'AbortError' ? 'The voice service took too long.' : 'Could not reach the voice service (' + e.message + ').' };
  }
}

/** The voices an ElevenLabs account has, with the gender and accent labels it gives them. */
async function voices(req) {
  try {
    if (req.provider !== 'eleven') return { ok: false, error: 'Only ElevenLabs lists its voices; type the voice names for other services.' };
    if (!req.key) return { ok: false, error: 'No ElevenLabs API key.' };
    const r = await fetchT(`${ELEVEN}/v1/voices`, { headers: { 'xi-api-key': req.key } });
    if (!r.ok) return { ok: false, error: await errText(r) };
    const j = await r.json();
    const list = (j.voices || []).map((v) => ({ id: v.voice_id, name: v.name, gender: (v.labels && v.labels.gender) || '', accent: (v.labels && v.labels.accent) || '' })).filter((v) => v.id);
    return { ok: true, voices: list };
  } catch (e) {
    return { ok: false, error: 'Could not list the voices (' + e.message + ').' };
  }
}

module.exports = { say, voices };
