/**
 * Streaming: a local web page for OBS (a browser source) that shows your pug rank, styled for the era's platform, and a
 * Twitch chat connection so viewers can ask for it with a chat command (and create and boost their own players).
 *
 * The overlay only listens on this computer (127.0.0.1). The page polls /data.json every two seconds; the league page
 * pushes the numbers here whenever they change. /rank.txt gives the same line as the chat command, as plain text.
 *
 * Twitch: connects to Twitch's chat over a websocket. With only a channel name it joins anonymously and can read chat;
 * to answer in chat it needs an account name and an OAuth token for that account (your own or a bot's).
 */
const http = require('node:http');
const { EventEmitter } = require('node:events');

const IRC_URL = 'wss://irc-ws.chat.twitch.tv:443';
const DEFAULT_OVERLAY_PORT = 27461;
const SAY_GAP = 1600; // Twitch allows 20 messages per 30 seconds for a normal account: stay well under it

const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

/** Parses one Twitch IRC line (with IRCv3 tags) into {tags, prefix, command, params, text}. */
function parseIrc(line) {
  let rest = line,
    tags = {},
    prefix = '';
  if (rest[0] === '@') {
    const sp = rest.indexOf(' ');
    rest
      .slice(1, sp)
      .split(';')
      .forEach((kv) => {
        const i = kv.indexOf('=');
        const k = i < 0 ? kv : kv.slice(0, i),
          v = i < 0 ? '' : kv.slice(i + 1);
        tags[k] = v.replace(/\\s/g, ' ').replace(/\\:/g, ';').replace(/\\\\/g, '\\').replace(/\\r/g, '\r').replace(/\\n/g, '\n');
      });
    rest = rest.slice(sp + 1);
  }
  if (rest[0] === ':') {
    const sp = rest.indexOf(' ');
    prefix = rest.slice(1, sp);
    rest = rest.slice(sp + 1);
  }
  let text = null;
  const ti = rest.indexOf(' :');
  if (ti >= 0) {
    text = rest.slice(ti + 2);
    rest = rest.slice(0, ti);
  }
  const parts = rest.split(' ').filter(Boolean);
  return { tags, prefix, command: parts[0] || '', params: parts.slice(1), text };
}

/** The overlay page: a two-row card like the ones pug streamers keep under their camera. Top: level or rank badge, name,
 rating, and four stats from the last 20 matches. Bottom: placement in the region and the country, and the last five results.
 Four looks: ESEA's early-2000s site, its late-2000s redesign, FACEIT's CS:GO-era site, and today's FACEIT. */
