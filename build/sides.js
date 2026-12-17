/* ---------- side columns (HLTV style) and the transfers page ---------- */
const sideOn=()=>S&&S.teams.length&&S.settings.sideCols!==false&&window.innerWidth>=1480;
/** Team-match Player of the Week: best rating over the last 7 days (at least 4 maps), nudged by how big the events were. */
function potwTeam(){const k='potw'+today();if(CACHE.has(k))return CACHE.get(k);const end=dn(today()),P={};let from=end-7;
 const scan=lo=>{for(const t of S.tournaments){if(dn(t.date)>end||dn(tourSpan(t).end)<lo)continue;const w=({Major:1.06,S:1.04,A:1.02}[t.tier])||1;
  t.stages.forEach((s,si)=>s.matches.forEach(m=>{if(!m.maps||!m.maps.length)return;const d=matchDay(t,si,m);if(d<lo||d>end)return;const la=m.la||[],lb=m.lb||[];
   m.maps.forEach(mp=>{const R=(+mp.a||0)+(+mp.b||0);if(!R||!mp.stats)return;for(const pid in mp.stats){const x=mp.stats[pid];if(!x||blank(x.k))continue;const l=mapLine(x,R),o=P[pid]||(P[pid]={pid,k:0,d:0,a:0,dmg:0,kast:0,R:0,maps:0,w:0,team:null});
    o.k+=l.k;o.d+=l.d;o.a+=l.a;o.dmg+=l.adr*R;o.kast+=l.kast*R;o.R+=R;o.maps++;o.w+=w*R;if(la.includes(pid))o.team=m.ta;else if(lb.includes(pid))o.team=m.tb;}});}));}};
 scan(from);if(!Object.keys(P).length){from=end-21;scan(from);}
 const L=Object.values(P).filter(o=>o.maps>=4).map(o=>{const adr=o.dmg/o.R,r=rate(o.k/o.R,o.d/o.R,o.a/o.R,adr,o.kast/o.R);return{...o,adr,kpr:o.k/o.R,rating:r,score:r*(o.w/o.R)};}).sort((a,b)=>b.score-a.score);
 const out=L[0]?{...L[0],days:end-from}:null;CACHE.set(k,out);return out;}
/** Pug Player of the Week on the era's ladder: rating and Elo gained over the last 7 days (at least 10 matches). */
function potwPug(){const k='potwp'+today();if(CACHE.has(k))return CACHE.get(k);const F=ERA()==='faceit',lo=fromDn(dn(today())-7),L=[];
 for(const p of S.players){if(p.retired)continue;const log=((F?p.pug.faceit:p.pug.esea).log||[]).filter(e=>e[0]>=lo);if(log.length<10)continue;
  const r=log.reduce((a,e)=>a+e[9],0)/log.length/100,g=log.reduce((a,e)=>a+(+e[11]||0),0);L.push({p,n:log.length,r,g,score:r+g/(F?900:450)});}
 L.sort((a,b)=>b.score-a.score);const out=L[0]||null;CACHE.set(k,out);return out;}
/** One row per roster move worth listing: transfers, signings, releases, benchings, returns and retirements. */
function transferRows(){const k='trf'+S.moves.length;if(CACHE.has(k))return CACHE.get(k);
 const W=S.worldStart||'',out=[];
 for(const m of S.moves){const t=m.type;if(t==='debut'||(t==='join'&&m.date<=W))continue;
  const row={date:m.date,pid:m.pid,type:t,from:null,to:null};
  if(t==='transfer'){row.from=m.from;row.to=m.team;}else if(t==='join'){row.to=m.team;}else if(t==='leave'){row.from=m.team;}
  else if(t==='bench'){row.from=m.team;row.to='BENCH';}else if(t==='unbench'){row.from='BENCH';row.to=m.team;}else if(t==='retire'){row.from=m.team;row.to='RETIRED';}else continue;
  out.push(row);}
 out.sort((a,b)=>a.date<b.date?1:a.date>b.date?-1:0);CACHE.set(k,out);return out;}
/** How big a move is: the player's overall, the size of the teams involved, and the kind of move. */
function transferWeight(r){const p=pl(r.pid);if(!p)return 0;const rk=vrs(today()),pos=id=>{const i=rk.findIndex(x=>x.id===id);return i<0?99:i;},tb=id=>id&&id!=='BENCH'&&id!=='RETIRED'?Math.max(0,40-pos(id))*1.5:0;
 return ovr(p)/2+Math.max(tb(r.from),tb(r.to))+({transfer:22,join:14,bench:10,unbench:6,leave:4,retire:12}[r.type]||0);}
