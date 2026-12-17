/* ---------- shared bits for profile pages ---------- */
function avatar(color,size=64){return`<svg class="av" width="${size}" height="${size}" viewBox="0 0 64 64" aria-hidden="true"><rect width="64" height="64" rx="8" fill="${esc(color||'#556')}" opacity=".18"/><circle cx="32" cy="24" r="11" fill="${esc(color||'#556')}" opacity=".75"/><path d="M12 62c2-14 10-21 20-21s18 7 20 21z" fill="${esc(color||'#556')}" opacity=".75"/></svg>`;}
function teamLogo(T,size=44){const c=esc(T&&T.color||'#777'),tag=esc(((T&&(T.tag||T.name))||'?').slice(0,4));return`<span class="logo" style="--tc:${c};width:${size}px;height:${size}px;font-size:${Math.round(size*0.34)}px">${tag}</span>`;}
const trophyIcon=tier=>`<span class="trophy tier-${esc(tier)}" title="${esc(TIERL[tier]||tier)} title"><svg width="22" height="26" viewBox="0 0 22 26" aria-hidden="true"><path d="M5 2h12v6a6 6 0 0 1-12 0z" fill="var(--c)"/><path d="M5 4H1v2a4 4 0 0 0 4 4M17 4h4v2a4 4 0 0 1-4 4" fill="none" stroke="var(--c)" stroke-width="1.6"/><rect x="9.5" y="14" width="3" height="5" fill="var(--c)"/><rect x="6" y="19" width="10" height="3" rx="1" fill="var(--c)"/></svg></span>`;
function teamMatches(id){const out=[];S.tournaments.forEach(t=>t.stages.forEach((s,si)=>s.matches.forEach(m=>{if(!playable(m)||(m.ta!==id&&m.tb!==id)||!winnerOf(m))return;out.push({t,s,si,m,day:matchDay(t,si,m)});})));
 return out.sort((a,b)=>b.day-a.day||(b.m.rd-a.m.rd));}
function teamTitles(id){return S.tournaments.filter(t=>t.status==='done'&&(tourStandings(t)[0]||{teams:[]}).teams.includes(id));}
function teamPlacements(id){return S.tournaments.filter(t=>t.stages.some(s=>s.teams.includes(id))||t.entries.some(e=>e.teamId===id)).sort((a,b)=>a.date<b.date?1:-1)
 .map(t=>({t,g:tourStandings(t).find(g=>g.teams.includes(id))||null}));}
function rankHistory(id,points=18,step=30){const out=[];const end=dn(S.settings.currentDate);for(let i=points-1;i>=0;i--){const d=fromDn(end-i*step),r=vrs(d).find(x=>x.id===id);out.push({d,rank:r&&r.ranked?r.rank:null,vrs:r&&r.ranked?r.vrs:null});}return out;}
function lineChart(pts,{invert=false,label=''}={}){
 const vals=pts.map(p=>p.v).filter(v=>v!=null);if(vals.length<2)return'<p class="mut small">Not enough history yet. It fills in as time passes.</p>';
 const W=280,H=120,pad=22,mn=Math.min(...vals),mx=Math.max(...vals),sp=mx-mn||1,x=i=>pad+(i/(pts.length-1))*(W-pad-6),y=v=>{const k=(v-mn)/sp;return invert?8+k*(H-28):8+(1-k)*(H-28);};
 let d='',on=false;pts.forEach((p,i)=>{if(p.v==null){on=false;return;}d+=(on?'L':'M')+x(i).toFixed(1)+' '+y(p.v).toFixed(1);on=true;});
 return`<svg viewBox="0 0 ${W} ${H}" class="lc" role="img" aria-label="${esc(label)}"><text x="2" y="${invert?14:H-18}" class="ax">${invert?mn:mn.toFixed?Math.round(mn):mn}</text><text x="2" y="${invert?H-18:14}" class="ax">${invert?mx:Math.round(mx)}</text>
 <path d="${d}" fill="none" stroke="var(--ct)" stroke-width="2"/>${pts.map((p,i)=>p.v==null?'':`<circle cx="${x(i)}" cy="${y(p.v)}" r="2.2" fill="var(--ct)"><title>${esc(fmtD(p.d))}: ${esc(p.label||p.v)}</title></circle>`).join('')}
 <text x="${pad}" y="${H-2}" class="ax">${esc(pts[0].d.slice(0,7))}</text><text x="${W-6}" y="${H-2}" class="ax" text-anchor="end">${esc(pts[pts.length-1].d.slice(0,7))}</text></svg>`;}
