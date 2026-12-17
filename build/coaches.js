/* ---------- Coaches ----------
 Coaches were rare in the 1.6 days (teams had a manager at most), common by the mid-2010s and standard from 2018.
 A coach has three ratings: Tactics (prep, veto, mid-round calls in timeouts), Motivation (keeping heads up) and
 Development (how fast young players improve). A coach who doesn't speak the team's language gets half the effect.
 Retired players can move into coaching; in-game leaders and decorated players are the most likely to. */
const coachP=y=>y<2006?0.12:y<2010?0.25:y<2013?0.4:y<2015?0.6:y<2018?0.82:0.95;
const COACH_ROLE={IGL:1.35,Support:1.1,Lurker:1,Rifler:0.9,Entry:0.85,AWPer:0.9};
function coachOf(tid){return tid?(S.coaches||[]).find(c=>c.teamId===tid&&!c.retired)||null:null;}
function coachAt(tid,iso){return(S.coaches||[]).find(c=>(c.hist||[]).some(h=>h.team===tid&&h.from<=iso&&(!h.to||h.to>iso)))||null;}
const coachById=id=>(S.coaches||[]).find(c=>c.id===id)||null;
const coachOvr=c=>Math.round((+c.tac*1.2+ +c.mot+ +c.dev*0.8)/3);
const coachAge=c=>c.born?Math.floor((dn(today())-dn(c.born))/365.25):null;
function newCoach(o){const c={id:'c'+uid(),teamId:null,hist:[],titles:0,...o};(S.coaches||(S.coaches=[])).push(c);return c;}
function genCoach(region){const c=pickCountry(region||pickRegion()),rn=realName(c),age=rnd(27,47);
 return newCoach({nick:uniqueNick(c,rn),name:rn,country:c,born:fromDn(dn(today())-Math.round(age*365.25)),tac:Math.round(clamp(rnd(35,82)+rnd(-6,6),20,95)),mot:Math.round(rnd(35,85)),dev:Math.round(rnd(30,85))});}
function endSpell(c,iso){const h=(c.hist||[]).find(x=>!x.to);if(h)h.to=iso||today();c.teamId=null;}
/** Puts a coach in charge of a team; the team's old coach leaves. */
function hireCoach(cid,tid,o={}){const c=coachById(cid),T=tm(tid);if(!c||!T)return;const old=coachOf(tid);if(old===c)return;
 if(old){endSpell(old);if(!o.silent)addNews(`${T.name} part ways with coach ${old.nick}`,'transfer',{team:tid});}
 if(c.teamId){const from=tm(c.teamId);endSpell(c);if(from&&!o.silent)addNews(`${from.name} lose coach ${c.nick} to ${T.name}`,'transfer',{team:from.id});}
 c.teamId=tid;c.hist.push({team:tid,from:o.from||today()});
 if(!o.silent)addNews(o.news||`${T.name} hire ${c.nick} as coach`,'transfer',{team:tid,coach:c.id});}
function releaseCoach(cid,why){const c=coachById(cid);if(!c||!c.teamId)return;const T=tm(c.teamId);endSpell(c);if(T)addNews(why||`${T.name} part ways with coach ${c.nick}`,'transfer',{team:T.id,coach:c.id});}
/** A new world (or an older save) gets coaches in proportion to the era. */
function seedCoaches(){if(S.coachV===1||!S.teams.length)return;S.coachV=1;S.coaches=S.coaches||[];const y=yr(today()),from=S.worldStart||today();
 const order=vrs(today()).filter(x=>x.ranked).map(x=>x.id);
 S.teams.forEach(T=>{const rk=order.indexOf(T.id),top=rk>=0&&rk<20?1.25:rk>=0&&rk<60?1:0.7,acad=T.kind==='academy'?0.6:1;if(coachOf(T.id)||Math.random()>coachP(y)*top*acad)return;
  const c=genCoach(teamRegion(T));hireCoach(c.id,T.id,{silent:true,from});});
 const free=Math.max(4,Math.round(S.teams.length*0.2));for(let i=0;i<free;i++)genCoach();}
