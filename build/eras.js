/* ---------- Rankings and Major qualification by era ----------
 Before October 2015 there was no official ranking: media outlets published a monthly top list, and organisers
 invited on reputation. From October 2015 a weekly world ranking (in the style of HLTV's) drives invites. Valve
 published its Regional Standings (VRS) in early 2023 for the BLAST Paris Major cycle; from then on Valve invites use them.
 Both points rankings start every team at 0: points come from results over the last 12 months, so a new team grinds up.
 Valve Majors began with DreamHack Winter 2013. From 2014 the top eight of a Major returned as Legends and the rest came
 through a Major qualifier; from 2016 regional Minors fed that qualifier; from Boston 2018 the qualifier became the Major's
 Challengers stage; from 2020 Regional Major Ranking (RMR) events decided the spots; from 2025 the VRS invites directly. */
const VRS_FROM='2023-02-01',WR_FROM='2015-10-01';
function rankSys(iso){iso=iso||today();return iso>=VRS_FROM?'vrs':iso>=WR_FROM?'world':'media';}
const rankLabel=iso=>{const s=rankSys(iso);return s==='vrs'?'VRS':s==='world'?'World ranking':artOutlet(iso)+' ranking';};
/** The date of the ranking in force on a day: media rankings came out on the 1st of the month, the world ranking every Monday. */
function rankPub(iso){if(rankSys(iso)==='media')return iso.slice(0,8)+'01';const d=dn(iso),wd=new Date(iso+'T00:00:00Z').getUTCDay();return fromDn(d-((wd+6)%7));}
const RK_TIER={Major:1000,S:500,A:250,B:100,C:40};
const rkShare=f=>f===1?1:f===2?0.65:f<=4?0.45:f<=8?0.25:f<=16?0.1:0.04;
/** Points ranking: event results over 12 months (fading), plus form from series won in the last 60 days. Every team starts at 0. */
function ptsRank(asOf,hyp){const pub=hyp?asOf:rankPub(asOf),key='pr'+pub+(hyp?'|'+(hyp.t||hyp.id)+':'+(hyp.w||''):'');if(CACHE.has(key))return CACHE.get(key);
 const end=dn(pub),P={},o=id=>P[id]||(P[id]={ach:0,form:0,lan:0,w:0,l:0,events:[]});
 for(const t of S.tournaments){if(t.women||(hyp&&hyp.t===t.id))continue;
  if(t.status==='done'){const e=dn(tourSpan(t).end);if(e<=end&&end-e<=365){const fade=1-(end-e)/365,size=clamp(((t.entries||[]).length||16)/16,0.6,1.3),W=(RK_TIER[t.tier]||30)*(t.lan?1.15:1)*size;
   tourStandings(t).forEach(g=>g.teams.forEach(id=>{const v=W*rkShare(g.from)*fade;o(id).ach+=v;if(t.lan)o(id).lan+=v*0.13;o(id).events.push({t:t.id,v});}));}}
  t.stages.forEach((s,si)=>s.matches.forEach(m=>{if(!playable(m))return;let w=winnerOf(m),d;if(hyp&&hyp.id===m.id){w=hyp.w;d=end;}else{if(!w)return;d=matchDay(t,si,m);}if(d>end||end-d>60)return;
   const L=w===m.ta?m.tb:m.ta;o(w).w++;o(L).l++;o(w).form+=4*(t.lan?1.25:1);}));}
 // a win is worth more against a team with results
 const achMax=Math.max(1,...Object.values(P).map(x=>x.ach));
 for(const id in P){const x=P[id];x.form*=0.6+0.8*Math.min(1,x.ach/achMax+0.2);}
 const out=[];S.teams.forEach(T=>{if(isFem(T))return;const x=P[T.id]||{ach:0,form:0,lan:0,w:0,l:0,events:[]},pts=Math.round(x.ach+x.form+x.lan),region=teamRegion(T);
  out.push({id:T.id,vrs:pts,points:pts,ach:Math.round(x.ach),form:Math.round(x.form),lan:Math.round(x.lan),matches:x.w+x.l,w:x.w,l:x.l,region,mregion:mReg(region),ranked:pts>0&&starters(T).length>=(+S.settings.squadSize||5),mods:{},winnings:[],events:x.events.sort((a,b)=>b.v-a.v).slice(0,3)});});
 out.sort((a,b)=>(b.ranked-a.ranked)||b.vrs-a.vrs||(ovrT(b.id)-ovrT(a.id)));let gr=0;const rr={};
 out.forEach((r,i)=>{r.order=i+1;if(r.ranked){r.rank=++gr;rr[r.region]=(rr[r.region]||0)+1;r.rrank=rr[r.region];}});
 CACHE.set(key,out);return out;}