function rankSidebar(sel){
 const reg=UI.reg||'World',list=vrs(S.settings.currentDate).filter(r=>reg==='World'||r.region===reg);
 return`<aside class="side"><h3>World ranking</h3><div class="tabs sm">${['World',...REGIONS].map(r=>`<button class="${r===reg?'on':''}" data-a="setReg" data-r="${r}">${r==='Oceania'?'OCE':r}</button>`).join('')}</div>
 <div class="rlist">${list.map(r=>{const T=tm(r.id);return T?`<a href="#team-${esc(r.id)}" class="${r.id===sel?'on':''}"><span class="rk">${r.ranked?(reg==='World'?r.rank:r.rrank):'–'}</span>${teamFlag(T)}<span class="nm">${esc(T.name)}</span><b>${r.ranked?r.vrs:''}</b></a>`:'';}).join('')}</div></aside>`;}

/* ---------- VRS standings ---------- */
function vrsView(){
 const asof=UI.asof||S.settings.currentDate,reg=UI.reg||'World',all=vrs(asof),prev=vrs(fromDn(dn(asof)-30)),pr={};prev.forEach(x=>{if(x.ranked)pr[x.id]=x.rank;});
 const list=all.filter(r=>reg==='World'||r.region===reg||(reg==='Asia'&&r.region==='Oceania'&&false));
 const pct=v=>v==null?'–':(v*100).toFixed(0)+'%';
 return`<section class="band"><div class="wrap"><h1>Valve Regional Standings</h1>
 <p class="mut" style="max-width:820px">A port of Valve's published model. Each team is seeded from four factors, then adjusted by head-to-head results: <b>bounty offered</b> (its own prize money, top 10 results), <b>bounty collected</b> (the bounties of teams it beat), <b>opponent network</b> (how many distinct teams its opponents beat) and <b>LAN wins</b>. Only finished events from the last 6 months count, fading linearly, with the latest month at full weight. Seeds are spread from 400 to 2,000 and refined by Glicko with a fixed RD of 75. Teams need 5 matches with their current core (3+ players) to be ranked.</p>
 <div class="row" style="margin:12px 0"><div class="tabs">${['World',...REGIONS].map(r=>`<button class="${r===reg?'on':''}" data-a="setReg" data-r="${r}">${r}</button>`).join('')}</div><span class="sp"></span><label>As of<input type="date" value="${esc(asof)}" data-ch="asof"></label></div>
 <div class="card scroll"><table><thead><tr><th class="n">#</th><th class="n">±30d</th><th>Team</th><th class="hide-s">Region</th><th class="n">Points</th><th class="n hide-s">Seed</th><th class="n">Matches</th></tr></thead><tbody>
 ${list.map(r=>{const rk=r.ranked?(reg==='World'?r.rank:r.rrank):null,d=r.ranked&&pr[r.id]!=null?pr[r.id]-r.rank:0,open=UI.open==='v'+r.id;
  return`<tr class="click ${r.ranked?'':'dim'}" data-a="toggle" data-k="v${esc(r.id)}"><td class="n rk">${rk||'–'}</td><td class="n small" style="color:${d>0?'var(--ok)':d<0?'var(--hot)':'var(--mut)'}">${d>0?'▲'+d:d<0?'▼'+(-d):'–'}</td>
  <td>${teamFlag(tm(r.id))}<a href="#team-${esc(r.id)}"><b>${esc(tname(r.id))}</b></a></td><td class="hide-s small">${esc(r.region||'')}</td><td class="n"><b>${r.vrs??'–'}</b></td><td class="n hide-s">${r.seed??'–'}</td><td class="n">${r.w}–${r.l}</td></tr>
  ${open?`<tr><td></td><td colspan="6"><div class="row small" style="gap:18px"><span>Bounty offered <b>${pct(r.mods.bountyOffered)}</b></span><span>Bounty collected <b>${pct(r.mods.bountyCollected)}</b></span><span>Opponent network <b>${pct(r.mods.opponentNetwork)}</b></span><span>LAN wins <b>${pct(r.mods.lanFactor)}</b></span><span>Seed ${r.seed??'–'} → ${r.vrs??'–'} after head-to-head</span></div>
   ${r.winnings&&r.winnings.length?r.winnings.map(w=>`<div class="row small" style="padding:2px 0">${tierTag(w.ev.t.tier)}<a href="#ev-${esc(w.ev.t.id)}">${esc(w.ev.t.name)}</a><span class="sp"></span>${money(w.base)} × ${(w.val/w.base*100).toFixed(0)}% age</div>`).join(''):'<p class="mut small">No prize money in the window.</p>'}</td></tr>`:''}`;}).join('')}</tbody></table></div></div></section>`;
}