/** Called when a player retires (before they leave their team): some move into coaching. */
function coachFromRetiree(p,teamId){const y=yr(today()),tl=(typeof teamTitles==='function'&&S.moves)?0:0;
 const titles=S.tournaments.filter(t=>t.status==='done'&&(()=>{const g=tourStandings(t)[0];return g&&g.from===1&&g.teams.some(id=>careerSegments(p.id).some(s=>s.team===id&&s.from<=t.date&&(!s.to||s.to>=t.date)));})()).length;
 const ch=clamp((0.18+(p.role==='IGL'?0.3:0)+Math.min(0.2,titles*0.05)+(+p.bot.teamwork>70?0.08:0))*(0.6+coachP(y)*0.6),0,0.85);if(Math.random()>ch)return null;
 const k=COACH_ROLE[p.role]||1,tw=+p.bot.teamwork||50;
 const c=newCoach({pid:p.id,nick:p.nick,name:p.name,country:p.country,born:p.born,gender:p.gender,tac:Math.round(clamp(rnd(40,72)*k+titles*1.5,25,96)),mot:Math.round(clamp(tw*0.6+rnd(15,40),25,95)),dev:Math.round(clamp(rnd(30,80),20,95))});
 const T=teamId&&tm(teamId);
 if(T&&!coachOf(T.id)&&Math.random()<0.45)hireCoach(c.id,T.id,{news:`${p.nick} retires and moves straight into the coaching role at ${T.name}`});
 else addNews(`${p.nick} hangs up the mouse and wants to coach`,'retire',{pid:p.id,coach:c.id});
 return c;}
/** Monthly: coaches get hired, sacked and retire. */
function coachMonth(){seedCoaches();const y=yr(today()),free=()=>(S.coaches||[]).filter(c=>!c.teamId&&!c.retired);
 (S.coaches||[]).forEach(c=>{if(c.retired)return;const a=coachAge(c);if(a!=null&&a>=55&&Math.random()<(a-50)*0.01){if(c.teamId)releaseCoach(c.id,`Coach ${c.nick} retires from ${tname(c.teamId)}`);c.retired=today();}});
 S.teams.forEach(T=>{const c=coachOf(T.id);
  if(c){const h=c.hist[c.hist.length-1],months=(dn(today())-dn(h.from))/30.4,f=teamForm(T.id);if(months>=4&&f.n>=8&&f.w/f.n<0.35&&Math.random()<0.22)releaseCoach(c.id,`${T.name} sack coach ${c.nick} after a ${f.w}–${f.n-f.w} run`);return;}
  if(Math.random()>coachP(y)*0.3)return;const L=teamLang(T),reg=teamRegion(T);
  let best=free().map(c=>({c,s:coachOvr(c)+(fluency(c,L)>=70?10:-15)+(cRegion(c.country)===reg?5:0)+rnd(-8,8)})).sort((a,b)=>b.s-a.s)[0];
  if(!best||best.s<45){if(Math.random()<0.5)return;best={c:genCoach(reg)};}
  hireCoach(best.c.id,T.id);});}
/** Strength bonus for a team's players in a map: tactics count most, then motivation. Up to about +2% round win. */
function coachBoost(tid){const c=coachOf(tid);if(!c)return 0;const T=tm(tid),f=T&&fluency(c,teamLang(T))>=70?1:0.5;return f*((+c.tac-50)*0.00026+(+c.mot-50)*0.00012);}
/** Development multiplier for young players' growth. */
function coachDev(tid){const c=coachOf(tid);return c?1+(+c.dev-50)/200:1;}
function coachTitles(c){let n=0;S.tournaments.forEach(t=>{if(t.status!=='done')return;const g=tourStandings(t)[0];if(!g||g.from!==1||g.teams.length!==1)return;const end=tourSpan(t).end,tid=g.teams[0];if((c.hist||[]).some(h=>h.team===tid&&h.from<=end&&(!h.to||h.to>=end)))n++;});return n;}
function coachBar(l,v){return`<div class="cbar"><span>${l}</span><i><b style="width:${clamp(+v,0,100)}%"></b></i><span class="n">${Math.round(v)}</span></div>`;}
function coachCard(tid){const c=coachOf(tid);if(!c)return`<div class="card"><h3>Coach</h3><p class="mut small">No coach. ${yr(today())<2010?'Most teams in this era play without one.':'Most teams at this level have one.'}</p></div>`;
 const T=tm(tid),f=fluency(c,teamLang(T)),h=c.hist[c.hist.length-1];
 return`<div class="card"><h3>Coach</h3><div class="row">${flag(c.country)}<a href="#coach-${esc(c.id)}"><b>${esc(c.nick)}</b></a><span class="mut small">${esc(c.name||'')}${coachAge(c)!=null?' · '+coachAge(c):''} · since ${esc(fmtD(h.from))}</span>${c.pid?` <span class="pill" title="Former player">Ex-pro</span>`:''}</div>
 ${coachBar('Tactics',c.tac)}${coachBar('Motivation',c.mot)}${coachBar('Development',c.dev)}${f<70?`<p class="small" style="color:var(--hot)">Speaks ${Math.round(f)}% ${esc(langName(teamLang(T)))}, so only half of their work gets through.</p>`:''}</div>`;}
