/* ---------- Records: the history of this universe ----------
 Official records are rebuilt by replaying every official map in date order, so each record keeps its whole history:
 who set it, when, where, against whom, and how long it stood. Pug records are kept as pugs are played (S.prec),
 FACEIT and ESEA apart, and season/leaderboard records are read from the season archive. */
let REC=null;
const REC_CATS=[['map','Single map'],['series','Series & events'],['career','Career totals'],['streak','Streaks'],['awards','Titles & awards'],['age','Ages & longevity'],['year','Year by year'],['role','By role'],['team','Teams']];
const PREC_CATS=[['pgame','Single pug'],['pcareer','Totals'],['pstreak','Streaks'],['pseason','Seasons & leaderboards']];
const recAge=(p,iso)=>p&&p.born?(dn(iso)-dn(p.born))/365.25:null;
function recSig(){let n=0,d=0;for(const t of S.tournaments){if(t.status==='done')d++;for(const s of t.stages)for(const m of s.matches)if(m.maps)n+=m.maps.length;}
 return[n,d,S.tournaments.length,S.players.length,S.settings.ratingVer||'era',today().slice(0,7),Object.keys(S.no1||{}).length].join('|');}

/* generic trackers */
function recMk(L,D,id,cat,label,o){const r={id,cat,label,hist:[],years:{},top:[],kind:'max',fmt:'int',who:'p',desc:'',...o};D[id]=r;L.push(r);return r;}
const recBetter=(r,a,b)=>r.low?a<b:a>b;
function recTop(r,x){const t=r.top;if(t.length>=10&&!recBetter(r,x.v,t[t.length-1].v))return;t.push(x);t.sort((a,b)=>r.low?a.v-b.v:b.v-a.v);if(t.length>10)t.length=10;}
/** A best-ever value: a new entry each time it's beaten (a tie doesn't take it). */
function recMax(r,v,e){if(v==null||isNaN(v)||(r.minV!=null&&(r.low?v>r.minV:v<r.minV)))return;const x={v,...e},y=e.date.slice(0,4);
 if(!r.years[y]||recBetter(r,v,r.years[y].v))r.years[y]=x;recTop(r,x);if(!r.cur||recBetter(r,v,r.cur.v)){r.hist.push(x);r.cur=x;}}
/** A running total: a new entry each time someone passes the holder; the holder's value keeps growing. */
function recTot(r,who,inc,e){if(!inc)return;const T=r.tot||(r.tot={}),v=(T[who]||0)+inc;T[who]=v;r.info=r.info||{};r.info[who]=e;
 const h=r.cur;if(h&&h.who===who){h.v=v;h.last=e.date;return;}if(!h||v>h.v){const x={...e,who,v,v0:v,last:e.date};r.hist.push(x);r.cur=x;}}
/** A streak: grows while ok, ends on the first miss. The record moves when a run passes the longest one so far. */
function recStr(r,who,ok,e){const R=r.run||(r.run={}),B=r.best||(r.best={});let x=R[who];
 if(!ok){if(x){if(!B[who]||x.n>B[who].n)B[who]={...x.ctx,who,v:x.n,from:x.from,to:x.to,date:x.to};delete R[who];}return;}
 if(!x)x=R[who]={n:0,from:e.date,ctx:e};x.n++;x.to=e.date;
 const h=r.cur;if(h&&h.run===x){h.v=x.n;h.to=e.date;return;}if(!h||x.n>h.v){const y={...x.ctx,who,v:x.n,date:e.date,from:x.from,to:e.date,run:x};r.hist.push(y);r.cur=y;}}
function recFinish(r){
 if(r.kind==='tot'){const T=r.tot||{};r.top=Object.entries(T).sort((a,b)=>b[1]-a[1]).slice(0,10).map(([who,v])=>({...(r.info[who]||{}),who,v}));}
 if(r.kind==='streak'){const B={...(r.best||{})};for(const who in r.run||{}){const x=r.run[who];if(!B[who]||x.n>=B[who].n)B[who]={...x.ctx,who,v:x.n,from:x.from,to:x.to,date:x.to,live:true};}
  r.top=Object.values(B).sort((a,b)=>b.v-a.v||(a.from<b.from?-1:1)).slice(0,10);if(r.cur&&r.cur.run)r.cur.live=r.run[r.cur.who]===r.cur.run;}
 r.hist.forEach((x,i)=>{x.until=r.hist[i+1]?r.hist[i+1].date:null;});}

/* weekly world #1 in the VRS, stored once computed so it never has to be worked out again */
function vrsNo1(){const N=S.no1||(S.no1={}),start=S.worldStart||(S.tournaments.length?S.tournaments.map(t=>t.date).sort()[0]:today());
 let d=dn(start);d+=(8-new Date(fromDn(d)+'T00:00:00Z').getUTCDay())%7;const end=dn(today());let n=0;
 for(;d<=end;d+=7){const iso=fromDn(d);if(iso in N)continue;if(++n>400)break;const r=vrs(iso).find(x=>x.ranked&&x.rank===1);N[iso]=r?r.id:null;}
 return Object.entries(N).filter(([k])=>k<=today()).sort((a,b)=>a[0]<b[0]?-1:1);}