const ovrT=id=>{const T=tm(id);if(!T)return 0;const st=starters(T);return st.length?st.reduce((a,p)=>a+ovr(pl(p)),0)/st.length:0;};
/** The ranking in force on a day, in the VRS row shape every caller expects. */
function vrs(asOf,hyp){return rankSys(asOf)==='vrs'?vrsValve(asOf,hyp):ptsRank(asOf,hyp);}

/* ---- Major qualification paths ---- */
function majorPathKind(t){if(!isMajor(t)||!t.gen||majorFormatOk(t))return null;const y=yr(t.date);
 return y<2014?null:y<2016?'legends':y<2018?'minors-q':y<2020?'minors':y<2025?'rmr':null;}
const PATH_NAME={legends:'Legends and the Major qualifier',['minors-q']:'Legends, Minors and the Major qualifier',minors:'Legends, the Minors and the Challengers stage',rmr:'Regional Major Ranking (RMR) events'};
function prevMajorPlaces(M){const pm=prevMajor(M);if(!pm)return{top:[],mid:[]};const st=tourStandings(pm),flat=[];st.forEach(g=>g.teams.forEach(id=>flat.push({id,from:g.from})));
 const ok=id=>{const T=tm(id);return T&&starters(T).length>=(+S.settings.squadSize||5)&&canEnter(T,M);};return{pm,top:flat.filter(x=>x.from<=8&&ok(x.id)).map(x=>x.id),mid:flat.filter(x=>x.from>8&&x.from<=16&&ok(x.id)).map(x=>x.id)};}
/** Creates a qualifier event that feeds a Major. slots: [legends, challengers]. */
function mkQual(M,name,region,date,n,fmt,slots,taken,tier,prize){const list=vrs(today()).filter(r=>{const T=tm(r.id);return T&&!taken.has(r.id)&&canEnter(T,M)&&(!region||mReg(teamRegion(T))===region)&&starters(T).length>=(+S.settings.squadSize||5);});
 const orgs=new Set(),pick=[];for(const r of list){if(pick.length>=n)break;const o=orgOf(tm(r.id));if(orgs.has(o))continue;orgs.add(o);pick.push(r.id);}
 if(pick.length<4)return null;const k=pick.length-pick.length%2;pick.length=k;pick.forEach(id=>taken.add(id));
 const{stages,inv}=makeStages(fmt,k,yr(date),tier);const t={id:uid(),name,tier,date,location:'',lan:true,squad:null,mapPool:'',game:S.settings.game,region:region||'Global',prize,women:false,status:'upcoming',
  entries:pick.map(id=>({teamId:id,stage:0})),stages,invited:today(),gen:{fmt,n:k,inv,open:false,lead:0},feed:{major:M.id,slots}};S.tournaments.push(t);return t;}
