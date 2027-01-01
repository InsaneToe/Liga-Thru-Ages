/**
 * The broadcast overlay: a 1920×1080 browser source for OBS that frames the game like a tournament broadcast on HLTV.
 * The game goes in a transparent box (put your game capture under this source in OBS); around it sit the scorebug, both
 * teams' live scoreboards, the round history and a ticker, and milestone cards pop up after rounds ("his 1,000th kill",
 * "unbeaten when up at the half at this event").
 *
 * Layouts: '169' puts a 16:9 game box (1440×810) on the left with the scoreboards on the right; '43' a 4:3 box (1080×810)
 * for the 1.6 / Source era, which leaves room for more columns. The bottom-right corner, under the scoreboards, holds your
 * pug rank card (the same card as /overlay) or is left empty for a browser source of your own. ?guide=1 draws the box outline and a label, for lining up.
 * The page polls /broadcast.json (kept by StreamHub.setBcast) a few times a second. It is plain text all the way: every
 * value from the app is escaped before it goes into the page.
 *
 * Your own layout (the app's Broadcast overlay → Layout): any part can be hidden or moved (d.ovl = {hide: {part: true},
 * at: {part: [x, y]}} on the 1920×1080 stage), and the scoreboards can show the stat columns you pick (d.ovl.cols). Parts:
 * evb event box, bug scorebug, box game-capture frame, side scoreboards, xtra spotlight panel, hist round history, tick ticker,
 * pop milestone pop-ups, cast caster lines, pug pug-rank corner. Only numbers and known names are read from it.
 */
const OVL_PARTS = ['evb', 'bug', 'box', 'side', 'xtra', 'hist', 'tick', 'pop', 'cast', 'pug'];
const OVL_COLS = ['k', 'd', 'a', 'pm', 'adr', 'hs', 'kast', 'r'];
const LAYOUTS = {
  169: { box: [24, 104, 1440, 810], side: [1488, 104, 408, 810], pug: [1488, 922, 408, 100] },
  43: { box: [24, 104, 1080, 810], side: [1128, 104, 768, 810], pug: [1128, 922, 768, 100] },
};

/** This overlay's version. The app carries the same id (APP_BUILD in app/index.html), so it can tell when OBS is being
 *  served an overlay from another copy of the app. */
const OVERLAY_BUILD = '2026.12.31-10';
function build() {
  return OVERLAY_BUILD;
}