function buildRecords(){const sig=recSig();if(REC&&REC.sig===sig)return REC;
 const L=[],D={},M=(id,cat,label,o)=>recMk(L,D,id,cat,label,o),pn=id=>{const p=pl(id);return p?p.nick:'?';};
 // ---- single map
 M('mKills','map','Most kills in a map',{desc:'Official maps, overtime included'});
 M('mDeaths','map','Most deaths in a map',{desc:'Not one anybody wants'});
 M('mAssists','map','Most assists in a map');
 M('mKdiff','map','Best kill–death difference in a map',{fmt:'signed'});
 M('mRating','map','Highest rating in a map',{fmt:'f2',desc:'HLTV rating of the day, at least 13 rounds'});
 M('mAdr','map','Highest ADR in a map',{fmt:'f1',desc:'At least 13 rounds'});
 M('mHs','map','Most headshots in a map');
 M('mMk','map','Most multi-kill rounds in a map');
 M('mAces','map','Most aces in a map',{minV:1});
 M('mFk','map','Most opening kills in a map');
 M('mClutch','map','Most clutches won in a map',{minV:1});
 M('mBigClutch','map','Biggest clutch',{fmt:'clutch',minV:1,desc:'The first to win a 1v3, then a 1v4, then a 1v5'});
 M('mSwing','map','Highest round swing in a map',{fmt:'swing',desc:'Rating 3.0 stat: average change in round win chance per round'});
 M('mLossKills','map','Most kills in a lost map');
 M('mLowWin','map','Lowest rating on a winning team',{fmt:'f2',low:true,minV:99,desc:'Carried: at least 13 rounds'});
 M('tMargin','map','Biggest map win',{who:'t',fmt:'rounds',desc:'Widest round margin; the first to do it keeps it'});
 M('tRounds','map','Longest map',{who:'t',fmt:'int',desc:'Most rounds played in one map (overtimes)'});
 // ---- series & events
 M('sKills','series','Most kills in a series',{desc:'Best-of-two or longer'});
 M('sRating','series','Highest rating in a series',{fmt:'f2',desc:'At least 2 maps'});
 M('eKills','series','Most kills at one event');
 M('eRating','series','Highest rating at one event',{fmt:'f2',desc:'At least 8 maps'});
 M('eMaps','series','Most maps at one event');
 // ---- career totals (players)
 const T=(id,label,o)=>M(id,'career',label,{kind:'tot',...o});
 T('cMaps','Most official maps');T('cMapsWon','Most maps won');T('cSeries','Most series won');T('cKills','Most career kills');T('cDeaths','Most career deaths');
 T('cAssists','Most career assists');T('cHs','Most career headshots');T('cAces','Most career aces');T('cClutch','Most career clutches');T('cFk','Most career opening kills');
 T('cMk','Most career multi-kill rounds');T('cEvents','Most events played');T('cLan','Most LAN events played');
 M('cRating','career','Highest career rating',{fmt:'f2',desc:'At least 300 maps; checked after every event'});
 // ---- titles & awards
 const A=(id,label,o)=>M(id,'awards',label,{kind:'tot',...o});
 A('aTitles','Most titles (player)');A('aMajors','Most Major titles (player)');A('aBig','Most S-tier and Major titles (player)');A('aFinals','Most finals reached (player)');
 A('aLanTitles','Most LAN titles (player)');A('aMvp','Most event MVPs');A('aMajorMvp','Most Major MVPs');A('aPoty','Most Player of the Year awards');A('aPotyTop','Most top-10 POTY finishes');
 A('aPrize','Most prize money (player)',{fmt:'money'});
 // ---- streaks (players)
 const ST=(id,label,o)=>M(id,'streak',label,{kind:'streak',...o});
 ST('pMapStreak','Most maps won in a row (player)');ST('pSeriesStreak','Most series won in a row (player)');ST('pRatingStreak','Most maps in a row with a 1.00+ rating');
 ST('pHotStreak','Most maps in a row with a 1.30+ rating');ST('pTitleStreak','Most titles in a row (player)',{desc:'Every event played, won'});
 // ---- ages & longevity
 const AG=(id,label,o)=>M(id,'age',label,{fmt:'age',...o});
 AG('gYoungTitle','Youngest title winner',{low:true,minV:99});AG('gOldTitle','Oldest title winner');AG('gYoungMajor','Youngest Major winner',{low:true,minV:99});AG('gOldMajor','Oldest Major winner');
 AG('gYoungMvp','Youngest event MVP',{low:true,minV:99});AG('gYoungDebut','Youngest official debut',{low:true,minV:99});AG('gOldPlay','Oldest player in an official map');AG('gYoungPoty','Youngest Player of the Year',{low:true,minV:99});
 M('gCareer','age','Longest career',{kind:'list',fmt:'days',desc:'First to last official map'});M('gStint','age','Longest spell with one team',{kind:'list',fmt:'days'});M('gClubs','age','Most teams played for',{kind:'list'});
 // ---- year by year
 const Y=(id,label,o)=>M(id,'year',label,{...o});
 Y('yRating','Best rating over a year',{fmt:'f2',desc:'At least 40 maps in the calendar year'});Y('yKills','Most kills in a year');Y('yMaps','Most maps in a year');
 Y('yTitlesP','Most titles in a year (player)');Y('yTitlesT','Most titles in a year (team)',{who:'t'});Y('yWinPct','Best map win rate in a year (team)',{who:'t',fmt:'pct',desc:'At least 40 maps'});Y('yMapsWonT','Most maps won in a year (team)',{who:'t'});
 // ---- roles
 ROLES.forEach(ro=>{M('rY'+ro,'role',`Best ${ro} season`,{fmt:'f2',desc:`Highest year rating by a player listed as ${ro} (at least 40 maps). Roles are today's roles.`});M('rT'+ro,'role',`Most titles as ${ro}`,{kind:'tot'});M('rK'+ro,'role',`Most career kills as ${ro}`,{kind:'tot'});});
 // ---- teams
 const TT=(id,label,o)=>M(id,'team',label,{who:'t',...o});
 TT('tcTitles','Most titles',{kind:'tot'});TT('tcMajors','Most Major titles',{kind:'tot'});TT('tcBig','Most S-tier and Major titles',{kind:'tot'});TT('tcFinals','Most finals',{kind:'tot'});
 TT('tcMapsWon','Most maps won',{kind:'tot'});TT('tcSeries','Most series won',{kind:'tot'});TT('tcPerfect','Most perfect maps',{kind:'tot',desc:'Won without dropping a round'});TT('tcEvents','Most events played',{kind:'tot'});TT('tcPrize','Most prize money',{kind:'tot',fmt:'money'});
 TT('tsMap','Most maps won in a row',{kind:'streak'});TT('tsSeries','Most series won in a row',{kind:'streak'});TT('tsLan','Most LAN series won in a row',{kind:'streak'});TT('tsTitles','Most titles in a row',{kind:'streak',desc:'Every event entered, won'});TT('tsFinals','Most finals in a row',{kind:'streak'});
 TT('tcNo1','Most weeks as world #1',{kind:'tot',desc:'VRS, counted every Monday'});TT('tsNo1','Most weeks in a row as world #1',{kind:'streak'});

 // ---- replay
 const items=[];S.tournaments.forEach(t=>t.stages.forEach((s,si)=>s.matches.forEach(m=>{if(playable(m)&&m.maps&&m.maps.length)items.push({d:matchDay(t,si,m)+si*0.01+(m.rd||0)*0.0001,t,si,m});})));
 S.tournaments.forEach(t=>{if(t.status==='done')items.push({d:dn(tourSpan(t).end)+0.9,t,end:true});});
 items.sort((a,b)=>a.d-b.d);
 const EV={},YR={},first={},last={},curY=+today().slice(0,4),closed=new Set();
 const pe=(pid,iso,extra)=>({who:pid,nick:pn(pid),date:iso,...extra});
 const te=(tid,iso,extra)=>({who:tid,name:tname(tid)||'?',date:iso,...extra});
 const yAcc=(y,pid)=>{const Y=YR[y]||(YR[y]={p:{},t:{},tt:{},tp:{}});return Y.p[pid]||(Y.p[pid]={k:0,R:0,rs:0,maps:0});};
 const yT=(y,tid)=>{const Y=YR[y]||(YR[y]={p:{},t:{},tt:{},tp:{}});return Y.t[tid]||(Y.t[tid]={w:0,n:0});};
 const closeYear=y=>{if(closed.has(y)||y>=curY)return;closed.add(y);const Y=YR[y];const iso=y+'-12-31';
  if(Y){for(const pid in Y.p){const x=Y.p[pid],p=pl(pid),e=pe(pid,iso,{year:y,maps:x.maps});recMax(D.yKills,x.k,e);recMax(D.yMaps,x.maps,e);if(x.maps>=40){const r=x.rs/x.R;recMax(D.yRating,r,e);if(p&&p.role&&D['rY'+p.role])recMax(D['rY'+p.role],r,e);}}
   for(const tid in Y.t){const x=Y.t[tid],e=te(tid,iso,{year:y,maps:x.n});recMax(D.yMapsWonT,x.w,e);if(x.n>=40)recMax(D.yWinPct,x.w/x.n*100,e);}
   for(const tid in Y.tt)recMax(D.yTitlesT,Y.tt[tid],te(tid,iso,{year:y}));for(const pid in Y.tp)recMax(D.yTitlesP,Y.tp[pid],pe(pid,iso,{year:y}));}
  const pr=poty(y);if(pr&&pr.length){const w=pr[0];recTot(D.aPoty,w.id,1,pe(w.id,iso,{year:y}));const a=recAge(pl(w.id),iso);if(a!=null)recMax(D.gYoungPoty,a,pe(w.id,iso,{year:y}));pr.slice(0,10).forEach(x=>recTot(D.aPotyTop,x.id,1,pe(x.id,iso,{year:y})));}};
 for(const it of items){const t=it.t,iso=fromDn(Math.floor(it.d)),y=+iso.slice(0,4);for(const yy of Object.keys(YR).map(Number))if(yy<y)closeYear(yy);
  const evc={ev:t.id,evn:t.name,tier:t.tier,lan:!!t.lan};
  const E=EV[t.id]||(EV[t.id]={p:{}});
  if(it.end){const st=tourStandings(t),g1=st[0],champ=g1&&g1.from===1&&g1.teams.length===1?g1.teams[0]:null,g2=st.find(g=>g.from===2),ru=g2&&g2.teams.length===1?g2.teams[0]:null;
   const teams=[...new Set(st.flatMap(g=>g.teams))],big=t.tier==='Major'||t.tier==='S',maj=t.tier==='Major';
   const plOf=tid=>Object.keys(E.p).filter(pid=>E.p[pid].team===tid);
   teams.forEach(tid=>{recTot(D.tcEvents,tid,1,te(tid,iso,evc));recStr(D.tsTitles,tid,tid===champ,te(tid,iso,evc));recStr(D.tsFinals,tid,tid===champ||tid===ru,te(tid,iso,evc));
    if(+t.prize){const g=st.find(g=>g.teams.includes(tid)),amt=g?prizeFor(t,g.from,g.to):0;if(amt>0){recTot(D.tcPrize,tid,amt,te(tid,iso,evc));const ps=plOf(tid);ps.forEach(pid=>recTot(D.aPrize,pid,amt/Math.max(5,ps.length),pe(pid,iso,evc)));}}});
   if(champ){const ce=te(champ,iso,evc);recTot(D.tcTitles,champ,1,ce);if(maj)recTot(D.tcMajors,champ,1,ce);if(big)recTot(D.tcBig,champ,1,ce);const Y=YR[y]||(YR[y]={p:{},t:{},tt:{},tp:{}});Y.tt[champ]=(Y.tt[champ]||0)+1;
    plOf(champ).forEach(pid=>{const p=pl(pid),e=pe(pid,iso,{...evc,team:tname(champ)});recTot(D.aTitles,pid,1,e);if(maj)recTot(D.aMajors,pid,1,e);if(big)recTot(D.aBig,pid,1,e);if(t.lan)recTot(D.aLanTitles,pid,1,e);
     if(p&&p.role&&D['rT'+p.role])recTot(D['rT'+p.role],pid,1,e);Y.tp[pid]=(Y.tp[pid]||0)+1;const a=recAge(p,iso);if(a!=null){recMax(D.gYoungTitle,a,e);recMax(D.gOldTitle,a,e);if(maj){recMax(D.gYoungMajor,a,e);recMax(D.gOldMajor,a,e);}}});}
   [champ,ru].filter(Boolean).forEach(tid=>{recTot(D.tcFinals,tid,1,te(tid,iso,evc));plOf(tid).forEach(pid=>recTot(D.aFinals,pid,1,pe(pid,iso,{...evc,team:tname(tid)})));});
   const mv=eventMvp(t);if(mv){const e=pe(mv.pid,iso,{...evc,team:tname(mv.team)});recTot(D.aMvp,mv.pid,1,e);if(maj)recTot(D.aMajorMvp,mv.pid,1,e);const a=recAge(pl(mv.pid),iso);if(a!=null)recMax(D.gYoungMvp,a,e);}
   for(const pid in E.p){const x=E.p[pid],e=pe(pid,iso,{...evc,team:tname(x.team),maps:x.maps});recMax(D.eKills,x.k,e);recMax(D.eMaps,x.maps,e);if(x.maps>=8)recMax(D.eRating,x.rs/x.R,e);
    recTot(D.cEvents,pid,1,e);if(t.lan)recTot(D.cLan,pid,1,e);recStr(D.pTitleStreak,pid,x.team===champ,e);
    const C=(EV._c||(EV._c={}))[pid];if(C&&C.maps>=300)recMax(D.cRating,C.rs/C.R,pe(pid,iso,{maps:C.maps}));}
   continue;}
  const m=it.m,la=m.la||[],lb=m.lb||[],w=winnerOf(m),mk=`${t.id}~${it.si}~${m.id}`,SR={};
  m.maps.forEach((mp,i)=>{const R=(+mp.a||0)+(+mp.b||0);if(!R)return;const ws=+mp.a>+mp.b?'a':'b',wt=ws==='a'?m.ta:m.tb,lt=ws==='a'?m.tb:m.ta,hi=Math.max(+mp.a,+mp.b),lo=Math.min(+mp.a,+mp.b);
   const mc={...evc,mk,map:mp.map};
   recMax(D.tMargin,hi-lo,te(wt,iso,{...mc,opp:tname(lt),score:hi+'–'+lo}));recMax(D.tRounds,R,te(wt,iso,{...mc,opp:tname(lt),score:hi+'–'+lo}));
   recStr(D.tsMap,m.ta,ws==='a',te(m.ta,iso,mc));recStr(D.tsMap,m.tb,ws==='b',te(m.tb,iso,mc));recTot(D.tcMapsWon,wt,1,te(wt,iso,mc));if(lo===0)recTot(D.tcPerfect,wt,1,te(wt,iso,{...mc,opp:tname(lt),score:hi+'–0'}));
   const ya=yT(y,m.ta),yb=yT(y,m.tb);ya.n++;yb.n++;(ws==='a'?ya:yb).w++;
   if(!mp.stats)return;
   for(const pid in mp.stats){const st=mp.stats[pid];if(!st||blank(st.k))continue;const side=la.includes(pid)?'a':lb.includes(pid)?'b':null,won=side?side===ws:null,l=mapLine(st,R),rt=mapRating(st,R,iso),p=pl(pid);
    const e=pe(pid,iso,{...mc,team:side?tname(side==='a'?m.ta:m.tb):'',opp:side?tname(side==='a'?m.tb:m.ta):'',score:side==='a'?mp.a+'–'+mp.b:side==='b'?mp.b+'–'+mp.a:'',rating:+rt.toFixed(2),k:l.k,d:l.d});
    recMax(D.mKills,l.k,e);recMax(D.mDeaths,l.d,e);recMax(D.mAssists,l.a,e);recMax(D.mKdiff,l.k-l.d,e);recMax(D.mHs,l.hs,e);if(st.mk!=null)recMax(D.mMk,+st.mk,e);
    if(Array.isArray(st.m))recMax(D.mAces,st.m[4],e);if(st.fk!=null)recMax(D.mFk,+st.fk,e);
    const cl=Array.isArray(st.cl)?st.cl:null;if(cl){recMax(D.mClutch,cl.reduce((a,b)=>a+b,0),e);let big=0;cl.forEach((n,j)=>{if(n)big=j+1;});recMax(D.mBigClutch,big,e);}
    if(st.sw!=null&&!blank(st.sw))recMax(D.mSwing,+st.sw/R,e);
    if(R>=13){recMax(D.mRating,rt,e);recMax(D.mAdr,l.adr,e);if(won)recMax(D.mLowWin,rt,e);}
    if(won===false)recMax(D.mLossKills,l.k,e);
    recTot(D.cMaps,pid,1,e);if(won)recTot(D.cMapsWon,pid,1,e);recTot(D.cKills,pid,l.k,e);recTot(D.cDeaths,pid,l.d,e);recTot(D.cAssists,pid,l.a,e);recTot(D.cHs,pid,l.hs,e);
    if(Array.isArray(st.m))recTot(D.cAces,pid,st.m[4],e);if(cl)recTot(D.cClutch,pid,cl.reduce((a,b)=>a+b,0),e);if(st.fk!=null)recTot(D.cFk,pid,+st.fk,e);if(st.mk!=null)recTot(D.cMk,pid,+st.mk,e);
    if(p&&p.role&&D['rK'+p.role])recTot(D['rK'+p.role],pid,l.k,e);
    if(won!=null)recStr(D.pMapStreak,pid,won,e);recStr(D.pRatingStreak,pid,rt>=1,e);recStr(D.pHotStreak,pid,rt>=1.3,e);
    const a=recAge(p,iso);if(a!=null){if(!first[pid])recMax(D.gYoungDebut,a,e);recMax(D.gOldPlay,a,e);}
    if(!first[pid])first[pid]=iso;last[pid]=iso;
    const s=SR[pid]||(SR[pid]={k:0,R:0,rs:0,maps:0,side});s.k+=l.k;s.R+=R;s.rs+=rt*R;s.maps++;
    const ev=E.p[pid]||(E.p[pid]={k:0,R:0,rs:0,maps:0,team:null});ev.k+=l.k;ev.R+=R;ev.rs+=rt*R;ev.maps++;if(side)ev.team=side==='a'?m.ta:m.tb;
    const C=(EV._c||(EV._c={}))[pid]||(EV._c[pid]={R:0,rs:0,maps:0});C.R+=R;C.rs+=rt*R;C.maps++;
    const ya=yAcc(y,pid);ya.k+=l.k;ya.R+=R;ya.rs+=rt*R;ya.maps++;}});
  for(const pid in SR){const s=SR[pid];if(s.maps<2)continue;const e=pe(pid,iso,{...evc,mk,team:s.side?tname(s.side==='a'?m.ta:m.tb):'',opp:s.side?tname(s.side==='a'?m.tb:m.ta):'',maps:s.maps});recMax(D.sKills,s.k,e);recMax(D.sRating,s.rs/s.R,e);}
  if(w){const lt=w===m.ta?m.tb:m.ta,sc=seriesScore(m),e=te(w,iso,{...evc,mk,opp:tname(lt),score:Math.max(...sc)+'–'+Math.min(...sc)});recTot(D.tcSeries,w,1,e);
   [m.ta,m.tb].forEach(tid=>{recStr(D.tsSeries,tid,tid===w,te(tid,iso,{...evc,mk}));if(t.lan)recStr(D.tsLan,tid,tid===w,te(tid,iso,{...evc,mk}));});
   [...la,...lb].forEach(pid=>{if(!pl(pid))return;const won=(la.includes(pid)?m.ta:m.tb)===w,e2=pe(pid,iso,{...evc,mk});if(won)recTot(D.cSeries,pid,1,e2);recStr(D.pSeriesStreak,pid,won,e2);});}}
 Object.keys(YR).map(Number).sort().forEach(closeYear);
 // VRS #1 weeks
 let prev=null;vrsNo1().forEach(([iso,tid])=>{if(prev&&prev!==tid)recStr(D.tsNo1,prev,false,te(prev,iso,{}));if(tid){recTot(D.tcNo1,tid,1,te(tid,iso,{}));recStr(D.tsNo1,tid,true,te(tid,iso,{}));}prev=tid;});
 // longevity lists
 const now=today();D.gCareer.top=Object.keys(first).map(pid=>({who:pid,nick:pn(pid),v:dn(last[pid])-dn(first[pid]),from:first[pid],to:last[pid],date:last[pid]})).sort((a,b)=>b.v-a.v).slice(0,10);
 const stints=[],clubs=[];S.players.forEach(p=>{const seg=careerSegments(p.id);const ts=new Set(seg.map(x=>x.team));if(ts.size)clubs.push({who:p.id,nick:p.nick,v:ts.size,date:now});seg.forEach(x=>stints.push({who:p.id,nick:p.nick,v:dn(x.to||now)-dn(x.from),from:x.from,to:x.to,team:tname(x.team),live:!x.to,date:x.to||now}));});
 D.gStint.top=stints.sort((a,b)=>b.v-a.v).slice(0,10);D.gClubs.top=clubs.sort((a,b)=>b.v-a.v).slice(0,10);
 L.forEach(recFinish);
 REC={sig,list:L,by:D};return REC;}