function buildMajorPath(M){const kind=majorPathKind(M);if(!kind||M.path)return;const D=dn(M.date),now=dn(today()),y=yr(M.date);M.path={kind,legends:[],chal:[],feeders:[]};
 const taken=new Set(),pp=prevMajorPlaces(M),q=(name,reg,off,n,fmt,slots,tier,prize)=>{const d=Math.max(now+2,D-off);if(D-d<6)return null;const t=mkQual(M,name,reg,fromDn(d),n,fmt,slots,taken,tier,prize);if(t)M.path.feeders.push(t.id);return t;};
 if(kind!=='rmr'){M.path.legends=pp.top.slice(0,8);M.path.legends.forEach(id=>taken.add(id));}
 const base=M.name.replace(/ Major.*| \d{4}$/,'').replace(/^(ELEAGUE|MLG|PGL|ESL One|FACEIT|IEM|StarLadder|BLAST\.tv|Perfect World|DreamHack Open|DreamHack|EMS One)\b.*/,'$1').trim()||'Major';
 if(kind==='legends'){q(`${M.name} Qualifier`,null,24,16,'q16',[0,8],'A',0);}
 if(kind==='minors-q'||kind==='minors'){const mid=kind==='minors'?pp.mid.slice(0,8):[];mid.forEach(id=>taken.add(id));M.path.mid=mid;
  q(`${base} Europe Minor ${y}`,'Europe',45,8,'gsl-se',[0,4],'B',50e3);q(`${base} Americas Minor ${y}`,'Americas',45,8,'gsl-se',[0,2],'B',50e3);q(`${base} Asia Minor ${y}`,'Asia',45,8,'gsl-se',[0,2],'B',50e3);
  if(kind==='minors-q')M.path.needMain=true;}
 if(kind==='rmr'){q(`${base} Europe RMR A ${y}`,'Europe',35,16,'q16',[3,5],'A',0);q(`${base} Europe RMR B ${y}`,'Europe',35,16,'q16',[3,5],'A',0);q(`${base} Americas RMR ${y}`,'Americas',35,16,'q16',[2,4],'A',0);q(`${base} Asia-Pacific RMR ${y}`,'Asia',35,8,'q8',[0,2],'A',0);}
 const fs=M.path.feeders.map(id=>ev(id)).filter(Boolean);
 addNews(`${M.name}: the road to the Major runs through ${kind==='legends'?`a 16-team qualifier, with ${M.path.legends.length} Legends from ${pp.pm?pp.pm.name:'the last Major'} already in`:kind==='rmr'?`${fs.length} RMR events`:`${fs.length} regional Minors${kind==='minors'?`; the 9th–16th from ${pp.pm?pp.pm.name:'the last Major'} wait in the Challengers stage`:', then a Major qualifier'}`}`,'season');
 if(fs.length)genArt('mpath',{m:M.id},{date:today(),big:true});}
/** A feeder finished: its top teams go on. */
function feedDone(t){const M=ev(t.feed.major);if(!M||!M.path)return;const flat=[];tourStandings(t).forEach(g=>g.teams.forEach(id=>flat.push(id)));const[L,C]=t.feed.slots;
 const toL=flat.slice(0,L),toC=flat.slice(L,L+C);
 if(M.path.needMain&&!t.feed.main){M.path.qpool=[...(M.path.qpool||[]),...toC];}else{M.path.legends.push(...toL);M.path.chal.push(...toC);}
 if(toL.length||toC.length)addNews(`${t.name}: ${[...toL,...toC].map(tname).join(', ')} ${t.feed.main||!M.path.needMain?`qualify for ${M.name}${toL.length?` (${toL.map(tname).join(', ')} straight to the ${yr(M.date)>=2018?'Legends stage':'main event'})`:''}`:'go through to the Major qualifier'}`,'result');
 // Minors done: now the Major qualifier, with the 9th–16th of the last Major
 if(M.path.needMain&&!M.path.mainMade&&M.path.feeders.every(id=>{const x=ev(id);return!x||x.status==='done'||x.feed.main;})){M.path.mainMade=true;
  const pp=prevMajorPlaces(M),taken=new Set([...M.path.legends]),D=dn(M.date),d=Math.max(dn(today())+2,D-20);if(D-d>=6){const pool=[...pp.mid.filter(id=>!taken.has(id)).slice(0,8),...(M.path.qpool||[])];
   const extra=vrs(today()).filter(r=>r.ranked&&!taken.has(r.id)&&!pool.includes(r.id)&&tm(r.id)&&canEnter(tm(r.id),M)).map(r=>r.id);while(pool.length<16&&extra.length)pool.push(extra.shift());
   const{stages,inv}=makeStages('q16',pool.length-pool.length%2,yr(M.date),'A');const qt={id:uid(),name:`${M.name} Qualifier`,tier:'A',date:fromDn(d),location:'',lan:true,squad:null,mapPool:'',game:S.settings.game,region:'Global',prize:0,women:false,status:'upcoming',entries:pool.slice(0,pool.length-pool.length%2).map(id=>({teamId:id,stage:0})),stages,invited:today(),gen:{fmt:'q16',n:pool.length,inv,open:false,lead:0},feed:{major:M.id,slots:[0,8],main:true}};
   S.tournaments.push(qt);M.path.feeders.push(qt.id);addNews(`${qt.name} is set: 16 teams for 8 places at ${M.name}`,'result');}}}