/* ---------- team profile ---------- */
function teamPage(id){
 const T=tm(id);if(!T)return`<section class="band"><div class="wrap card"><p>That team no longer exists.</p></div></section>`;
 const tab=UI.ttab||'roster',st=starters(T),r=vrs(S.settings.currentDate).find(x=>x.id===id)||{},hist=rankHistory(id),prevR=hist[hist.length-2]&&hist[hist.length-2].rank;
 const ms=teamMatches(id),last5=ms.slice(0,5),titles=teamTitles(id),region=teamRegion(T),nation=lc(T.country)||teamNation(T);
 const A=agg(yearF(VY));
 const tabs=[['roster','Roster'],['matches','Matches'],['events','Events'],['achievements','Achievements'],['history','History'],['news','News']];
 let body='';
 if(tab==='roster'){
  const segs={};S.moves.filter(m=>m.team===id).forEach(m=>{});
  const mapsFor=pid=>{let n=0;ms.forEach(x=>{const L=x.m.ta===id?x.m.la:x.m.lb;if((L||[]).includes(pid))n+=x.m.maps.length;});return n;};
  body=`<table><thead><tr><th>Player</th><th>Status</th><th class="hide-s">Time on team</th><th class="n">Age</th><th class="n">Maps</th><th class="n">Rating ${VY}</th></tr></thead><tbody>
  ${T.roster.map(pid=>{const p=pl(pid);if(!p)return'';const seg=careerSegments(pid).filter(s=>s.team===id&&!s.to).pop(),a=A[pid];const status=benchOf(T).includes(pid)?'<span class="pill">Benched</span>':st.includes(pid)?'<span class="pill done">Starter</span>':'<span class="pill">Sub</span>';
   return`<tr class="click" data-a="go" data-v="player-${esc(pid)}"><td>${flag(p.country)}<b>${esc(p.nick)}</b>${pid===S.career.pid?' <span style="color:var(--hot)">★</span>':''} <span class="mut small hide-s">${esc(p.name||'')}</span></td><td>${status}</td><td class="mut hide-s">${seg?spanText(seg.from):'–'}</td><td class="n">${ageOf(p)}</td><td class="n">${mapsFor(pid)}</td><td class="n"><b style="color:${a?(a.rating>=1.05?'var(--ok)':a.rating<0.95?'var(--hot)':'inherit'):'inherit'}">${a?f2(a.rating):'–'}</b></td></tr>`;}).join('')||'<tr><td colspan="6" class="mut">Nobody on the roster.</td></tr>'}</tbody></table>`;
 }else if(tab==='matches'){
  const won=ms.filter(x=>winnerOf(x.m)===id).length,streak=(()=>{let n=0;for(const x of ms){if(winnerOf(x.m)===id)n++;else break;}return n;})();
  const byEv=[];ms.forEach(x=>{let g=byEv.find(b=>b.t===x.t);if(!g)byEv.push(g={t:x.t,list:[]});g.list.push(x);});
  body=`<div class="row" style="gap:28px;margin-bottom:10px"><div><span class="big">${streak}</span><div class="mut small">current win streak</div></div><div><span class="big">${ms.length?Math.round(won/ms.length*100):0}%</span><div class="mut small">series won (${won}–${ms.length-won})</div></div></div>
  ${byEv.map(g=>{const pl_=tourStandings(g.t).find(x=>x.teams.includes(id));return`<div class="evh">${esc(g.t.name)}${pl_&&g.t.status==='done'?' · '+plabel(pl_):''}</div><table><tbody>${g.list.map(x=>{const o=x.m.ta===id?x.m.tb:x.m.ta,[a,b]=seriesScore(x.m),mine=x.m.ta===id?[a,b]:[b,a],w=winnerOf(x.m)===id;
   return`<tr><td class="mut small" style="white-space:nowrap">${esc(fmtD(fromDn(x.day)))}</td><td>${teamFlag(T)}${esc(T.name)}</td><td class="n"><b style="color:${w?'var(--ok)':'var(--hot)'}">${mine[0]} : ${mine[1]}</b></td><td>${teamFlag(tm(o))}<a href="#team-${esc(o)}">${esc(tname(o))}</a></td><td class="n"><button class="sm" data-a="openMatch" data-t="${esc(x.t.id)}" data-s="${x.si}" data-m="${esc(x.m.id)}">Match</button></td></tr>`;}).join('')}</tbody></table>`;}).join('')||'<p class="mut">No matches played yet.</p>'}`;
 }else if(tab==='events'){
  const pl_=teamPlacements(id);
  body=pl_.length?pl_.map(({t,g})=>`<a class="evrow" href="#ev-${esc(t.id)}">${tierTag(t.tier)}<b>${esc(t.name)}</b><span class="mut small">${esc(fmtD(t.date))}</span><span class="sp"></span>${t.status==='done'&&g?`<span class="place ${g.from===1?'gold':g.from<=4?'top':''}">${plabel(g)}</span>`:stPill(t.status)}</a>`).join(''):'<p class="mut">No events yet.</p>';
 }else if(tab==='achievements'){
  const pl_=teamPlacements(id).filter(x=>x.t.status==='done'&&x.g&&x.g.from<=4);
  body=pl_.length?`<table><tbody>${pl_.map(({t,g})=>`<tr><td>${g.from===1?trophyIcon(t.tier):''}</td><td><span class="place ${g.from===1?'gold':'top'}">${plabel(g)}</span></td><td>${tierTag(t.tier)} <a href="#ev-${esc(t.id)}">${esc(t.name)}</a></td><td class="n">${money(prizeFor(t,g.from,g.to))}</td></tr>`).join('')}</tbody></table>`:'<p class="mut">No top-4 finishes yet.</p>';
 }else if(tab==='history'){
  const ps=[...new Set(S.moves.filter(m=>m.team===id||m.from===id).map(m=>m.pid))].filter(pid=>careerSegments(pid).some(s=>s.team===id));
  const segs=ps.map(pid=>({pid,list:careerSegments(pid).filter(s=>s.team===id)}));
  const today=dn(S.settings.currentDate),start=Math.min(today-365,...segs.flatMap(s=>s.list.map(x=>dn(x.from)))),span=Math.max(1,today-start),X=d=>((dn(d)-start)/span*100);
  const years_=[];for(let y=yr(fromDn(start));y<=yr(S.settings.currentDate);y++)years_.push(y);
  segs.sort((a,b)=>dn(a.list[0].from)-dn(b.list[0].from));
  const moves=S.moves.filter(m=>m.team===id||m.from===id).slice().reverse().slice(0,40);
  body=`<h3>Roster timeline</h3><div class="tl"><div class="tly">${years_.map(y=>{const l=X(y+'-01-01');return l>=0&&l<=100?`<span style="left:${l}%">${y}</span>`:'';}).join('')}</div>
  ${segs.map(s=>{const p=pl(s.pid);return`<div class="tlr"><a href="#player-${esc(s.pid)}" class="tln">${flag(p&&p.country)}${esc(p?p.nick:'?')}</a><div class="tlb">${s.list.map(x=>`<i style="left:${X(x.from)}%;width:${Math.max(0.6,X(x.to||S.settings.currentDate)-X(x.from))}%" title="${esc(fmtD(x.from))} – ${x.to?esc(fmtD(x.to)):'now'}"></i>${x.bench.map(b=>`<i class="bn" style="left:${X(b.from)}%;width:${Math.max(0.6,X(b.to||x.to||S.settings.currentDate)-X(b.from))}%" title="Benched ${esc(fmtD(b.from))}"></i>`).join('')}`).join('')}</div></div>`;}).join('')||'<p class="mut">No roster history yet.</p>'}</div>
  <h3 style="margin-top:18px">Transfers</h3>${moves.map(m=>{const p=pl(m.pid);const txt=m.type==='transfer'?(m.team===id?`${esc(p?p.nick:'?')} joins from ${esc(tname(m.from))}`:`${esc(p?p.nick:'?')} leaves for ${esc(tname(m.team))}`):m.type==='join'?`${esc(p?p.nick:'?')} joins ${esc(T.name)}`:m.type==='leave'?`${esc(p?p.nick:'?')} parts ways with ${esc(T.name)}`:m.type==='bench'?`${esc(p?p.nick:'?')} is benched`:m.type==='unbench'?`${esc(p?p.nick:'?')} returns to the lineup`:esc(m.type);
   return`<div class="row small" style="padding:5px 0;border-bottom:1px solid var(--line)">${flag(p&&p.country)}<span>${txt}</span><span class="sp"></span><span class="mut">${esc(fmtD(m.date))}</span></div>`;}).join('')||'<p class="mut">No transfers yet.</p>'}`;
 }else{
  const items=S.news.filter(n=>n.team===id||(n.pid&&T.roster.includes(n.pid))).slice(0,40);
  body=items.length?items.map(newsRow).join(''):'<p class="mut">No news about this team yet.</p>';
 }
 return`<section class="band"><div class="tp">${rankSidebar(id)}
 <div class="tmain"><div class="banner" style="--tc:${esc(T.color||'#777')}">${st.map(pid=>{const p=pl(pid);return`<a href="#player-${esc(pid)}" class="pc">${avatar(T.color,72)}<span>${flag(p.country)}${esc(p.nick)}</span></a>`;}).join('')||'<p class="mut">No starters.</p>'}</div>
  <div class="thead">${teamLogo(T,56)}<div><div class="mut small">${nation?flag(nation)+esc(cName(nation)):regionBadge(region)+esc(region)} · ${esc(region)} region</div><h1 style="font-size:34px">${esc(T.name)}</h1></div><span class="sp"></span><div class="mut small" style="text-align:right">Avg. age<br><b class="big" style="font-size:28px">${st.length?(st.reduce((s,p)=>s+ageOf(pl(p)),0)/st.length).toFixed(1):'–'}</b></div><button data-a="editTeam" data-id="${esc(id)}">Edit</button></div>
  <div class="trophies">${titles.length?titles.map(t=>`<a href="#ev-${esc(t.id)}" title="${esc(t.name)}">${trophyIcon(t.tier)}</a>`).join(''):'<span class="mut small">No titles yet</span>'}</div>
  <div class="tabs wide">${tabs.map(([k,l])=>`<button class="${k===tab?'on':''}" data-a="setTab" data-k="${k}">${l}</button>`).join('')}</div>
  <div class="card" style="border-top-left-radius:0;border-top-right-radius:0">${body}</div></div>
 <aside class="side"><div class="card"><h3>World ranking</h3><div class="row"><div><span class="big">${r.ranked?'#'+r.rank:'–'}</span><div class="mut small">world${r.ranked?' · #'+r.rrank+' '+esc(r.region):''}</div></div><span class="sp"></span><div style="text-align:right"><span class="big">${r.vrs??'–'}</span> ${r.ranked&&prevR?(prevR>r.rank?'<span style="color:var(--ok)">↑</span>':prevR<r.rank?'<span style="color:var(--hot)">↓</span>':''):''}<div class="mut small">points</div></div></div></div>
  <div class="card"><h3>History</h3>${lineChart(hist.map(h=>({d:h.d,v:h.rank,label:h.rank?'#'+h.rank:'unranked'})),{invert:true,label:'World ranking history'})}</div>
  <div class="card"><h3>Last 5 matches</h3><div class="l5">${last5.map(x=>{const o=x.m.ta===id?x.m.tb:x.m.ta,w=winnerOf(x.m)===id;return`<a href="#team-${esc(o)}" title="${esc(tname(o))} · ${esc(x.t.name)}">${teamLogo(tm(o),36)}<span class="wl ${w?'w':'l'}">${w?'W':'L'}</span></a>`;}).join('')||'<span class="mut small">None yet</span>'}</div></div>
  <div class="card"><h3>Prize money</h3><span class="big">${money(teamPlacements(id).filter(x=>x.t.status==='done'&&x.g).reduce((s,x)=>s+prizeFor(x.t,x.g.from,x.g.to),0))}</span><div class="mut small">all time</div></div></aside></div></section>`;
}