/* ---------- pug records, kept as games are played ---------- */
const PREC_DEF=[['gKills','pgame','Most kills in a pug'],['gDeaths','pgame','Most deaths in a pug'],['gRating','pgame','Highest rating in a pug',{fmt:'f2'}],['gAdr','pgame','Highest ADR in a pug',{fmt:'f1'}],
 ['gKdiff','pgame','Best kill–death difference in a pug',{fmt:'signed'}],['gGain','pgame','Biggest gain from one pug',{fmt:'signed'}],['gPeak','pcareer','Highest rating ever reached',{desc:'Elo on FACEIT, points on ESEA'}],
 ['tGames','pcareer','Most pugs played',{kind:'tot'}],['tWins','pcareer','Most pugs won',{kind:'tot'}],['sWin','pstreak','Longest pug win streak',{kind:'streak'}],['sLoss','pstreak','Longest pug losing streak',{kind:'streak',desc:'Infamous'}]];
function precStore(P){const R=S.prec||(S.prec={}),o=R[P]||(R[P]={r:{},run:{}});PREC_DEF.forEach(([id])=>{o.r[id]=o.r[id]||{hist:[],years:{},top:[]};});return o;}
function precMax(r,v,e,low){if(v==null||isNaN(v))return;const x={v,...e},y=e.date.slice(0,4),b=(a,c)=>low?a<c:a>c;if(!r.years[y]||b(v,r.years[y].v))r.years[y]=x;
 const t=r.top;if(t.length<10||b(v,t[t.length-1].v)){t.push(x);t.sort((a,c)=>c.v-a.v);if(t.length>10)t.length=10;}const h=r.hist[r.hist.length-1];if(!h||b(v,h.v))r.hist.push(x);}
