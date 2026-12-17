/* ---------- the daily analyst desk ----------
 Each day of a live event the desk looks back at yesterday, checks everyone's predictions, picks today's series, runs the
 stat leaders, the title odds, the event MVP race and the Player of the Year race. Picks are made every morning for every
 event whether or not you watch, so the panel's records are real. */
function showVoices(t){const D=eventStaff(t),ids=[...(D.analyst||[]),...(D.caster||[]).slice(0,2)].filter((x,i,a)=>a.indexOf(x)===i),L=ids.map(talById).filter(Boolean);
 if(L.length)return L.slice(0,4);const W=W_CAST[artEra(today())]||[];return W.slice(0,2).map((w,i)=>({id:'wc'+i,nick:w[0],name:'',style:i?'analytical':'calm',country:'',roles:['caster']}));}
const matchOdds=(ta,tb)=>{const f=id=>{const x=teamForm(id);return x.n?(x.w/x.n-0.5)*6:0;};return 1/(1+Math.exp(-((ovrT(ta)+f(ta))-(ovrT(tb)+f(tb)))/5.5));};
function talLeans(c,id){if(!c||!c.country)return 0;const T=tm(id);if(!T)return 0;let s=0;if(c.ex&&c.ex.teams&&c.ex.teams.includes(id))s+=0.12;s+=starters(T).filter(p=>pl(p)&&lc(pl(p).country)===lc(c.country)).length*0.03;return s;}
/** Everyone on the panel picks today's series. Stored on the event so the records can be checked later. */
function showPicks(t,iso){const P=t.preds||(t.preds={}),V=showVoices(t);
 t.stages.forEach((s,si)=>s.matches.forEach(m=>{if(!playable(m)||winnerOf(m)||P[m.id]||!m.ta||!m.tb)return;const d=matchDay(t,si,m);if(d!==dn(iso))return;
  const r=srng(hashS(m.id+'pick')),pa=matchOdds(m.ta,m.tb),o={date:iso,pa:+pa.toFixed(3),by:{}};
  V.forEach(c=>{let q=pa+talLeans(c,m.ta)-talLeans(c,m.tb);if(c.style==='hype')q=q+(q>0.5?-0.12:0.12);if(c.style==='jokester')q=0.5+(q-0.5)*0.5;q+=(r()-0.5)*0.22;o.by[c.id]=q>=0.5?m.ta:m.tb;});P[m.id]=o;}));}
function showRecord(t,cid){let w=0,l=0;const P=t.preds||{};t.stages.forEach(s=>s.matches.forEach(m=>{const p=P[m.id],x=winnerOf(m);if(!p||!x||!p.by[cid])return;p.by[cid]===x?w++:l++;}));return{w,l};}
function teamAlive(t,id){if(t.status==='done')return false;if(nextMatchFor(t,id))return true;const li=t.stages.findIndex(s=>s.status==='live');
 if(li<0)return t.entries.some(e=>e.teamId===id)||t.stages.some(s=>(s.teams||[]).includes(id));const s=t.stages[li];
 if(s.type==='swiss'){const r=swissRec(s)[id];if(r&&r.l<+s.cfg.losses&&r.w<+s.cfg.wins)return true;if(r&&r.w>=+s.cfg.wins)return li<t.stages.length-1;}
 if(stageResult(s).adv.includes(id)&&li<t.stages.length-1)return true;return t.entries.some(e=>e.teamId===id&&+e.stage>li);}
function titleOdds(t){const ids=evParticipants(t).filter(id=>teamAlive(t,id));if(!ids.length)return[];const mean=ids.reduce((a,id)=>a+ovrT(id),0)/ids.length;
 const w=ids.map(id=>{const f=teamForm(id);return{id,w:Math.exp((ovrT(id)-mean)/4.5+(f.n?(f.w/f.n-0.5)*0.8:0))};}),tot=w.reduce((a,x)=>a+x.w,0);return w.map(x=>({id:x.id,p:x.w/tot})).sort((a,b)=>b.p-a.p);}