function coachPage(id){const c=coachById(id);if(!c)return`<section class="band"><div class="wrap card"><p>That coach doesn't exist.</p></div></section>`;const p=c.pid&&pl(c.pid);
 return`<section class="band"><div class="wrap"><div class="row"><h1>${flag(c.country)}${esc(c.nick)}</h1><span class="mut">${esc(c.name||'')}${coachAge(c)!=null?' · '+coachAge(c)+' years old':''}</span><span class="sp"></span><a class="btn" href="#coaches">All coaches</a></div>
 <div class="g2"><div><div class="card"><h3>${c.retired?'Retired coach':c.teamId?'Coach of '+`<a href="#team-${esc(c.teamId)}">${esc(tname(c.teamId))}</a>`:'Looking for a team'}</h3>${coachBar('Tactics',c.tac)}${coachBar('Motivation',c.mot)}${coachBar('Development',c.dev)}<p class="mut small">Overall ${coachOvr(c)} · speaks ${langChips(c)}</p>
 ${p?`<p>Played as <a href="#player-${esc(p.id)}">${esc(p.nick)}</a>${p.retired?' until '+esc(fmtD(p.retired)):''}.</p>`:'<p class="mut small">Never played at a high level.</p>'}</div></div>
 <div><div class="card"><h3>Coaching career</h3>${c.hist.length?`<table><tbody>${c.hist.slice().reverse().map(h=>`<tr><td>${teamLogo(tm(h.team)||{},18)} <a href="#team-${esc(h.team)}">${esc(tname(h.team)||'?')}</a></td><td class="small">${esc(fmtD(h.from))} – ${h.to?esc(fmtD(h.to)):'now'}</td><td class="small mut">${spanText(h.from,h.to||today())}</td></tr>`).join('')}</tbody></table>`:'<p class="mut">No jobs yet.</p>'}<p class="small">Titles as coach: <b>${coachTitles(c)}</b></p></div></div></div></div></section>`;}
function coachesView(){seedCoaches();const L=(S.coaches||[]).filter(c=>!c.retired).sort((a,b)=>(b.teamId?1:0)-(a.teamId?1:0)||coachOvr(b)-coachOvr(a));
 const row=c=>`<tr class="click" data-a="go" data-v="coach-${esc(c.id)}"><td>${flag(c.country)}<b>${esc(c.nick)}</b>${c.pid?' <span class="pill">Ex-pro</span>':''}</td><td>${c.teamId?`${esc(tname(c.teamId))}`:'<span class="mut">Free</span>'}</td><td class="n">${coachAge(c)??'–'}</td><td class="n">${c.tac}</td><td class="n">${c.mot}</td><td class="n">${c.dev}</td><td class="n"><b>${coachOvr(c)}</b></td></tr>`;
 return`<section class="band"><div class="wrap"><div class="row"><h1>Coaches</h1><span class="sp"></span><span class="mut small">${L.filter(c=>c.teamId).length} employed · ${L.filter(c=>!c.teamId).length} free</span><button data-a="newCoach">+ New coach</button></div>
 <p class="mut" style="max-width:780px">Coaches add tactics (prep, veto and timeouts), motivation and faster development for young players. A coach who doesn't speak the team's language gets half the effect. Retired players often move into coaching, in-game leaders most of all. Teams without one hire from the free pool; teams on a bad run sack theirs.</p>
 <div class="card scroll"><table><thead><tr><th>Coach</th><th>Team</th><th class="n">Age</th><th class="n">Tactics</th><th class="n">Motivation</th><th class="n">Development</th><th class="n">Overall</th></tr></thead><tbody>${L.map(row).join('')||'<tr><td colspan="7" class="mut">No coaches yet.</td></tr>'}</tbody></table></div></div></section>`;}