function precTot(r,who,v,e){const h=r.hist[r.hist.length-1];if(h&&h.who===who){h.v=v;h.last=e.date;return;}if(!h||v>h.v)r.hist.push({...e,who,v,v0:v,last:e.date});}
function precStreak(o,id,who,ok,e){const r=o.r[id],k=id+'|'+who;let x=o.run[k];
 if(!ok){if(x){const b={who,nick:e.nick,v:x[0],from:x[1],to:x[2],date:x[2]};const t=r.top;if(t.length<10||b.v>t[t.length-1].v){t.push(b);t.sort((a,c)=>c.v-a.v);if(t.length>10)t.length=10;}delete o.run[k];}return;}
 if(!x)x=o.run[k]=[0,e.date,e.date];x[0]++;x[2]=e.date;const h=r.hist[r.hist.length-1];
 if(h&&h.who===who&&h.from===x[1]){h.v=x[0];h.to=e.date;return;}if(!h||x[0]>h.v)r.hist.push({who,nick:e.nick,v:x[0],from:x[1],to:e.date,date:e.date});}
/** Called for every pug, for every player in it, with their log row [date,map,my,op,K,D,A,ADR,HS,rating×100,value,change,…]. */
function precFeed(p,row,era,won,games,wins){if(!p)return;const o=precStore(era==='faceit'?'F':'E'),R=o.r,e={who:p.id,nick:p.nick,date:row[0],map:row[1],score:row[2]+'–'+row[3],k:row[4],d:row[5],rating:row[9]/100};
 precMax(R.gKills,row[4],e);precMax(R.gDeaths,row[5],e);precMax(R.gRating,row[9]/100,e);precMax(R.gAdr,+row[7],e);precMax(R.gKdiff,row[4]-row[5],e);if(row[11]>0)precMax(R.gGain,row[11],e);precMax(R.gPeak,row[10],e);
 if(games!=null){precTot(R.tGames,p.id,games,e);precTot(R.tWins,p.id,wins,e);}
 if(won!=null){precStreak(o,'sWin',p.id,won,e);precStreak(o,'sLoss',p.id,!won,e);}}