/** A week before the Major (or once every feeder is done), the field is set. Gaps are filled from the ranking. */
function majorFinal(M){if(!M.path||M.invited)return;const fs=M.path.feeders.map(id=>ev(id)).filter(Boolean),done=fs.every(t=>t.status==='done');if(!done&&dn(M.date)-dn(today())>3)return;
 const m24=yr(M.date)>=2018,legs=[...new Set(M.path.legends)].slice(0,8),ch=[...new Set([...(M.path.mid||[]),...M.path.chal])].filter(id=>!legs.includes(id));
 const size=m24?24:16,orgs=new Set([...legs,...ch].map(id=>orgOf(tm(id)))),fill=vrs(today()).filter(r=>r.ranked&&tm(r.id)&&canEnter(tm(r.id),M)&&!orgs.has(orgOf(tm(r.id))));
 while(legs.length<8&&fill.length){const r=fill.shift();legs.push(r.id);}while(legs.length+ch.length<size&&fill.length){const r=fill.shift();ch.push(r.id);}
 M.entries=m24?[...legs.map(id=>({teamId:id,stage:1})),...ch.slice(0,16).map(id=>({teamId:id,stage:0}))]:[...legs,...ch].slice(0,16).map(id=>({teamId:id,stage:0}));M.invited=today();CACHE=new Map();
 addNews(`${M.name}: the field is set. Legends: ${legs.map(tname).join(', ')}`,'result');}
function pathTick(iso){for(const M of S.tournaments){if(M.status!=='upcoming'||!majorPathKind(M))continue;const left=dn(M.date)-dn(iso);if(!M.path&&left<=60)buildMajorPath(M);if(M.path&&!M.invited)majorFinal(M);}}

/* ---- the world changing: game releases and new systems, announced on the day ---- */
const ERA_NEWS=[['2004-11-01','Counter-Strike: Source is released. The pros stay on 1.6 for now; a Source scene starts to grow.','season'],
 ['2012-08-21','Counter-Strike: Global Offensive is released.','season'],
 ['2013-09-01','Valve will sponsor its first Counter-Strike Major, with $250,000 behind it. Valve-sponsored Majors are coming.','season'],
 ['2015-10-01','A weekly world ranking launches: points for results over the last 12 months, with recent form and LAN wins counting extra. Organisers start inviting from it.','season'],
 ['2016-01-15','Valve introduces regional Minor championships: the road to the Major now runs through Europe, the Americas and Asia.','season'],
 ['2017-11-01','From the next Major, the Major qualifier becomes the Major\'s own Challengers stage: 24 teams, three stages.','season'],
 ['2020-01-01','Valve replaces the Minors with the Regional Major Ranking (RMR): regional events now decide who goes to the Major.','season'],
 ['2023-02-01','Valve publishes its Regional Standings (VRS): from the BLAST Paris Major cycle, invites to the RMR qualifiers come from them.','season'],
 ['2023-08-03','Valve announces an open ecosystem for 2025: no partner leagues, and invites to big events based on the VRS.','season'],
 ['2023-09-27','Counter-Strike 2 is released. MR12 replaces MR15.','season'],
 ['2025-01-01','The RMR is gone: Major places now come from the VRS.','season']];