/* ---------- player profile ---------- */
function playerPage(id){
 const p=pl(id);if(!p)return`<section class="band"><div class="wrap card"><p>That player no longer exists.</p></div></section>`;
 const tab=UI.ptab||'overview',T=p.teamId&&tm(p.teamId),A=agg(yearF(VY))[id],all=(()=>{const f=()=>true;f.key='all';return agg(f)[id];})(),segs=careerSegments(id);
 const pr=poty(VY),pi=pr.findIndex(r=>r.id===id),era=ERA(),pu=era==='faceit'?p.pug.faceit:p.pug.esea;
 const tabs=[['overview','Overview'],['career','Career'],['matches','Matches'],['achievements','Achievements'],['pugs',ERAN()]];
 let body='';
 if(tab==='overview'){
  const evs=all?Object.entries(all.ev).map(([tid,e])=>({t:ev(tid),e})).filter(x=>x.t).sort((a,b)=>a.t.date<b.t.date?1:-1).slice(0,10):[];
  body=`<div class="stat" style="margin-top:0"><div><b>${A?A.maps:0}</b>maps ${VY}</div><div><b>${A?f2(A.rating):'–'}</b>rating</div><div><b>${A?f2(A.kd):'–'}</b>K/D</div><div><b>${A?f1(A.adr):'–'}</b>ADR</div><div><b>${A?f1(A.kastP)+'%':'–'}</b>KAST</div><div><b>${A?f1(A.hsP)+'%':'–'}</b>HS</div><div><b>${pi>=0&&pr[pi].ok?'#'+(pi+1):'–'}</b>POTY race</div></div>
  <h3 style="margin-top:18px">Skill over time</h3>${lineChart(p.hist.slice(-36).map(([ym,v])=>({d:ym+'-01',v})),{label:'Skill history'})}
  <h3 style="margin-top:14px">Recent events</h3>${evs.length?`<table><tbody>${evs.map(x=>`<tr><td>${tierTag(x.t.tier)}</td><td><a href="#ev-${esc(x.t.id)}">${esc(x.t.name)}</a></td><td class="n">${x.e.maps} maps</td><td class="n"><b>${f2(x.e.rs/x.e.R)}</b></td></tr>`).join('')}</tbody></table>`:'<p class="mut">No events played.</p>'}`;
 }else if(tab==='career'){
  body=`<table><thead><tr><th>Team</th><th>From</th><th>Until</th><th class="n">Time</th><th>How it ended</th></tr></thead><tbody>${segs.slice().reverse().map(s=>`<tr><td>${teamFlag(tm(s.team))}<a href="#team-${esc(s.team)}">${esc(tname(s.team))}</a>${s.bench.length?` <span class="pill" title="${esc(s.bench.map(b=>'Benched '+fmtD(b.from)+(b.to?' – '+fmtD(b.to):'')).join('; '))}">benched ${s.bench.length}×</span>`:''}</td><td class="small">${esc(fmtD(s.from))}</td><td class="small">${s.to?esc(fmtD(s.to)):'<b>Present</b>'}</td><td class="n">${spanText(s.from,s.to)}</td><td class="mut small">${s.end==='transfer'?'Transferred':s.end==='leave'?'Released / left':s.end==='retire'?'Retired':''}</td></tr>`).join('')||'<tr><td colspan="5" class="mut">No team history yet.</td></tr>'}</tbody></table>
  ${p.retired?`<p><b>Retired</b> on ${esc(fmtD(p.retired))}.</p>`:''}<h3 style="margin-top:16px">By season</h3>
  <table><thead><tr><th>Year</th><th class="n">Maps</th><th class="n">Rating</th><th class="n">K/D</th><th class="n">ADR</th><th class="n">POTY</th></tr></thead><tbody>${years().map(y=>{const a=agg(yearF(y))[id];if(!a)return'';const r=poty(y),i=r.findIndex(x=>x.id===id);return`<tr><td>${y}</td><td class="n">${a.maps}</td><td class="n"><b>${f2(a.rating)}</b></td><td class="n">${f2(a.kd)}</td><td class="n">${f1(a.adr)}</td><td class="n">${i>=0&&r[i].ok?'#'+(i+1):'–'}</td></tr>`;}).join('')}</tbody></table>`;
 }else if(tab==='matches'){
  const rows=[];S.tournaments.forEach(t=>t.stages.forEach((s,si)=>s.matches.forEach(m=>{if(!winnerOf(m)||!playable(m))return;const mine=(m.la||[]).includes(id)?m.ta:(m.lb||[]).includes(id)?m.tb:null;if(!mine)return;rows.push({t,s,si,m,mine,day:matchDay(t,si,m),r:matchRating(m,id)});})));
  rows.sort((a,b)=>b.day-a.day);
  body=rows.length?`<table><tbody>${rows.slice(0,40).map(x=>{const o=x.m.ta===x.mine?x.m.tb:x.m.ta,[a,b]=seriesScore(x.m),sc=x.m.ta===x.mine?[a,b]:[b,a],w=winnerOf(x.m)===x.mine;
   return`<tr class="click" data-a="openMatch" data-t="${esc(x.t.id)}" data-s="${x.si}" data-m="${esc(x.m.id)}"><td class="mut small">${esc(fmtD(fromDn(x.day)))}</td><td>${esc(tname(x.mine))} <span class="mut">vs</span> ${teamFlag(tm(o))}${esc(tname(o))}<div class="mut small">${esc(x.t.name)}</div></td><td class="n"><b style="color:${w?'var(--ok)':'var(--hot)'}">${sc[0]}–${sc[1]}</b></td><td class="n">${x.r?f2(x.r.r)+' <span class="mut small">'+x.r.k+'–'+x.r.d+'</span>':'–'}</td></tr>`;}).join('')}</tbody></table>`:'<p class="mut">No matches played yet.</p>';
 }else if(tab==='achievements'){
  const titles=all?Object.entries(all.ev).map(([tid,e])=>({t:ev(tid),e})).filter(x=>x.t&&x.t.status==='done'&&e2place(x.t,x.e.team)===1):[];
  const mvps=years().flatMap(y=>poty(y).flatMap(r=>r.id===id?r.br.filter(b=>b.mvp).map(b=>b.t):[]));
  const potys=years().map(y=>{const r=poty(y),i=r.findIndex(x=>x.id===id);return i>=0&&r[i].ok&&i<20?{y,i:i+1}:null;}).filter(Boolean);
  body=`<h3>Titles (${titles.length})</h3>${titles.map(x=>`<div class="row small" style="padding:3px 0">${trophyIcon(x.t.tier)}<a href="#ev-${esc(x.t.id)}">${esc(x.t.name)}</a><span class="mut">with ${esc(tname(x.e.team))} · ${esc(fmtD(x.t.date))}</span></div>`).join('')||'<p class="mut">None yet.</p>'}
  <h3 style="margin-top:14px">Event MVPs (${mvps.length})</h3>${mvps.map(t=>`<div class="small">${tierTag(t.tier)} <a href="#ev-${esc(t.id)}">${esc(t.name)}</a></div>`).join('')||'<p class="mut">None yet.</p>'}
  <h3 style="margin-top:14px">Player of the Year</h3>${potys.map(x=>`<div class="small">${x.y}: <b>#${x.i}</b></div>`).join('')||'<p class="mut">Not in a top 20 yet.</p>'}`;
 }else{
  body=pugCard(p);
 }
 return`<section class="band"><div class="wrap"><div class="phead">${avatar(T?T.color:'#888',96)}<div><div class="mut">${flag(p.country)}${esc(cName(p.country))}${p.name?' · '+esc(p.name):''}</div><h1>${esc(p.nick)}${id===S.career.pid?' <span style="color:var(--hot)">★</span>':''}</h1>
  <div class="row small" style="margin-top:6px">${T?`${teamLogo(T,26)}<a href="#team-${esc(T.id)}"><b>${esc(T.name)}</b></a>${benchOf(T).includes(id)?' <span class="pill">Benched</span>':''}`:p.retired?'<span class="pill">Retired</span>':'<span class="pill">Free agent</span>'}<span>${esc(p.role)}</span><span>${ageOf(p)} years old</span>${pugBadge(p)}${p.recognized?'<span class="pill live">Scouted</span>':''}</div></div><span class="sp"></span>
  <div class="meters"><div><span class="mut small">Skill</span><div class="meter"><i style="width:${clamp(p.bot.skill,0,100)}%"></i></div><b>${Math.round(p.bot.skill)}</b></div><div><span class="mut small">Potential</span><div class="meter pot"><i style="width:${clamp(p.potential,0,100)}%"></i></div><b>${esc(POT_LABEL(p))}</b></div></div>
  <div class="row"><button data-a="editPlayer" data-id="${esc(id)}">Edit</button><button data-a="careerPick" data-id="${esc(id)}">${id===S.career.pid?'★ Your player':'★ Play as'}</button></div></div>
  <div class="tabs wide" style="margin-top:16px">${tabs.map(([k,l])=>`<button class="${k===tab?'on':''}" data-a="setPTab" data-k="${k}">${l}</button>`).join('')}</div>
  <div class="card" style="border-top-left-radius:0;border-top-right-radius:0">${body}</div></div></section>`;
}