/** First time: fill the single-game records from every player's recent pug logs. */
function precBackfill(){if(S.precV===1)return;S.prec={};const rows=[];S.players.forEach(p=>['faceit','esea'].forEach(era=>{const L=p.pug&&p.pug[era];(L&&L.log||[]).forEach(r=>rows.push([p,r,era]));}));
 rows.sort((a,b)=>a[1][0]<b[1][0]?-1:a[1][0]>b[1][0]?1:0).forEach(([p,r,era])=>precFeed(p,r,era,r[2]>r[3],null,null));S.precV=1;}
/** Pug records in the shape the Records page draws: stored ones, plus season and leaderboard records from the archive. */
function pugRecords(P){precBackfill();const o=precStore(P),out=[],F=P==='F',U=F?'Elo':'points';
 PREC_DEF.forEach(([id,cat,label,x])=>{const r=o.r[id],k=(x&&x.kind)||'max';const rec={id:'p'+P+id,cat,label:label.replace('rating ever',F?'Elo ever':'points ever'),who:'p',kind:k,fmt:'int',desc:'',...(x||{}),hist:r.hist.map(h=>({...h})),years:r.years,top:r.top.slice()};
  if(k==='tot'){const f=id==='tGames'?(p=>(F?p.pug.faceit:p.pug.esea).games||0):(p=>(F?p.pug.faceit:p.pug.esea).wins||0);rec.top=S.players.map(p=>({who:p.id,nick:p.nick,v:f(p),date:today()})).filter(x=>x.v).sort((a,b)=>b.v-a.v).slice(0,10);}
  if(k==='streak'){const live=Object.entries(o.run).filter(([kk])=>kk.startsWith(id+'|')).map(([kk,x])=>({who:kk.split('|')[1],nick:pn_(kk.split('|')[1]),v:x[0],from:x[1],to:x[2],date:x[2],live:true}));rec.top=[...rec.top,...live].sort((a,b)=>b.v-a.v).slice(0,10);}
  rec.cur=rec.hist[rec.hist.length-1]||null;rec.hist.forEach((h,i)=>h.until=rec.hist[i+1]?rec.hist[i+1].date:null);out.push(rec);});
 // seasons
 const H=(S.pugHistory||[]).filter(h=>h.key[0]===P).slice().reverse(),L=[],D={},MK=(id,label,o2)=>{const r=recMk(L,D,'p'+P+id,'pseason',label,o2);return r;};
 MK('sN1','Most seasons finished world #1',{kind:'tot'});MK('sRN1','Most seasons finished #1 in a region',{kind:'tot'});MK('sTop10','Most world top-10 season finishes',{kind:'tot'});
 MK('sHigh','Highest season-end '+U);MK('sGames','Most pugs in one season');MK('sWr','Best season win rate',{fmt:'pct',desc:'At least 50 pugs'});MK('sWk','Most weeks as world #1',{kind:'tot'});MK('sWkRun','Most weeks in a row as world #1',{kind:'streak'});
 H.forEach(h=>{const iso=h.ended;(h.top||[]).forEach((x,i)=>{const e={who:x.pid,nick:x.nick,date:iso,season:h.label};if(i===0)recTot(D['p'+P+'sN1'],x.pid,1,e);recTot(D['p'+P+'sTop10'],x.pid,1,e);recMax(D['p'+P+'sHigh'],x.val,e);});
  Object.entries(h.reg||{}).forEach(([reg,arr])=>{const x=arr&&arr[0];if(x)recTot(D['p'+P+'sRN1'],x.pid,1,{who:x.pid,nick:x.nick,date:iso,season:h.label+' · '+reg});});});
 const seas=[];S.players.forEach(p=>{const Lx=F?p.pug.faceit:p.pug.esea;(Lx.seasons||[]).forEach(z=>seas.push({p,z}));});
 seas.sort((a,b)=>a.z.key<b.z.key?-1:1).forEach(({p,z})=>{const iso=(H.find(h=>h.key===z.key)||{}).ended||today(),e={who:p.id,nick:p.nick,date:iso,season:z.label};recMax(D['p'+P+'sGames'],z.g,e);if(z.g>=50)recMax(D['p'+P+'sWr'],z.w/z.g*100,e);});
 const W=S.pugWeeks||{};let prev=null;Object.keys(W).filter(k=>k[0]===P).sort((a,b)=>slotOfKey(a)-slotOfKey(b)).forEach(k=>W[k].weeks.forEach(wk=>{const x=wk.World&&wk.World[0];const who=x&&x[0];
  if(prev&&prev!==who)recStr(D['p'+P+'sWkRun'],prev,false,{who:prev,nick:pn_(prev),date:wk.d});if(who){const e={who,nick:pn_(who),date:wk.d,season:W[k].label};recTot(D['p'+P+'sWk'],who,1,e);recStr(D['p'+P+'sWkRun'],who,true,e);}prev=who;}));
 L.forEach(recFinish);return[...out,...L];}