function eraNewsTick(iso){const start=S.worldStart||iso;ERA_NEWS.forEach(([d,txt,k])=>{if(d===iso&&d>start)addNews(txt,k);});}
/** The game the pros play on a date: 1.6, then Source (in this world), then CS:GO from its release, CS2 from its release. */
const eraGameD=iso=>iso<'2009-01-01'?'cs16':iso<'2012-08-21'?'css':iso<'2023-09-27'?'csgo':'cs2';

/* ---- pages ---- */
function ptsRankView(){const asof=UI.asof||today(),sys=rankSys(asof),pub=rankPub(asof),reg=UI.reg||'World',all=ptsRank(asof),prev=ptsRank(fromDn(dn(pub)-(sys==='media'?27:7))),pr={};prev.forEach(x=>{if(x.ranked)pr[x.id]=x.rank;});
 const list=all.filter(r=>r.ranked&&(reg==='World'||r.region===reg)).slice(0,sys==='media'&&reg==='World'?20:200),unr=all.filter(r=>!r.ranked).length;
 return`<section class="band"><div class="wrap"><div class="row"><h1>${esc(rankLabel(asof))}</h1><span class="sp"></span><label>As of<input type="date" value="${esc(asof)}" data-ch="asof"></label></div>
 <p class="mut" style="max-width:820px">${sys==='media'?`There is no official ranking in this era. ${esc(artOutlet(asof))} publishes its top 20 on the first of every month, and organisers invite on reputation: this list and recent results.`:'Published every Monday. Organisers use it for invites.'} Every team starts at <b>0 points</b> and earns them: placings at events over the last 12 months (fading as they age; bigger events, bigger fields and LAN count more) and series won in the last 60 days (more against teams with results).${rankSys(today())==='vrs'?' Valve’s VRS is now used for official invites; this media ranking still runs alongside it.':''}</p>
 <div class="row" style="margin:12px 0"><div class="tabs">${['World',...REGIONS].map(r=>`<button class="${r===reg?'on':''}" data-a="setReg" data-r="${r}">${r}</button>`).join('')}</div>${rankSys(today())==='vrs'?`<span class="sp"></span><button class="sm" data-a="rkSys" data-k="vrs">Show the VRS</button>`:''}</div>
 <div class="card scroll"><table><thead><tr><th class="n">#</th><th>Team</th><th class="n">Points</th><th class="n">±</th><th class="n hide-s">Events</th><th class="n hide-s">Form</th><th class="hide-s">Best results</th></tr></thead><tbody>
 ${list.map(r=>{const T=tm(r.id),was=pr[r.id],mv=was?was-r.rank:null;return`<tr class="click" data-a="go" data-v="team-${esc(r.id)}"><td class="n"><b>${reg==='World'?r.rank:r.rrank}</b></td><td>${teamLogo(T,20)} <b>${esc(T.name)}</b> <span class="mut small">${esc(r.region)}</span></td><td class="n"><b>${r.vrs.toLocaleString('en-US')}</b></td><td class="n small ${mv>0?'up':mv<0?'dn':'mut'}">${mv==null?'new':mv?((mv>0?'▲':'▼')+Math.abs(mv)):'–'}</td><td class="n hide-s">${r.ach+r.lan}</td><td class="n hide-s">${r.form}</td><td class="small mut hide-s">${r.events.map(e=>{const t=ev(e.t);return t?esc(t.name):''}).filter(Boolean).join(' · ')}</td></tr>`;}).join('')||'<tr><td colspan="7" class="mut">Nobody has points yet. Win something.</td></tr>'}</tbody></table>
 <p class="mut small">${unr} teams without points are unranked.</p></div>${pathCard()}</div></section>`;}