function overlayHtml() {
  return `<!doctype html><html><head><meta charset="utf-8"><title>Pug rank overlay</title><style>
html,body{margin:0;background:transparent;overflow:hidden;font-family:"Segoe UI",Roboto,Helvetica,Arial,sans-serif}
#w{display:inline-block;transform-origin:top left;width:640px;box-sizing:border-box;padding:14px 18px 12px}
.top{display:grid;grid-template-columns:auto 1fr auto;align-items:center;gap:16px}
.badge{position:relative;width:78px;height:78px;display:grid;place-items:center}.badge svg{position:absolute;inset:0}.badge b{position:relative;font-size:26px;font-weight:800}
.who{min-width:0;overflow:hidden}.nick{font-size:20px;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:210px}
.val{font-size:34px;font-weight:800;line-height:1.05;font-variant-numeric:tabular-nums;display:flex;align-items:center;gap:6px;white-space:nowrap}.val .tr{width:22px;height:14px}.val small{font-size:16px;font-weight:700}
.today{font-size:12px;opacity:.8;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:100%}
.stats{display:grid;grid-template-columns:repeat(4,minmax(64px,auto));gap:0 18px;text-align:center}.stats b{display:block;font-size:30px;font-weight:800;line-height:1.05;font-variant-numeric:tabular-nums}.stats span{font-size:13px;font-weight:700;letter-spacing:.04em;opacity:.85}
.bot{display:flex;align-items:center;gap:18px;margin-top:10px;padding-top:10px;border-top:2px solid var(--ln)}.rk{display:flex;align-items:center;gap:8px;font-size:20px;font-weight:800;font-variant-numeric:tabular-nums}.rk img,.rk .tag{width:30px;height:20px;border-radius:3px;object-fit:cover}.rk .tag{display:grid;place-items:center;font-size:11px;font-weight:800;background:var(--ln)}
.last{margin-left:auto;display:flex;gap:10px;font-size:22px;font-weight:800}.last .W{color:var(--w)}.last .L{color:var(--l)}
.off{color:#aaa;font:14px sans-serif;padding:8px}
.sp{display:flex;align-items:center;gap:10px;margin-top:8px;padding-top:8px;border-top:2px solid var(--ln);font-size:12px;font-weight:700;letter-spacing:.06em;opacity:.95}.sp .s{display:flex;align-items:center;gap:6px;font-size:15px;letter-spacing:0}.sp i{display:grid;place-items:center;width:26px;height:26px;border-radius:6px;font-style:normal;font-size:11px;font-weight:900;color:#fff}
/* today's FACEIT */
.pk-f #w{background:#1b1b1d;color:#fff;border-radius:18px;border:3px solid #c3201c;--ln:#3a3a3e;--w:#3ad16b;--l:#ff3b3b}.pk-f .val small{color:#ff5500}
/* FACEIT, CS:GO era */
.pk-f15 #w{background:linear-gradient(#2c2c2c,#191919);color:#eee;border-radius:4px;border-top:4px solid #ff5500;--ln:#333;--w:#5cb85c;--l:#d9534f}.pk-f15 .badge b{color:#ff5500}
/* ESEA, late 2000s */
.pk-e08 #w{background:linear-gradient(#10200f,#081308);color:#e8f3e8;border:2px solid #2f6b2f;border-radius:6px;--ln:#244d24;--w:#7fdc5a;--l:#e05050}.pk-e08 .badge{border-radius:8px;background:#1f8f1f}.pk-e08 .badge b{color:#fff;font-size:30px}.pk-e08 .val{color:#7fdc5a}
/* ESEA, early 2000s */
.pk-e03 #w{background:#000;color:#cfd;border:2px solid #4a7a4a;font-family:Verdana,Tahoma,sans-serif;--ln:#2a4a2a;--w:#6f6;--l:#f66}.pk-e03 .badge{background:#223a22;border:1px solid #8b8}.pk-e03 .badge b{color:#ff3;font-size:30px}.pk-e03 .val{color:#ff3}.pk-e03 .stats span,.pk-e03 .today{letter-spacing:0}
</style></head><body><div id="w"><div class="off">Waiting for LIGA Thru Ages…</div></div><script>
const q=new URLSearchParams(location.search),sc=+q.get('scale')||1;document.getElementById('w').style.transform='scale('+sc+')';
const e=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
const LC=['#eee','#1ce400','#1ce400','#ffc800','#ffc800','#ffc800','#ffc800','#ff6309','#ff6309','#fe1f00'];
const n=x=>x==null?'–':Number(x).toLocaleString('en-US');
function badge(d){if(d.placement)return'<div class="badge"><b>?</b></div>';
 if(d.era!=='faceit')return'<div class="badge"><b>'+e(d.rank)+'</b></div>';
 const lv=d.level||1,c=LC[lv-1],a=Math.PI*0.75,span=Math.PI*1.5,end=a+span*lv/10,P=(t)=>[39+33*Math.cos(t),39+33*Math.sin(t)];
 const [x0,y0]=P(a),[x1,y1]=P(a+span),[xe,ye]=P(end),big=x=>x-a>Math.PI?1:0;
 return'<div class="badge"><svg viewBox="0 0 78 78"><path d="M'+x0+' '+y0+' A33 33 0 1 1 '+x1+' '+y1+'" fill="none" stroke="rgba(255,255,255,.15)" stroke-width="7" stroke-linecap="round"/><path d="M'+x0+' '+y0+' A33 33 0 '+big(end)+' 1 '+xe+' '+ye+'" fill="none" stroke="'+c+'" stroke-width="7" stroke-linecap="round"/></svg><b style="color:'+c+'">'+e(lv)+'</b></div>';}
const flag=(cc,tag)=>cc?'<img src="/flags/'+e(cc)+'.svg" data-t="'+e(String(tag||cc).toUpperCase().slice(0,3))+'">':'<span class="tag">'+e(tag||'?')+'</span>';
function draw(d){const w=document.getElementById('w');if(!d||!d.nick){w.innerHTML='<div class="off">No pug player yet</div>';return;}
 document.body.className=d.skin;const S=d.stats||{},F=d.era==='faceit';
 const st=F?[['ADR',S.adr],['AVG',S.avg],['K/D',S.kd],['K/R',S.kr]]:[['ADR',S.adr],['RWS',S.rws],['K/D',S.kd],['HS%',S.hs]];
 const tr='<svg class="tr" viewBox="0 0 22 14"><path d="M1 10 L6 5 L11 9 L16 3 L21 6" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>';
 w.innerHTML='<div class="top">'+badge(d)+'<div class="who"><div class="nick">'+e(d.nick)+'</div><div class="val">'+(d.placement?'<small>Placement '+e(d.placement)+'</small>':tr+n(d.value)+(F?'':' <small>'+e(d.unit)+'</small>'))+'</div>'
  +'<div class="today">'+e(d.w)+'W '+e(d.l)+'L'+(d.season?' · '+e(d.season):'')+'</div>'+(d.today&&(d.today.w+d.today.l)?'<div class="today">Today '+e(d.today.w)+'–'+e(d.today.l)+' ('+(d.today.d>=0?'+':'')+e(d.today.d)+')</div>':'')+'</div>'
  +'<div class="stats">'+st.map(([k,v])=>'<div><b>'+(v==null?'–':e(v))+'</b><span>'+k+'</span></div>').join('')+'</div></div>'
  +'<div class="bot"><div class="rk" title="World">'+'<span class="tag">WW</span>'+(d.world?'#'+n(d.world):'–')+'</div>'
  +'<div class="rk" title="'+e(d.region||'')+'">'+flag(d.regionFlag,d.regionTag)+(d.regionRank?'#'+n(d.regionRank):'–')+'</div>'
  +'<div class="rk" title="'+e(d.countryName||'')+'">'+flag(d.country)+(d.countryRank?'#'+n(d.countryRank):'–')+'</div>'
  +(d.last&&d.last.length?'<div class="last">'+d.last.map(x=>'<span class="'+x+'">'+x+'</span>').join('')+'</div>':'')+'</div>'
  +(d.spons&&d.spons.length?'<div class="sp">SPONSORED BY'+d.spons.map(x=>'<span class="s"><i style="background:'+(/^#[0-9a-f]{3,6}$/i.test(x.color||'')?x.color:'#888')+'">'+e(x.mark)+'</i>'+e(x.name)+'</span>').join('')+'</div>':'');
 w.querySelectorAll('img[data-t]').forEach(i=>{i.onerror=()=>{const t=document.createElement('span');t.className='tag';t.textContent=i.dataset.t;i.replaceWith(t);};});}
async function tick(){try{const r=await fetch('/data.json',{cache:'no-store'});draw(await r.json());}catch(e){}setTimeout(tick,2000);}tick();
</script></body></html>`;
}

