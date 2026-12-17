/* ---------- tournament length from the bracket ---------- */
function swissAdvFrac(W,L){const C=(n,k)=>{let r=1;for(let i=1;i<=k;i++)r=r*(n-k+i)/i;return r;};let f=0;for(let j=0;j<L;j++)f+=C(W-1+j,j)/2**(W+j);return f;}
function stageTeamsEst(t,i){const s=t.stages[i];if(!s)return 0;if(s.status!=='pending'&&s.teams.length)return s.teams.length;
 const inv=t.entries.filter(e=>+e.stage===i).length;let adv=0;
 if(i>0){const p=t.stages[i-1];if(p.status==='done')adv=stageResult(p).adv.length;else{const n=stageTeamsEst(t,i-1);adv=p.type==='swiss'?Math.round(n*swissAdvFrac(+p.cfg.wins||3,+p.cfg.losses||3)):p.type==='single'?1:(p.cfg.grandFinal?1:2);}}
 return inv+adv;}
/** Days a stage takes when every team plays at most one series a day. */
function stageDays(s,n){if(n<2)return 1;if(s.type==='swiss')return Math.max(1,(+s.cfg.wins||3)+(+s.cfg.losses||3)-1);const k=Math.ceil(Math.log2(n));if(s.type==='single')return k;return k<=1?1:2*k-(s.cfg.grandFinal?0:1);}
/** Start and end of an event: finished stages use their real last day, the rest are projected from the format. */
function tourSpan(t){const key='span'+t.id;if(CACHE.has(key))return CACHE.get(key);
 let d=dn(t.date),end=d;const per=[];
 t.stages.forEach((s,i)=>{const st=s.start?dn(s.start):d;let e;const md=s.matches.filter(m=>m.day).map(m=>dn(m.day));
  if(s.status==='done'&&s.end)e=dn(s.end);
  else{e=st+stageDays(s,stageTeamsEst(t,i))-1;if(md.length)e=Math.max(e,...md);if(s.status==='live'&&s.matches.some(m=>playable(m)&&!winnerOf(m)))e=Math.max(e,dn(today()));}
  per.push({name:s.name,start:fromDn(st),end:fromDn(e)});end=Math.max(end,e);d=e+1;});
 const o={start:t.date,end:fromDn(end),days:end-dn(t.date)+1,stages:per};CACHE.set(key,o);return o;}
const spanText2=t=>{const s=tourSpan(t);return s.days<=1?fmtD(s.start):fmtD(s.start).replace(/, \d+$/,'')+' – '+fmtD(s.end);};

/* ---------- seeded randomness (so what-if scenarios share the same draws) ---------- */
function rng32(a){return function(){a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};}
const gaussR=r=>{let u=0,v=0;while(!u)u=r();while(!v)v=r();return Math.sqrt(-2*Math.log(u))*Math.cos(2*Math.PI*v);};
const hashS=s=>{let h=2166136261;for(const c of String(s)){h^=c.charCodeAt(0);h=Math.imul(h,16777619);}return h>>>0;};

/* ---------- map comfort, map records, veto ---------- */
function mapPref(id,map){const T=tm(id);if(!T)return 0;T.mp=T.mp||{};if(T.mp[map]==null)T.mp[map]=Math.round(rnd(-100,100))/100;return T.mp[map];}
/** A team's maps over the last `days`: wins, maps played, picks and bans. */
function mapRecord(id,asOf,days=90){const key='mr'+id+asOf+days;if(CACHE.has(key))return CACHE.get(key);
 const lo=dn(asOf)-days,hi=dn(asOf),R={};let series=0,vetoed=0;const rec=m=>R[m]||(R[m]={w:0,n:0,pick:0,ban:0});
 for(const x of teamMatches(id)){if(x.day<lo||x.day>hi)continue;series++;const me=x.m.ta===id;
  x.m.maps.forEach(mp=>{if(mp.src==='forfeit'||blank(mp.a)||blank(mp.b))return;const r=rec(mp.map);r.n++;if(me?(+mp.a>+mp.b):(+mp.b>+mp.a))r.w++;});
  if(x.m.veto&&x.m.veto.length){vetoed++;x.m.veto.forEach(v=>{if(v.team!==id)return;const r=rec(v.map);if(v.act==='pick')r.pick++;else if(v.act==='ban')r.ban++;});}}
 const o={maps:R,series,vetoed};CACHE.set(key,o);return o;}
const smWin=(r)=>r?(r.w+1.5)/(r.n+3):0.5;
/** How much a team likes a map against this opponent: its record and its own comfort, minus the opponent's. */
function mapAdv(id,opp,map,RA,RB){const s=(x,R)=>0.6*smWin(R.maps[map])+0.4*(0.5+0.2*mapPref(x,map));return s(id,RA)-s(opp,RB);}
function vetoSeq(n,bo){const q=[];if(n<2)return q;
 if(bo===1){if(n===7)return[['A','ban'],['A','ban'],['B','ban'],['B','ban'],['B','ban'],['A','ban']];for(let i=0;i<n-1;i++)q.push([i%2?'B':'A','ban']);return q;}
 if(bo>=5){const bans=Math.max(0,n-5);for(let i=0;i<bans;i++)q.push([i%2?'B':'A','ban']);const picks=Math.min(4,n-1);for(let i=0;i<picks;i++)q.push([i%2?'B':'A','pick']);return q;}
 if(n>=7){q.push(['A','ban'],['B','ban'],['A','pick'],['B','pick'],['B','ban'],['A','ban']);for(let i=0;i<n-7;i++)q.push([i%2?'A':'B','ban']);return q;}
 q.push(['A','pick']);if(n>2)q.push(['B','pick']);for(let i=0;i<n-3;i++)q.push([i%2?'A':'B','ban']);return q;}
/** One veto. `first` takes the Team A role. Returns the steps and the maps in play order. */
function vetoRun(first,second,P,bo,RA,RB,noise=0.08,r=Math.random){
 const left=[...P],steps=[],picks=[],R={[first]:RA,[second]:RB};
 for(const[w,act]of vetoSeq(left.length,bo)){const me=w==='A'?first:second,op=me===first?second:first;
  const val=m=>mapAdv(me,op,m,R[me],R[op])+(r()*2-1)*noise;let best=null,bv=0;
  left.forEach(m=>{const v=val(m);if(best==null||(act==='pick'?v>bv:v<bv)){best=m;bv=v;}});
  left.splice(left.indexOf(best),1);steps.push({team:me,act,map:best});if(act==='pick')picks.push(best);}
 const decider=left[0];if(decider)steps.push({team:null,act:'left',map:decider});
 return{steps,maps:[...picks,decider].filter(Boolean).slice(0,Math.max(1,bo)),first};}