/* ---------- pugs ---------- */
function pugCard(p){
 const f=p.pug.faceit,e=p.pug.esea;
 return`<div class="g2"><div><h3>FACEIT</h3><div class="row"><span class="lvl l${faceitLevel(f.elo)}" style="font-size:20px;width:40px;height:40px">${faceitLevel(f.elo)}</span><div><span class="big">${f.elo.toLocaleString('en-US')}</span><div class="mut small">Elo · peak ${(f.peak||f.elo).toLocaleString('en-US')}</div></div></div>
  <p class="small">${f.games} games · ${f.games?Math.round(f.wins/f.games*100):0}% wins · last: ${(f.last||[]).map(x=>`<b style="color:${x==='W'?'var(--ok)':'var(--hot)'}">${x}</b>`).join(' ')||'–'}</p></div>
 <div><h3>ESEA</h3><div class="row"><span class="lvl esea r${eseaRank(e.pts)[0]}" style="font-size:18px;width:44px;height:40px">${eseaRank(e.pts)}</span><div><span class="big">${e.rws?f2(e.rws):'–'}</span><div class="mut small">average RWS · ${e.pts} pts</div></div></div>
  <p class="small">${e.games} games · ${e.games?Math.round(e.wins/e.games*100):0}% wins · last: ${(e.last||[]).map(x=>`<b style="color:${x==='W'?'var(--ok)':'var(--hot)'}">${x}</b>`).join(' ')||'–'}</p></div></div>
 <p class="mut small">The ladder that counts follows the league's game: ESEA for 1.6, CZ and Source; FACEIT for CS:GO and CS2.</p>`;
}
function pugsView(){
 const era=ERA(),N=ERAN(),me=pl(S.career.pid),list=S.players.filter(p=>!p.retired).sort((a,b)=>pugVal(b)-pugVal(a)),q=UI.pq||'all';
 const shown=list.filter(p=>q==='all'||(q==='fa'?!p.teamId:q==='young'?ageOf(p)<=20:!!p.recognized)).slice(0,60);
 const scouted=list.filter(p=>!p.teamId&&p.recognized).slice(0,12);
 const last=UI.lastPug;
 return`<section class="band"><div class="wrap"><div class="row"><h1>${N} pugs</h1><span class="sp"></span><button data-a="pugWeekNow">Play a pug week</button></div>
 <p class="mut" style="max-width:780px">${era==='faceit'?'FACEIT levels run 1–10 by Elo; level 10 starts at 2,001. Unsigned players who stay above 2,600 Elo get noticed by teams.':'ESEA ranks run D- to A+, with G at the very top; ranks follow your pug points, and RWS shows your average impact per round. Unsigned players who reach 1,800 points (A+ or G) get noticed by teams.'} Pugs are played every week as time passes (switch this off in Settings). Young players who grind pugs develop a little faster.</p>
 <div class="g2" style="margin-top:14px"><div>
 ${me?`<div class="card"><div class="row"><h3 style="margin:0">★ ${esc(me.nick)}</h3>${pugBadge(me)}<span class="sp"></span><button class="pri" data-a="queuePug">Queue a pug</button></div>
  ${last&&last.mine?`<div class="small" style="margin-top:8px"><b style="color:${last.mine.won?'var(--ok)':'var(--hot)'}">${last.mine.won?'Win':'Loss'}</b> · ${era==='faceit'?(last.mine.d>0?'+':'')+last.mine.d+' Elo':(last.mine.d>0?'+':'')+last.mine.d+' pts, '+last.mine.rws+' RWS'} · performance ${f2(last.mine.perf)}
   <div class="mut">Your side: ${last.side.map(id=>esc(pl(id).nick)).join(', ')} · Opponents: ${last.opp.map(id=>esc(pl(id).nick)).join(', ')}</div></div>`:'<p class="mut small">Queue up to play a simulated pug with your player.</p>'}</div>`:'<div class="card"><p class="mut">Pick a career player to grind pugs yourself.</p></div>'}
 <div class="card"><div class="row"><h3 style="margin:0">Ladder</h3><span class="sp"></span><div class="tabs sm">${[['all','All'],['fa','Free agents'],['young','20 and under'],['scouted','Scouted']].map(([k,l])=>`<button class="${k===q?'on':''}" data-a="setPq" data-k="${k}">${l}</button>`).join('')}</div></div>
 <div class="scroll"><table><thead><tr><th class="n">#</th><th>Player</th><th>Team</th><th class="n">Age</th><th></th><th class="n">${era==='faceit'?'Elo':'Points'}</th><th class="n hide-s">${era==='faceit'?'Games':'RWS'}</th><th class="n hide-s">Win %</th></tr></thead><tbody>
 ${shown.map((p,i)=>{const u=era==='faceit'?p.pug.faceit:p.pug.esea;return`<tr class="click" data-a="go" data-v="player-${esc(p.id)}"><td class="n">${i+1}</td><td>${flag(p.country)}<b>${esc(p.nick)}</b>${p.id===S.career.pid?' <span style="color:var(--hot)">★</span>':''}${p.recognized?' <span class="pill live">Scouted</span>':''}</td><td class="small">${p.teamId&&tm(p.teamId)?esc(tm(p.teamId).tag||tm(p.teamId).name):'<span class="mut">FA</span>'}</td><td class="n">${ageOf(p)}</td><td>${pugBadge(p)}</td><td class="n"><b>${era==='faceit'?u.elo:u.pts}</b></td><td class="n hide-s">${era==='faceit'?u.games:(u.rws?f2(u.rws):'–')}</td><td class="n hide-s">${u.games?Math.round(u.wins/u.games*100)+'%':'–'}</td></tr>`;}).join('')}</tbody></table></div></div></div>
 <div><div class="card"><h3>Scouting report</h3>${scouted.length?scouted.map(p=>`<div class="row" style="padding:6px 0;border-bottom:1px solid var(--line)">${flag(p.country)}<a href="#player-${esc(p.id)}"><b>${esc(p.nick)}</b></a><span class="mut small">${ageOf(p)} · ${esc(p.role)} · potential ${esc(POT_LABEL(p).toLowerCase())}</span><span class="sp"></span>${pugBadge(p)}<button class="sm" data-a="editPlayer" data-id="${esc(p.id)}">Sign…</button></div>`).join(''):'<p class="mut">Nobody unsigned has broken through yet. Keep advancing time.</p>'}
 <p class="mut small">Sign a player by picking a team in the player editor, or add them from the team editor.</p></div>
 <div class="card"><h3>Grind tips</h3><p class="small mut">Unsigned players play about four pugs a week, players on teams about one, and your career player three. Pug wins earn Elo or points; strong performances on ESEA earn more because points follow RWS. ${S.settings.game==='cs16'||S.settings.game==='css'?'In this era, open LAN events in the style of the CPL are where unknowns made their name: create one with the "CPL-style open LAN" template.':''}</p></div></div></div>
 </div></section>`;
}