function showData(t,iso){const key='show'+t.id+iso;if(CACHE.has(key))return CACHE.get(key);showPicks(t,iso);const day=dn(iso),V=showVoices(t),r=srng(hashS(t.id+iso+'show'));
 const yest=[],todayM=[];t.stages.forEach((s,si)=>s.matches.forEach(m=>{if(!playable(m)||!m.ta||!m.tb)return;const d=matchDay(t,si,m);if(d===day-1&&winnerOf(m))yest.push({m,si});if(d===day&&!winnerOf(m))todayM.push({m,si});}));
 const out={t,iso,V,yest,todayM,odds:titleOdds(t).slice(0,6),mvp:eventMvpRows(t).filter(o=>o.maps>=2).slice(0,5),poty:poty(yr(iso)).filter(x=>x.ok).slice(0,5),lead:eventLeaders(t),rec:V.map(c=>({c,...showRecord(t,c.id)})),r,
  dayN:Math.max(1,day-dn(t.date)+1)};CACHE.set(key,out);return out;}
function showScript(D){const{t,V,r}=D,L=[],P=x=>pick_(r,x),nk=id=>pl(id)?pl(id).nick:'?',v=i=>V[i%V.length],say=(i,txt)=>{if(txt)L.push({c:v(i),txt});},tn=tname;
 const hello=r()<0.5?'Good morning':'Welcome back';
 say(0,`${hello}, and welcome to the desk for day ${D.dayN} of ${t.name}. ${V.length>1?`With me, ${V.slice(1).map(c=>c.nick).join(' and ')}.`:''}`);
 // yesterday
 if(D.yest.length){say(0,`Let's start with yesterday. ${D.yest.length} series were played.`);
  D.yest.slice(0,5).forEach(({m},i)=>{const w=winnerOf(m),l=w===m.ta?m.tb:m.ta,sc=seriesScore(m),f=matchFate(t,m,l),up=ovrT(w)<ovrT(l)-3,best=bestIn(m,D.iso);
   say(i+1,`${tn(w)} beat ${tn(l)} ${Math.max(...sc)}–${Math.min(...sc)}.${up?' '+P(['That one surprised a lot of people.','On paper that was an upset.','Nobody had that on their bingo card.']):''}${f.out?` ${tn(l)} are out.`:f.elim?` ${tn(l)} are one loss from going home.`:''}${best&&best.r>=1.2?` ${nk(best.pid)} was the difference, a ${f2(best.r)} rating.`:''}`);});}
 else say(1,D.dayN===1?`Day one, so no results yet. Everybody is unbeaten and everybody thinks this is their week.`:`No series yesterday, so the teams had a day to rest and prepare.`);
 // pick records
 const pr=D.rec.filter(x=>x.w+x.l>0);if(pr.length){const best=pr.slice().sort((a,b)=>b.w/(b.w+b.l)-a.w/(a.w+a.l))[0],worst=pr.slice().sort((a,b)=>a.w/(a.w+a.l)-b.w/(b.w+b.l))[0];
  say(V.indexOf(best.c),`Prediction table: ${pr.map(x=>`${x.c.nick} ${x.w}–${x.l}`).join(', ')}.${best.c.style==='hype'?' Top of the table, baby!':' I will take it.'}`);
  if(worst!==best)say(V.indexOf(worst.c),worst.c.style==='jokester'?`I'm ${worst.w}–${worst.l}. At this point you should bet against whatever I say.`:`${worst.w}–${worst.l} for me. Not my best week. I'll get it back today.`);
  const miss=D.yest.find(({m})=>{const p=(t.preds||{})[m.id];return p&&Object.values(p.by).some(x=>x!==winnerOf(m));});
  if(miss){const p=t.preds[miss.m.id],wrong=V.filter(c=>p.by[c.id]&&p.by[c.id]!==winnerOf(miss.m));if(wrong.length)say(V.indexOf(wrong[0]),`I had ${tn(p.by[wrong[0].id])} over ${tn(winnerOf(miss.m))} yesterday. Wrong, and I'll own it.`);}}
 // today
 if(D.todayM.length){say(0,`On to today: ${D.todayM.length} series.`);
  D.todayM.slice(0,6).forEach(({m},i)=>{const p=(t.preds||{})[m.id];if(!p)return;const fav=p.pa>=0.5?m.ta:m.tb,dog=fav===m.ta?m.tb:m.ta,pct=Math.round(Math.max(p.pa,1-p.pa)*100);
   const fa=matchFate(t,m,m.ta),stakes=m.bo>1?`Best of ${m.bo}.`:'One map, anything can happen.',picks=V.map(c=>`${c.nick}: ${tn(p.by[c.id])}`).join(' · ');
   const h=teamMatches(m.ta).filter(x=>(x.m.ta===m.tb||x.m.tb===m.tb)&&winnerOf(x.m)&&x.m!==m);
   say(i+1,`${tn(m.ta)} against ${tn(m.tb)}. ${stakes} The numbers make ${tn(fav)} about ${pct}% favourites.${h.length?` They've met ${h.length} time${h.length>1?'s':''} before; ${tn(winnerOf(h[0].m))} won the last one.`:''}`);
   const split=new Set(Object.values(p.by)).size>1;const one=Object.values(p.by)[0];say(i+2,split?P([`The panel is split. ${picks}.`,`We don't agree on this one. ${picks}.`]):one===dog?P([`All of us on ${tn(one)}. Against the numbers. Bold.`,`We're all going with the underdog, ${tn(one)}. Watch this blow up in our faces.`]):pct>=75?P([`Unanimous: ${tn(one)}. Anything else would be a shock.`,`Easy pick for all of us: ${tn(one)}.`]):P([`We all have ${tn(one)}, which in this game usually means an upset.`,`${tn(one)} for all of us, but it is closer than it looks.`,`Everyone on the panel goes ${tn(one)}.`]));});}
 else say(0,t.status==='done'?'The event is over.':'No series today: a rest day before the next stage.');
 // stats
 const ld=D.lead.slice(0,8);if(ld.length){say(1,`The numbers so far. ${ld.slice(0,3).map(l=>`${l.label}: ${l.who==='p'?nk(l.x.id):tn(l.x.id)} with ${l.v}`).join('. ')}.`);
  const tB=D.lead.find(l=>l.label==='Biggest lead lost');if(tB)say(2,`And the one ${tn(tB.x.id)} would rather forget: a ${String(tB.v).replace(' rounds','-round')} lead thrown away${tB.note?' '+tB.note:''}.`);
  const ec=D.lead.find(l=>l.label==='Eco rounds won');if(ec)say(3,`${tn(ec.x.id)} have won ${ec.v} eco round${ec.v>1?'s':''} against full buys. Nobody gives up on a round there.`);}
 // title odds
 if(D.odds.length>1){const o=D.odds;say(0,`Who wins it? Our model: ${o.slice(0,4).map(x=>`${tn(x.id)} ${Math.round(x.p*100)}%`).join(', ')}.`);
  const dark=o.slice(3).find(x=>x.p>=0.06);say(1,dark?`My dark horse is ${tn(dark.id)}. ${Math.round(dark.p*100)}% doesn't sound like much, but it is a lot more than nothing.`:`${tn(o[0].id)} are the team to beat. Everyone else is playing for second until someone proves otherwise.`);}
 // MVP and POTY
 if(D.mvp.length){const m=D.mvp[0];say(2,`Event MVP race: ${nk(m.pid)} leads with a ${f2(m.rating)} over ${m.maps} maps${D.mvp[1]?`, ahead of ${nk(D.mvp[1].pid)} (${f2(D.mvp[1].rating)})`:''}. A deep run matters, so watch ${tn(m.team)}.`);}
 if(D.poty.length){const p=D.poty,inEv=p.find(x=>evParticipants(t).includes(pl(x.id)&&pl(x.id).teamId));say(3,`Player of the Year, as it stands: ${p.slice(0,3).map((x,i)=>`${i+1}. ${nk(x.id)}`).join(', ')}.${inEv?` ${nk(inEv.id)} is here this week, and a title would make a big difference.`:''}`);}
 say(0,P([`That's the desk. Enjoy the games.`,`Plenty to play for. Let's get to it.`,`Stay with us, the first series is up next.`]));
 return L;}
function showView(tid){const t=evx(tid);if(!t)return`<section class="band"><div class="wrap card"><p>No such event.</p></div></section>`;const iso=today(),D=showData(t,iso),lines=showScript(D),nk=id=>pl(id)?pl(id).nick:'?';
 const vo=c=>`<span class="shv">${c.country?flag(c.country):''}<b>${esc(c.nick)}</b><span class="mut small">${esc((TAL_STYLE[c.style]||{}).l||'')}</span></span>`;
 return`<section class="band"><div class="wrap"><a href="#ev-${esc(t.id)}" class="small mut">← ${esc(t.name)}</a>
 <div class="card showh"><div><span class="live">DESK</span> <b>${esc(t.name)}</b> · day ${D.dayN} · ${esc(fmtD(iso))}</div><div class="row" style="gap:8px;flex-wrap:wrap">${D.V.map(vo).join('')}</div></div>
 <div class="g2" style="align-items:start"><div class="card shs">${lines.map(l=>`<div class="shl"><b>${esc(l.c.nick)}</b><p>${esc(l.txt)}</p></div>`).join('')}</div><div>
  ${D.todayM.length?`<div class="card"><h3>Today's picks</h3><div class="scroll"><table><thead><tr><th>Series</th>${D.V.map(c=>`<th>${esc(c.nick)}</th>`).join('')}</tr></thead><tbody>${D.todayM.map(({m})=>{const p=(t.preds||{})[m.id]||{by:{}};return`<tr><td class="small">${esc(tname(m.ta))} v ${esc(tname(m.tb))}</td>${D.V.map(c=>`<td class="small">${esc(ttag(p.by[c.id])||'–')}</td>`).join('')}</tr>`;}).join('')}</tbody></table></div></div>`:''}
  <div class="card"><h3>Prediction table</h3>${D.rec.map(x=>`<div class="row small"><span>${esc(x.c.nick)}</span><span class="sp"></span><b>${x.w}–${x.l}</b>${x.w+x.l?`<span class="mut">${Math.round(x.w/(x.w+x.l)*100)}%</span>`:''}</div>`).join('')}</div>
  ${D.odds.length?`<div class="card"><h3>Title odds</h3>${D.odds.map(o=>`<div class="row small" style="gap:6px">${teamLogo(tm(o.id),20)}<span>${esc(tname(o.id))}</span><span class="sp"></span><b>${Math.round(o.p*100)}%</b></div>`).join('')}</div>`:''}
  ${D.mvp.length?`<div class="card"><h3>Event MVP race</h3>${D.mvp.map((o,i)=>`<div class="row small"><span>${i+1}. ${esc(nk(o.pid))} <span class="mut">${esc(ttag(o.team)||'')}</span></span><span class="sp"></span><b>${f2(o.rating)}</b><span class="mut">${o.maps} maps</span></div>`).join('')}</div>`:''}
  ${D.poty.length?`<div class="card"><h3>POTY ${yr(iso)} race</h3>${D.poty.map((x,i)=>`<div class="row small"><span>${i+1}. ${esc(nk(x.id))}</span><span class="sp"></span><b>${f2(x.wrating)}</b></div>`).join('')}</div>`:''}
 </div></div></div></section>`;}