class StreamHub extends EventEmitter {
  constructor(opts = {}) {
    super();
    this.WS = opts.WebSocket || globalThis.WebSocket;
    this.flagDir = opts.flagDir || null;
    this.data = null;
    this.bcast = null;
    this.text = '';
    this.server = null;
    this.port = null;
    this.tw = null; // {channel, user, token}
    this.ws = null;
    this.queue = [];
    this.lastSay = 0;
    this.retry = 0;
    this.state = 'off';
  }
  /** A voiced caster line (voice.js), served to the overlay at /voice/<id>.mp3. Only the last few are kept. */
  addClip(id, buf) {
    if (!this.clips) this.clips = new Map();
    this.clips.set(String(id), buf);
    while (this.clips.size > 40) this.clips.delete(this.clips.keys().next().value);
  }
  /** Broadcast overlay data (see broadcast.js). */
  setBcast(d) {
    this.bcast = d || null;
  }
  setData(d, text) {
    this.data = d || null;
    if (text != null) this.text = String(text);
  }
  /** Starts (or moves) the overlay server. Resolves to {ok, url} or {ok:false, error}. */
  startServer(port) {
    port = +port || DEFAULT_OVERLAY_PORT;
    if (this.server && this.port === port) return Promise.resolve({ ok: true, url: this.url() });
    this.stopServer();
    return new Promise((res) => {
      const srv = http.createServer((req, rsp) => {
        const u = new URL(req.url, 'http://127.0.0.1');
        const send = (code, type, body) => {
          rsp.writeHead(code, { 'Content-Type': type, 'Cache-Control': 'no-store', 'Access-Control-Allow-Origin': '*' });
          rsp.end(body);
        };
        if (u.pathname === '/' || u.pathname === '/overlay') return send(200, 'text/html; charset=utf-8', overlayHtml());
        if (u.pathname === '/data.json') return send(200, 'application/json', JSON.stringify(this.data || {}));
        // the overlay is read fresh from disk, so an updated app serves the updated overlay without a restart
        const bc = () => {
          try {
            delete require.cache[require.resolve('./broadcast')];
          } catch (e) {}
          return require('./broadcast');
        };
        if (u.pathname === '/broadcast') return send(200, 'text/html; charset=utf-8', bc().broadcastHtml());
        if (u.pathname === '/broadcast.json') {
          let b = '0';
          try {
            b = bc().build();
          } catch (e) {}
          rsp.writeHead(200, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', 'Access-Control-Allow-Origin': '*', 'X-Overlay-Build': b, 'Access-Control-Expose-Headers': 'X-Overlay-Build' });
          return rsp.end(JSON.stringify(this.bcast || {}));
        }
        if (u.pathname === '/rank.txt') return send(200, 'text/plain; charset=utf-8', this.text || '');
        const vm = /^\/voice\/([\w-]{1,40})\.mp3$/.exec(u.pathname);
        if (vm) {
          const buf = this.clips && this.clips.get(vm[1]);
          return buf ? send(200, 'audio/mpeg', buf) : send(404, 'text/plain', 'Not found');
        }
        const fm = /^\/flags\/([a-z]{2,3})\.svg$/.exec(u.pathname);
        if (fm && this.flagDir)
          return require('node:fs').readFile(require('node:path').join(this.flagDir, fm[1] + '.svg'), (err, buf) => (err ? send(404, 'text/plain', 'Not found') : send(200, 'image/svg+xml', buf)));
        send(404, 'text/plain', 'Not found');
      });
      srv.once('error', (e) => res({ ok: false, error: e.code === 'EADDRINUSE' ? `Port ${port} is already in use. Pick another.` : e.message }));
      srv.listen(port, '127.0.0.1', () => {
        this.server = srv;
        this.port = port;
        res({ ok: true, url: this.url() });
      });
    });
  }
  url() {
    return this.port ? `http://127.0.0.1:${this.port}/overlay` : null;
  }
  stopServer() {
    if (this.server) {
      try {
        this.server.close();
      } catch (e) {}
    }
    this.server = null;
    this.port = null;
  }
  setState(s, why) {
    this.state = s;
    this.emit('status', { state: s, why: why || '', channel: this.tw && this.tw.channel, canSay: !!(this.tw && this.tw.token) });
  }
  /** Connects to a channel's chat. token is optional ("oauth:" prefix or not); without it the app reads chat but can't answer. */
  connect(cfg) {
    this.disconnect(true);
    const channel = String((cfg && cfg.channel) || '')
      .trim()
      .toLowerCase()
      .replace(/^#/, '')
      .replace(/^https?:\/\/(www\.)?twitch\.tv\//, '')
      .replace(/[^a-z0-9_]/g, '');
    if (!channel) return this.setState('off', 'No channel set');
    const token = String((cfg && cfg.token) || '')
      .trim()
      .replace(/^oauth:/i, '');
    const user = String((cfg && cfg.user) || '')
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9_]/g, '');
    this.tw = { channel, user: token && user ? user : null, token: token && user ? token : null };
    this.open();
  }
  open() {
    if (!this.tw || !this.WS) return this.setState('error', 'No websocket support');
    this.setState('connecting');
    let ws;
    try {
      ws = new this.WS(IRC_URL);
    } catch (e) {
      return this.setState('error', e.message);
    }
    this.ws = ws;
    const T = this.tw;
    ws.onopen = () => {
      ws.send('CAP REQ :twitch.tv/tags twitch.tv/commands');
      if (T.token) ws.send('PASS oauth:' + T.token);
      ws.send('NICK ' + (T.user || 'justinfan' + (10000 + Math.floor(Math.random() * 80000))));
      ws.send('JOIN #' + T.channel);
    };
    ws.onmessage = (ev) => String(ev.data).split('\r\n').filter(Boolean).forEach((l) => this.onLine(l));
    ws.onerror = () => {};
    ws.onclose = () => {
      if (this.ws !== ws) return;
      this.ws = null;
      if (!this.tw) return;
      // reconnect with a growing wait (2 s up to a minute)
      const wait = Math.min(60000, 2000 * 2 ** this.retry++);
      this.setState('reconnecting', `Lost the connection; trying again in ${Math.round(wait / 1000)} s`);
      this.rt = setTimeout(() => this.tw && this.open(), wait);
    };
  }
  onLine(l) {
    const m = parseIrc(l);
    if (m.command === 'PING') return this.ws && this.ws.send('PONG :' + (m.text || 'tmi.twitch.tv'));
    if (m.command === 'NOTICE' && /authentication failed|improperly formatted auth|invalid nick/i.test(m.text || '')) {
      const ch = this.tw;
      this.tw = null;
      try {
        this.ws && this.ws.close();
      } catch (e) {}
      this.ws = null;
      this.setState('error', 'Twitch refused the login: check the account name and token.');
      return void ch;
    }
    if (m.command === 'ROOMSTATE' || (m.command === '366' && this.state !== 'joined')) {
      this.retry = 0;
      this.setState('joined');
      return;
    }
    if (m.command === 'PRIVMSG' && m.text != null) {
      const login = (m.prefix.split('!')[0] || '').toLowerCase(),
        badges = m.tags.badges || '';
      this.emit('chat', {
        login,
        name: m.tags['display-name'] || login,
        id: m.tags['user-id'] || login,
        text: m.text.replace(/^\u0001ACTION |\u0001$/g, ''),
        mod: m.tags.mod === '1' || /broadcaster\//.test(badges),
        broadcaster: /broadcaster\//.test(badges) || (this.tw && login === this.tw.channel),
        sub: m.tags.subscriber === '1',
      });
    }
  }
  /** Sends a chat message (only with a token). Messages queue up and go out one at a time. */
  say(text) {
    if (!this.tw || !this.tw.token) return false;
    const t = String(text || '')
      .replace(/[\r\n]+/g, ' ')
      .slice(0, 480);
    if (!t) return false;
    this.queue.push(t);
    if (this.queue.length > 20) this.queue.splice(0, this.queue.length - 20);
    this.pump();
    return true;
  }
  pump() {
    if (this.pumping) return;
    const next = () => {
      if (!this.queue.length || !this.ws || this.ws.readyState !== 1) {
        this.pumping = false;
        return;
      }
      const wait = Math.max(0, this.lastSay + SAY_GAP - Date.now());
      this.pumping = true;
      setTimeout(() => {
        const t = this.queue.shift();
        if (t && this.ws && this.tw) {
          this.ws.send(`PRIVMSG #${this.tw.channel} :${t}`);
          this.lastSay = Date.now();
        }
        next();
      }, wait);
    };
    next();
  }
  disconnect(quiet) {
    clearTimeout(this.rt);
    this.tw = null;
    this.queue = [];
    const ws = this.ws;
    this.ws = null;
    if (ws)
      try {
        ws.close();
      } catch (e) {}
    if (!quiet) this.setState('off');
  }
  stop() {
    this.disconnect(true);
    this.stopServer();
  }
}

module.exports = { StreamHub, parseIrc, overlayHtml, DEFAULT_OVERLAY_PORT, esc };