const endLogo=(id,dir)=>id==='BENCH'?'<span class="tend">BENCH</span>':id==='RETIRED'?'<span class="tend">RETIRED</span>':!id?`<span class="tend">${dir==='to'?'NO TEAM':'FREE AGENT'}</span>`:tm(id)?`<a href="#team-${esc(id)}" title="${esc(tname(id))}">${teamLogo(tm(id),26)}</a>`:'<span class="tend">?</span>';
function trRow(r){const p=pl(r.pid);if(!p)return'';return`<div class="srow tr"><a class="trp" href="#player-${esc(r.pid)}">${flag(p.country)}<b>${esc(p.nick)}</b></a><span class="sp"></span>${endLogo(r.from,'from')}<span class="mut">→</span>${endLogo(r.to,'to')}</div>`;}
function evSideRows(){const now=dn(today()),rows=[];
 for(const t of S.tournaments){const st=dn(t.date),en=dn(tourSpan(t).end);let state,when;
  if(t.status==='done'){if(now-dn(t.doneDate||tourSpan(t).end)>4)continue;state='over';when='Over';}
  else if(st<=now&&now<=en||t.status==='live'){state='live';when='Live';}
  else if(st>now){if(st-now>75)continue;state='soon';const d=st-now;when=d===1?'Tomorrow':d+' days';}else continue;
  rows.push({t,state,when,d:st-now});}
 const rank=x=>({Major:0,S:1,A:2,B:3,C:4}[x.t.tier]??5);
 rows.sort((a,b)=>({live:0,over:1,soon:2}[a.state]-{live:0,over:1,soon:2}[b.state])||(a.state==='soon'?a.d-b.d:0)||rank(a)-rank(b));
 const big=rows.filter(r=>rank(r)<=2),pickL=(big.length>=5?big:rows).slice(0,7);
 return pickL.map(({t,state,when})=>`<a class="srow ev" href="#ev-${esc(t.id)}"><span class="tdot tier-${esc(t.tier)}" title="${esc(TIERL[t.tier]||t.tier)}"></span><span class="evn"><b>${esc(t.name)}</b>${state==='soon'?`<span class="mut small">${esc(when)}</span>`:''}</span>${state==='live'?'<span class="rib live">Live</span>':state==='over'?'<span class="rib over">Over</span>':''}</a>`).join('')||'<p class="srow mut small">Nothing on the calendar.</p>';}
function sideLeft(){const w=potwTeam(),pp=potwPug(),F=ERA()==='faceit',rk=vrs(today()).filter(r=>r.ranked).slice(0,5),SN=pugSeason(today()),board=seasonBoard('World').slice(0,5);
 const potw=w?(()=>{const p=pl(w.pid),T=tm(w.team);return`<a class="sbox potw" href="#player-${esc(w.pid)}"><div class="potwh">${T?teamLogo(T,46):''}<div><b class="big">${esc(p?p.nick:'?')}</b><div class="mut small">Player of the week</div></div></div>
  <div class="row potws"><div><b>${f2(w.rating)}</b><span>Rating</span></div><div><b>${f2(w.kpr)}</b><span>Kills / round</span></div><div><b>${Math.round(w.adr)}</b><span>ADR</span></div></div><div class="mut small" style="padding:0 12px 8px">${w.maps} maps in the last ${w.days} days${T?' · '+esc(T.name):''}</div></a>`;})():'';
 const ppw=pp?`<a class="sbox potw" href="#player-${esc(pp.p.id)}"><div class="potwh">${pugBadge(pp.p)}<div><b class="big">${esc(pp.p.nick)}</b><div class="mut small">${F?'FACEIT':'ESEA'} player of the week</div></div></div>
  <div class="row potws"><div><b>${pp.g>0?'+':''}${pp.g}</b><span>${F?'Elo':'Points'}</span></div><div><b>${f2(pp.r)}</b><span>Rating</span></div><div><b>${pp.n}</b><span>Matches</span></div></div></a>`:'';
 return`${potw}${ppw}
 <div class="sbox"><h4>Ranking</h4>${rk.map((r,i)=>`<a class="srow" href="#team-${esc(r.id)}"><span class="rkn">${i+1}.</span>${teamLogo(tm(r.id),22)}<b>${esc(tname(r.id))}</b></a>`).join('')||'<p class="srow mut small">No ranked teams yet.</p>'}<a class="sfoot" href="#rankings">Complete ranking<span class="mut small" style="display:block">Updated ${esc(fmtD(today()))}</span></a></div>
 <div class="sbox"><h4>Events</h4>${evSideRows()}<a class="sfoot" href="#events">Event calendar</a></div>
 <div class="sbox"><h4>${F?'FACEIT':'ESEA'} ranking</h4>${board.map((p,i)=>`<a class="srow" href="#player-${esc(p.id)}"><span class="rkn">${i+1}.</span>${flag(p.country)}<b>${esc(p.nick)}</b><span class="sp"></span><span class="mut small">${pugVal(p).toLocaleString('en-US')}</span></a>`).join('')||`<p class="srow mut small">Nobody has played ${SEASON_MIN} games this season yet.</p>`}<a class="sfoot" href="#pugs">Complete ranking</a></div>`;}