const pn_=id=>{const p=pl(id);return p?p.nick:'?';};

/* ---------- news when a big record falls ---------- */
const REC_NEWS=new Set(['mKills','mRating','mAces','mBigClutch','tMargin','sKills','eRating','cKills','cMaps','aTitles','aMajors','tcTitles','tcMajors','tsMap','tsSeries','tsTitles','pMapStreak','gYoungMajor','yRating','tcNo1']);
function recNews(){if(!S.tournaments.length)return;const R=buildRecords(),since=S.recNewsAt||today(),ws=dn(S.worldStart||since);let n=0;
 if(!S.recNewsAt){S.recNewsAt=today();return;}
 R.list.forEach(r=>{if(!REC_NEWS.has(r.id))return;r.hist.forEach((x,i)=>{if(i===0||x.date<since||x.date>=today()||dn(x.date)-ws<90||n>=6)return;const prevE=r.hist[i-1];if(r.kind==='tot'&&prevE.who===x.who)return;
  const who=r.who==='t'?(x.name||'?'):(x.nick||'?');n++;
  S.news.unshift({id:uid(),date:x.date,kind:'record',text:`Record: ${who} ${r.kind==='tot'?'passes '+(r.who==='t'?prevE.name:prevE.nick)+' for':r.kind==='streak'?'now holds':'sets a new'} ${r.label.toLowerCase().replace(/^most |^highest |^biggest |^best |^longest |^youngest |^oldest /,m=>m)} (${recFmt(r,x.v)})${x.evn?' at '+x.evn:''}`,ref:'records',rec:r.id});});});
 S.news.sort((a,b)=>a.date<b.date?1:a.date>b.date?-1:0);S.recNewsAt=today();}

