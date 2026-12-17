/* ---------- Articles ----------
 Stored small ({id,date,kind,ref}) and written from the world's data when opened, with seeded wording so an article
 always reads the same. The outlet, the bylines and how the site looks follow the era. */
const ART_MAX=1500;
const ART_KINDS={recap:'Event recap',preview:'Preview',transfer:'Transfer',retire:'Retirement',coach:'Coaching',month:'Form guide',mine:'Your player',history:'From the archives',year:'Year in review',record:'Record',pugseason:'Pugs'};
const ART_AUTH={early:['Mike "mkz" Doyle','Jonas "jnz" Berg','Petr "pk" Novák','Lee "dax" Hart','Rafael "rfl" Costa'],mid:['Tom "tmz" Ward','Anders "ando" Lind','Kasia "kas" Nowak','Danny "dnz" Reyes','Ilya "ily" Sorokin'],
 late:['Hannah Price','Mateus Silva','Oskar Wiik','Priya Raman','Luka Horvat','Sam "sammy" Cole']};
function artEra(iso){const y=yr(iso||today());return y<2009?'early':y<2016?'mid':'late';}
const artOutlet=iso=>{const e=artEra(iso);return e==='early'?'FragNation':e==='mid'?'ClutchWire':'The Frag Report';};
function srng(seed){let a=seed>>>0;return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};}
const hashS=s=>{let h=2166136261;for(const c of String(s))h=Math.imul(h^c.charCodeAt(0),16777619);return h>>>0;};
function genArt(kind,ref,o={}){const A=S.arts||(S.arts=[]);const key=kind+':'+JSON.stringify(ref);if(A.some(a=>a.key===key))return null;
 const a={id:'a'+uid(),key,date:o.date||today(),kind,ref,big:!!o.big};A.unshift(a);if(A.length>ART_MAX)A.length=ART_MAX;return a;}
const tl=id=>id&&tm(id)?`<a href="#team-${esc(id)}">${esc(tm(id).name)}</a>`:esc(tname(id)||'?');
const pll=id=>{const p=pl(id);return p?`<a href="#player-${esc(id)}">${esc(p.nick)}</a>`:'?';};
const pfull=id=>{const p=pl(id);if(!p)return'?';const nm=String(p.name||'').trim().split(/\s+/);return nm.length>1?`${esc(nm[0])} "${pll(id)}" ${esc(nm.slice(1).join(' '))}`:pll(id);};
const nthW=n=>['first','second','third','fourth','fifth','sixth','seventh','eighth','ninth','tenth'][n-1]||ordinal(n);
/** Peak viewers for an event, by era and tier: hundreds on HLTV proxies in 2003, millions on streams today. */
function artViewers(t,r){const y=yr(t.date),tier={Major:1,S:0.55,A:0.25,B:0.08,C:0.03}[t.tier]||0.03;
 const base=y<2006?6000:y<2010?25000:y<2013?120000:y<2016?900000:y<2020?1400000:2000000;return Math.round(base*tier*(0.7+r()*0.6)/50)*50;}
function artStream(y){return y<2005?'HLTV proxies':y<2010?'HLTV and SourceTV relays':y<2012?'own.tv and justin.tv':y<2018?'Twitch':y<2023?'Twitch and YouTube':'Twitch, YouTube and Kick';}
function finalOf(t,a,b){let best=null,bd=-1;const L=t.stages.length-1;(t.stages[L]||{matches:[]}).matches.forEach(m=>{if(!playable(m)||!winnerOf(m))return;if(![m.ta,m.tb].includes(a)||![m.ta,m.tb].includes(b))return;const d=matchDay(t,L,m);if(d>bd){bd=d;best=m;}});return best;}
function matchesOf(t,tid){const out=[];t.stages.forEach((s,si)=>s.matches.forEach(m=>{if(playable(m)&&winnerOf(m)&&[m.ta,m.tb].includes(tid))out.push({m,si,s,d:matchDay(t,si,m)});}));return out.sort((x,y)=>x.d-y.d);}
const scoreFor=(m,tid)=>{const[a,b]=seriesScore(m);return m.ta===tid?[a,b]:[b,a];};
function bestIn(m,iso){const P={};(m.maps||[]).forEach(mp=>{const R=(+mp.a||0)+(+mp.b||0);if(!R||!mp.stats)return;for(const pid in mp.stats){const st=mp.stats[pid];if(!st||blank(st.k))continue;const x=P[pid]||(P[pid]={pid,R:0,rs:0,k:0,d:0});x.R+=R;x.rs+=mapRating(st,R,iso)*R;x.k+=+st.k;x.d+=+st.d;}});
 const L=Object.values(P).map(x=>({...x,r:x.rs/x.R})).sort((a,b)=>b.r-a.r);return L[0]||null;}