function sideRight(){const lo=fromDn(dn(today())-30),recent=transferRows().filter(r=>r.date>=lo),top=recent.map(r=>({r,w:transferWeight(r)})).sort((a,b)=>b.w-a.w).slice(0,6).map(x=>x.r);
 return`<div class="sbox"><h4>Top transfers</h4>${top.map(trRow).join('')||'<p class="srow mut small">No moves in the last 30 days.</p>'}<a class="sfoot" href="#transfers">All transfers</a></div>
 <div class="sbox"><h4>Latest news</h4>${S.news.slice(0,6).map(n=>`<a class="srow nws" href="#news"><span class="small">${esc(n.text)}</span></a>`).join('')||'<p class="srow mut small">No news yet.</p>'}<a class="sfoot" href="#news">All news</a></div>`;}
function drawSides(){const L=$('#sideL'),R=$('#sideR');if(!L||!R)return;const on=sideOn();document.body.classList.toggle('sides',!!on);if(!on){L.innerHTML='';R.innerHTML='';return;}L.innerHTML=sideLeft();R.innerHTML=sideRight();}
/** Every roster move, newest first, with filters and pages. */
function transfersView(){const ty=UI.trT||'',tq=UI.trTeam||'',q=(UI.trQ||'').toLowerCase(),per=100;
 const kinds={'':'All moves',transfer:'Transfers',join:'Signings',leave:'Released',bench:'Benched',unbench:'Back from the bench',retire:'Retired'};
 const all=transferRows(),list=all.filter(r=>(!ty||r.type===ty)&&(!tq||r.from===tq||r.to===tq)&&(!q||((pl(r.pid)||{}).nick||'').toLowerCase().includes(q)));
 const pages=Math.max(1,Math.ceil(list.length/per)),pg=clamp(+UI.trP||0,0,pages-1),shown=list.slice(pg*per,pg*per+per);
 const lbl=(id,dir)=>id==='BENCH'?'<span class="tend">Bench</span>':id==='RETIRED'?'<span class="tend">Retired</span>':!id?`<span class="mut">${dir==='to'?'No team':'Free agent'}</span>`:tm(id)?`<a href="#team-${esc(id)}">${teamDot(id)}${esc(tname(id))}</a>`:'<span class="mut">(deleted team)</span>';
 return`<section class="band"><div class="wrap"><h1>Transfers</h1><p class="mut">Every roster move in the world, newest first. Initial rosters from when the world was created aren't listed.</p>
 <div class="row" style="margin:14px 0;gap:8px"><input type="search" placeholder="Search player" value="${esc(UI.trQ||'')}" data-ui="trQ" aria-label="Search player"><select data-ui="trT" aria-label="Kind of move">${opts(Object.entries(kinds),ty)}</select><select data-ui="trTeam" aria-label="Team"><option value="">All teams</option>${opts(S.teams.slice().sort((a,b)=>a.name.localeCompare(b.name)).map(t=>[t.id,t.name]),tq)}</select><span class="sp"></span><span class="mut small">${list.length.toLocaleString('en-US')} moves</span></div>
 <div class="card scroll"><table><thead><tr><th>Date</th><th>Player</th><th class="n">OVR</th><th>From</th><th></th><th>To</th><th>Move</th></tr></thead><tbody>
 ${shown.map(r=>{const p=pl(r.pid);return`<tr><td class="mut" style="white-space:nowrap">${esc(fmtD(r.date))}</td><td>${p?`<a href="#player-${esc(r.pid)}">${flag(p.country)}<b>${esc(p.nick)}</b></a>${femTag(p)}`:'<span class="mut">(deleted)</span>'}</td><td class="n">${p?ovr(p):''}</td><td>${lbl(r.from,'from')}</td><td class="mut">→</td><td>${lbl(r.to,'to')}</td><td class="small">${esc(kinds[r.type]||r.type)}</td></tr>`;}).join('')}</tbody></table>${list.length?'':'<p class="mut">No moves match.</p>'}</div>
 ${pages>1?`<div class="row" style="margin:10px 0;gap:6px"><button class="sm" data-a="trGo" data-p="${pg-1}" ${pg===0?'disabled':''}>‹ Prev</button><span class="mut small">Page ${pg+1} of ${pages}</span><button class="sm" data-a="trGo" data-p="${pg+1}" ${pg>=pages-1?'disabled':''}>Next ›</button></div>`:''}</div></section>`;}