/* ---------- formatting ---------- */
function recFmt(r,v){if(v==null)return'–';switch(r.fmt){case'f2':return(+v).toFixed(2);case'f1':return(+v).toFixed(1);case'pct':return(+v).toFixed(1)+'%';case'signed':return(v>0?'+':'')+Math.round(v);
 case'swing':return(v>0?'+':'')+(+v).toFixed(2)+'%';case'money':return money(v);case'rounds':return'+'+v+' rounds';case'clutch':return'1v'+v;
 case'age':{const y=Math.floor(v),d=Math.round((v-y)*365.25);return y+'y '+d+'d';}case'days':return spanText(fromDn(0),fromDn(v));default:return Math.round(v).toLocaleString('en-US');}}
const recHeld=(a,b)=>{const d=dn(b||today())-dn(a);return d<1?'under a day':d<14?d+' day'+(d===1?'':'s'):spanText(a,b||today());};
function recWho(r,x,big){if(!x)return'<span class="mut">–</span>';if(r.who==='t'){const T=tm(x.who);return`${T?teamLogo(T,big?28:18):''}${T?`<a href="#team-${esc(x.who)}">${esc(T.name)}</a>`:esc(x.name||'?')}`;}
 const p=pl(x.who);return`${flag(p&&p.country)}${p?`<a href="#player-${esc(x.who)}">${esc(p.nick)}</a>`:esc(x.nick||'?')}`;}
function recCtx(x){const b=[];if(x.team)b.push(esc(x.team));if(x.opp)b.push('vs '+esc(x.opp));if(x.score)b.push(esc(x.score));if(x.map)b.push(esc(mapLabel(x.map)));
 if(x.season)b.push(esc(x.season));if(x.evn)b.push(x.ev?`<a href="#ev-${esc(x.ev)}">${esc(x.evn)}</a>`:esc(x.evn));if(x.from&&x.to&&x.from!==x.to)b.push(esc(fmtD(x.from))+' – '+(x.live?'ongoing':esc(fmtD(x.to))));return b.join(' · ');}

/* ---------- the page ---------- */
function recStep(r){const H=r.hist.filter(x=>x.date);if(H.length<2)return'';const W=560,Hh=120,P=26,d0=dn(H[0].date),d1=Math.max(dn(today()),d0+1),vs=H.map(x=>+x.v),lo=Math.min(...vs),hi=Math.max(...vs),sp=hi-lo||1;
 const X=d=>P+(d-d0)/(d1-d0)*(W-2*P),Yv=v=>r.low?P/2+(v-lo)/sp*(Hh-P):Hh-P/2-(v-lo)/sp*(Hh-P);let path='';
 H.forEach((x,i)=>{const nx=i+1<H.length?dn(H[i+1].date):d1;path+=`${i?'L':'M'}${X(dn(x.date)).toFixed(1)},${Yv(+x.v).toFixed(1)}H${X(nx).toFixed(1)}`;});
 return`<svg class="recstep" viewBox="0 0 ${W} ${Hh}" role="img" aria-label="How the record moved over time"><path d="${path}" fill="none" stroke="var(--t)" stroke-width="2"/>${H.map(x=>`<circle cx="${X(dn(x.date)).toFixed(1)}" cy="${Yv(+x.v).toFixed(1)}" r="3.5" fill="var(--t)"><title>${esc(fmtD(x.date))}: ${esc(recFmt(r,x.v))} · ${esc(r.who==='t'?x.name||'':x.nick||'')}</title></circle>`).join('')}
 <text x="${P}" y="${Hh-4}" class="ax">${esc(H[0].date.slice(0,4))}</text><text x="${W-P}" y="${Hh-4}" class="ax" text-anchor="end">${esc(today().slice(0,4))}</text></svg>`;}