/* ---------- news ---------- */
const NEWS_KIND={transfer:'Transfer',retire:'Retirement',scout:'Scouting',youth:'Prospects',season:'Season',result:'Result',info:'News'};
function newsRow(n){return`<div class="news"><span class="mut small">${esc(fmtD(n.date))}</span><span class="pill">${esc(NEWS_KIND[n.kind]||'News')}</span><span>${n.pid&&pl(n.pid)?flag(pl(n.pid).country):''}${esc(n.text)}</span>${n.pid&&pl(n.pid)?`<a class="small" href="#player-${esc(n.pid)}">Profile</a>`:n.team&&tm(n.team)?`<a class="small" href="#team-${esc(n.team)}">Team</a>`:''}</div>`;}
function newsView(){const k=UI.nk||'all',list=S.news.filter(n=>k==='all'||n.kind===k).slice(0,200);
 return`<section class="band"><div class="wrap"><h1>News</h1><div class="tabs" style="margin:12px 0">${[['all','All'],['transfer','Transfers'],['result','Results'],['scout','Scouting'],['retire','Retirements'],['youth','Prospects']].map(([a,l])=>`<button class="${a===k?'on':''}" data-a="setNk" data-k="${a}">${l}</button>`).join('')}</div>
 <div class="card">${list.length?list.map(newsRow).join(''):'<p class="mut">Nothing yet. Transfers, results, scouting reports and retirements appear here as your world moves.</p>'}</div></div></section>`;}
