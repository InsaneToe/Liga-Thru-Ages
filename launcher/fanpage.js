'use strict';
/** The page friends open on the fan hub (see fanhub.js). One self-contained file: no outside scripts, fonts or images. */
function fanHtml() {
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>LIGA Thru Ages · Fan hub</title>
<style>
:root{--bg:#0f1218;--card:#171c25;--line:#273040;--tx:#e7ebf2;--mut:#8b96a8;--acc:#f2a33a;--ok:#4cc38a;--bad:#e5534b}
*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--tx);font:14px/1.45 system-ui,Segoe UI,Roboto,sans-serif}
header{display:flex;flex-wrap:wrap;gap:10px;align-items:center;padding:12px 16px;border-bottom:1px solid var(--line);background:#121720;position:sticky;top:0;z-index:2}
header h1{font-size:17px;margin:0}header .d{color:var(--mut)}.sp{flex:1}
nav{display:flex;gap:4px;flex-wrap:wrap;padding:8px 16px}nav button{background:none;border:1px solid var(--line);color:var(--tx);padding:6px 12px;border-radius:7px;cursor:pointer}
nav button.on{background:var(--acc);color:#111;border-color:var(--acc);font-weight:600}
main{max-width:1100px;margin:0 auto;padding:8px 16px 40px}
.card{background:var(--card);border:1px solid var(--line);border-radius:10px;padding:12px 14px;margin:10px 0}
h2{font-size:15px;margin:4px 0 8px}h3{font-size:14px;margin:0 0 6px}.mut{color:var(--mut)}.small{font-size:12px}
table{width:100%;border-collapse:collapse}td,th{padding:6px 6px;border-top:1px solid var(--line);text-align:left;vertical-align:middle}th{color:var(--mut);font-weight:500;font-size:12px;border-top:0}
.fl{width:18px;height:13px;vertical-align:-2px;margin-right:5px;border-radius:2px}
.tier{display:inline-block;padding:1px 7px;border-radius:9px;font-size:11px;font-weight:600;color:#111}
.m{display:grid;grid-template-columns:1fr auto 1fr;gap:8px;align-items:center}
.m .t{display:flex;flex-direction:column;gap:4px}.m .t.b{align-items:flex-end;text-align:right}
.tn{font-weight:600;cursor:pointer}.tn:hover{text-decoration:underline}
.ob{background:#0f141c;border:1px solid var(--line);color:var(--tx);border-radius:7px;padding:5px 10px;cursor:pointer;font-weight:600;width:90px}
.ob.sel{border-color:var(--acc);color:var(--acc)}.ob:disabled{opacity:.5;cursor:default}
.bar{height:5px;background:#2a3344;border-radius:3px;overflow:hidden;margin-top:6px}.bar i{display:block;height:100%;background:var(--acc)}
input{background:#0f141c;border:1px solid var(--line);color:var(--tx);border-radius:7px;padding:6px 8px;width:120px}
button.go{background:var(--acc);border:0;color:#111;font-weight:600;border-radius:7px;padding:6px 12px;cursor:pointer}
button.ghost{background:none;border:1px solid var(--line);color:var(--tx);border-radius:7px;padding:6px 10px;cursor:pointer}
.ok{color:var(--ok)}.bad{color:var(--bad)}.toast{position:fixed;bottom:16px;left:50%;transform:translateX(-50%);background:#222b3a;border:1px solid var(--line);padding:10px 14px;border-radius:8px;display:none;z-index:9}
.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,330px),1fr));gap:10px}
#dlg{position:fixed;inset:0;background:#000a;display:none;align-items:flex-start;justify-content:center;padding:40px 12px;z-index:5;overflow:auto}
#dlg .card{max-width:620px;width:100%}
.pill{display:inline-block;padding:1px 6px;border-radius:6px;background:#263043;font-size:11px;color:var(--mut)}
</style></head><body>
<header><h1 id="wn">LIGA Thru Ages</h1><span class="d" id="wd"></span><span class="sp"></span><span id="acct"></span></header>
<nav id="nav"></nav><main id="main"><div class="card mut">Loading the world…</div></main>
<div id="dlg"></div><div class="toast" id="toast"></div>
<script>
'use strict';
let W=null,TAB='matches',ME=null,PICK={};
try{ME=JSON.parse(localStorage.getItem('ltaFan')||'null');}catch(e){}
const E=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const $=id=>document.getElementById(id);
const fl=c=>c&&/^[a-z]{2,3}$/.test(c)?'<img class="fl" src="/flags/'+c+'.svg" alt="" onerror="this.remove()">':'';
const T=id=>(W&&W.teams[id])||{n:'TBD',c:'',tag:''};
const tier=i=>{const t=W.tiers[i];return t?'<span class="tier" style="background:'+E(t.c)+'" title="'+E(t.d)+'">'+E(t.n)+' · '+E(t.s)+'</span>':'';};
const num=n=>Math.round(n).toLocaleString();
function toast(m,bad){const t=$('toast');t.textContent=m;t.className='toast '+(bad?'bad':'');t.style.display='block';clearTimeout(t._h);t._h=setTimeout(()=>t.style.display='none',3500);}
async function act(o){if(!ME)return toast('Sign in first (top right).',1),null;
 try{const r=await fetch('/api/act',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...o,name:ME.name,pin:ME.pin})});const j=await r.json();if(!j.ok)toast(j.msg||'No.',1);return j;}catch(e){toast('The hub is not answering.',1);return null;}}
let MEINFO=null;
async function refreshMe(){if(!ME){MEINFO=null;return drawAcct();}const j=await act({type:'me'});MEINFO=j&&j.ok?j:null;drawAcct();if(TAB==='me')draw();}
function drawAcct(){const a=$('acct');if(!ME){a.innerHTML='<input id="nm" placeholder="Name" maxlength="20"> <input id="pn" placeholder="PIN (4-8 digits)" inputmode="numeric" maxlength="8" type="password"> <button class="go" id="join">Join / sign in</button>';
  $('join').onclick=async()=>{const name=$('nm').value.trim(),pin=$('pn').value.trim();ME={name,pin};const j=await act({type:'join'});if(j&&j.ok){localStorage.setItem('ltaFan',JSON.stringify(ME));toast(j.msg||'Welcome!');refreshMe();}else ME=null;};return;}
 a.innerHTML='<b>'+E(ME.name)+'</b> · '+(MEINFO?'<span class="ok">'+num(MEINFO.bal)+'</span> '+E(W?W.cur:'credits'):'…')+' <button class="ghost" id="out">Sign out</button>';
 $('out').onclick=()=>{ME=null;MEINFO=null;localStorage.removeItem('ltaFan');drawAcct();draw();};}
const TABS=[['matches','Matches'],['rank','Rankings'],['res','Results'],['lb','Leaderboard'],['me','My bets']];
function nav(){$('nav').innerHTML=TABS.map(([k,l])=>'<button data-t="'+k+'" class="'+(TAB===k?'on':'')+'">'+l+'</button>').join('');
 $('nav').querySelectorAll('button').forEach(b=>b.onclick=()=>{TAB=b.dataset.t;nav();draw();});}
function teamLink(id){const t=T(id);return '<span class="tn" data-team="'+E(id)+'">'+fl(t.c)+E(t.n)+'</span>';}
function matchCard(m){const ta=T(m.a),tb=T(m.b),my=MEINFO&&MEINFO.picks?MEINFO.picks[m.mid]:null,p=Math.round(m.pa*100),pk=m.picks||{a:0,b:0},pt=pk.a+pk.b;
 const sel=PICK[m.mid]||'';
 return '<div class="card"><div class="small mut">'+E(m.ev)+' · '+E(m.lab)+' · '+E(m.dl)+' · Bo'+E(m.bo)+(m.lock?' · <b class="bad">Closed</b>':'')+'</div>'+
 '<div class="m" style="margin-top:6px"><div class="t">'+teamLink(m.a)+'<span class="small mut">'+(ta.rank?'#'+ta.rank:'unranked')+'</span><button class="ob '+(sel==='a'?'sel':'')+'" data-mid="'+E(m.mid)+'" data-s="a" '+(m.lock?'disabled':'')+'>'+m.oa.toFixed(2)+'</button></div>'+
 '<div class="mut small" style="text-align:center">vs<br>'+p+'% – '+(100-p)+'%</div>'+
 '<div class="t b">'+teamLink(m.b)+'<span class="small mut">'+(tb.rank?'#'+tb.rank:'unranked')+'</span><button class="ob '+(sel==='b'?'sel':'')+'" data-mid="'+E(m.mid)+'" data-s="b" '+(m.lock?'disabled':'')+'>'+m.ob.toFixed(2)+'</button></div></div>'+
 '<div class="bar"><i style="width:'+(pt?Math.round(pk.a/pt*100):50)+'%"></i></div><div class="small mut" style="display:flex"><span>'+pk.a+' pick'+(pk.a===1?'':'s')+'</span><span class="sp"></span><span>'+pk.b+' pick'+(pk.b===1?'':'s')+'</span></div>'+
 (sel&&!m.lock?'<div style="margin-top:8px;display:flex;gap:6px;flex-wrap:wrap;align-items:center"><span class="small">On <b>'+E(T(sel==='a'?m.a:m.b).n)+'</b>:</span><input type="number" min="1" placeholder="Stake" id="st-'+E(m.mid)+'"><button class="go" data-bet="'+E(m.mid)+'">Bet</button><button class="ghost" data-pick="'+E(m.mid)+'">Just pick (pick\\'em)</button></div>':'')+
 (my?'<div class="small" style="margin-top:6px">Your pick: <b>'+E(T(my==='a'?m.a:m.b).n)+'</b></div>':'')+'</div>';}
function draw(){if(!W)return;const mm=$('main');let h='';
 if(W.off){mm.innerHTML='<div class="card">The game has the hub closed right now.</div>';return;}
 if(TAB==='matches'){h='<div class="card small mut">Fake money only. Click a price to pick a team, then bet some of your '+E(W.cur)+' or just make a pick\\'em pick. Prices lock in when you bet. Bets close when the match starts.</div>';
  h+=W.up.length?'<div class="grid">'+W.up.map(matchCard).join('')+'</div>':'<div class="card mut">No matches scheduled in the next two weeks.</div>';
  if(W.feed&&W.feed.length)h+='<div class="card"><h3>Latest action</h3>'+W.feed.map(f=>'<div class="small">'+E(f)+'</div>').join('')+'</div>';}
 else if(TAB==='rank'){h='<div class="card"><h2>Valve ranking · '+E(W.dateL)+'</h2><table><tr><th>#</th><th>Team</th><th>Points</th><th>Tier</th><th>Rating</th><th>Form</th></tr>'+
  W.rank.map(id=>{const t=T(id);return '<tr><td>'+t.rank+'</td><td>'+teamLink(id)+'</td><td>'+num(t.pts)+'</td><td>'+tier(t.tier)+'</td><td>'+E(t.ovr)+'</td><td class="small">'+E(t.form||'')+'</td></tr>';}).join('')+'</table></div>';}
 else if(TAB==='res'){h='<div class="card"><h2>Recent results</h2><table>'+W.res.map(r=>'<tr><td class="small mut">'+E(r.dl)+'</td><td class="small mut">'+E(r.ev)+'</td><td style="text-align:right">'+(r.w==='a'?'<b>':'')+teamLink(r.a)+(r.w==='a'?'</b>':'')+'</td><td style="text-align:center;white-space:nowrap"><b>'+E(r.sa)+' – '+E(r.sb)+'</b></td><td>'+(r.w==='b'?'<b>':'')+teamLink(r.b)+(r.w==='b'?'</b>':'')+'</td></tr>').join('')+'</table></div>';}
 else if(TAB==='lb'){h='<div class="card"><h2>Richest bettors</h2><table><tr><th>#</th><th>Name</th><th>Balance</th><th>Profit</th><th>Bets won</th><th>Pick\\'em</th></tr>'+
  W.lb.map((u,i)=>'<tr><td>'+(i+1)+'</td><td>'+E(u.n)+(u.you?' <span class="pill">in the game</span>':'')+'</td><td>'+num(u.bal)+'</td><td class="'+(u.pr>=0?'ok':'bad')+'">'+(u.pr>=0?'+':'')+num(u.pr)+'</td><td>'+u.won+'/'+u.bets+'</td><td>'+u.pkOk+'/'+u.pk+'</td></tr>').join('')+'</table></div>';
  (W.evs||[]).forEach(ev=>{h+='<div class="card"><h3>Pick\\'em · '+E(ev.n)+'</h3>'+(ev.top.length?'<table>'+ev.top.map((x,i)=>'<tr><td>'+(i+1)+'</td><td>'+E(x.n)+'</td><td>'+x.ok+' right of '+x.t+'</td></tr>').join('')+'</table>':'<p class="mut small">No picks settled yet.</p>')+'</div>';});}
 else if(TAB==='me'){if(!ME)h='<div class="card">Sign in at the top to bet and pick. New name? Pick a PIN and you start with '+num(W.start)+' '+E(W.cur)+'.</div>';
  else if(!MEINFO)h='<div class="card mut">Loading…</div>';
  else h='<div class="card"><h2>'+E(ME.name)+'</h2><p>Balance <b class="ok">'+num(MEINFO.bal)+'</b> '+E(W.cur)+' · profit '+(MEINFO.pr>=0?'+':'')+num(MEINFO.pr)+' · pick\\'em '+MEINFO.pkOk+'/'+MEINFO.pk+'</p><table><tr><th>Date</th><th>Match</th><th>On</th><th>Stake</th><th>Price</th><th>Result</th></tr>'+
   MEINFO.bets.map(b=>'<tr><td class="small mut">'+E(b.dl)+'</td><td class="small">'+E(b.m)+'</td><td>'+E(b.on)+'</td><td>'+num(b.stake)+'</td><td>'+b.odds.toFixed(2)+'</td><td class="'+(b.st==='won'?'ok':b.st==='lost'?'bad':'')+'">'+(b.st==='won'?'+'+num(b.pay):b.st==='lost'?'Lost':b.st==='void'?'Refunded':'Open')+'</td></tr>').join('')+'</table>'+(MEINFO.bets.length?'':'<p class="mut small">No bets yet.</p>')+'</div>';}
 mm.innerHTML=h;wire();}
function wire(){document.querySelectorAll('[data-team]').forEach(e=>e.onclick=()=>teamDlg(e.dataset.team));
 document.querySelectorAll('.ob').forEach(b=>b.onclick=()=>{PICK[b.dataset.mid]=PICK[b.dataset.mid]===b.dataset.s?'':b.dataset.s;draw();});
 document.querySelectorAll('[data-bet]').forEach(b=>b.onclick=async()=>{const mid=b.dataset.bet,st=+($('st-'+mid)||{}).value;if(!(st>0))return toast('Enter a stake.',1);const j=await act({type:'bet',mid,side:PICK[mid],stake:st});if(j&&j.ok){toast(j.msg||'Bet placed.');delete PICK[mid];refreshMe();load();}});
 document.querySelectorAll('[data-pick]').forEach(b=>b.onclick=async()=>{const mid=b.dataset.pick;const j=await act({type:'pick',mid,side:PICK[mid]});if(j&&j.ok){toast(j.msg||'Picked.');delete PICK[mid];refreshMe();load();}});}
function teamDlg(id){const t=T(id),d=$('dlg');
 d.innerHTML='<div class="card"><div style="display:flex;align-items:center;gap:8px"><h2 style="margin:0">'+fl(t.c)+E(t.n)+'</h2><span class="sp"></span><button class="ghost" id="x">Close</button></div>'+
 '<p class="small">'+(t.rank?'#'+t.rank+' · '+num(t.pts)+' points · ':'Unranked · ')+tier(t.tier)+' · team rating '+E(t.ovr)+(t.form?' · form '+E(t.form):'')+'</p>'+
 '<table><tr><th>Player</th><th>Role</th><th>Age</th><th>Skill</th><th>Rating (3 mo.)</th></tr>'+(t.roster||[]).map(p=>'<tr><td>'+fl(p.c)+E(p.n)+(p.bench?' <span class="pill">bench</span>':'')+'</td><td class="small">'+E(p.role||'')+'</td><td>'+E(p.age||'')+'</td><td>'+E(p.ovr)+'</td><td>'+(p.rt?Number(p.rt).toFixed(2):'–')+'</td></tr>').join('')+'</table>'+(t.coach?'<p class="small mut">Coach: '+E(t.coach)+'</p>':'')+'</div>';
 d.style.display='flex';$('x').onclick=()=>d.style.display='none';d.onclick=e=>{if(e.target===d)d.style.display='none';};}
async function load(){try{const r=await fetch('/world.json',{cache:'no-store'});W=await r.json();if(!W.off){$('wn').textContent=W.world||'LIGA Thru Ages';$('wd').textContent=W.dateL+' · '+W.game;}
  if(!document.activeElement||document.activeElement.tagName!=='INPUT')draw();}catch(e){}}
nav();drawAcct();load().then(refreshMe);setInterval(load,15000);setInterval(()=>{if(ME)refreshMe();},30000);
</script></body></html>`;
}
module.exports = { fanHtml };