function recDetail(r){const tab=UI.recTab||'hist',yrs=Object.keys(r.years||{}).sort().reverse();
 const tabs=`<div class="tabs sm">${[['hist','Record history'],['top','All-time top 10'],...(yrs.length?[['years','Year by year']]:[])].map(([k,l])=>`<button class="${tab===k?'on':''}" data-a="recTab" data-k="${k}">${l}</button>`).join('')}</div>`;
 let body='';
 if(tab==='hist'){body=r.hist.length?`${recStep(r)}<div class="scroll"><table class="rect"><thead><tr><th class="n">#</th><th class="n">${r.kind==='tot'?'Value':'Record'}</th><th>Holder</th><th>Set</th><th>Where</th><th>Stood for</th></tr></thead><tbody>
  ${r.hist.slice().reverse().map((x,i,a)=>`<tr class="${i===0?'cur':''}"><td class="n mut">${a.length-i}</td><td class="n"><b>${recFmt(r,x.v)}</b>${r.kind==='tot'&&x.v0!=null&&x.v0!==x.v?`<div class="mut small">took it at ${recFmt(r,x.v0)}</div>`:''}</td><td>${recWho(r,x)}</td><td class="small">${esc(fmtD(r.kind==='streak'&&x.from?x.from:x.date))}</td><td class="small mut">${recCtx(x)}</td><td class="small">${x.until?recHeld(x.date,x.until):`<b style="color:var(--ok)">Current</b> · ${recHeld(x.date)}`}</td></tr>`).join('')}</tbody></table></div>`
  :r.kind==='list'?'<p class="mut small">This record is a ranking of the whole history; see the top 10.</p>':'<p class="mut small">Not set yet.</p>';}
 else if(tab==='top')body=r.top.length?`<table class="rect"><thead><tr><th class="n">#</th><th class="n">Value</th><th>${r.who==='t'?'Team':'Player'}</th><th>When</th><th>Where</th></tr></thead><tbody>${r.top.map((x,i)=>`<tr><td class="n mut">${i+1}</td><td class="n"><b>${recFmt(r,x.v)}</b></td><td>${recWho(r,x)}${x.live?' <span class="pill" style="font-size:11px">Active</span>':''}</td><td class="small">${esc(r.kind==='tot'?'':fmtD(x.from||x.date))}</td><td class="small mut">${recCtx(x)}</td></tr>`).join('')}</tbody></table>`:'<p class="mut small">Nothing yet.</p>';
 else body=`<table class="rect"><thead><tr><th>Year</th><th class="n">Best</th><th>${r.who==='t'?'Team':'Player'}</th><th>Where</th></tr></thead><tbody>${yrs.map(y=>{const x=r.years[y],rec=r.hist.includes(x);return`<tr><td>${y}</td><td class="n"><b>${recFmt(r,x.v)}</b>${rec?' <span class="pill" style="font-size:11px" title="Set the all-time record">WR</span>':''}</td><td>${recWho(r,x)}</td><td class="small mut">${recCtx(x)}</td></tr>`;}).join('')}</tbody></table>`;
 return`<div class="recdet">${r.desc?`<p class="mut small" style="margin:0 0 8px">${esc(r.desc)}</p>`:''}${tabs}${body}</div>`;}
function recCard(r){const x=r.cur||(r.kind==='list'?r.top[0]:null),open=UI.recOpen===r.id,n=r.hist.length;
 return`<div class="card reccard${open?' open':''}" id="rec-${esc(r.id)}"><button class="rechead" data-a="recOpen" data-k="${esc(r.id)}" aria-expanded="${open}">
  <span class="mut small">${esc(r.label)}</span><span class="recv">${x?recFmt(r,x.v):'–'}</span><span class="recw">${x?recWho(r,x,true):'<span class="mut">Not set yet</span>'}</span>
  <span class="mut small">${x?recCtx(x):''}</span>
  <span class="small recmeta">${x&&r.kind!=='list'?(r.kind==='streak'&&x.live?'<b style="color:var(--ok)">Streak still going</b> · ':'')+'Held since '+esc(fmtD(x.date))+' ('+recHeld(x.date)+')':''}${n>1?` · broken ${n-1} time${n>2?'s':''}`:''}</span></button>
  ${open?recDetail(r):''}</div>`;}
function recordsView(){const scope=UI.recS||'off',isP=scope!=='off',list=isP?pugRecords(scope==='F'?'F':'E'):buildRecords().list,cats=isP?PREC_CATS:REC_CATS,cat=UI.recC||'',q=(UI.rq||'').toLowerCase();
 const shown=list.filter(r=>(!cat||r.cat===cat||(!cats.some(c=>c[0]===cat)))&&(!q||r.label.toLowerCase().includes(q)));
 const recent=list.flatMap(r=>r.hist.filter((x,i)=>i>0&&r.kind!=='list').map(x=>({r,x}))).sort((a,b)=>a.x.date<b.x.date?1:-1).slice(0,8);
 const groups=cats.filter(([k])=>!cat||k===cat).map(([k,l])=>{const rs=shown.filter(r=>r.cat===k);return rs.length?`<h2 class="rech">${esc(l)} <span class="mut small">${rs.length}</span></h2><div class="recgrid">${rs.map(recCard).join('')}</div>`:'';}).join('');
 return`<section class="band"><div class="wrap"><div class="row"><h1>Records</h1><span class="sp"></span><span class="mut small">${list.length} records · ${list.reduce((a,r)=>a+Math.max(0,r.hist.length-1),0).toLocaleString('en-US')} times broken</span></div>
 <p class="mut" style="max-width:780px">Every record keeps its history: who set it, when, where and how long it stood until someone beat it. Official matches and pugs are kept apart.${isP?'':` Ratings are HLTV ${esc(S.settings.ratingVer&&S.settings.ratingVer!=='era'?S.settings.ratingVer:'of the day')}.`}</p>
 <div class="tabs">${[['off','Official matches'],['F','Pugs · FACEIT'],['E','Pugs · ESEA']].map(([k,l])=>`<button class="${scope===k?'on':''}" data-a="recScope" data-k="${k}">${l}</button>`).join('')}</div>
 <div class="row" style="margin:12px 0;flex-wrap:wrap;gap:6px"><button class="sm ${!cat?'pri':''}" data-a="recCat" data-k="">All</button>${cats.map(([k,l])=>`<button class="sm ${cat===k?'pri':''}" data-a="recCat" data-k="${k}">${esc(l)}</button>`).join('')}<span class="sp"></span><input type="search" placeholder="Find a record" value="${esc(UI.rq||'')}" data-ui="rq" style="width:200px"></div>
 ${recent.length&&!q?`<div class="card"><h3 style="margin-top:0">Recently broken</h3><div class="recent">${recent.map(({r,x})=>`<button class="rbx" data-a="recOpen" data-k="${esc(r.id)}" data-c="${esc(r.cat)}"><span class="mut small">${esc(fmtD(x.date))}</span><b>${esc(r.label)}</b><span>${recWho(r,x)} · ${recFmt(r,x.v)}</span></button>`).join('')}</div></div>`:''}
 ${groups||'<div class="card"><p class="mut">No records match.</p></div>'}</div></section>`;}