function pathCard(){const y=yr(today()),M=S.tournaments.filter(t=>isMajor(t)&&t.status!=='done'&&t.date>=today()).sort((a,b)=>a.date<b.date?-1:1)[0];
 const how=y<2013?'There are no Valve-sponsored Majors yet. The big events (CPL, WCG, ESWC and the like) invite teams on reputation and run open or national qualifiers.':!M?'':majorPathKind(M)?`${esc(M.name)} is decided by ${esc(PATH_NAME[majorPathKind(M)])}.`:yr(M.date)>=2025?`${esc(M.name)} invites all its teams from the VRS.`:`${esc(M.name)} invites from the ranking.`;
 const fs=M&&M.path?M.path.feeders.map(id=>ev(id)).filter(Boolean):[];
 return`<div class="card"><h3>How teams qualify right now</h3><p>${how}</p>${fs.length?`<table><tbody>${fs.map(t=>`<tr class="click" data-a="go" data-v="ev-${esc(t.id)}"><td><b>${esc(t.name)}</b></td><td class="small">${esc(fmtD(t.date))}</td><td class="small">${t.feed.slots[0]?t.feed.slots[0]+' to Legends, ':''}${t.feed.slots[1]} ${t.feed.main||!M.path.needMain?'to the Major':'to the qualifier'}</td><td class="small">${t.status==='done'?'Done':t.status==='live'?'<span class="pill live">Live</span>':'Upcoming'}</td></tr>`).join('')}</tbody></table>`:''}
 ${M&&M.path&&M.path.legends.length?`<p class="small">Already in: ${M.path.legends.map(id=>`<a href="#team-${esc(id)}">${esc(tname(id))}</a>`).join(', ')}</p>`:''}</div>`;}

/* ---- earned places: some events send their winner to a bigger one ---- */
function linkQualifiers(){for(const T of S.tournaments){if(T.qlinked||T.status!=='upcoming'||!T.gen||T.women||isMajor(T)||T.feed||!['S','A'].includes(T.tier))continue;
 const left=dn(T.date)-dn(today());if(left>150)continue;T.qlinked=true;if(T.gen.open)continue;
 const n=T.tier==='S'?2:1,cands=S.tournaments.filter(f=>f!==T&&!f.women&&!f.feed&&!f.qto&&f.status==='upcoming'&&f.gen&&!f.gen.open&&(f.tier==='B'||(f.tier==='A'&&T.tier==='S'))&&dn(T.date)-dn(f.date)>=24&&dn(T.date)-dn(f.date)<=120&&(T.region==='Global'||f.region===T.region)).sort((a,b)=>a.date<b.date?1:-1);
 const regs=new Set(),pick=[];for(const f of cands){if(pick.length>=n)break;if(regs.has(f.region)&&cands.some(x=>!pick.includes(x)&&!regs.has(x.region)))continue;regs.add(f.region);pick.push(f);}
 pick.forEach(f=>{f.qto=T.id;(T.qslots||(T.qslots=[])).push({from:f.id});});}}
