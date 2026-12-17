/**
 * The AI storyteller's connection: one chat request to a language model, sent from the main process so that browser
 * rules (CORS) don't block it and local servers (Ollama, LM Studio) work too.
 *
 * Two request shapes cover the providers people use:
 *  - OpenAI-compatible /chat/completions: OpenRouter, OpenAI, Ollama, LM Studio and most others.
 *  - Anthropic /messages.
 * The API key comes with each request from the app's local storage; it is never written to disk here.
 */
const TIMEOUT_MS = 90000;

function cleanBase(b) {
  return String(b || '').trim().replace(/\/+$/, '');
}

function checkUrl(base) {
  let u;
  try {
    u = new URL(base);
  } catch (_) {
    throw new Error('The AI address is not a valid URL: ' + base);
  }
  if (u.protocol !== 'https:' && u.protocol !== 'http:') throw new Error('The AI address must start with https:// or http://');
  // a key must never travel unencrypted across the internet; plain http is only for a model on this computer or network
  if (u.protocol === 'http:' && !/^(localhost|127\.|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.|\[::1\])/.test(u.hostname)) throw new Error('Use https:// for an AI service on the internet.');
  return u;
}

async function post(url, headers, body) {
  const ctl = new AbortController();
  const t = setTimeout(() => ctl.abort(), TIMEOUT_MS);
  try {
    const r = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json', ...headers }, body: JSON.stringify(body), signal: ctl.signal });
    const text = await r.text();
    let j = null;
    try {
      j = JSON.parse(text);
    } catch (_) {}
    if (!r.ok) {
      const msg = (j && ((j.error && (j.error.message || j.error)) || j.message)) || text.slice(0, 200) || r.statusText;
      return { ok: false, status: r.status, error: 'The AI service answered ' + r.status + ': ' + (typeof msg === 'string' ? msg : JSON.stringify(msg)).slice(0, 300) };
    }
    return { ok: true, json: j };
  } catch (e) {
    return { ok: false, error: e.name === 'AbortError' ? 'The AI took too long to answer.' : 'Could not reach the AI service (' + e.message + ').' };
  } finally {
    clearTimeout(t);
  }
}

/**
 * @param {object} req { provider, base, key, model, system, messages:[{role:'user'|'assistant',content}], max, temperature }
 * @returns {Promise<{ok:boolean,text?:string,error?:string}>}
 */
async function chat(req) {
  try {
    const base = cleanBase(req.base);
    checkUrl(base);
    if (!req.model) return { ok: false, error: 'No model is set.' };
    const msgs = (req.messages || []).filter((m) => m && (m.role === 'user' || m.role === 'assistant')).map((m) => ({ role: m.role, content: String(m.content || '') }));
    const max = Math.max(32, Math.min(4000, +req.max || 700));
    const temperature = Math.max(0, Math.min(1.5, req.temperature ?? 0.8));
    if (req.provider === 'anthropic') {
      const r = await post(base + '/messages', { 'x-api-key': req.key || '', 'anthropic-version': '2023-06-01' }, { model: req.model, max_tokens: max, temperature, system: String(req.system || ''), messages: msgs });
      if (!r.ok) return r;
      const text = ((r.json && r.json.content) || []).filter((c) => c.type === 'text').map((c) => c.text).join('');
      return text ? { ok: true, text } : { ok: false, error: 'The AI sent an empty answer.' };
    }
    const headers = {};
    if (req.key) headers.Authorization = 'Bearer ' + req.key;
    if (req.provider === 'openrouter') {
      headers['X-Title'] = 'LIGA Thru Ages';
      headers['HTTP-Referer'] = 'https://github.com/liga-thru-ages';
    }
    const r = await post(base + '/chat/completions', headers, {
      model: req.model,
      max_tokens: max,
      temperature,
      messages: [...(req.system ? [{ role: 'system', content: String(req.system) }] : []), ...msgs],
    });
    if (!r.ok) return r;
    const c = r.json && r.json.choices && r.json.choices[0];
    const text = c && c.message && (typeof c.message.content === 'string' ? c.message.content : Array.isArray(c.message.content) ? c.message.content.map((x) => x.text || '').join('') : '');
    return text ? { ok: true, text } : { ok: false, error: (r.json && r.json.error && r.json.error.message) || 'The AI sent an empty answer.' };
  } catch (e) {
    return { ok: false, error: e.message };
  }
}

/** Lists model ids the service offers (GET /models). */
async function models(req) {
  try {
    const base = cleanBase(req.base);
    checkUrl(base);
    const headers = req.provider === 'anthropic' ? { 'x-api-key': req.key || '', 'anthropic-version': '2023-06-01' } : req.key ? { Authorization: 'Bearer ' + req.key } : {};
    const ctl = new AbortController();
    const t = setTimeout(() => ctl.abort(), 20000);
    const r = await fetch(base + '/models', { headers, signal: ctl.signal }).finally(() => clearTimeout(t));
    if (!r.ok) return { ok: false, error: 'The AI service answered ' + r.status + ' when asked for its models.' };
    const j = await r.json();
    const list = (j.data || j.models || []).map((m) => m.id || m.name).filter(Boolean);
    return { ok: true, models: [...new Set(list)].sort() };
  } catch (e) {
    return { ok: false, error: 'Could not list models (' + e.message + ').' };
  }
}

module.exports = { chat, models };