/** The higher seed picks Team A or B. They try both and keep the one that leaves them better maps. */
function vetoPick(a,b,P,bo,asOf,r=Math.random){const RA=mapRecord(a,asOf),RB=mapRecord(b,asOf),hi=vrsOrder(a,asOf)<=vrsOrder(b,asOf)?a:b,lo=hi===a?b:a;
 const Rh=hi===a?RA:RB,Rl=hi===a?RB:RA;
 const x=vetoRun(hi,lo,P,bo,Rh,Rl,0.08,r),y=vetoRun(lo,hi,P,bo,Rl,Rh,0.08,r);
 const score=v=>v.maps.reduce((s,m)=>s+mapAdv(hi,lo,m,Rh,Rl),0)+(r()*2-1)*0.05;return score(x)>=score(y)?x:y;}
function vetoForecast(a,b,P,bo,asOf,N=300){const key='vf'+a+b+P.join()+bo+asOf;if(CACHE.has(key))return CACHE.get(key);
 const r=rng32(hashS(key)),runs=[];for(let i=0;i<N;i++)runs.push(vetoPick(a,b,P,bo,asOf,r));
 const start={[a]:0,[b]:0};runs.forEach(v=>start[v.first]++);const fav=start[a]>=start[b]?a:b,mine=runs.filter(v=>v.first===fav);
 const steps=[];const L=mine[0]?mine[0].steps.length:0;
 for(let i=0;i<L;i++){const c={};mine.forEach(v=>{const s=v.steps[i];if(!s)return;const k=(s.team||'')+'|'+s.act+'|'+s.map;c[k]=(c[k]||0)+1;});
  const[k,n]=Object.entries(c).sort((x,y)=>y[1]-x[1])[0]||[];if(!k)continue;const[team,act,map]=k.split('|');steps.push({team,act,map,p:n/mine.length});}
 const played={},deci={};runs.forEach(v=>{v.maps.forEach(m=>played[m]=(played[m]||0)+1);const d=v.steps.find(s=>s.act==='left');if(d)deci[d.map]=(deci[d.map]||0)+1;});
 const o={start:{[a]:start[a]/N,[b]:start[b]/N},fav,steps,played:Object.fromEntries(P.map(m=>[m,(played[m]||0)/N])),decider:Object.entries(deci).sort((x,y)=>y[1]-x[1]).map(([m,n])=>({map:m,p:n/N}))};
 CACHE.set(key,o);return o;}

/* ---------- player form over a window ---------- */
function formStats(pid,asOf,days=90){const key='fs'+pid+asOf+days;if(CACHE.has(key))return CACHE.get(key);
 const lo=dn(asOf)-days,hi=dn(asOf),x={k:0,d:0,a:0,dmg:0,kast:0,hs:0,mk:0,R:0,maps:0,mkKnown:0};
 for(const t of S.tournaments)t.stages.forEach((s,si)=>s.matches.forEach(m=>{if(!m.maps||!m.maps.length||!playable(m))return;
  if(!(m.la||[]).includes(pid)&&!(m.lb||[]).includes(pid))return;const day=matchDay(t,si,m);if(day<lo||day>hi)return;
  m.maps.forEach(mp=>{const R=(+mp.a||0)+(+mp.b||0),st=mp.stats&&mp.stats[pid];if(!R||!st||blank(st.k))return;const l=mapLine(st,R);
   x.k+=l.k;x.d+=l.d;x.a+=l.a;x.dmg+=l.adr*R;x.kast+=l.kast*R;x.hs+=l.hs;x.R+=R;x.maps++;if(st.mk!=null){x.mk+=+st.mk||0;x.mkKnown+=R;}});}));
 let o=null;if(x.R){o={maps:x.maps,rating:rate(x.k/x.R,x.d/x.R,x.a/x.R,x.dmg/x.R,x.kast/x.R),kpr:x.k/x.R,dpr:x.d/x.R,kast:x.kast/x.R*100,adr:x.dmg/x.R,hs:x.k?x.hs/x.k*100:0,mk:x.mkKnown?x.mk/x.mkKnown*100:null};}
 CACHE.set(key,o);return o;}

/* ---------- VRS what-ifs ---------- */
/** VRS points and rank for both teams now, if A wins, and if B wins. For a played match: before and after. */
function vrsForecast(t,si,m){const key='vfc'+m.id+today();if(CACHE.has(key))return CACHE.get(key);
 const D=fromDn(Math.max(dn(today()),matchDay(t,si,m))),[la,lb]=lineups(t,m),w=winnerOf(m);
 const snap=list=>{const o={};list.forEach(r=>o[r.id]={pts:r.vrs,rank:r.ranked?r.rank:null,ranked:r.ranked});return o;};
 let res;
 if(w){const before=snap(vrs(D,{id:m.id,w:null})),after=snap(vrs(D));res={played:true,D,before,after};}
 else{const now=snap(vrs(D)),A=snap(vrs(D,{id:m.id,w:m.ta,la,lb})),B=snap(vrs(D,{id:m.id,w:m.tb,la,lb}));res={played:false,D,now,A,B,lists:{now:vrs(D),A:vrs(D,{id:m.id,w:m.ta,la,lb}),B:vrs(D,{id:m.id,w:m.tb,la,lb})}};}
 CACHE.set(key,res);return res;}

/* ---------- Valve Major invitations ---------- */
const MREG=['Europe','Americas','Asia'];
const mReg=r=>r==='Oceania'?'Asia':(MREG.includes(r)?r:'Europe');
const isMajor=t=>t&&t.tier==='Major';
const majorFormatOk=t=>t.stages.length>=4&&t.stages.slice(0,3).every(s=>s.type==='swiss');
const inviteDate=t=>fromDn(dn(t.date)-(+S.settings.majorInviteDays||56));
function prevMajor(t){return S.tournaments.filter(x=>isMajor(x)&&x!==t&&x.status==='done'&&x.date<t.date).sort((a,b)=>a.date<b.date?1:-1)[0]||null;}
function nextMajor(after){after=after||today();return S.tournaments.filter(x=>isMajor(x)&&x.status==='upcoming'&&x.date>=after).sort((a,b)=>a.date<b.date?-1:1)[0]||null;}
function parseS1(){const o={Europe:6,Americas:6,Asia:4};String(S.settings.majorS1||'').split(',').forEach(x=>{const[k,v]=x.split(':').map(s=>(s||'').trim());const r=MREG.find(R=>R.toLowerCase().startsWith((k||'#').toLowerCase().slice(0,2)));if(r&&v!==''&&!isNaN(+v))o[r]=Math.max(0,Math.round(+v));});return o;}
/** Slots per region for Stage 1, 2 and 3. Stage 2 and 3 follow the previous Major:
 *  one Stage 3 invite per team of the region that made the playoffs, one Stage 2 invite per team that reached Stage 3 but not the playoffs. */