function rankAt(tid,iso){const r=vrs(iso).find(x=>x.id===tid&&x.ranked);return r?r.rank:null;}
function eventTeams(t){return[...new Set(t.stages.flatMap(s=>s.teams||[]))].filter(Boolean);}
const pick_=(r,a)=>a[Math.floor(r()*a.length)];

/* ---- renderers: each returns {head, dek, body, hero, tags} or null ---- */
const ARTR={
 recap(a,r){const t=ev(a.ref.t);if(!t||t.status!=='done')return null;const st=tourStandings(t),W=st[0]&&st[0].teams[0],L=st[1]&&st[1].teams[0];if(!W)return null;
  const end=tourSpan(t).end,fin=L&&finalOf(t,W,L),[sw,sl]=fin?scoreFor(fin,W):[0,0],maj=t.tier==='Major',prev=S.tournaments.filter(x=>x!==t&&x.status==='done'&&tourSpan(x).end<end&&(tourStandings(x)[0]||{teams:[]}).teams[0]===W).length;
  const mvp=eventMvp(t),rows=eventMvpRows(t).filter(o=>o.ok).slice(0,5),sweep=sl===0&&sw>=2,close=sw-sl===1&&sw>=2;
  const head=sweep?`${tname(W)} sweep ${tname(L)} to win ${t.name}`:close?`${tname(W)} edge ${tname(L)} ${sw}–${sl} to take ${t.name}`:L?`${tname(W)} beat ${tname(L)} ${sw}–${sl} to win ${t.name}`:`${tname(W)} win ${t.name}`;
  const P=[];
  P.push(`${tl(W)} are ${maj?'the new Major champions':`champions of ${esc(t.name)}`}. ${L?`They beat ${tl(L)} ${sw}–${sl} in the final${t.lan?' on LAN':' online'} on ${esc(fmtD(end))}`:'They finished top of the standings'}, ${prev?`their ${nthW(prev+1)} title`:'the first title in the team\'s history'}${+t.prize?` and ${money(prizeFor(t,1,1))} in prize money`:''}.`);
  if(fin&&fin.maps){const ms=fin.maps.filter(mp=>!blank(mp.a)).map(mp=>{const w=(+mp.a>+mp.b)===(fin.ta===W);const s=fin.ta===W?[mp.a,mp.b]:[mp.b,mp.a];return`${esc(mapLabel(mp.map))} (${s[0]}–${s[1]}${w?'':`, to ${esc(tname(L))}`})`;});
   const star=bestIn(fin,end);P.push(`${pick_(r,['The final went','The series ran','It went'])} ${ms.join(', ')}. ${star?`${pll(star.pid)} was the best player on the server with a ${f2(star.r)} rating and ${star.k}–${star.d} over the series${pl(star.pid)&&pl(star.pid).teamId===L?', in a losing effort':''}.`:''}`);}
  const path=matchesOf(t,W).filter(x=>x.m!==fin).slice(-4);if(path.length)P.push(`On the way to the final they beat ${path.map(x=>{const o=x.m.ta===W?x.m.tb:x.m.ta,[a1,b1]=scoreFor(x.m,W);return winnerOf(x.m)===W?`${tl(o)} (${a1}–${b1})`:null;}).filter(Boolean).join(', ')||'everyone in front of them'}${path.some(x=>winnerOf(x.m)!==W)?`, despite a ${path.filter(x=>winnerOf(x.m)!==W).length===1?'loss':'couple of losses'} along the way`:''}.`);
  if(mvp){const p=pl(mvp.pid);P.push(`${pfull(mvp.pid)} was named MVP after a ${f2(mvp.rating)} rating over ${mvp.maps} maps${mvp.po?`, ${mvp.po} of them in the playoffs`:''}. ${pick_(r,[`${p&&p.role==='AWPer'?'The AWP':'The rifle'} did the talking all week.`,`Nobody had an answer for ${esc(p?p.nick:'him')} when it mattered.`,`It caps a big run of form.`,`${esc(tname(mvp.team))} leaned on ${p&&p.gender==='f'?'her':'him'} round after round.`])}`);}
  if(rows.length)P.push(`<table class="atab"><thead><tr><th>Top performers</th><th>Team</th><th class="n">Maps</th><th class="n">Rating</th></tr></thead><tbody>${rows.map(o=>`<tr><td>${flag(pl(o.pid)&&pl(o.pid).country)}${pll(o.pid)}</td><td>${esc(tname(o.team)||'')}</td><td class="n">${o.maps}</td><td class="n">${f2(o.rating)}</td></tr>`).join('')}</tbody></table>`);
  const T=eventTeams(t),start=t.date,dh=T.map(id=>({id,rk:rankAt(id,start),pl:(st.find(g=>g.teams.includes(id))||{}).from||99})).filter(x=>x.rk&&x.rk>12&&x.pl<=4).sort((a,b)=>b.rk-a.rk)[0];
  if(dh)P.push(`The story of the event outside the final: ${tl(dh.id)}, ranked ${ordinal(dh.rk)} coming in, made the top ${dh.pl<=2?'two':'four'}.`);
  if(REC){const br=REC.list.flatMap(rc=>rc.hist.filter(x=>x.ev===t.id&&rc.kind==='max').map(x=>({rc,x}))).slice(0,3);if(br.length)P.push(`Records fell, too: ${br.map(({rc,x})=>`${esc(rc.label.toLowerCase())} (${pll(x.who)}, ${recFmt(rc,x.v)})`).join('; ')}.`);}
  if(t.tier!=='C')P.push(`The final peaked at ${artViewers(t,r).toLocaleString('en-US')} viewers on ${artStream(yr(end))}.`);
  return{head,dek:mvp?`${pl(mvp.pid)?pl(mvp.pid).nick:'?'} named MVP; ${tname(W)} take ${+t.prize?money(prizeFor(t,1,1)):'the trophy'}`:`${t.name} wraps up`,body:P,hero:{team:W},tags:[t.name,tname(W),L&&tname(L)].filter(Boolean)};},
 preview(a,r){const t=ev(a.ref.t);if(!t)return null;const T=eventTeams(t);if(T.length<2)return null;const iso=a.date,rk=T.map(id=>({id,rk:rankAt(id,iso)||999})).sort((x,y)=>x.rk-y.rk);
  const fav=rk.slice(0,3),dh=rk.slice(3,10).map(x=>({...x,f:teamForm(x.id)})).sort((x,y)=>(y.f.n?y.f.w/y.f.n:0)-(x.f.n?x.f.w/x.f.n:0)).slice(0,2);
  const stars=T.flatMap(id=>(tm(id)?starters(tm(id)):[])).map(pid=>({pid,f:formStats(pid,iso,90)})).filter(x=>x.f&&x.f.maps>=12).sort((a1,b1)=>b1.f.rating-a1.f.rating).slice(0,3);
  const P=[`${esc(t.name)} starts on ${esc(fmtD(t.date))} with ${T.length} teams${t.lan?' on LAN':' online'}${+t.prize?` and ${money(+t.prize)} on the line`:''}. ${t.tier==='Major'?'It is a Major: the biggest event of the season.':t.tier==='S'?'It is one of the biggest events of the year.':''}`];
  P.push(`<b>Favourites.</b> ${fav.map((x,i)=>`${tl(x.id)}${x.rk<999?` (${ordinal(x.rk)})`:''}`).join(', ')}. ${pick_(r,[`${tname(fav[0].id)} come in as the team to beat.`,`On paper it is ${tname(fav[0].id)}'s to lose.`,`Most of the paddock expects ${tname(fav[0].id)} to go deep.`])}`);
  if(dh.length)P.push(`<b>Dark horses.</b> ${dh.map(x=>`${tl(x.id)} (${x.f.w}–${x.f.n-x.f.w} lately)`).join(' and ')} have the form to upset someone.`);
  if(stars.length)P.push(`<b>Players to watch.</b> ${stars.map(x=>`${pll(x.pid)} (${esc(tname(pl(x.pid).teamId)||'')}, ${f2(x.f.rating)} over the last three months)`).join(', ')}.`);
  P.push(`<b>Format.</b> ${t.stages.map(s=>`${esc(s.name)} (${esc(s.type==='swiss'?'Swiss':s.type==='gsl'?'GSL groups':s.type==='rr'?'round robin':s.type==='de'?'double elimination':'single elimination')}${s.bo?', best of '+s.bo:''})`).join(', then ')}.`);
  return{head:`${t.name} preview: ${tname(fav[0].id)} the team to beat`,dek:`${T.length} teams, ${t.lan?'LAN':'online'}, starts ${fmtD(t.date)}`,body:P,hero:{team:fav[0].id},tags:[t.name]};},
 transfer(a,r){const p=pl(a.ref.pid),T=tm(a.ref.team);if(!p||!T)return null;const F=a.ref.from&&tm(a.ref.from),f=formStats(p.id,a.date,90),age=Math.floor((dn(a.date)-dn(p.born||a.date))/365.25);
  const P=[`${tl(T.id)} have signed ${pfull(p.id)}${F?` from ${tl(F.id)}`:''}. The ${age}-year-old ${esc(cName(p.country))} ${esc(String(p.role||'player').toLowerCase())} ${pick_(r,['joins on a deal running through next season','arrives after weeks of talks','was the team\'s first choice'])}.`];
  if(f&&f.maps>=6)P.push(`${esc(p.nick)} has a ${f2(f.rating)} rating over ${f.maps} maps in the last three months${f.rating>=1.1?', some of the best form around':f.rating<0.95?', not the best spell, so it is a bet on the player rather than the numbers':''}.`);
  else P.push(`${esc(p.nick)} has barely played officially lately${p.pug&&pugVal(p)?`, but has been grinding ${ERAN()} with ${pugVal(p).toLocaleString('en-US')} ${ERA()==='faceit'?'Elo':'points'}`:''}.`);
  const L=teamLang(T),fl=fluency(p,L);if(fl<70)P.push(`There is a language question: the team plays in ${esc(langName(L))}, and ${esc(p.nick)} speaks it at ${Math.round(fl)}%. Comms will take time.`);
  const c=coachOf(T.id);if(c)P.push(`Coach ${`<a href="#coach-${esc(c.id)}">${esc(c.nick)}</a>`} ${pick_(r,['pushed for the signing','has a new piece to build around','gets the player he wanted'])}.`);
  P.push(`${esc(T.name)} now line up with ${starters(T).map(pll).join(', ')}.`);
  return{head:F?`${p.nick} leaves ${F.name} for ${T.name}`:`${T.name} sign ${p.nick}`,dek:`${p.role||'Player'} · ${cName(p.country)} · ${age}`,body:P,hero:{pid:p.id,team:T.id},tags:[T.name,p.nick]};},
 retire(a,r){const p=pl(a.ref.pid);if(!p)return null;const seg=careerSegments(p.id),teams=[...new Set(seg.map(s=>s.team))];const titles=S.tournaments.filter(t=>t.status==='done'&&(()=>{const g=tourStandings(t)[0],e=tourSpan(t).end;return g&&g.teams.some(id=>seg.some(s=>s.team===id&&s.from<=e&&(!s.to||s.to>=e)));})());
  const maj=titles.filter(t=>t.tier==='Major').length,A=agg(()=>true)[p.id],c=(S.coaches||[]).find(x=>x.pid===p.id),start=seg[0]&&seg[0].from;
  const P=[`${pfull(p.id)} has retired at ${Math.floor((dn(a.date)-dn(p.born||a.date))/365.25)}${start?`, ending a career of ${spanText(start,a.date)} that began on ${esc(fmtD(start))}`:''}.`];
  if(teams.length)P.push(`${esc(p.nick)} played for ${teams.map(tl).join(', ')}.`);
  P.push(titles.length?`The trophy cabinet: ${titles.length} title${titles.length>1?'s':''}${maj?`, ${maj} of them Major${maj>1?'s':''}`:''}, among them ${titles.slice(-3).map(t=>`<a href="#ev-${esc(t.id)}">${esc(t.name)}</a>`).join(', ')}.`:`There were no titles, ${pick_(r,['but plenty of respect','though not for lack of trying','the one thing missing from the career'])}.`);
  if(A&&A.maps)P.push(`In official matches: ${A.maps.toLocaleString('en-US')} maps, a ${f2(A.rating)} rating and ${(A.k||0).toLocaleString('en-US')} kills.`);
  if(REC){const held=REC.list.filter(rc=>rc.cur&&rc.cur.who===p.id&&rc.who==='p');if(held.length)P.push(`${p.gender==='f'?'She':'He'} leaves holding ${held.length} record${held.length>1?'s':''}: ${held.slice(0,4).map(rc=>esc(rc.label.toLowerCase())).join(', ')}.`);}
  if(c)P.push(c.teamId?`It is not goodbye: ${esc(p.nick)} moves straight into coaching at ${tl(c.teamId)}.`:`${esc(p.nick)} wants to coach next.`);
  return{head:`${p.nick} retires`,dek:titles.length?`${titles.length} title${titles.length>1?'s':''}${maj?`, ${maj} Major${maj>1?'s':''}`:''} in a ${teams.length}-team career`:`${teams.length}-team career comes to an end`,body:P,hero:{pid:p.id},tags:[p.nick]};},
 coach(a,r){const c=coachById(a.ref.c),T=tm(a.ref.team);if(!c||!T)return null;
  const P=[`${tl(T.id)} have appointed ${c.pid?pfull(c.pid):`<a href="#coach-${esc(c.id)}">${esc(c.nick)}</a>`} as coach.${c.pid?` The former player ${pick_(r,['swaps the server for the bench','makes the move off the server','starts a new chapter'])}.`:''}`,
   `${esc(c.nick)} is known for ${c.tac>=c.mot&&c.tac>=c.dev?'preparation and tactics':c.mot>=c.dev?'keeping a team together':'bringing young players through'}. ${fluency(c,teamLang(T))<70?`The language barrier will be a challenge early on: the team plays in ${esc(langName(teamLang(T)))}.`:''}`];
  return{head:`${T.name} appoint ${c.nick} as coach`,dek:`Tactics ${c.tac} · Motivation ${c.mot} · Development ${c.dev}`,body:P,hero:{team:T.id},tags:[T.name,c.nick]};},
 month(a,r){const to=a.ref.to,from=a.ref.from,days=dn(to)-dn(from);const L=S.players.filter(p=>!p.retired&&p.teamId).map(p=>({p,f:formStats(p.id,to,days)})).filter(x=>x.f&&x.f.maps>=12).sort((x,y)=>y.f.rating-x.f.rating).slice(0,10);if(L.length<3)return null;
  const top=L[0],mon=new Date(from+'T00:00:00Z').toLocaleString('en-US',{month:'long',timeZone:'UTC'});
  const P=[`${pfull(top.p.id)} is our player of the month for ${mon} after a ${f2(top.f.rating)} rating over ${top.f.maps} maps for ${tl(top.p.teamId)}.`,
   `<table class="atab"><thead><tr><th>#</th><th>Player</th><th>Team</th><th class="n">Maps</th><th class="n">Rating</th></tr></thead><tbody>${L.map((x,i)=>`<tr><td>${i+1}</td><td>${flag(x.p.country)}${pll(x.p.id)}</td><td>${esc(tname(x.p.teamId))}</td><td class="n">${x.f.maps}</td><td class="n">${f2(x.f.rating)}</td></tr>`).join('')}</tbody></table>`];
  const cold=S.players.filter(p=>!p.retired&&p.teamId).map(p=>({p,f:formStats(p.id,to,days)})).filter(x=>x.f&&x.f.maps>=12).sort((x,y)=>x.f.rating-y.f.rating)[0];
  if(cold)P.push(`At the other end, ${pll(cold.p.id)} (${f2(cold.f.rating)}) will want to forget ${mon}.`);
  return{head:`${mon} form guide: ${top.p.nick} leads the way`,dek:`The ten best players of the month, minimum 12 maps`,body:P,hero:{pid:top.p.id},tags:['Form guide']};},
 mine(a,r){const p=pl(a.ref.pid);if(!p)return null;const from=a.ref.from,to=a.ref.to,days=dn(to)-dn(from),f=formStats(p.id,to,days);
  const logs=['faceit','esea'].flatMap(e=>((p.pug&&p.pug[e]&&p.pug[e].log)||[]).filter(x=>x[0]>=from&&x[0]<to).map(x=>({e,x})));const mon=new Date(from+'T00:00:00Z').toLocaleString('en-US',{month:'long',timeZone:'UTC'});
  const moves=S.moves.filter(m=>m.pid===p.id&&m.date>=from&&m.date<to);if(!(f&&f.maps)&&!logs.length&&!moves.length)return null;
  const P=[`Here is how ${mon} went for ${pfull(p.id)}.`];
  if(f&&f.maps)P.push(`Officially: ${f.maps} maps with a ${f2(f.rating)} rating${p.teamId?` for ${tl(p.teamId)}`:''}. ${f.rating>=1.15?'A month to remember.':f.rating>=1?'Solid.':'Room to grow.'}`);
  if(logs.length){const w=logs.filter(o=>o.x[2]>o.x[3]).length,ch=logs.reduce((s2,o)=>s2+(+o.x[11]||0),0),best=logs.slice().sort((x,y)=>y.x[9]-x.x[9])[0];
   P.push(`In pugs: ${logs.length} games, ${w}–${logs.length-w}, ${ch>=0?'+':''}${ch} ${logs[0].e==='faceit'?'Elo':'points'}. The best game was ${best.x[4]}–${best.x[5]} on ${esc(mapLabel(best.x[1]))} (${f2(best.x[9]/100)}).`);}
  moves.forEach(m=>P.push(m.type==='join'||m.type==='transfer'?`Moved to ${tl(m.team)} on ${esc(fmtD(m.date))}.`:m.type==='leave'?`Left the team on ${esc(fmtD(m.date))}.`:''));
  return{head:`Your ${mon}: ${p.nick}`,dek:f&&f.maps?`${f.maps} maps · ${f2(f.rating)} rating`:`${logs.length} pugs`,body:P,hero:{pid:p.id},tags:[p.nick,'Your player']};},
 history(a,r){const iso=a.date,md=iso.slice(5),items=[];
  S.tournaments.forEach(t=>{if(t.status!=='done')return;const e=tourSpan(t).end,ya=yr(iso)-yr(e);if(ya<1)return;const dd=Math.abs(dn(String(yr(iso))+'-'+e.slice(5))-dn(iso));if(dd>3)return;const g=tourStandings(t)[0];if(!g)return;items.push({ya,t,w:g.teams[0],big:t.tier==='Major'?3:t.tier==='S'?2:t.tier==='A'?1:0});});
  items.sort((x,y)=>y.big-x.big||y.ya-x.ya);const L=items.filter(x=>x.big>=1).slice(0,5);if(!L.length)return null;
  const P=L.map(x=>`<b>${x.ya} year${x.ya>1?'s':''} ago</b> (${esc(fmtD(tourSpan(x.t).end))}): ${tl(x.w)} won <a href="#ev-${esc(x.t.id)}">${esc(x.t.name)}</a>${(()=>{const m=eventMvp(x.t);return m?`, with ${pll(m.pid)} as MVP`:'';})()}.`);
  P.push(`<span class="mut small">Where are they now? Click through to see which of these players are still active.</span>`);
  return{head:`From the archives: ${L[0].ya} year${L[0].ya>1?'s':''} since ${tname(L[0].w)} won ${L[0].t.name}`,dek:'This week in history',body:P,hero:{team:L[0].w},tags:['History']};},
 year(a,r){const y=a.ref.y,ts=S.tournaments.filter(t=>t.status==='done'&&yr(tourSpan(t).end)===y);if(!ts.length)return null;const win=t=>(tourStandings(t)[0]||{teams:[]}).teams[0];
  const majors=ts.filter(t=>t.tier==='Major'),cnt={};ts.forEach(t=>{const w=win(t);if(w)cnt[w]=(cnt[w]||0)+1;});const most=Object.entries(cnt).sort((x,z)=>z[1]-x[1])[0],P=[];
  P.push(`${y} in one paragraph: ${ts.length} events, ${Object.keys(cnt).length} different champions${most?`, and ${tl(most[0])} winning the most (${most[1]})`:''}.`);
  if(majors.length)P.push(`<b>The Major${majors.length>1?'s':''}.</b> ${majors.map(t=>`${tl(win(t))} won <a href="#ev-${esc(t.id)}">${esc(t.name)}</a>`).join('; ')}.`);
  const pt=poty(y);if(pt&&pt.length)P.push(`<b>Player of the Year.</b> ${pfull(pt[0].id)} tops our list, ahead of ${pt.slice(1,5).map(x=>pll(x.id)).join(', ')}. <a href="#poty">The full top 20</a>.`);
  const mv=S.moves.filter(m=>m.type==='transfer'&&yr(m.date)===y).map(m=>({m,o:pl(m.pid)?ovr(pl(m.pid)):0})).sort((x,z)=>z.o-x.o).slice(0,4);
  if(mv.length)P.push(`<b>Biggest moves.</b> ${mv.map(({m})=>`${pll(m.pid)} to ${tl(m.team)}`).join(', ')}.`);
  const ret=S.players.filter(p=>p.retired&&yr(p.retired)===y).sort((x,z)=>ovr(z)-ovr(x)).slice(0,4);if(ret.length)P.push(`<b>Farewells.</b> ${ret.map(p=>pll(p.id)).join(', ')} retired.`);
  if(REC){const br=REC.list.reduce((s2,rc)=>s2+rc.hist.filter((x,i)=>i>0&&x.date&&yr(x.date)===y).length,0);if(br)P.push(`<b>Records.</b> ${br} records were broken during the year. <a href="#records">See them all</a>.`);}
  return{head:`${y} in review`,dek:most?`${tname(most[0])}'s year`:'The year that was',body:P,hero:{team:most&&most[0]},tags:[String(y)],big:true};},
 record(a,r){const rc=REC&&REC.by[a.ref.id],p=pl(a.ref.pid),t=ev(a.ref.t);if(!rc||!p)return null;
  return{head:`${p.nick} sets the record for ${rc.label.charAt(0).toLowerCase()+rc.label.slice(1)}`,dek:`${recFmt(rc,a.ref.v)}, beating ${recFmt(rc,a.ref.old)}`,
   body:[`${pfull(p.id)} set a new record${t?` at <a href="#ev-${esc(t.id)}">${esc(t.name)}</a>`:''}: ${esc(rc.label.toLowerCase())}, ${recFmt(rc,a.ref.v)}. The old mark was ${recFmt(rc,a.ref.old)}.`,`<a href="#records">See the full history of the record</a>.`],hero:{pid:p.id},tags:['Records']};},
 pugseason(a,r){const h=(S.pugHistory||[]).find(x=>x.key===a.ref.key);if(!h||!h.top||!h.top.length)return null;const F=h.era==='faceit',w=h.top[0];
  return{head:`${w.nick} finishes ${h.label} as world #1`,dek:`${w.val.toLocaleString('en-US')} ${F?'Elo':'points'}, ${w.w}–${w.g-w.w}`,
   body:[`${pll(w.pid)} ends ${esc(h.label)} on top of the world ${F?'FACEIT':'ESEA'} ladder with ${w.val.toLocaleString('en-US')} ${F?'Elo':'points'}.`,`<table class="atab"><tbody>${h.top.slice(0,10).map((x,i)=>`<tr><td>${i+1}</td><td>${flag(x.country)}${pll(x.pid)}</td><td class="n">${x.val}</td><td class="n mut">${x.w}–${x.g-x.w}</td></tr>`).join('')}</tbody></table>`,
    `Regional champions: ${REGIONS.map(R=>h.reg&&h.reg[R]&&h.reg[R][0]?`${esc(R)}: ${pll(h.reg[R][0].pid)}`:null).filter(Boolean).join(' · ')}.`],hero:{pid:w.pid},tags:['Pugs']};}
};
function artRender(a){const k='art'+a.id+'|'+(REC?1:0);if(CACHE.has(k))return CACHE.get(k);let o=null;try{o=ARTR[a.kind]&&ARTR[a.kind](a,srng(hashS(a.id)));}catch(e){console.warn('article',a.kind,e);}CACHE.set(k,o);return o;}
function artHero(o,size){if(!o||!o.hero)return'';if(o.hero.pid&&pl(o.hero.pid))return`<span class="ahero">${photo(pl(o.hero.pid),size)}</span>`;const T=o.hero.team&&tm(o.hero.team);return T?`<span class="ahero">${teamLogo(T,size)}</span>`:'';}
function artByline(a){const r=srng(hashS(a.id+'by')),au=pick_(r,ART_AUTH[artEra(a.date)]),e=artEra(a.date),cm=Math.floor(r()*(e==='early'?40:e==='mid'?180:600));
 return e==='early'?`Posted by <b>${esc(au)}</b> on ${esc(fmtD(a.date))} | Comments (${cm})`:e==='mid'?`${esc(au)} · ${esc(fmtD(a.date))} · ${cm} comments`:`By ${esc(au)} · ${esc(fmtD(a.date))} · ${Math.max(2,Math.round(2+r()*5))} min read`;}

/* ---- generation hooks ---- */
function artDaily(iso){if(!S.tournaments.length)return;
 for(const t of S.tournaments){if(t.status==='upcoming'&&['Major','S','A'].includes(t.tier)&&dn(t.date)-dn(iso)===3)genArt('preview',{t:t.id},{date:iso,big:t.tier!=='A'});}
 if(new Date(iso+'T00:00:00Z').getUTCDay()===1){const a={id:'probe',date:iso,kind:'history',ref:{}};if(ARTR.history(a,srng(1)))genArt('history',{d:iso},{date:iso});}
 if(iso.slice(5)==='01-02'&&ARTR.year({id:'probe',date:iso,kind:'year',ref:{y:yr(iso)-1}},srng(1)))genArt('year',{y:yr(iso)-1},{date:iso,big:true});}
function artMonthly(newIso){const to=newIso,from=fromDn(dn(newIso)-1).slice(0,8)+'01';genArt('month',{from,to},{date:newIso});
 if(S.career&&S.career.pid){const p=pl(S.career.pid);if(p){const a={id:'probe',date:newIso,kind:'mine',ref:{pid:p.id,from,to}};if(ARTR.mine(a,srng(1)))genArt('mine',{pid:p.id,from,to},{date:newIso});}}}
const artNotable=(pid,team)=>{const p=pl(pid),rk=rankAt(team,today());return(rk&&rk<=30)||(p&&ovr(p)>=150);};

/* ---- the News page ---- */
function artCard(a,big){const o=artRender(a);if(!o)return'';return`<a class="acard${big?' big':''}" href="#art-${esc(a.id)}">${artHero(o,big?96:52)}<div><span class="akind">${esc(ART_KINDS[a.kind]||'News')}</span><b class="ah">${esc(o.head)}</b>${big||o.dek?`<span class="ad">${esc(o.dek||'')}</span>`:''}<span class="mut small">${esc(fmtD(a.date))}</span></div></a>`;}
function artPage(id){const a=(S.arts||[]).find(x=>x.id===id),o=a&&artRender(a);if(!o)return`<section class="band"><div class="wrap card"><p>This article isn't available any more.</p><a href="#news">Back to news</a></div></section>`;
 const more=(S.arts||[]).filter(x=>x!==a&&x.kind===a.kind).slice(0,4);
 return`<section class="band art-${artEra(a.date)}"><div class="wrap"><div class="artwrap"><article class="card artc"><div class="aoutlet">${esc(artOutlet(a.date))}</div><span class="akind">${esc(ART_KINDS[a.kind]||'News')}</span><h1 class="ahead">${esc(o.head)}</h1>${o.dek?`<p class="adek">${esc(o.dek)}</p>`:''}
 <div class="aby mut small">${artByline(a)}</div><div class="abody">${artHero(o,120)}${o.body.map(x=>x.startsWith('<table')?x:`<p>${x}</p>`).join('')}</div>
 ${o.tags&&o.tags.length?`<div class="row small" style="gap:6px;margin-top:14px">${o.tags.map(t=>`<span class="pill">${esc(t)}</span>`).join('')}</div>`:''}</article>
 <aside>${more.length?`<div class="card"><h3>More ${esc((ART_KINDS[a.kind]||'news').toLowerCase())}</h3>${more.map(x=>artCard(x)).join('')}</div>`:''}<div class="card"><a href="#news">← All news</a></div></aside></div></div></section>`;}