function broadcastHtml() {
  return `<!doctype html><html><head><meta charset="utf-8"><title>Broadcast overlay</title><style>
*{box-sizing:border-box;margin:0;padding:0}
html,body{background:transparent;overflow:hidden;width:100%;height:100%}
body{font:600 20px/1.2 "Segoe UI",Roboto,"Helvetica Neue",Arial,sans-serif;color:#eef2f7;-webkit-font-smoothing:antialiased}
#stage{position:absolute;left:0;top:0;width:1920px;height:1080px;transform-origin:0 0}
.panel{background:rgba(22,27,34,.94);border:1px solid rgba(255,255,255,.07);border-radius:6px;box-shadow:0 6px 24px rgba(0,0,0,.35)}
.ct{--sd:#5d8fd6}.t{--sd:#e0a03a}
/* scorebug */
#bug{position:absolute;left:50%;top:14px;transform:translateX(-50%);display:flex;align-items:stretch;height:76px;gap:0}
#bug .tm{display:flex;align-items:center;gap:14px;padding:0 18px;min-width:350px;background:rgba(22,27,34,.96);border-bottom:4px solid var(--sd)}
#bug .tm.a{justify-content:flex-end;border-radius:6px 0 0 6px}
#bug .tm.b{border-radius:0 6px 6px 0}
#bug .tag{font-weight:800;font-size:15px;line-height:1;letter-spacing:.06em;padding:6px 8px;border-radius:4px;background:var(--sd);color:#0d1117}
#bug .nm{font-weight:700;font-size:26px;line-height:1;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:220px}
#bug .sc{font-weight:800;font-size:48px;line-height:1;min-width:62px;text-align:center;font-variant-numeric:tabular-nums}
#bug .mid{display:flex;flex-direction:column;align-items:center;justify-content:center;min-width:220px;padding:0 14px;background:#0f1319}
#bug .ev{font-weight:700;font-size:12px;line-height:1;letter-spacing:.12em;text-transform:uppercase;color:#8b97a8;max-width:260px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#bug .mp{font-weight:800;font-size:20px;line-height:1.1;margin-top:6px}
#bug .rd{font-weight:600;font-size:13px;line-height:1;color:#9aa6b6;margin-top:6px}
/* idle: no match on */
body.idle>*{display:none!important}
/* between matches: the world */
#world{display:none;position:absolute;left:0;top:0;width:1920px;height:1080px;background:linear-gradient(160deg,#090c12,#0e141e);color:#eef2f7;padding:56px 64px 0;box-sizing:border-box}
body.wm #stage>*{display:none!important}body.wm #stage>#world{display:block!important}
/* the casters (and the desk) stay on over the results and world screens: the commentary box sits in the space under the panels */
body.wm #stage>#cast{display:flex!important;left:64px;top:900px;max-width:1792px;z-index:5;padding:12px 20px 12px 14px}body.wm #cast .tx{font-size:22px}body.wm #cast .wh{font-size:15px}
#world .ver{position:absolute;right:14px;top:10px;font-size:11px;color:rgba(255,255,255,.18);font-weight:600}
/* every flag on the world and recap screens is a small chip, wherever it sits */
#world img{width:24px;height:16px;object-fit:cover;border-radius:2px;vertical-align:-2px;margin-right:7px;display:inline-block}
#world .rc-mvp .nk img{width:36px;height:24px;vertical-align:-1px;margin-right:10px}
#world table.rc td:first-child{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:260px}
#world .rc-sb{display:flex;align-items:center;justify-content:center;gap:34px;margin:6px 0 14px}
#world .rc-sb .tn{font-size:40px;font-weight:900;min-width:420px}#world .rc-sb .tn.r{text-align:right}
#world .rc-sb .sc{font-size:64px;font-weight:900;letter-spacing:.04em}#world .rc-sb .sc b{color:#49c787}
#world .rc-maps{display:flex;justify-content:center;gap:12px;margin-bottom:18px}
#world .rc-maps span{background:rgba(255,255,255,.06);border-radius:6px;padding:6px 14px;font-size:17px;font-weight:700}
#world .rc-grid{display:grid;grid-template-columns:1fr 1fr;gap:22px}
#world table.rc{width:100%;border-collapse:collapse;font-size:19px}
#world table.rc th{font-size:12px;letter-spacing:.12em;color:#9aa6b6;text-align:right;padding:4px 8px;font-weight:800}
#world table.rc th:first-child{text-align:left}
#world table.rc td{padding:7px 8px;text-align:right;border-top:1px solid rgba(255,255,255,.06);font-weight:600}
#world table.rc td:first-child{text-align:left;font-weight:800}
#world table.rc td.rt{font-weight:900}#world table.rc tr.mvp td{background:rgba(245,197,66,.10)}
#world .rc-low{display:grid;grid-template-columns:.8fr 1.2fr 1fr;gap:22px;margin-top:22px}
#world .rc-mvp .nk{font-size:36px;font-weight:900}#world .rc-mvp .ln{font-size:18px;color:#cfd8e3;margin-top:6px}
#world .rc-li{font-size:17px;padding:6px 0;border-top:1px solid rgba(255,255,255,.06);line-height:1.35}
#world .hd{display:flex;align-items:baseline;gap:18px;margin-bottom:26px}
#world .hd h1{margin:0;font-size:44px;font-weight:900;letter-spacing:.04em}
#world .hd .dt{font-size:20px;font-weight:700;color:#9aa6b6;letter-spacing:.08em;text-transform:uppercase}
#world .grid{display:grid;grid-template-columns:1.25fr 1fr 0.8fr;gap:22px;height:840px}
#world .col{display:flex;flex-direction:column;gap:22px;min-height:0}
#world .pn{background:rgba(255,255,255,.045);border-radius:8px;padding:16px 20px;overflow:hidden;min-height:0}
#world .pn h2{margin:0 0 10px;font-size:15px;font-weight:800;letter-spacing:.14em;text-transform:uppercase;color:#8fb8ff;display:flex;align-items:center;gap:8px}
#world .pn h2 i{display:inline-block;width:9px;height:9px;border-radius:50%;background:#ef4444;animation:blink 1.6s infinite}
#world .row{display:flex;align-items:center;gap:10px;padding:7px 0;border-top:1px solid rgba(255,255,255,.06);font-size:19px;font-weight:600;white-space:nowrap}
#world .row:first-of-type{border-top:0}
#world .row .ev{font-size:13px;color:#9aa6b6;font-weight:700;letter-spacing:.04em;overflow:hidden;text-overflow:ellipsis;max-width:260px}
#world .row .t{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis}
#world .row .sc{font-weight:900;font-size:21px;min-width:64px;text-align:center}
#world .row .sc b{color:#49c787}
#world .row .mt{font-size:14px;color:#9aa6b6;font-weight:700}
#world .row img{width:22px;height:15px;border-radius:2px;vertical-align:-2px;margin-right:6px}
#world .tg{display:inline-block;font-size:12px;font-weight:900;padding:2px 6px;border-radius:3px;background:#2b3444;color:#cfd8e3;letter-spacing:.05em}
#world .tg.Major{background:#f5c542;color:#111}#world .tg.S{background:#ef6a5b;color:#111}#world .tg.A{background:#5d8fd6;color:#111}
#world .rk{font-weight:900;color:#9aa6b6;width:30px}
#world .empty{color:#6c7787;font-size:17px;padding:8px 0}
#world .nw{position:absolute;left:0;right:0;bottom:0;height:58px;background:rgba(0,0,0,.45);display:flex;align-items:center;gap:16px;padding:0 64px;font-size:20px;font-weight:600}
#world .nw .lb{font-weight:900;font-size:13px;letter-spacing:.12em;padding:6px 9px;border-radius:3px;color:#0d1117}
/* event box, top left */
#evb{position:absolute;left:24px;top:10px;height:84px;display:none;gap:0;background:rgba(15,19,25,.96);border-radius:6px;overflow:hidden;border-left:4px solid #f5c542}
#evb .ei{display:flex;flex-direction:column;justify-content:center;gap:3px;padding:6px 12px;width:226px;min-width:0}
#evb .en{font-weight:800;font-size:14px;line-height:1.15;color:#eef2f7;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#evb .es{font-weight:600;font-size:12px;line-height:1.2;color:#9aa6b6;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#evb .es b{color:#49c787;font-weight:800}
#evb .ee{font-weight:800;font-size:12px;line-height:1.2;color:#f5c542;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#evb .vw{font-weight:700;font-size:12px;line-height:1.2;color:#eef2f7;white-space:nowrap}
#evb .vw i{display:inline-block;width:7px;height:7px;border-radius:50%;background:#ef4444;margin-right:5px;vertical-align:1px;animation:blink 1.6s infinite}
@keyframes blink{50%{opacity:.35}}
#evb .ms{display:flex;flex-direction:column;justify-content:center;gap:1px;padding:5px 10px 5px 10px;background:#0b0e13;min-width:196px}
#evb .mr{display:flex;align-items:center;gap:7px;font-size:13px;line-height:1.25;color:#aab5c4;white-space:nowrap}
#evb .mr .mn{font-weight:700;width:74px;overflow:hidden;text-overflow:ellipsis}
#evb .mr .pk{font-weight:800;font-size:10px;letter-spacing:.06em;padding:1px 4px;border-radius:3px;min-width:30px;text-align:center;color:#0d1117;background:#5b6576}
#evb .mr .pk.a{background:var(--ca,#5d8fd6)}#evb .mr .pk.b{background:var(--cb,#e0a03a)}#evb .mr .pk.d{background:#3a4352;color:#c9d2de}
#evb .mr .ms2{margin-left:auto;font-weight:800;font-variant-numeric:tabular-nums;color:#eef2f7}
#evb .mr .ms2 .w{color:#49c787}
#evb .mr.live{color:#eef2f7}#evb .mr.live .mn{color:#fff}
#evb .mr.live .ms2:before{content:'LIVE';font-size:9px;letter-spacing:.1em;color:#ef4444;margin-right:6px;vertical-align:1px}
#evb .mr.next{opacity:.55}
#bug .pips{display:flex;gap:4px;margin-top:6px}
#bug .pips i{width:18px;height:5px;border-radius:2px;background:#2b3340}
#bug .pips i.a{background:var(--ca,#5d8fd6)}#bug .pips i.b{background:var(--cb,#e0a03a)}
/* game box */
#box{position:absolute;border:2px solid rgba(255,255,255,.14);border-radius:4px}
#box.guide{border:3px dashed #49c787;background:rgba(73,199,135,.06)}
#box .lbl{display:none;position:absolute;inset:0;align-items:center;justify-content:center;font-weight:800;font-size:40px;line-height:1;color:#49c787;letter-spacing:.1em}
#box.guide .lbl{display:flex}
/* scoreboards */
#side{position:absolute;display:flex;flex-direction:column;gap:12px}
.sb{overflow:hidden}
.sb .hd{display:flex;align-items:center;gap:10px;padding:10px 14px;border-left:5px solid var(--sd);background:rgba(255,255,255,.03)}
.sb .hd b{font-weight:800;font-size:20px;line-height:1;flex:1;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.sb .hd span{font-weight:700;font-size:13px;line-height:1;color:#8b97a8;letter-spacing:.08em}
.sb table{width:100%;border-collapse:collapse}
.sb th{font-weight:700;font-size:12px;line-height:1;color:#7d899a;letter-spacing:.08em;text-align:right;padding:8px 10px 6px}
.sb th:first-child{text-align:left}
.sb td{padding:7px 10px;border-top:1px solid rgba(255,255,255,.05);text-align:right;font-variant-numeric:tabular-nums;font-size:19px}
.sb td.pn{text-align:left;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:190px}
.sb td.pn .lv{display:inline-flex;align-items:center;justify-content:center;min-width:22px;height:22px;padding:0 4px;margin-right:8px;border-radius:11px;border:2px solid var(--lc);color:var(--lc);background:#0d1117;font-weight:800;font-size:12px;line-height:1;vertical-align:1px;box-sizing:border-box}
.sb td.pn img{width:22px;height:15px;vertical-align:-1px;margin-right:8px;border-radius:2px}
.sb tr.dead td{opacity:.42}
.r.hi{color:#49c787}.r.lo{color:#ef6a5b}
.sb .bar{display:block;height:3px;margin-top:4px;border-radius:2px;background:linear-gradient(90deg,var(--sd) var(--w),rgba(255,255,255,.06) var(--w))}
/* round history */
#hist{position:absolute;left:24px;top:930px;height:84px;display:flex;align-items:center;gap:14px;padding:10px 16px}
#hist .tn{display:flex;flex-direction:column;gap:10px;font-weight:800;font-size:14px;line-height:22px;letter-spacing:.06em;color:#9aa6b6}
#hist .rows{display:flex;gap:4px}
#hist .col{display:flex;flex-direction:column;gap:10px}
#hist .c{width:22px;height:22px;border-radius:4px;background:#232a34;display:flex;align-items:center;justify-content:center;font-size:13px}
#hist .c.ct{background:#5d8fd6;color:#0d1117}#hist .c.t{background:#e0a03a;color:#0d1117}
#hist .half{width:2px;background:rgba(255,255,255,.25);align-self:stretch;margin:0 4px}
/* a caster talking between rounds */
#cast{position:absolute;left:24px;top:868px;max-width:1440px;display:flex;align-items:center;gap:12px;padding:9px 16px 9px 12px;background:rgba(13,17,23,.94);border-left:4px solid #5d8fd6;border-radius:4px;opacity:0;transform:translateY(12px);transition:opacity .4s,transform .4s}
#cast.on{opacity:1;transform:none}
#cast .ic{font-size:20px;line-height:1}
#cast .wh{font-weight:800;font-size:13px;letter-spacing:.08em;color:#8fb8ff;text-transform:uppercase;white-space:nowrap}
#cast .tx{font-weight:600;font-size:18px;line-height:1.3;color:#eef2f7}
#cast.desk{border-left-color:#e0a63a}#cast.desk .wh{color:#ffd27f}
/* ticker */
#tick{position:absolute;left:24px;right:24px;top:1030px;height:38px;display:flex;align-items:center;gap:14px;padding:0 14px;overflow:hidden}
#tick .lb{transition:opacity .4s,background .4s;font-weight:800;font-size:13px;line-height:1;letter-spacing:.12em;color:#0d1117;background:#49c787;padding:6px 8px;border-radius:3px;flex:none}
#tick .tx{font-weight:600;font-size:17px;line-height:1;color:#d5dce6;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;transition:opacity .4s}
/* milestone card */
#pop{position:absolute;width:640px;transform:translateX(-120%);transition:transform .55s cubic-bezier(.2,.8,.2,1);display:flex;overflow:hidden}
#pop.on{transform:translateX(0)}
#pop .ic{flex:none;width:96px;display:flex;align-items:center;justify-content:center;font-size:44px;background:var(--pc,#49c787)}
#pop .bd{padding:14px 18px;flex:1;min-width:0}
#pop .kd{font-weight:800;font-size:12px;line-height:1;letter-spacing:.14em;text-transform:uppercase;color:var(--pc,#49c787)}
#pop .hd{font-weight:800;font-size:25px;line-height:1.18;margin-top:7px}
#pop .sub{font-weight:600;font-size:16px;line-height:1.3;color:#aab5c4;margin-top:6px}
/* tracker and spotlight, under the scoreboards */
#xtra{flex:1;min-height:0;overflow:hidden;display:flex;flex-direction:column;padding:12px 14px;gap:9px}
#xtra .xh{display:flex;align-items:center;gap:8px;font-weight:800;font-size:12px;line-height:1;letter-spacing:.14em;color:#f5c542;text-transform:uppercase}
#xtra .xh i{font-style:normal;color:#8b97a8;letter-spacing:.06em;text-transform:none;font-weight:600;font-size:12px}
#xtra .tk{display:flex;flex-direction:column;gap:4px}
#xtra .tk .tl{display:flex;align-items:center;gap:8px;font-size:15px;line-height:1.15;white-space:nowrap;overflow:hidden}
#xtra .tk .tl b{font-weight:800}#xtra .tk .tl span{color:#aab5c4;font-weight:600;overflow:hidden;text-overflow:ellipsis}
#xtra .tk .tl em{margin-left:auto;font-style:normal;font-weight:800;color:#eef2f7;font-variant-numeric:tabular-nums;flex:none}
#xtra .tk .tl img{width:20px;height:14px;border-radius:2px}
#xtra .tk .pb{height:7px;border-radius:4px;background:rgba(255,255,255,.08);overflow:hidden}
#xtra .tk .pb i{display:block;height:100%;border-radius:4px;background:linear-gradient(90deg,#49c787,#8de0b5);transition:width .6s}
#xtra .tk.rec .pb i{background:linear-gradient(90deg,#f5c542,#ffe28a)}
#xtra .tk.hot .tl em{color:#f5c542}#xtra .tk.done .tl em{color:#f5c542}
#xtra .tk.hot .pb i{animation:pulse 1s infinite alternate}
@keyframes pulse{from{filter:brightness(1)}to{filter:brightness(1.6)}}
#xtra .sp .st{font-weight:800;font-size:17px;line-height:1.15}
#xtra .sp .ss{font-weight:600;font-size:13px;line-height:1.3;color:#9aa6b6;margin-top:3px}
#xtra .sp .rws{margin-top:6px}
#xtra .sp .rw{display:flex;align-items:baseline;gap:10px;font-size:14px;line-height:1.25;padding:4px 0;border-top:1px solid rgba(255,255,255,.05);white-space:nowrap}
#xtra .sp .rw b{flex:none;min-width:44px;color:#f5c542;font-weight:800}
#xtra .sp .rw span{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis}
#xtra .sp .rw em{flex:none;margin-left:auto;font-style:normal;font-weight:800;color:#eef2f7;font-variant-numeric:tabular-nums}
#xtra .st .pg{float:right;font-weight:700;font-size:12px;color:#8b97a8;margin-top:3px}
/* pug rank corner */
#pug{position:absolute;display:none;overflow:hidden}
#pug iframe{display:block;border:0;background:transparent;margin:0 auto}
#pug.space.guide{display:flex!important;align-items:center;justify-content:center;border:3px dashed #49c787;border-radius:6px;background:rgba(73,199,135,.06);font-weight:800;font-size:22px;color:#49c787;letter-spacing:.1em}
#xtra .fade{animation:fadein .5s}
@keyframes fadein{from{opacity:0;transform:translateY(6px)}to{opacity:1;transform:none}}
/* celebrations */
#pop.cel{box-shadow:0 0 0 3px #f5c542,0 0 40px rgba(245,197,66,.55);animation:glow 1.2s infinite alternate}
#pop.cel .hd{font-size:29px}
@keyframes glow{from{box-shadow:0 0 0 3px #f5c542,0 0 24px rgba(245,197,66,.35)}to{box-shadow:0 0 0 3px #ffe28a,0 0 56px rgba(245,197,66,.75)}}
#conf{position:absolute;left:0;top:0;width:1920px;height:1080px;pointer-events:none;overflow:hidden}
#conf i{position:absolute;top:-30px;width:10px;height:16px;border-radius:2px;opacity:.95;animation:fall linear forwards}
@keyframes fall{to{transform:translateY(1140px) rotate(720deg);opacity:.9}}
#banner{position:absolute;left:50%;top:118px;transform:translate(-50%,-30px) scale(.9);opacity:0;transition:all .5s cubic-bezier(.2,.8,.2,1);padding:16px 40px;border-radius:8px;background:linear-gradient(90deg,#8a6a12,#f5c542,#8a6a12);color:#0d1117;text-align:center;box-shadow:0 10px 40px rgba(0,0,0,.5)}
#banner.on{opacity:1;transform:translate(-50%,0) scale(1)}
#banner .k{font-weight:900;font-size:16px;letter-spacing:.3em}#banner .h{font-weight:900;font-size:40px;line-height:1.1;margin-top:4px}
</style></head><body><div id="stage">
<div id="evb"></div><div id="bug"></div><div id="box"><div class="lbl">GAME CAPTURE</div></div><div id="side"></div><div id="pug"></div><div id="hist" class="panel"></div>
<div id="tick" class="panel"><span class="lb">INFO</span><span class="tx" id="tx"></span></div><div id="pop" class="panel"></div><div id="cast"><span class="ic">🎙</span><span class="wh"></span><span class="tx"></span></div><div id="banner"></div><div id="world"></div><div id="conf"></div></div>
<script>
const LAY=${JSON.stringify(LAYOUTS)};const OVLP=${JSON.stringify(OVL_PARTS)},OVLC=${JSON.stringify(OVL_COLS)};
const q=new URLSearchParams(location.search),guide=q.get('guide')==='1';
const E=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const $=s=>document.querySelector(s);
function fit(){const k=Math.min(innerWidth/1920,innerHeight/1080);$('#stage').style.transform='scale('+k+')';}addEventListener('resize',fit);fit();
const fl=c=>c&&/^[a-z]{2,3}$/.test(c)?'<img src="/flags/'+c+'.svg" onerror="this.remove()">':'';
const RC=r=>r==null?'':r>=1.1?'hi':r<0.9?'lo':'';
const ICON={bomb:'💣',defuse:'✂',elim:'✖',time:'⏱',save:'⏱',pre:'·'};
let last='',popId=null,popT=0,popLen=9000,tickI=0,tickT=0,tickF=0,tickN=0,xT=0,xI=0,xMode='',xKey='',xDur=12000;const xFit={};
function team(T,side,cols){const P=T.players||[],max=Math.max(1,...P.map(p=>+p.r||0));
 return'<div class="panel sb '+(side==='CT'?'ct':'t')+'"><div class="hd"><b>'+E(T.name)+'</b><span>'+E(side||'')+'</span></div><table><thead><tr><th>PLAYER</th>'+cols.map(c=>'<th>'+c[0]+'</th>').join('')+'</tr></thead><tbody>'+
 P.map(p=>'<tr class="'+(p.dead?'dead':'')+'"><td class="pn">'+(p.lv?'<span class="lv" style="--lc:'+E(p.lv.c||'#aaa')+'">'+E(p.lv.t)+'</span>':'')+fl(p.c)+E(p.nick)+'</td>'+cols.map(c=>'<td'+(c[1]==='r'?' class="r '+RC(p.r)+'"':'')+'>'+E(c[2](p))+(c[1]==='r'?'<span class="bar" style="--w:'+Math.round(Math.max(0,Math.min(1,(+p.r||0)/Math.max(1.6,max)))*100)+'%"></span>':'')+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>';}
const alSeen=new Set();
function draw(d){
 // between matches: the world screen if the app sends one, otherwise nothing but a clean, empty overlay
 const wm=!!(d&&d.idle&&(d.world||d.recap));document.body.classList.toggle('wm',wm);
 if(wm){document.body.classList.remove('idle');if(d.recap&&d.recap.id!==rcId){rcId=d.recap.id;rcT0=Date.now();}
  // while the casters are still talking, the results stay up (the world screen comes after they hand on)
  const showRecap=d.recap&&(!d.world||!!d.cast||Math.floor((Date.now()-rcT0)/25000)%2===0);if(showRecap){wKey='';recap(d.recap,d.world);}else{rcKey='';world(d.world);}castBox(d);return;}
 const idle=!d||d.idle||!d.A;document.body.classList.toggle('idle',idle);if(idle)return;
 const L=LAY[d.layout]||LAY['169'],[bx,by,bw,bh]=L.box,[sx,sy,sw,sh]=L.side;const box=$('#box');Object.assign(box.style,{left:bx+'px',top:by+'px',width:bw+'px',height:bh+'px'});box.classList.toggle('guide',guide||!!d.preview);
 Object.assign($('#side').style,{left:sx+'px',top:sy+'px',width:sw+'px',height:sh+'px'});
 Object.assign($('#pop').style,{left:(bx+16)+'px',top:(by+bh-150)+'px'});
 $('#hist').style.width=bw+'px';
 pugCorner(d,L);
 const A=d.A||{},B=d.B||{},sa=A.side==='CT'?'ct':'t',sb=B.side==='CT'?'ct':'t',bo=+d.bo||1,need=Math.ceil(bo/2),ser=d.series||[0,0];
 const pips=bo>1?'<div class="pips" style="--ca:'+(sa==='ct'?'#5d8fd6':'#e0a03a')+';--cb:'+(sb==='ct'?'#5d8fd6':'#e0a03a')+'">'+Array.from({length:need},(_,i)=>'<i class="'+(i<ser[0]?'a':'')+'"></i>').join('')+'<span style="width:10px"></span>'+Array.from({length:need},(_,i)=>'<i class="'+(i<ser[1]?'b':'')+'"></i>').join('')+'</div>':'';
 $('#bug').innerHTML='<div class="tm a '+sa+'"><span class="nm">'+E(A.name)+'</span><span class="tag">'+E(A.tag||'')+'</span><span class="sc">'+E(A.score??0)+'</span></div>'+
  '<div class="mid"><span class="ev">'+E(d.event||'')+'</span><span class="mp">'+E(d.mapName||'')+'</span><span class="rd">'+E(d.sub||'')+'</span>'+pips+'</div>'+
  '<div class="tm b '+sb+'"><span class="sc">'+E(B.score??0)+'</span><span class="tag">'+E(B.tag||'')+'</span><span class="nm">'+E(B.name)+'</span></div>';
 evBox(d);
 castBox(d);
 const wide=d.layout==='43',hasAdr=[...((d.A||{}).players||[]),...((d.B||{}).players||[])].some(p=>p.adr!=null),cols=[['K','k',p=>p.k],['D','d',p=>p.d],...(wide?[['A','a',p=>p.a],['+/-','pm',p=>(p.k-p.d>0?'+':'')+(p.k-p.d)]]:[]),...(hasAdr?[['ADR','adr',p=>p.adr==null?'–':Math.round(p.adr)]]:wide?[]:[['A','a',p=>p.a]]),...(wide?[['HS%','hs',p=>p.hs==null?'–':Math.round(p.hs)+'%'],['KAST','kast',p=>p.kast==null?'–':Math.round(p.kast)+'%']]:[]),['RTG','r',p=>p.r==null?'–':(+p.r).toFixed(2)]];
 const ALLC={k:['K','k',p=>p.k],d:['D','d',p=>p.d],a:['A','a',p=>p.a],pm:['+/-','pm',p=>(p.k-p.d>0?'+':'')+(p.k-p.d)],adr:['ADR','adr',p=>p.adr==null?'–':Math.round(p.adr)],hs:['HS%','hs',p=>p.hs==null?'–':Math.round(p.hs)+'%'],kast:['KAST','kast',p=>p.kast==null?'–':Math.round(p.kast)+'%'],r:['RTG','r',p=>p.r==null?'–':(+p.r).toFixed(2)]};
 const pick=d.ovl&&Array.isArray(d.ovl.cols)?d.ovl.cols.filter(k=>OVLC.includes(k)):null,cols2=pick&&pick.length?OVLC.filter(k=>pick.includes(k)).map(k=>ALLC[k]):cols;
 $('#side').innerHTML=team(A,A.side,cols2)+team(B,B.side,cols2)+'<div id="xtra" class="panel" style="display:none"></div>';
 xtra(d);
 ovl(d);
 const H=d.hist||[],half=+d.half||12,cells=w=>H.map((h,i)=>(i===half||(i>half&&(i-half)%(+d.otHalf||3)===0&&i>=half*2)?'<span class="half"></span>':'')+'<span class="c '+(h.w===w?(h.side==='CT'?'ct':'t'):'')+'">'+(h.w===w?(ICON[h.why]||''):'')+'</span>').join('');
 $('#hist').innerHTML='<div class="tn"><span>'+E(A.short||A.tag||'A')+'</span><span>'+E(B.short||B.tag||'B')+'</span></div><div class="col"><div class="rows">'+cells('A')+'</div><div class="rows">'+cells('B')+'</div></div>';
 // match facts (INFO) with CS news from around the world mixed in: n facts, then one headline
 const F=(d.ticker||[]).filter(Boolean),N=(d.news||[]).filter(x=>x&&x.tx),mix=+d.newsMix;
 // news from the other matches on air jumps the queue, in red, one at a time
 const AL=(d.alerts||[]).filter(a=>a&&a.id&&!alSeen.has(a.id));
 if(AL.length&&Date.now()-tickT>3500){const a=AL[0];alSeen.add(a.id);tickT=Date.now();const el=$('#tx'),lb=$('#tick .lb');el.style.opacity=0;lb.style.opacity=0;setTimeout(()=>{el.textContent=a.tx;lb.textContent='LIVE';lb.style.background='#e0262b';el.style.opacity=1;lb.style.opacity=1;},400);}
 else if((F.length||N.length)&&Date.now()-tickT>9000){tickT=Date.now();tickI++;let it;
  if(!N.length||(mix>0&&F.length&&tickI%(mix+1)!==0))it={lb:'INFO',c:'#49c787',tx:F[(tickF++)%F.length]};else it=N[(tickN++)%N.length];
  const el=$('#tx'),lb=$('#tick .lb');el.style.opacity=0;lb.style.opacity=0;setTimeout(()=>{el.textContent=it.tx;lb.textContent=it.lb||'INFO';lb.style.background=it.c||'#49c787';el.style.opacity=1;lb.style.opacity=1;},400);}
 if(!F.length&&!N.length)$('#tx').textContent=d.event||'';
 const p=d.pop;if(p&&p.id!==popId){popId=p.id;popT=Date.now();popLen=p.cel?Math.max(+d.popMs||9000,p.cel>1?16000:12000):(+d.popMs||9000);const el=$('#pop');el.style.setProperty('--pc',p.color||'#49c787');el.classList.toggle('cel',!!p.cel);el.innerHTML='<div class="ic">'+E(p.icon||'★')+'</div><div class="bd"><div class="kd">'+E(p.kind||'Milestone')+'</div><div class="hd">'+E(p.head)+'</div>'+(p.sub?'<div class="sub">'+E(p.sub)+'</div>':'')+'</div>';el.classList.add('on');if(p.cel)celebrate(p);}
 if(popId&&Date.now()-popT>popLen){$('#pop').classList.remove('on');$('#banner').classList.remove('on');}}
// confetti for a milestone; for a record also a banner across the top of the game
function celebrate(p){const box=$('#conf'),cols=['#f5c542','#ffe28a','#49c787','#5d8fd6','#ef6a5b','#ffffff'],n=p.cel>1?140:70;
 for(let i=0;i<n;i++){const c=document.createElement('i');c.style.left=Math.random()*1920+'px';c.style.background=cols[i%cols.length];c.style.animationDuration=(2.2+Math.random()*2.4)+'s';c.style.animationDelay=(Math.random()*1.2)+'s';c.style.transform='rotate('+Math.random()*360+'deg)';box.appendChild(c);setTimeout(()=>c.remove(),5200);}
 if(p.cel>1){const b=$('#banner');b.innerHTML='<div class="k">'+E(p.kind||'NEW RECORD')+'</div><div class="h">'+E(p.head)+'</div>';b.classList.add('on');}}
// the panel under the scoreboards: the tracker whenever someone is close or has just made it, otherwise the tracker and the
// your layout: hidden parts and moved parts (positions are numbers on the 1920×1080 stage; anything else is ignored)
let ovlPrev='';
function ovl(d){const o=d.ovl||{},h=o.hide||{},at=o.at||{},key=JSON.stringify(o);
 for(const id of OVLP){const el=document.getElementById(id);if(!el)continue;
  if(h[id]===true){el.style.setProperty('display','none','important');continue;}else if(el.style.getPropertyPriority('display')==='important')el.style.removeProperty('display');
  const p=at[id];if(Array.isArray(p)&&p.length===2&&isFinite(p[0])&&isFinite(p[1])){const x=Math.max(0,Math.min(1900,Math.round(+p[0]))),y=Math.max(0,Math.min(1060,Math.round(+p[1])));
   el.style.left=x+'px';el.style.top=y+'px';if(id==='bug')el.style.transform='none';if(id==='tick'){el.style.right='auto';el.style.width=(1920-48)+'px';}}
  else if(key!==ovlPrev){if(id==='bug'){el.style.left='';el.style.top='';el.style.transform='';}if(id==='tick'){el.style.left='';el.style.top='';el.style.right='';el.style.width='';}if(['evb','hist','cast'].includes(id)){el.style.left='';el.style.top='';}}}
 ovlPrev=key;}
// spotlight cards take turns
function xtra(d){const el=$('#xtra');if(!el)return;const T=d.trk||[],S=d.spot||[];if(!T.length&&!S.length){el.style.display='none';return;}
 const hot=T.some(t=>t.done||t.need<=5),now=Date.now();
 if(hot)xMode='trk';else if(now-xT>xDur||!xMode){xT=now;xDur=12000;const seq=[...(T.length?['trk']:[]),...S.map((_,i)=>'s'+i)];xI=(xI+1)%Math.max(1,seq.length);xMode=seq[xI]||'trk';}
 let html='',key=xMode;
 if(xMode==='trk'&&T.length){html='<div class="xh">On watch <i>live, kill by kill</i></div>'+T.slice(0,d.layout==='43'?4:3).map(t=>{const pct=Math.max(2,Math.min(100,Math.round(t.cur/Math.max(1,t.goal)*100)));return'<div class="tk'+(t.rec?' rec':'')+(t.done?' done':t.need<=5?' hot':'')+'"><div class="tl">'+fl(t.c)+'<b>'+E(t.nick)+'</b><span>'+E(t.label)+'</span><em>'+(t.done?'DONE!':E(t.need)+' to go')+'</em></div><div class="pb"><i style="width:'+pct+'%"></i></div></div>';}).join('');}
 else{const c=S[+String(xMode).slice(1)]||S[0];if(!c){el.style.display='none';return;}
  // a long card shows as many rows as fit and pages through the rest, 7 seconds a page, instead of cutting them off
  const rows=c.rows||[],card=(list,pg)=>'<div class="sp"><div class="st">'+E(c.title)+(pg?'<span class="pg">'+pg+'</span>':'')+'</div>'+(c.sub?'<div class="ss">'+E(c.sub)+'</div>':'')+(list.length?'<div class="rws">'+list.map(r=>'<div class="rw"><b>'+E(r[0])+'</b><span>'+E(r[1])+'</span>'+(r[2]!=null?'<em>'+E(r[2])+'</em>':'')+'</div>').join('')+'</div>':'')+'</div>';
  const fk=c.title+'|'+rows.length+'|'+el.clientHeight;let per=xFit[fk];
  if(per==null){el.style.display='flex';el.innerHTML='<div style="display:flex;flex-direction:column;gap:9px">'+card(rows,rows.length>1?'1/9':'')+'</div>';per=rows.length;const R=[...el.querySelectorAll('.rw')];while(per>1&&el.scrollHeight>el.clientHeight+1){R[per-1].remove();per--;}xFit[fk]=per;}
  const pages=Math.max(1,Math.ceil(rows.length/Math.max(1,per))),pg=Math.min(pages-1,Math.floor((now-xT)/7000));xDur=Math.max(12000,pages*7000);
  key='s'+c.title+'|'+pg;html=card(rows.slice(pg*per,pg*per+per),pages>1?(pg+1)+'/'+pages:'');}
 el.style.display='flex';el.innerHTML='<div class="'+(key!==xKey?'fade':'')+'" style="display:flex;flex-direction:column;gap:9px">'+html+'</div>';xKey=key;}
// the recap of the last match, alternating with the world every 25 seconds (the recap first)
let rcId=null,rcT0=0,rcKey='';
function recap(r,w){const el=$('#world'),fl=c=>c&&/^[a-z]{2,3}$/.test(c)?'<img src="/flags/'+c+'.svg" width="24" height="16" style="width:24px;height:16px;object-fit:cover;border-radius:2px;vertical-align:-2px;margin-right:7px;display:inline-block" onerror="this.remove()">':'';
 const tbl=(T,mvp)=>'<table class="rc"><thead><tr><th>'+E(T.name)+'</th><th>K</th><th>D</th><th>A</th><th>+/-</th><th>ADR</th><th>KAST</th><th>HS%</th><th>Rating</th></tr></thead><tbody>'+
  T.players.map(p=>'<tr'+(mvp&&p.nick===mvp.nick?' class="mvp"':'')+'><td>'+fl(p.c)+E(p.nick)+'</td><td>'+E(p.k)+'</td><td>'+E(p.d)+'</td><td>'+E(p.a)+'</td><td style="color:'+(p.k-p.d>=0?'#49c787':'#ef6a5b')+'">'+(p.k-p.d>0?'+':'')+E(p.k-p.d)+'</td><td>'+E(p.adr)+'</td><td>'+(p.kast!=null?E(p.kast)+'%':'–')+'</td><td>'+E(p.hs)+'%</td><td class="rt">'+E(p.rt.toFixed(2))+'</td></tr>').join('')+'</tbody></table>';
 const one=r.maps.length===1&&r.bo===1,sa=one?r.maps[0].a:r.series[0],sb=one?r.maps[0].b:r.series[1];
 const N=(w&&w.news)||[];if(Date.now()-wNewsT>8000){wNewsT=Date.now();wNews++;}const nw=N.length?N[wNews%N.length]:null;
 const key=JSON.stringify(r)+'|'+wNews;if(key===rcKey)return;rcKey=key;
 el.innerHTML='<div class="ver">overlay '+E(BUILD)+'</div><div class="hd"><h1>'+(r.done?'FINAL':'MAP '+r.maps.length+' DONE')+'</h1><span class="dt">'+E(r.head)+' · '+E(r.date)+(r.bo>1?' · Bo'+E(r.bo):'')+'</span></div>'+
  '<div class="rc-sb"><span class="tn r">'+E(r.A.name)+'</span><span class="sc">'+(+sa>+sb?'<b>'+E(sa)+'</b>':E(sa))+' – '+(+sb>+sa?'<b>'+E(sb)+'</b>':E(sb))+'</span><span class="tn">'+E(r.B.name)+'</span></div>'+
  (r.maps.length>1||!one?'<div class="rc-maps">'+r.maps.map(m=>'<span>'+E(m.map)+' '+E(m.a)+'–'+E(m.b)+'</span>').join('')+'</div>':'<div class="rc-maps"><span>'+E(r.maps[0].map)+'</span></div>')+
  '<div class="rc-grid"><div class="pn">'+tbl(r.A,r.mvp)+'</div><div class="pn">'+tbl(r.B,r.mvp)+'</div></div>'+
  '<div class="rc-low">'+(r.mvp?'<div class="pn rc-mvp"><h2>'+(r.done?'Player of the match':'Best so far')+'</h2><div class="nk">'+fl(r.mvp.c)+E(r.mvp.nick)+'</div><div class="ln">'+E(r.mvp.rt.toFixed(2))+' rating · '+E(r.mvp.k)+'–'+E(r.mvp.d)+' · '+E(r.mvp.adr)+' ADR</div></div>':'<div></div>')+
  '<div class="pn"><h2>The match in numbers</h2>'+(r.facts.length?r.facts.slice(0,6).map(x=>'<div class="rc-li">'+E(x)+'</div>').join(''):'<div class="empty">Nothing stood out.</div>')+'</div>'+
  '<div class="pn"><h2>Up next</h2>'+(r.next.length?r.next.map(x=>'<div class="rc-li">'+E(x)+'</div>').join(''):'<div class="empty">–</div>')+'</div></div>'+
  (nw?'<div class="nw"><span class="lb" style="background:'+E(nw.c||'#8fb8ff')+'">'+E(nw.lb||'NEWS')+'</span><span>'+E(nw.tx)+'</span></div>':'');}
// the world screen: live, events, results, upcoming, ranking, headlines
let wNews=0,wNewsT=0,wKey='';
function world(w){const fl=c=>c&&/^[a-z]{2,3}$/.test(c)?'<img src="/flags/'+c+'.svg" width="22" height="15" style="width:22px;height:15px;object-fit:cover;border-radius:2px;vertical-align:-2px;margin-right:6px;display:inline-block" onerror="this.remove()">':'';const el=$('#world'),tg=t=>t?'<span class="tg '+E(t)+'">'+E(t==='Major'?'MAJOR':t+'-TIER')+'</span>':'',tm=x=>fl(x.c)+E(x.name),
  pn=(title,rows,empty,dot)=>'<div class="pn"><h2>'+(dot?'<i></i>':'')+E(title)+'</h2>'+(rows.length?rows.join(''):'<div class="empty">'+E(empty)+'</div>')+'</div>',
  sc=(a,b)=>'<span class="sc">'+(+a>+b?'<b>'+E(a)+'</b>':E(a))+'–'+(+b>+a?'<b>'+E(b)+'</b>':E(b))+'</span>';
 const live=(w.live||[]).map(x=>'<div class="row"><span class="t">'+tm(x.a)+'</span>'+sc(x.sa,x.sb)+'<span class="t" style="text-align:right">'+tm(x.b)+'</span><span class="mt">'+(x.done?'FINAL':E(x.map)+(x.ri?' R'+E(x.ri):'')+(x.bo>1?' · '+E(x.ma)+'–'+E(x.mb):''))+'</span></div><div class="row" style="border:0;padding-top:0"><span class="ev">'+E(x.ev)+'</span></div>');
 const evs=(w.events||[]).map(x=>'<div class="row">'+tg(x.tier)+'<span class="t">'+E(x.name)+'</span><span class="mt">'+E([x.stage,x.prize].filter(Boolean).join(' · '))+'</span></div>');
 const soon=(w.soon||[]).map(x=>'<div class="row">'+tg(x.tier)+'<span class="t">'+E(x.name)+'</span><span class="mt">'+E(x.date)+'</span></div>');
 const res=(w.results||[]).map(x=>'<div class="row"><span class="t">'+tm(x.a)+'</span>'+sc(x.sa,x.sb)+'<span class="t" style="text-align:right">'+tm(x.b)+'</span><span class="ev">'+E(x.ev)+'</span></div>');
 const up=(w.upcoming||[]).map(x=>'<div class="row"><span class="mt" style="min-width:74px">'+E(x.when)+'</span><span class="t">'+tm(x.a)+' <span class="mt">vs</span> '+tm(x.b)+'</span><span class="ev">'+E(x.ev)+' · Bo'+E(x.bo)+'</span></div>');
 const rank=(w.rank||[]).map(x=>'<div class="row"><span class="rk">'+E(x.r)+'</span><span class="t">'+tm(x)+'</span><span class="mt">'+E(x.pts)+'</span></div>');
 const N=(w.news||[]);if(Date.now()-wNewsT>8000){wNewsT=Date.now();wNews++;}const n=N.length?N[wNews%N.length]:null;
 const key=JSON.stringify(w)+'|'+wNews;if(key===wKey)return;wKey=key;
 el.innerHTML='<div class="hd"><h1>AROUND THE WORLD</h1><span class="dt">'+E(w.date)+(w.league?' · '+E(w.league):'')+'</span></div><div class="grid">'+
  '<div class="col">'+pn('Live now',live,'No matches on air right now',live.length)+pn('Results',res,'No results in the last few days')+'</div>'+
  '<div class="col">'+pn('Events running',evs,'No events running')+pn('Coming up',up,'Nothing scheduled this week')+(soon.length?pn('Next events',soon,''):'')+'</div>'+
  '<div class="col">'+pn('World ranking',rank,'No ranking yet')+'</div></div>'+
  (n?'<div class="nw"><span class="lb" style="background:'+E(n.c||'#8fb8ff')+'">'+E(n.lb||'NEWS')+'</span><span>'+E(n.tx)+'</span></div>':'');}
// a caster's line in a round break, for ten seconds
let castId=null;
function castBox(d){const el=$('#cast'),c=d.cast;if(!c){el.classList.remove('on');return;}if(c.id===castId)return;castId=c.id;el.classList.remove('on');
 setTimeout(()=>{el.classList.toggle('desk',!!c.desk);el.querySelector('.ic').textContent=c.desk?'📺':'🎙';el.querySelector('.wh').textContent=(c.desk?'Desk · ':'')+(c.nick||c.who||'Caster');el.querySelector('.tx').textContent=c.tx;el.classList.add('on');},castId?350:0);}
// top left: the event, its prize and what winning it earns, viewers, the format and the series' maps (who picked, scores)
function evBox(d){const el=$('#evb'),x=d.evbox;if(!x){el.style.display='none';return;}const A=d.A||{},B=d.B||{};
 // pick tags in the same colours as the teams on the scorebar (their current side)
 el.style.setProperty('--ca',A.side==='CT'?'#5d8fd6':'#e0a03a');el.style.setProperty('--cb',B.side==='CT'?'#5d8fd6':'#e0a03a');
 const tag=p=>p==='A'?'<span class="pk a">'+E(A.tag||'A')+'</span>':p==='B'?'<span class="pk b">'+E(B.tag||'B')+'</span>':p==='dec'?'<span class="pk d">DEC</span>':'<span class="pk d">—</span>';
 const sc=r=>r.a==null||r.b==null?'':(r.st==='done'?'<span class="'+(+r.a>+r.b?'w':'')+'">'+E(r.a)+'</span>–<span class="'+(+r.b>+r.a?'w':'')+'">'+E(r.b)+'</span>':E(r.a)+'–'+E(r.b));
 const fmt=v=>v>=1e6?(v/1e6).toFixed(v>=1e7?0:1).replace(/\.0$/,'')+'M':v>=1e4?Math.round(v/1e3)+'K':Number(v).toLocaleString('en-US');
 el.innerHTML='<div class="ei"><div class="en">'+E(x.name)+'</div>'+
  '<div class="es">'+[x.prize?'<b>'+E(x.prize)+'</b>':'',E('Bo'+(x.bo||1)),E(x.sub||'')].filter(Boolean).join(' · ')+'</div>'+
  (x.earn?'<div class="ee">🏆 '+E(x.earn)+'</div>':'')+(x.views?'<div class="vw"><i></i>'+fmt(x.views)+' watching</div>':'')+'</div>'+
  '<div class="ms">'+(x.maps||[]).map(r=>'<div class="mr '+E(r.st)+'"><span class="mn">'+E(r.map||'TBD')+'</span>'+tag(r.pick)+'<span class="ms2">'+sc(r)+'</span></div>').join('')+'</div>';
 el.style.display='flex';}
// the bottom-right corner: your pug rank card (the /overlay page, scaled to fit), an empty space for your own source, or nothing
function pugCorner(d,L){const el=$('#pug'),m=d.pugSlot||'off',[x,y,w,h]=L.pug||[0,0,0,0];Object.assign(el.style,{left:x+'px',top:y+'px',width:w+'px',height:h+'px'});
 el.classList.toggle('space',m==='space');el.classList.toggle('guide',guide||!!d.preview);
 if(m!=='card'){el.dataset.k='';const t=m==='space'&&(guide||d.preview)?'PUG RANK':'';if(el.textContent!==t||el.children.length)el.textContent=t;el.style.display=m==='space'?'block':'none';return;}
 el.style.display='block';const k=+Math.min(w/640,h/154,1).toFixed(4);
 if(el.dataset.k!==String(k)){el.innerHTML='<iframe scrolling="no" src="/overlay?scale='+k+'"></iframe>';el.dataset.k=String(k);}
 const f=el.querySelector('iframe');f.style.width=Math.ceil(640*k)+'px';
 try{const c=f.contentDocument&&f.contentDocument.getElementById('w');if(c){const r=Math.ceil(c.getBoundingClientRect().height);f.style.height=Math.min(h,Math.max(20,r))+'px';}}catch(e){}}
// the page knows which overlay it is: when the app has been updated (a newer overlay is being served), it reloads itself,
// so OBS never keeps showing an old one
const BUILD=${JSON.stringify(build())};
// voiced casters (optional): each new line's clip plays once, in order, one speaker after another (OBS: tick "Control audio
// via OBS" on the browser source to mix it). At most two wait, so the voices never fall far behind the lines on screen.
let VQ=[],VA=null,VLAST='';
function vNext(){if(VA||!VQ.length)return;const x=VQ.shift(),a=new Audio(x.u);VA=a;a.volume=x.v;a.onended=a.onerror=()=>{VA=null;vNext();};a.play().catch(()=>{VA=null;vNext();});}
function voicePlay(d){const c=d&&d.cast;if(!c||!c.audio||c.audio===VLAST)return;VLAST=c.audio;const v=d.vvol==null?1:Math.max(0,Math.min(1,+d.vvol));if(!v)return;VQ.push({u:c.audio,v});if(VQ.length>2)VQ=VQ.slice(-2);vNext();}
async function tick(){try{const r=await fetch('/broadcast.json',{cache:'no-store'});const b=r.headers.get('X-Overlay-Build');if(b&&b!==BUILD){location.reload();return;}const d=await r.json();draw(d);try{voicePlay(d);}catch(e){}}catch(e){}setTimeout(tick,400);}tick();
</script></body></html>`;
}

module.exports = { broadcastHtml, build, LAYOUTS, OVL_PARTS, OVL_COLS };