function majorAlloc(t){const key='ma'+t.id;if(CACHE.has(key))return CACHE.get(key);
 const s1=parseS1(),pm=prevMajor(t),o={};MREG.forEach(r=>o[r]=[s1[r]||0,0,0]);let basis=null,detail=null;
 if(pm&&majorFormatOk(pm)){const n=pm.stages.length,po=pm.stages[n-1].teams||[],s3=pm.stages[n-2].teams||[];
  if(po.length&&s3.length){const L=vrs(pm.date),regAt=id=>{const r=L.find(x=>x.id===id);return mReg((r&&r.region)||teamRegion(tm(id)));};
   po.forEach(id=>o[regAt(id)][2]++);s3.filter(id=>!po.includes(id)).forEach(id=>o[regAt(id)][1]++);basis=pm;
   detail={po:po.map(id=>({id,r:regAt(id)})),s3:s3.filter(id=>!po.includes(id)).map(id=>({id,r:regAt(id)}))};}}
 if(!basis){o.Europe[1]=5;o.Europe[2]=5;o.Americas[1]=2;o.Americas[2]=2;o.Asia[1]=1;o.Asia[2]=1;}
 const out={slots:o,basis,detail};CACHE.set(key,out);return out;}
/** Region lists from a VRS table: ranked teams first, then unranked (those only fill slots as last-chance picks). */
function regionLists(list,t){const by={};MREG.forEach(r=>by[r]=[]);list.forEach(r=>{const T=tm(r.id);if(!T||!rosterOk(T,t))return;by[mReg(r.region||teamRegion(T))].push(r);});return by;}
function allocate(slots,by){const out={},tbd=[0,0,0];MREG.forEach(R=>{const L=by[R]||[];let k=0;for(const si of[2,1,0])for(let j=0;j<slots[R][si];j++){if(k<L.length)out[L[k++].id]=si;else tbd[si]++;}});return{out,tbd};}
/** Chance of each stage invite. Points move until the invite date, more the further away it is. */
function inviteOdds(t,list,N=500,salt=''){const D=inviteDate(t),days=Math.max(0,dn(D)-dn(today())),sd=days>0?Math.min(150,38*Math.sqrt(days/30)):0;
 const al=majorAlloc(t).slots,cand=list.filter(r=>tm(r.id)&&rosterOk(tm(r.id),t)&&(r.vrs!=null||!sd)).slice().sort((a,b)=>a.id<b.id?-1:1),cnt={};cand.forEach(r=>cnt[r.id]=[0,0,0]);
 const runs=sd?N:1,r=rng32(hashS('inv'+t.id+today()+salt));
 for(let i=0;i<runs;i++){const sc=cand.map(c=>{const z=sd?gaussR(r):0,u=r();const ok=c.ranked||(sd&&u<Math.min(0.8,days/90)*Math.min(1,(c.matches||0)/5+0.2));return{id:c.id,region:c.region,v:(c.vrs??0)+z*sd-(ok?0:1e6),ranked:ok};});
  sc.sort((a,b)=>b.v-a.v);const{out}=allocate(al,regionLists(sc.map(x=>({id:x.id,region:x.region,ranked:x.ranked})),t));for(const id in out)cnt[id][out[id]]++;}
 const res={};for(const id in cnt){const c=cnt[id];res[id]={s3:c[2]/runs,s2:c[1]/runs,s1:c[0]/runs,any:(c[0]+c[1]+c[2])/runs};}return{odds:res,days,sd};}
/** Fills a Major's entries from the VRS on its invite date. */
function sendInvites(t,quiet){const D=inviteDate(t),al=majorAlloc(t).slots,list=vrs(D),{out,tbd}=allocate(al,regionLists(list,t));
 const ids=Object.keys(out).sort((a,b)=>vrsOrder(a,D)-vrsOrder(b,D));t.entries=ids.map(id=>({teamId:id,stage:out[id]}));t.invited=today();
 if(!quiet)addNews(`${t.name} invitations are out: ${ids.filter(id=>out[id]===2).map(tname).slice(0,8).join(', ')} go straight to Stage 3`+(tbd.some(Boolean)?` (${tbd.reduce((a,b)=>a+b,0)} slots left for last-chance qualifiers)`:''),'result');
 return{out,tbd};}
function majorTick(iso){if(S.settings.majorAutoInvite===false)return;
 for(const t of S.tournaments){if(!isMajor(t)||t.status!=='upcoming'||t.invited||!majorFormatOk(t)||iso<inviteDate(t))continue;
  if(t.entries.length){t.invited=iso;addNews(`${t.name}: Major invitation standings published (${fmtD(inviteDate(t))}). The participant list was already set by hand and was kept.`,'info');}
  else sendInvites(t);}}