const busyFor=()=>false; // canEnter already rules out teams in an overlapping event
/** A feeder finished: its winner (or, if the winner is already in, the next team) takes the place. */
function qualWin(f){const T=evx(f.qto);if(!T||T.status!=='upcoming')return;const slot=(T.qslots||[]).find(q=>q.from===f.id);if(!slot||slot.team)return;
 const flat=[];tourStandings(f).forEach(g=>g.teams.forEach(id=>flat.push(id)));const inT=id=>(T.entries||[]).some(e=>e.teamId===id)||(T.qslots||[]).some(q=>q.team===id);
 const w=flat.find(id=>tm(id)&&canEnter(tm(id),T)&&!inT(id)&&!busyFor(id,T));if(!w)return;slot.team=w;slot.place=flat.indexOf(w)+1;
 if(T.entries.length){const why=slot.place===1?`Won ${f.name}`:`${ordinal(slot.place)} at ${f.name}`;T.entries.push({teamId:w,stage:0,why});const cap=(T.gen.inv||[]).reduce((a,b)=>a+b,0)||T.entries.length;
  while(T.entries.length>cap){let k=-1;for(let i=T.entries.length-1;i>=0;i--){if(!/^Won |^\d+\w\w at /.test(T.entries[i].why||'')){k=i;break;}}if(k<0)break;const out=T.entries.splice(k,1)[0];addNews(`${tname(out.teamId)} lose their ${T.name} invite to ${tname(w)}`,'info');}CACHE=new Map();}
 addNews(slot.place===1?`${tname(w)} win ${f.name} and earn a place at ${T.name}`:`${f.name}: ${tname(flat[0])} were already in, so ${tname(w)} (${ordinal(slot.place)}) take the ${T.name} place`,'result');}
/** Who is expected to play an event before invitations go out, and why. */
function projectField(t){if(t.entries.length||!t.gen||t.status!=='upcoming')return null;const out=[],have=new Set();
 const kind=majorPathKind(t);
 if(isMajor(t)&&!kind&&majorFormatOk(t))return null;
 if(kind){const pp=prevMajorPlaces(t),legs=t.path?t.path.legends:pp.top.slice(0,8);legs.forEach(id=>{out.push({id,why:t.path&&t.path.invL&&!pp.top.includes(id)?'Legend (invited)':'Legend'});have.add(id);});
  (t.path?t.path.mid||[]:kind==='minors'?pp.mid:[]).forEach(id=>{out.push({id,why:'9th–16th last Major'});have.add(id);});
  (t.path?t.path.chal:[]).forEach(id=>{if(!have.has(id)){out.push({id,why:'Qualified'});have.add(id);}});
  (t.path?t.path.feeders.map(evx).filter(x=>x&&x.status!=='done'):[]).forEach(f=>{const n=f.feed.main||!t.path.needMain?f.feed.slots[0]+f.feed.slots[1]:0;for(let i=0;i<n;i++)out.push({tbd:true,why:`Via ${f.name}`});});
  if(!t.path)out.push({tbd:true,why:`Qualifiers announced ${fmtD(fromDn(dn(t.date)-60))}`});return out;}
 const need=(t.gen.inv||[]).reduce((a,b)=>a+b,0)||t.gen.n||8;
 (t.qslots||[]).forEach(q=>{const f=evx(q.from);if(q.team){out.push({id:q.team,why:q.place===1?`Won ${f?f.name:'a qualifier'}`:`${ordinal(q.place)} at ${f?f.name:'a qualifier'}`});have.add(q.team);}else out.push({tbd:true,why:`Winner of ${f?f.name:'a qualifier'}${f?' ('+fmtD(f.date)+')':''}`});});
 const reg=t.region&&t.region!=='Global'?t.region:null,orgs=new Set([...have].map(id=>orgOf(tm(id)))),iso=t.date;
 for(const r of vrs(today())){if(out.length>=need)break;const T=tm(r.id);if(!T||have.has(r.id)||!canEnter(T,t)||(reg&&teamRegion(T)!==reg)||starters(T).length<(+S.settings.squadSize||5)||busyFor(r.id,t))continue;const o=orgOf(T);if(orgs.has(o))continue;orgs.add(o);have.add(r.id);
  out.push({id:r.id,why:t.gen.open?'Expected to sign up':r.ranked?`#${r.rank} ${rkShort(today())}`:'Reputation'});}
 return out;}