/* ---------- HLTV-style match page ---------- */
const MAPC={de_mirage:'#8a5bd6',de_inferno:'#3b6fd8',de_anubis:'#c8457e',de_cache:'#4c8fb8',de_nuke:'#c0453e',de_ancient:'#2f8a5a',de_dust2:'#c9a43a',de_train:'#7a8a3a',de_overpass:'#3a9aa0',de_vertigo:'#6a6f8a',de_cbble:'#8a6a4a',de_tuscan:'#b0703a',de_aztec:'#5a8a4a',de_cpl_mill:'#7a5a8a',de_cpl_strike:'#8a5a5a',de_cpl_fire:'#b05a2a',de_russka:'#5a7a9a',de_prodigy:'#6a6a6a',de_season:'#4a8a8a',de_contra:'#6a8a5a',de_piranesi:'#8a7a5a',de_dust:'#b89a5a'};
const mapChip=(m,extra='')=>`<span class="mchip" style="--mc:${MAPC[m]||'#667'}">${esc(mapLabel(m))}${extra}</span>`;
const roleIcon=p=>p&&p.role==='IGL'?'<i class="ri igl" title="In-game leader">♛</i>':p&&p.role==='AWPer'?'<i class="ri awp" title="AWPer">⌖</i>':'';
const pctS=v=>v==null?'–':Math.round(v*100)+'%';
function findMatch(tid,si,mid){const t=ev(tid);if(!t)return null;const s=t.stages[+si];if(!s)return null;const m=s.matches.find(x=>x.id===mid);return m?{t,s,si:+si,m}:null;}
function matchPage(key){
 const[tid,si,mid]=key.split('~'),X=findMatch(tid,si,mid);if(!X||!playable(X.m))return`<section class="band"><div class="wrap card"><p>That match isn't set yet.</p><a href="#events">Back to tournaments</a></div></section>`;
 const{t,s,m}=X,A=tm(m.ta),B=tm(m.tb),w=winnerOf(m),[sa,sb]=seriesScore(m),P=pool(t),asOf=w?fromDn(matchDay(t,X.si,m)):today(),day=matchDay(t,X.si,m),dleft=day-dn(today());
 const[la,lb]=lineups(t,m),rk=vrs(asOf),rkOf=id=>{const r=rk.find(x=>x.id===id);return r&&r.ranked?r.rank:null;};
 const rnd_=s.type==='swiss'?(()=>{const rec=swissRecBefore(s,m.rd,m.ta);return`Swiss round ${m.rd} (teams with a ${rec.w}-${rec.l} record)`;})():roundName(s,m.br,m.rd,Math.max(...s.matches.filter(x=>x.br===m.br).map(x=>x.rd)));
 const open=canPlayToday(m)&&!w;
 const head=`<div class="mhead" style="--ca:${esc(A.color||'#777')};--cb:${esc(B.color||'#777')}">
  <a class="mt" href="#team-${esc(A.id)}">${teamLogo(A,72)}<b>${esc(A.name)}</b></a>
  <div class="mmid">${w?`<div class="mscore"><span class="${w===A.id?'w':'l'}">${sa}</span> : <span class="${w===B.id?'w':'l'}">${sb}</span></div><div class="mut small">Final · ${esc(fmtD(fromDn(day)))}</div>`:`<div class="mwhen">${dleft<=0?'Today':dleft===1?'Tomorrow':'In '+dleft+' days'}</div><div class="mut small">${esc(fmtD(fromDn(day)))}</div>`}
   <div class="small" style="margin-top:4px"><a href="#ev-${esc(t.id)}">${esc(t.name)}</a> · ${esc(s.name)}</div>
   ${open?`<button class="pri" style="margin-top:10px" data-a="openMatch" data-t="${esc(t.id)}" data-s="${X.si}" data-m="${esc(m.id)}">${careerTeam()&&(m.ta===careerTeam()||m.tb===careerTeam())?'Play match':'Play / enter result'}</button>`:w?`<button style="margin-top:10px" data-a="openMatch" data-t="${esc(t.id)}" data-s="${X.si}" data-m="${esc(m.id)}">Scoreboard</button>`:''}</div>
  <a class="mt" href="#team-${esc(B.id)}">${teamLogo(B,72)}<b>${esc(B.name)}</b></a></div>`;
 // maps & veto
 const vf=vetoForecast(m.ta,m.tb,P,m.bo,asOf);
 const vetoCard=m.veto&&m.veto.length&&w?`<div class="card"><h3>Veto</h3>${m.veto.map((v,i)=>`<div class="small vrow">${i+1}. ${v.act==='left'?esc(mapLabel(v.map))+' was left over':esc(tname(v.team))+(v.act==='ban'?' removed ':' picked ')+esc(mapLabel(v.map))}</div>`).join('')}
   <div class="row" style="margin-top:10px">${m.maps.map(x=>`${mapChip(x.map)}<b class="small">${x.a}:${x.b}</b>`).join('')}</div></div>`
  :`<div class="card"><div class="row"><h3 style="margin:0">Veto simulation</h3><span class="sp"></span><span class="pill">Simulated</span></div>
   <div class="row small" style="margin:8px 0">${[A.id,B.id].map(id=>`<span class="pill">${esc(ttag(id))} starts · ${pctS(vf.start[id])}</span>`).join('')}<span class="sp"></span><span class="mut">Confidence</span></div>
   ${vf.steps.map((v,i)=>`<div class="row small vrow"><span>${i+1}. ${v.act==='left'?esc(mapLabel(v.map))+' is left over':esc(tname(v.team))+(v.act==='ban'?' removes ':' picks ')+esc(mapLabel(v.map))}</span><span class="sp"></span><b>${pctS(v.p)}</b></div>`).join('')}
   ${vf.decider[0]?`<p class="mut small">${esc(mapLabel(vf.decider[0].map))} is the leftover map in ${pctS(vf.decider[0].p)} of simulations.</p>`:''}
   <details><summary class="small">Map chances</summary>${P.map(x=>`<div class="row small" style="padding:3px 0">${mapChip(x)}<span class="sp"></span><b>${pctS(vf.played[x])}</b></div>`).join('')}</details></div>`;
 // lineups + highlighted stats
 const fsOf=id=>formStats(id,asOf);
 const best=L=>[...L].sort((x,y)=>((fsOf(y)||{rating:0}).rating)-((fsOf(x)||{rating:0}).rating))[0];
 const ca=UI.cmp&&UI.cmp.m===m.id&&la.includes(UI.cmp.a)?UI.cmp.a:best(la),cb=UI.cmp&&UI.cmp.m===m.id&&lb.includes(UI.cmp.b)?UI.cmp.b:best(lb);
 const row=(T,L,side,sel)=>`<div class="lrow"><div class="row lh">${teamLogo(T,26)}<b>${esc(T.name)}</b><span class="sp"></span>${rkOf(T.id)?`<span class="pill vrsb">VRS #${rkOf(T.id)}</span>`:'<span class="pill">Unranked</span>'}</div>
  <div class="lcards">${L.map(id=>{const p=pl(id);return`<button class="lc2 ${id===sel?'on':''}" data-a="cmpPick" data-m="${esc(m.id)}" data-side="${side}" data-id="${esc(id)}">${roleIcon(p)}${avatar(T.color,64)}<span>${flag(p&&p.country)}${esc(p?p.nick:'?')}</span></button>`;}).join('')||'<p class="mut small">No players.</p>'}</div></div>`;
 const fa=ca&&fsOf(ca),fb=cb&&fsOf(cb);
 const line=(lab,k,fmt,hiGood=true)=>{const x=fa&&fa[k],y=fb&&fb[k],bx=x!=null&&y!=null&&(hiGood?x>y:x<y),by=x!=null&&y!=null&&(hiGood?y>x:y<x);return`<tr><td class="n ${bx?'hi':''}">${x==null?'–':fmt(x)}</td><td class="c mut small">${lab}</td><td class="${by?'hi':''}">${y==null?'–':fmt(y)}</td></tr>`;};
 const cmp=`<div class="cmp"><div class="cmpP">${avatar(A.color,84)}<b>${esc(ca&&pl(ca)?pl(ca).nick:'–')}</b>${ca?`<a class="small" href="#player-${esc(ca)}">Profile</a>`:''}</div>
  <table class="cmpT"><thead><tr><th colspan="3" class="c">Highlighted stats <span class="mut small">(past 3 months)</span></th></tr></thead><tbody>
  ${line('Rating','rating',f2)}${line('Kills per round','kpr',f2)}${line('Deaths per round','dpr',f2,false)}${line('KAST','kast',v=>v.toFixed(1)+'%')}${line('Multi-kill rounds','mk',v=>v.toFixed(1)+'%')}${line('Average damage per round','adr',v=>v.toFixed(1))}${line('Headshot %','hs',v=>v.toFixed(0)+'%')}${line('Maps played','maps',v=>v)}</tbody></table>
  <div class="cmpP">${avatar(B.color,84)}<b>${esc(cb&&pl(cb)?pl(cb).nick:'–')}</b>${cb?`<a class="small" href="#player-${esc(cb)}">Profile</a>`:''}</div></div>`;
 // map stats
 const RA=mapRecord(A.id,asOf),RB=mapRecord(B.id,asOf),mode=UI.mstat||'win';
 const mv=(R,map)=>{const r=R.maps[map]||{w:0,n:0,pick:0,ban:0};return mode==='win'?(r.n?r.w/r.n:null):mode==='pick'?(R.vetoed?r.pick/R.vetoed:null):(R.vetoed?r.ban/R.vetoed:null);};
 const sub=(R,map)=>{const r=R.maps[map]||{w:0,n:0,pick:0,ban:0};return mode==='win'?r.n+' maps':mode==='pick'?r.pick+' picks':r.ban+' bans';};
 const radar=(()=>{const n=P.length;if(n<3)return'';const C=110,rad=90,pt=(i,v)=>{const a=-Math.PI/2+i*2*Math.PI/n;return[C+Math.cos(a)*rad*v,C+Math.sin(a)*rad*v];};
  const poly=(R,col)=>`<polygon points="${P.map((x,i)=>pt(i,mv(R,x)??0).map(v=>v.toFixed(1)).join(',')).join(' ')}" fill="${col}" fill-opacity=".35" stroke="${col}" stroke-width="1.5"/>`;
  return`<svg viewBox="0 0 220 220" class="radar" role="img" aria-label="Map ${mode} radar">${[0.25,0.5,0.75,1].map(k=>`<polygon points="${P.map((x,i)=>pt(i,k).join(',')).join(' ')}" fill="none" stroke="var(--line)"/>`).join('')}
  ${poly(RA,A.color||'#c8a040')}${poly(RB,B.color||'#4a8ad0')}${P.map((x,i)=>{const[px,py]=pt(i,1.13);return`<text x="${px}" y="${py}" text-anchor="middle" dominant-baseline="middle" class="ax">${esc(mapLabel(x))}</text>`;}).join('')}</svg>`;})();
 const mapStats=`<div class="card"><div class="row"><h3 style="margin:0">Map stats</h3><span class="sp"></span><span class="mut small">past 3 months</span></div>
  <div class="g2 ms"><div><div class="tabs sm">${[['win','Win %'],['pick','Pick %'],['ban','Ban %']].map(([k,l])=>`<button class="${k===mode?'on':''}" data-a="mstat" data-k="${k}">${l}</button>`).join('')}</div>${radar}
   <div class="row small"><i class="sw" style="--c:${esc(A.color||'#c8a040')}"></i>${esc(A.name)} <i class="sw" style="--c:${esc(B.color||'#4a8ad0')}"></i>${esc(B.name)}</div></div>
  <table class="mst"><thead><tr><th>${esc(ttag(A.id))}</th><th></th><th class="n">${esc(ttag(B.id))}</th></tr></thead><tbody>${P.map(x=>{const a=mv(RA,x),b=mv(RB,x);return`<tr><td><b class="${a!=null&&b!=null&&a>b?'':'mut'}">${a==null?'–':Math.round(a*100)+'%'}</b><div class="mut small">${sub(RA,x)}</div></td><td class="c">${mapChip(x)}</td><td class="n"><b class="${a!=null&&b!=null&&b>a?'':'mut'}">${b==null?'–':Math.round(b*100)+'%'}</b><div class="mut small">${sub(RB,x)}</div></td></tr>`;}).join('')}</tbody></table></div></div>`;
 // recent matches + h2h
 const recent=id=>teamMatches(id).filter(x=>x.day<=dn(asOf)&&x.day>=dn(asOf)-90&&x.m.id!==m.id).slice(0,8).map(x=>{const o=x.m.ta===id?x.m.tb:x.m.ta,[a,b]=seriesScore(x.m),me=x.m.ta===id,won=winnerOf(x.m)===id;
  let sc,lab;if(x.m.maps.length===1){const mp=x.m.maps[0];sc=me?mp.a+' - '+mp.b:mp.b+' - '+mp.a;lab=mapLabel(mp.map).slice(0,3).toUpperCase();}else{sc=me?a+' - '+b:b+' - '+a;lab='BO'+x.m.bo;}
  return`<tr class="click" data-a="go" data-v="match-${esc(x.t.id)}~${x.si}~${esc(x.m.id)}"><td>${teamFlag(tm(o))}${esc(tname(o))}</td><td class="mut small">${lab}</td><td class="n"><span class="res ${won?'w':'l'}">${sc}</span></td></tr>`;}).join('')||'<tr><td class="mut small">No matches in the past 3 months.</td></tr>';
 const h2h=teamMatches(A.id).filter(x=>(x.m.ta===B.id||x.m.tb===B.id)&&x.m.id!==m.id&&x.day<=dn(asOf));
 const hA=h2h.filter(x=>winnerOf(x.m)===A.id).length,hB=h2h.length-hA,ot=h2h.reduce((n,x)=>n+x.m.maps.filter(mp=>(+mp.a)+(+mp.b)>(+RL().maxRounds||24)).length,0);
 // VRS forecast + invite stakes
 const F=vrsForecast(t,X.si,m);
 const vcell=(o,base)=>{if(!o||o.pts==null)return'<span class="mut">–</span>';const d=base&&base.pts!=null?o.pts-base.pts:null,dr=base&&base.rank&&o.rank?base.rank-o.rank:0;
  return`<b style="color:${d>0?'var(--ok)':d<0?'var(--hot)':'inherit'}">${d!=null?(d>0?'+':'')+d+'pt':o.pts+'pt'}</b><div class="small ${dr>0?'up':dr<0?'dn':'mut'}">${o.rank?'#'+o.rank:'unranked'}${dr?` <span>${dr>0?'+':''}${dr}</span>`:''}</div>`;};
 const fc=F.played?`<table class="fc"><thead><tr><th></th><th class="c">Before</th><th class="c">After this match</th></tr></thead><tbody>${[A,B].map(T=>`<tr><td>${teamFlag(T)}<b>${esc(T.name)}</b></td><td class="c">${vcell(F.before[T.id])}</td><td class="c">${vcell(F.after[T.id],F.before[T.id])}</td></tr>`).join('')}</tbody></table>`
  :`<table class="fc"><thead><tr><th></th><th class="c">Current</th><th class="c"><span class="pill done">If ${esc(ttag(A.id))} wins</span></th><th class="c"><span class="pill hotp">If ${esc(ttag(B.id))} wins</span></th></tr></thead><tbody>${[A,B].map(T=>`<tr><td>${teamFlag(T)}<b>${esc(T.name)}</b></td><td class="c">${F.now[T.id]&&F.now[T.id].pts!=null?'<b>'+F.now[T.id].pts+'pt</b><div class="small mut">'+(F.now[T.id].rank?'#'+F.now[T.id].rank:'unranked')+'</div>':'<span class="mut">–</span>'}</td><td class="c">${vcell(F.A[T.id],F.now[T.id])}</td><td class="c">${vcell(F.B[T.id],F.now[T.id])}</td></tr>`).join('')}</tbody></table>`;
 let stakes='';const NM=nextMajor(fromDn(day));
 if(!NM)stakes='<p class="mut small">No upcoming Major on the calendar. Create a Major-tier event to see invite stakes.</p>';
 else if(w)stakes=`<p class="mut small">Invite stakes are shown before a match is played.</p>`;
 else if(fromDn(day)>inviteDate(NM))stakes=`<p class="mut small">${esc(NM.name)} invitations use the VRS of ${esc(fmtD(inviteDate(NM)))}, before this match. It can't change who is invited.</p>`;
 else{const o0=inviteOdds(NM,F.lists.now,500,m.id),oA=inviteOdds(NM,F.lists.A,500,m.id),oB=inviteOdds(NM,F.lists.B,500,m.id);
  const g=(o,id)=>o.odds[id]?o.odds[id].any:0,fmtP=v=>v>=0.995?'>99%':v<=0.005&&v>0?'<1%':Math.round(v*100)+'%';
  const stRow=id=>{const a=g(oA,id),b=g(oB,id),n=g(o0,id),same=Math.abs(a-b)<0.01;const win=id===A.id?a:b,lose=id===A.id?b:a;
   return`<tr><td>${teamFlag(tm(id))}<b>${esc(tname(id))}</b></td><td class="c">${fmtP(n)}</td>${same?`<td class="c mut" colspan="2">Either way ${fmtP(n)}</td>`:`<td class="c" style="color:var(--ok)">${fmtP(win)}</td><td class="c" style="color:var(--hot)">${fmtP(lose)}</td>`}</tr>`;};
  const others=Object.keys(o0.odds).filter(id=>id!==A.id&&id!==B.id).map(id=>({id,d:Math.abs(g(oA,id)-g(oB,id)),n:g(o0,id)})).filter(x=>x.d>=0.01).sort((x,y)=>y.d-x.d).slice(0,4);
  const otherRow=x=>`<tr><td>${teamFlag(tm(x.id))}${esc(tname(x.id))}</td><td class="c">${fmtP(x.n)}</td><td class="c">${fmtP(g(oA,x.id))} <span class="mut small">if ${esc(ttag(A.id))} win</span></td><td class="c">${fmtP(g(oB,x.id))} <span class="mut small">if ${esc(ttag(B.id))} win</span></td></tr>`;
  stakes=`<table class="fc"><thead><tr><th>${tierTag('Major')} <a href="#major">${esc(NM.name)}</a></th><th class="c">Now</th><th class="c" style="color:var(--ok)">Win</th><th class="c" style="color:var(--hot)">Loss</th></tr></thead><tbody>${stRow(A.id)}${stRow(B.id)}</tbody></table>
  <p class="mut small">Chance of any invitation (Stage 1–3) from the VRS on ${esc(fmtD(inviteDate(NM)))}${o0.days?`, ${o0.days} days away. Simulated by letting everyone's points drift as they would over that time`:''}.</p>
  ${others.length?`<details><summary class="small">${others.length} more invite${others.length>1?'s':''} riding on this match</summary><table class="fc">${others.map(otherRow).join('')}</table></details>`:''}`;}
 return`<section class="band"><div class="wrap">
 <a href="#ev-${esc(t.id)}" class="small mut">← ${esc(t.name)}</a>
 ${head}
 <div class="g2 mp" style="margin-top:16px"><div>${vetoCard}
  <div class="card"><h3>Information</h3><p class="small" style="margin:0">Best of ${m.bo} (${t.lan?'LAN':'Online'})</p><p class="small mut">* ${esc(rnd_)}</p>${w?'':`<p class="small mut" style="margin:0">Win chance from the VRS: <b>${esc(ttag(A.id))} ${pctS(winChance(F.now[A.id],F.now[B.id]))}</b> · <b>${esc(ttag(B.id))} ${pctS(1-winChance(F.now[A.id],F.now[B.id]))}</b></p>`}</div></div>
  <div><div class="card"><h3>VRS ${F.played?'impact':'forecast'}</h3>${fc}<p class="mut small" style="margin-bottom:0">Every result moves the VRS: beating a stronger team gains more than beating a weaker one, and losing to a weaker team costs more. Points are as of ${esc(fmtD(F.D))}.</p></div>
  <div class="card"><h3>VRS invite stakes</h3>${stakes}</div></div></div>
 <div class="card"><h3>Lineups</h3>${row(A,la,'a',ca)}${cmp}${row(B,lb,'b',cb)}</div>
 ${mapStats}
 <div class="card"><h3>Matches, past 3 months</h3><div class="g2"><table class="rec"><thead><tr><th colspan="3">${teamFlag(A)}${esc(A.name)}</th></tr></thead><tbody>${recent(A.id)}</tbody></table><table class="rec"><thead><tr><th colspan="3">${teamFlag(B)}${esc(B.name)}</th></tr></thead><tbody>${recent(B.id)}</tbody></table></div></div>
 <div class="card"><h3>Head to head</h3><div class="h2h"><div>${teamLogo(A,40)}<b>${esc(A.name)}</b></div><div><span class="big">${hA}</span><div class="mut small">Wins</div></div><div><span class="big">${ot}</span><div class="mut small">Overtimes</div></div><div><span class="big">${hB}</span><div class="mut small">Wins</div></div><div><b>${esc(B.name)}</b>${teamLogo(B,40)}</div></div>
  ${h2h.slice(0,5).map(x=>`<div class="row small" style="padding:4px 0;border-top:1px solid var(--line)"><span class="mut">${esc(fmtD(fromDn(x.day)))}</span><a href="#ev-${esc(x.t.id)}">${esc(x.t.name)}</a><span class="sp"></span>${esc(tname(winnerOf(x.m)))} won ${seriesScore(x.m).sort((p,q)=>q-p).join('–')}</div>`).join('')}</div>
 </div></section>`;
}
/** Glicko expected score with Valve's fixed RD. */
function winChance(a,b){const ra=a&&a.pts!=null?a.pts:1000,rb=b&&b.pts!=null?b.pts:1000,Q=Math.log(10)/400,RD=75,g=1/Math.sqrt(1+3*Q*Q*2*RD*RD/(Math.PI*Math.PI));return 1/(1+10**(-g*(ra-rb)/400));}

/* ---------- Major forecast page ---------- */
function majorView(){
 const majors=S.tournaments.filter(isMajor).sort((a,b)=>a.date<b.date?-1:1);
 if(!majors.length)return`<section class="band"><div class="wrap"><h1>Major forecast</h1><div class="card"><p>There's no Major on the calendar. Create a tournament with the Major template (3 Swiss stages and playoffs) and the forecast appears here.</p><button class="pri" data-a="newEvent">New tournament</button></div></div></section>`;
 const def=nextMajor()||majors.filter(t=>t.status!=='done').slice(-1)[0]||majors[majors.length-1],t=majors.find(x=>x.id===UI.major)||def,D=inviteDate(t),locked=today()>=D,al=majorAlloc(t),pm=al.basis,pal=pm?majorAlloc(pm).slots:null;
 const fmt=majorFormatOk(t);
 const tot=k=>MREG.reduce((s,r)=>s+al.slots[r][k],0);
 const dlt=(r,k)=>{if(!pal)return'';const d=al.slots[r][k]-pal[r][k];return d?` <span class="small ${d>0?'up':'dn'}">${d>0?'+':''}${d}</span>`:'';};
 const allocTable=`<table class="alloc"><thead><tr><th>Region</th><th class="c">Stage 1</th><th class="c">Stage 2</th><th class="c">Stage 3</th><th class="c">Total</th></tr></thead><tbody>
  ${MREG.map(r=>`<tr><td>${regionBadge(r)}<b>${r}</b>${r==='Asia'?' <span class="mut small">incl. Oceania</span>':''}</td>${[0,1,2].map(k=>`<td class="c">${al.slots[r][k]}${dlt(r,k)}</td>`).join('')}<td class="c"><b>${al.slots[r].reduce((a,b)=>a+b,0)}</b></td></tr>`).join('')}
  <tr class="tot"><td>Total</td><td class="c">${tot(0)}</td><td class="c">${tot(1)}</td><td class="c">${tot(2)}</td><td class="c">${tot(0)+tot(1)+tot(2)}</td></tr></tbody></table>`;
 const basisText=pm?`Stage 2 and 3 slots come from <a href="#ev-${esc(pm.id)}">${esc(pm.name)}</a>: each region gets one Stage 3 invite per team it had in the playoffs and one Stage 2 invite per team it had in Stage 3 that missed the playoffs.${al.detail?` Playoffs: ${MREG.map(r=>r+' '+al.detail.po.filter(x=>x.r===r).length).join(', ')}. Stage 3 without playoffs: ${MREG.map(r=>r+' '+al.detail.s3.filter(x=>x.r===r).length).join(', ')}.`:''}`
  :'There\'s no finished Major before this one, so Stage 2 and 3 use Valve\'s split going into Winter 2025 (Europe 5 + 5, Americas 2 + 2, Asia 1 + 1).';
 let body;
 if(!fmt)body=`<div class="card"><p>${esc(t.name)} doesn't use the Major format (3 Swiss stages, then playoffs), so regional invites don't apply. Pick its teams on the event page.</p></div>`;
 else{
  const base=locked?vrs(D):vrs(today()),odds=locked?null:inviteOdds(t,base,700,'major'),by=regionLists(base,t),{out}=allocate(al.slots,by);
  const actual=locked&&t.entries.length?Object.fromEntries(t.entries.map(e=>[e.teamId,+e.stage])):null;
  const stName=k=>k==null?'<span class="mut">Out</span>':`<span class="stg s${k+1}">Stage ${k+1}</span>`;
  body=`<div class="g3m">${MREG.map(R=>{const L=by[R],n=al.slots[R].reduce((a,b)=>a+b,0),show=L.slice(0,n+6);
   return`<div class="card"><div class="row"><h3 style="margin:0">${regionBadge(R)}${R}</h3><span class="sp"></span><span class="mut small">${n} slots</span></div>
   <table class="mf"><thead><tr><th class="n">#</th><th>Team</th><th class="n">VRS</th><th>${locked?'Invited to':'Projected'}</th>${odds?'<th class="n" title="Chance of a Stage 3 invite">S3</th><th class="n" title="Chance of a Stage 2 invite">S2</th><th class="n" title="Chance of a Stage 1 invite">S1</th><th class="n">Any</th>':''}</tr></thead><tbody>
   ${show.map((r,i)=>{const o=odds&&odds.odds[r.id],st=actual?actual[r.id]:out[r.id];const cut=i===n-1?' cutline':'';return`<tr class="${st==null?'dim':''}${cut}"><td class="n">${i+1}</td><td>${teamFlag(tm(r.id))}<a href="#team-${esc(r.id)}">${esc(tname(r.id))}</a>${r.ranked?'':' <span class="mut small" title="Not ranked yet (fewer than 5 matches with this core). Fills a slot only as a last-chance pick.">LCQ</span>'}</td><td class="n">${r.vrs??'–'}</td><td>${stName(st)}</td>
    ${o?`<td class="n small">${pctS(o.s3)}</td><td class="n small">${pctS(o.s2)}</td><td class="n small">${pctS(o.s1)}</td><td class="n"><b>${pctS(o.any)}</b></td>`:odds?'<td colspan="4"></td>':''}</tr>`;}).join('')||'<tr><td colspan="8" class="mut">No eligible teams.</td></tr>'}</tbody></table>
   ${L.length<n?`<p class="small" style="color:var(--hot)">${n-L.length} slot${n-L.length>1?'s':''} without an eligible team: decided by a last-chance qualifier.</p>`:''}</div>`;}).join('')}</div>`;}
 return`<section class="band"><div class="wrap">
 <div class="row"><h1>Major forecast</h1><span class="sp"></span><label>Major<select data-ch="pickMajor">${opts(majors.map(x=>[x.id,x.name+' · '+fmtD(x.date)]),t.id)}</select></label></div>
 <p class="mut" style="max-width:880px">Valve invites 32 teams straight from the regional VRS lists (Europe, Americas, Asia): 16 to Stage 1, 8 to Stage 2 and 8 to Stage 3. Each region's best teams fill its Stage 3 slots first, then Stage 2, then Stage 1. Teams need a full roster to accept. Oceania teams are on the Asia list, as in Valve's standings.</p>
 <div class="g2" style="margin-top:12px"><div class="card"><h3>${tierTag('Major')} ${esc(t.name)}</h3>
  <div class="stat sm"><div><b>${esc(fmtD(t.date))}</b>starts</div><div><b>${esc(fmtD(D))}</b>invites from VRS</div><div><b>${locked?'Locked':Math.max(0,dn(D)-dn(today()))+' days'}</b>${locked?'invitations sent':'until invites'}</div></div>
  ${fmt?`<div class="row" style="margin-top:12px"><a class="btn" href="#ev-${esc(t.id)}">Open event</a>${locked&&t.status==='upcoming'?`<button data-a="sendInv" data-t="${esc(t.id)}">${t.entries.length?'Redo invitations from the VRS':'Send invitations'}</button>`:''}</div>`:''}
  ${!locked&&fmt?'<p class="mut small">Percentages come from 700 simulations of how points could move before the invite date. The closer it gets, the surer they are.</p>':''}</div>
  <div class="card"><h3>Regional slots</h3>${allocTable}<p class="mut small">${basisText} Stage 1 is Valve's call; set its split in Settings.${pal?' Arrows compare with the previous Major.':''}</p></div></div>
 ${body}</div></section>`;
}

/* ---------- team page extras ---------- */
function weeklyRanks(id,weeks=52){const key='wr'+id+weeks+today();if(CACHE.has(key))return CACHE.get(key);const end=dn(today()),out=[];
 for(let i=weeks-1;i>=0;i--){const d=fromDn(end-i*7),r=vrs(d).find(x=>x.id===id);out.push({d,rank:r&&r.ranked?r.rank:null,vrs:r?r.vrs:null});}CACHE.set(key,out);return out;}
function rankDevChart(pts){const W=560,H=230,pad=30,vals=pts.map(p=>p.rank).filter(v=>v!=null);if(vals.length<2)return'<p class="mut small">Not enough ranking history yet. It fills in week by week.</p>';
 const mx=Math.max(10,Math.ceil(Math.max(...vals)/10)*10),x=i=>pad+i/(pts.length-1)*(W-pad-10),y=v=>10+(v-1)/(mx-1)*(H-40);
 let d='',on=false;pts.forEach((p,i)=>{if(p.rank==null){on=false;return;}d+=(on?'L':'M')+x(i).toFixed(1)+' '+y(p.rank).toFixed(1);on=true;});
 const ticks=[1];for(let k=10;k<=mx;k+=10)ticks.push(k);
 return`<svg viewBox="0 0 ${W} ${H}" class="rdc" role="img" aria-label="World ranking development">${ticks.map(k=>`<line x1="${pad}" x2="${W-10}" y1="${y(k)}" y2="${y(k)}" stroke="var(--line)"/><text x="${pad-6}" y="${y(k)+4}" text-anchor="end" class="ax">${k}</text>`).join('')}
 <path d="${d}" fill="none" stroke="#e08a2c" stroke-width="2.2"/>${pts.map((p,i)=>p.rank==null?'':`<circle cx="${x(i)}" cy="${y(p.rank)}" r="2.4" fill="#e08a2c"><title>${esc(fmtD(p.d))}: #${p.rank}</title></circle>`).join('')}
 ${pts.map((p,i)=>i%Math.ceil(pts.length/9)===0?`<text x="${x(i)}" y="${H-6}" text-anchor="middle" class="ax">${esc(MON[+p.d.slice(5,7)-1])} ${esc(p.d.slice(2,4))}</text>`:'').join('')}</svg>`;}
function teamExtras(id){const T=tm(id),wk=weeklyRanks(id,52),last26=wk.slice(-26),cur=wk[wk.length-1].rank,rs=wk.map(w=>w.rank).filter(v=>v!=null),peak=rs.length?Math.min(...rs):null,atPeak=peak?wk.filter(w=>w.rank===peak).length:0,top30=wk.filter(w=>w.rank&&w.rank<=30).length;
 const R=mapRecord(id,today()),P=pool(null),fp=Object.entries(R.maps).filter(([m,r])=>r.pick).sort((a,b)=>b[1].pick-a[1].pick)[0];
 const rows=[...new Set([...P,...Object.keys(R.maps)])].map(m=>({m,r:R.maps[m]})).filter(x=>x.r&&x.r.n).sort((a,b)=>smWin(b.r)-smWin(a.r)||b.r.n-a.r.n);
 return`<div class="card"><h3>Map win statistics, past 3 months</h3>${rows.length?rows.map(x=>`<div class="mwrow">${mapChip(x.m)}<span class="mut small">${fp&&fp[0]===x.m?'First pick':''}</span><span class="sp"></span><span class="mut small">${x.r.w}/${x.r.n}</span><b>${(x.r.w/x.r.n*100).toFixed(1)}%</b></div>`).join(''):'<p class="mut small">No maps played in the past 3 months.</p>'}</div>
 <div class="card"><div class="row"><h3 style="margin:0">World ranking development</h3></div>
  <div class="stat sm" style="margin:10px 0"><div><b>${cur?'#'+cur:'–'}</b>current ranking</div><div><b>${peak?'#'+peak:'–'}</b>peak (past year)</div><div><b>${atPeak} week${atPeak===1?'':'s'}</b>time at peak</div><div><b>${top30}</b>weeks in top 30</div></div>
  ${rankDevChart(last26)}</div>`;}
