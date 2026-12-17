/* ---------- world: countries, regions, flags ---------- */
const CTRY_RAW='ar:Argentina:SA|au:Australia:OC|at:Austria:EU|az:Azerbaijan:MENA|by:Belarus:EU|be:Belgium:EU|ba:Bosnia and Herzegovina:EU|br:Brazil:SA|bg:Bulgaria:EU|ca:Canada:NA|cl:Chile:SA|cn:China:AS|co:Colombia:SA|hr:Croatia:EU|cz:Czechia:EU|dk:Denmark:EU|ee:Estonia:EU|eg:Egypt:MENA|fi:Finland:EU|fr:France:EU|ge:Georgia:MENA|de:Germany:EU|gr:Greece:EU|hk:Hong Kong:AS|hu:Hungary:EU|is:Iceland:EU|in:India:AS|id:Indonesia:AS|ir:Iran:AS|ie:Ireland:EU|il:Israel:MENA|it:Italy:EU|jp:Japan:AS|jo:Jordan:MENA|kz:Kazakhstan:EU|kr:South Korea:AS|xk:Kosovo:EU|kg:Kyrgyzstan:AS|lv:Latvia:EU|lb:Lebanon:MENA|lt:Lithuania:EU|lu:Luxembourg:EU|my:Malaysia:AS|mt:Malta:EU|mx:Mexico:NA|md:Moldova:EU|mn:Mongolia:AS|me:Montenegro:EU|ma:Morocco:MENA|nl:Netherlands:EU|nz:New Zealand:OC|mk:North Macedonia:EU|no:Norway:EU|pk:Pakistan:AS|pe:Peru:SA|ph:Philippines:AS|pl:Poland:EU|pt:Portugal:EU|ro:Romania:EU|ru:Russia:EU|sa:Saudi Arabia:MENA|rs:Serbia:EU|sg:Singapore:AS|sk:Slovakia:EU|si:Slovenia:EU|za:South Africa:AF|es:Spain:EU|se:Sweden:EU|ch:Switzerland:EU|tw:Taiwan:AS|th:Thailand:AS|tn:Tunisia:MENA|tr:Türkiye:EU|ua:Ukraine:EU|ae:United Arab Emirates:MENA|gb:United Kingdom:EU|us:United States:NA|uy:Uruguay:SA|uz:Uzbekistan:AS|ve:Venezuela:SA|vn:Vietnam:AS|al:Albania:EU|am:Armenia:MENA|cy:Cyprus:MENA|ec:Ecuador:SA|bo:Bolivia:SA|py:Paraguay:SA|cr:Costa Rica:NA|gt:Guatemala:NA|pa:Panama:NA|do:Dominican Republic:NA|pr:Puerto Rico:NA|ng:Nigeria:AF|ke:Kenya:AF|dz:Algeria:MENA|qa:Qatar:MENA|kw:Kuwait:MENA|bd:Bangladesh:AS|lk:Sri Lanka:AS|np:Nepal:AS|tj:Tajikistan:AS|tm:Turkmenistan:AS|mo:Macau:AS|fj:Fiji:OC|pg:Papua New Guinea:OC|ad:Andorra:EU|fo:Faroe Islands:EU|tt:Trinidad and Tobago:NA|jm:Jamaica:NA';
const COUNTRIES={};CTRY_RAW.split('|').forEach(x=>{const[c,n,r]=x.split(':');COUNTRIES[c]={name:n,vr:r};});
const COUNTRY_OPTS=Object.entries(COUNTRIES).sort((a,b)=>a[1].name.localeCompare(b[1].name)).map(([c,x])=>[c,x.name]);
const REGIONS=['Europe','Americas','Asia','Oceania'];
const RSHORT={Europe:'EU',Americas:'AM',Asia:'AS',Oceania:'OC'};
// Valve's country groups: EU+MENA = Europe, NA+SA = Americas, AS = Asia, OC = Oceania (Valve ranks it inside Asia).
const R4={EU:'Europe',MENA:'Europe',NA:'Americas',SA:'Americas',AS:'Asia',OC:'Oceania'};
const PRIO={Europe:4,Americas:3,Asia:2,Oceania:1};
const lc=c=>String(c||'').toLowerCase();
const cRegion=c=>{const x=COUNTRIES[lc(c)];return x?(R4[x.vr]||null):null;};
const cName=c=>(COUNTRIES[lc(c)]||{}).name||String(c||'').toUpperCase();
const FLAGDIR=DESK?'../node_modules/flag-icons/flags/4x3/':null;
function flag(c,title){c=lc(c);if(!c)return'';const t=esc(title||cName(c));
 return FLAGDIR&&/^[a-z]{2}$/.test(c)?`<img class="flag" src="${FLAGDIR}${c}.svg" alt="${t}" title="${t}">`:`<span class="flag ft" title="${t}">${esc(c.toUpperCase())}</span>`;}
function regionBadge(r){if(!r)return'';return r==='Europe'&&FLAGDIR?`<img class="flag" src="${FLAGDIR}eu.svg" alt="Europe" title="Europe">`:`<span class="flag ft rg" title="${esc(r)}">${esc(RSHORT[r]||'?')}</span>`;}
/** Valve's plurality rule (team.js setPluralityRegion), with Oceania split out of Asia. */
function regionOf(countries){
 const cnt={Europe:0,Americas:0,Asia:0,Oceania:0};let af=0,n=0;
 countries.forEach(c=>{const x=COUNTRIES[lc(c)];if(!x)return;n++;if(x.vr==='AF')af++;else cnt[R4[x.vr]]++;});
 if(!n)return null;
 if(af){const rep=REGIONS.filter(r=>cnt[r]>0);const low=rep.length?rep.reduce((a,b)=>PRIO[a]<PRIO[b]?a:b):'Asia';cnt[low]+=af;}
 const max=Math.max(...REGIONS.map(r=>cnt[r]));return REGIONS.filter(r=>cnt[r]===max).sort((a,b)=>PRIO[b]-PRIO[a])[0];
}
const benchOf=T=>(T&&T.bench)||[];
const starters=T=>T?T.roster.filter(id=>!benchOf(T).includes(id)&&pl(id)).slice(0,+S.settings.squadSize||5):[];
function teamRegion(T){if(!T)return null;return regionOf(starters(T).map(id=>pl(id).country))||T.region||'Europe';}
function teamNation(T){
 if(!T)return null;const ids=starters(T),cnt={};ids.forEach(id=>{const c=lc(pl(id).country);if(c)cnt[c]=(cnt[c]||0)+1;});
 const best=Object.entries(cnt).sort((a,b)=>b[1]-a[1])[0];return best&&best[1]>ids.length/2?best[0]:null;
}
const teamFlag=T=>{if(!T)return'';const c=lc(T.country)||teamNation(T);return c?flag(c):regionBadge(teamRegion(T));};

/* ---------- maps per game ---------- */
const MAPN={de_dust2:'Dust II',de_inferno:'Inferno',de_nuke:'Nuke',de_train:'Train',de_mirage:'Mirage',de_overpass:'Overpass',de_vertigo:'Vertigo',de_ancient:'Ancient',de_anubis:'Anubis',de_cache:'Cache',de_cbble:'Cobblestone',de_tuscan:'Tuscan',de_cpl_mill:'Mill',de_cpl_strike:'Strike',de_cpl_fire:'Fire',de_russka:'Russka',de_aztec:'Aztec',
 de_cbble_cz:'Cobblestone',de_czl_freight:'Freight',de_czl_karnak:'Karnak',de_czl_silo:'Silo',de_dust2_cz:'Dust II',de_inferno_cz:'Inferno',de_russka_cz:'Russka'};
const mapLabel=m=>MAPN[m]||String(m||'').replace(/^de_/,'').replace(/(^|_)(\w)/g,(a,b,c)=>(b?' ':'')+c.toUpperCase());
const GAME_MAPS={cs16:['de_dust2','de_inferno','de_nuke','de_train','de_cpl_mill','de_cpl_strike','de_cbble','de_cpl_fire','de_tuscan','de_russka','de_cache','de_overpass','de_aztec'],
 czero:['de_dust2_cz','de_inferno_cz','de_cbble_cz','de_czl_freight','de_czl_karnak','de_czl_silo','de_russka_cz'],
 css:['de_dust2','de_inferno','de_nuke','de_train','de_cbble','de_cpl_strike','de_russka','de_tuscan','de_cache','de_overpass','de_aztec'],
 csgo:['de_dust2','de_inferno','de_mirage','de_nuke','de_overpass','de_ancient','de_anubis','de_cache','de_train','de_vertigo','de_cbble'],
 cs2:['de_ancient','de_dust2','de_inferno','de_mirage','de_nuke','de_overpass','de_train','de_anubis','de_vertigo']};
const DEF_POOLS={cs16:'de_cpl_mill, de_dust2, de_inferno, de_cpl_strike, de_nuke, de_train, de_cbble',czero:'de_cbble_cz, de_czl_freight, de_czl_karnak, de_czl_silo, de_dust2_cz, de_inferno_cz, de_russka_cz',
 css:'de_cbble, de_cpl_strike, de_dust2, de_inferno, de_nuke, de_russka, de_train',csgo:'de_ancient, de_dust2, de_inferno, de_mirage, de_nuke, de_overpass, de_anubis',cs2:'de_ancient, de_dust2, de_inferno, de_mirage, de_nuke, de_overpass, de_train'};
const tGame=t=>(t&&t.game)||S.settings.game;
const pool=t=>String((t&&t.mapPool)||S.settings.mapPools[tGame(t)]||DEF_POOLS[tGame(t)]||'').split(/[\s,]+/).filter(Boolean);

/* ---------- prize money ---------- */
const DEF_PRIZE={Major:1250000,S:1000000,A:250000,B:100000,C:25000};
const money=x=>'$'+Math.round(+x||0).toLocaleString('en-US');
function prizeFor(t,from,to){
 const P=parsePts(S.settings.prizeDist),n=Math.max(...tourStandings(t).map(g=>g.to),to);
 const share=p=>ptsFor(P,p),total=Array.from({length:n},(_,i)=>share(i+1)).reduce((a,b)=>a+b,0)||1;
 let s=0;for(let p=from;p<=to;p++)s+=share(p);return(+t.prize||0)*s/total/(to-from+1);
}

/* ---------- people: age, history, news ---------- */
const ageOf=(p,at)=>p&&p.born?Math.floor((dn(at||S.settings.currentDate)-dn(p.born))/365.25):null;
function addNews(text,kind='info',ref={}){S.news.unshift({id:uid(),date:S.settings.currentDate,text,kind,...ref});if(S.news.length>500)S.news.length=500;}
function addMove(type,pid,team,extra={}){S.moves.push({id:uid(),date:S.settings.currentDate,type,pid,team:team||null,...extra});}
/** Moves a player to `team` (or free agency when null), recording history and news. */
function setPlayerTeam(pid,team,{silent=false}={}){
 const p=pl(pid);if(!p)return;const old=p.teamId&&tm(p.teamId)?p.teamId:null;if(old===team)return;
 if(old){const O=tm(old);O.roster=O.roster.filter(x=>x!==pid);O.bench=benchOf(O).filter(x=>x!==pid);}
 p.teamId=team||null;
 if(team){const T=tm(team);if(!T.roster.includes(pid))T.roster.push(pid);}
 if(old&&team){addMove('transfer',pid,team,{from:old});if(!silent)addNews(`${p.nick} transfers from ${tname(old)} to ${tname(team)}`,'transfer',{pid,team});}
 else if(team){addMove('join',pid,team);if(!silent)addNews(`${tname(team)} sign ${p.nick}`,'transfer',{pid,team});}
 else{addMove('leave',pid,old);if(!silent)addNews(`${p.nick} parts ways with ${tname(old)}`,'transfer',{pid,team:old});}
}
function setBench(team,pid,on){const T=tm(team),p=pl(pid);if(!T||!p)return;const b=benchOf(T);if(on===b.includes(pid))return;
 T.bench=on?[...b,pid]:b.filter(x=>x!==pid);addMove(on?'bench':'unbench',pid,team);addNews(on?`${p.nick} is benched by ${tname(team)}`:`${p.nick} returns to the ${tname(team)} lineup`,'transfer',{pid,team});}
/** Team spells for one player, from the move log. */
function careerSegments(pid){
 const ms=S.moves.filter(m=>m.pid===pid).map((m,i)=>({...m,i})).sort((a,b)=>a.date<b.date?-1:a.date>b.date?1:a.i-b.i),out=[];let cur=null;
 for(const m of ms){
  if(m.type==='join'||m.type==='transfer'){if(cur){cur.to=m.date;cur.end='transfer';out.push(cur);}cur={team:m.team,from:m.date,to:null,bench:[],end:null};}
  else if(m.type==='leave'||m.type==='retire'){if(cur){cur.to=m.date;cur.end=m.type;out.push(cur);cur=null;}}
  else if(m.type==='bench'&&cur)cur.bench.push({from:m.date,to:null});
  else if(m.type==='unbench'&&cur){const b=cur.bench[cur.bench.length-1];if(b&&!b.to)b.to=m.date;}
 }
 if(cur)out.push(cur);return out;
}
const spanText=(a,b)=>{const d=dn(b||S.settings.currentDate)-dn(a);return d<45?Math.max(1,Math.round(d/7))+' wk':d<700?Math.round(d/30.4)+' mo':(d/365.25).toFixed(1).replace(/\.0$/,'')+' yr';};

/* ---------- player development ---------- */
const POT_LABEL=p=>{const x=+p.potential;return x>=92?'World class':x>=85?'Elite':x>=77?'High':x>=68?'Good':x>=58?'Decent':'Limited';};
function monthMaps(fromIso,toIso){const c={};for(const t of S.tournaments){if(t.date<fromIso||t.date>=toIso)continue;
 t.stages.forEach(s=>s.matches.forEach(m=>(m.maps||[]).forEach(mp=>{for(const id in(mp.stats||{}))c[id]=(c[id]||0)+1;})));}return c;}
function developPlayer(p,maps){
 const a=ageOf(p),s=+p.bot.skill,P=+p.potential,dev=+p.dev||0;
 const g=a<21?0.9:a<24?0.5:a<27?0.15:a<30?-0.25:a<33?-0.55:-0.95;
 let d=g>0?g*clamp((P-s)/10,0,1.5)*(1+0.45*dev):g*(1-0.3*dev);
 if(a<27)d+=Math.min(0.4,(maps||0)*0.03)+Math.min(0.3,(p.pug.month||0)*0.02);
 if(!p.teamId&&!(p.pug.month>0))d-=0.1;
 d+=rnd(-0.35,0.35);
 p.bot.skill=+clamp(s+d,1,100).toFixed(1);
 if(a>=25)p.potential=+Math.max(p.bot.skill,P-0.25).toFixed(1);
 if(p.bot.autoReact!==false)p.bot.reaction=+clamp(0.36-p.bot.skill*0.0026,0.08,0.5).toFixed(2);
 p.pug.month=0;
}
function monthlyTick(newIso){
 if(!S.settings.progression)return;
 const prev=fromDn(dn(newIso)-1).slice(0,7)+'-01',mm=monthMaps(prev,newIso),ym=prev.slice(0,7);
 S.players.forEach(p=>{if(p.retired)return;developPlayer(p,mm[p.id]);p.hist.push([ym,p.bot.skill]);if(p.hist.length>240)p.hist.shift();});
}
function yearlyTick(newIso){
 const y=yr(newIso);addNews(`Season ${y} begins`,'season');
 if(S.settings.progression){
  S.players.forEach(p=>{if(p.retired||p.id===S.career.pid)return;const a=ageOf(p);if(a<30)return;
   const ch=(a-29)*0.07+(+p.bot.skill<55?0.15:0)+(!p.teamId?0.15:0);if(Math.random()<ch){if(p.teamId)setPlayerTeam(p.id,null,{silent:true});p.retired=newIso;addMove('retire',p.id,null);addNews(`${p.nick} retires at ${a}`,'retire',{pid:p.id});}});
 }
 const n=+S.settings.youth||0;if(n>0){const made=genProspects(n);addNews(`${made.length} new prospects have started grinding ${ERA()==='faceit'?'FACEIT':'ESEA'} pugs`,'youth');}
}
/** Moves the in-world date forward, running monthly development, weekly pugs and season changes. */
function advanceTo(target){
 const st=S.settings;if(!/^\d{4}-\d{2}-\d{2}$/.test(target))return;
 let d=dn(st.currentDate);const end=dn(target);
 if(end<=d){st.currentDate=target;return;}
 if(!st.lastPug)st.lastPug=st.currentDate;
 while(d<end){const a=fromDn(d),b=fromDn(d+1);d++;st.currentDate=b;
  if(a.slice(0,7)!==b.slice(0,7))monthlyTick(b);
  if(a.slice(0,4)!==b.slice(0,4))yearlyTick(b);
  if(st.pugsAuto&&dn(b)-dn(st.lastPug)>=7){pugWeek();st.lastPug=b;}}
 VY=yr(st.currentDate);
}

/* ---------- ESEA / FACEIT pugs ---------- */
const ERA=()=>['csgo','cs2'].includes(S.settings.game)?'faceit':'esea';
const ERAN=()=>ERA()==='faceit'?'FACEIT':'ESEA';
const FL=[500,750,900,1050,1200,1350,1530,1750,2000];
const faceitLevel=e=>1+FL.filter(x=>e>x).length;
const ESEA_R=['D-','D','D+','C-','C','C+','B-','B','B+','A-','A','A+','G'];
const eseaRank=pts=>ESEA_R[clamp(Math.floor((pts-700)/100),0,12)];
const pugVal=p=>ERA()==='faceit'?p.pug.faceit.elo:p.pug.esea.pts;
const pugBadge=p=>{if(ERA()==='faceit'){const l=faceitLevel(p.pug.faceit.elo);return`<span class="lvl l${l}" title="FACEIT level ${l}">${l}</span>`;}const r=eseaRank(p.pug.esea.pts);return`<span class="lvl esea r${r[0]}" title="ESEA rank ${r}">${r}</span>`;};
function newPug(skill){return{faceit:{elo:Math.round(clamp(600+skill*25+rnd(-150,150),100,4000)),games:0,wins:0,peak:0,last:[]},esea:{pts:Math.round(clamp(600+skill*13+rnd(-80,80),500,2200)),games:0,wins:0,rws:0,last:[]},month:0};}
function pugGame(ids,mine){
 // ids: 10 player ids → 5v5, sides alternate by rating so teams are fair
 const era=ERA(),sorted=[...ids].sort((a,b)=>pugVal(pl(b))-pugVal(pl(a))),A=[],B=[];
 sorted.forEach((id,i)=>([0,3,4,7,8].includes(i)?A:B).push(id));
 const str=side=>side.reduce((s,id)=>s+strength(id),0)/side.length+rnd(-0.05,0.05);
 const sa=str(A),sb=str(B),aWin=Math.random()<1/(1+Math.exp(-(sa-sb)*9));
 const avg=s=>s.reduce((x,id)=>x+pugVal(pl(id)),0)/s.length,ea=1/(1+10**((avg(B)-avg(A))/400));
 const res={A,B,aWin,rows:[]};
 for(const id of ids){const p=pl(id),inA=A.includes(id),won=inA===aWin,perf=clamp(1+(strength(id)-(inA?sa:sb))*2.2+rnd(-0.38,0.38)+(won?0.1:-0.1),0.2,2.4);
  const rws=+clamp(perf*9+rnd(-2,2)+(won?2:-1),0,30).toFixed(1);p.pug.month=(p.pug.month||0)+1;
  if(era==='faceit'){const f=p.pug.faceit,exp=inA?ea:1-ea,d=Math.round(clamp(50*((won?1:0)-exp),-45,45))||(won?1:-1);f.elo=Math.max(100,f.elo+d);f.games++;if(won)f.wins++;f.peak=Math.max(f.peak||0,f.elo);f.last=[(won?'W':'L'),...(f.last||[])].slice(0,10);res.rows.push({id,won,perf,d,val:f.elo});}
  else{const e=p.pug.esea,d=Math.round((won?14:-14)+(rws-10)*1.6);e.pts=Math.round(clamp(e.pts+d,500,2400));e.games++;if(won)e.wins++;e.rws=+(((e.rws||0)*(e.games-1)+rws)/e.games).toFixed(2);e.last=[(won?'W':'L'),...(e.last||[])].slice(0,10);res.rows.push({id,won,perf,d,val:e.pts,rws});}}
 return res;
}
function pugWeek(){
 const q=[];S.players.forEach(p=>{if(p.retired)return;const n=!p.teamId?4:p.id===S.career.pid?3:1;for(let i=0;i<n;i++)q.push(p.id);});
 for(let i=q.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[q[i],q[j]]=[q[j],q[i]];}
 // matchmaking: chunks of ~40 queued players, sorted by rating, cut into lobbies of 10 distinct players
 for(let c=0;c<q.length;c+=40){const chunk=[...new Set(q.slice(c,c+40))].sort((a,b)=>pugVal(pl(b))-pugVal(pl(a)));for(let k=0;k+10<=chunk.length;k+=10)pugGame(chunk.slice(k,k+10));}
 scout();
}
function scout(){
 const era=ERA();
 S.players.filter(p=>!p.retired&&!p.teamId&&!p.recognized).forEach(p=>{
  const hot=era==='faceit'?p.pug.faceit.elo>=2600&&p.pug.faceit.games>=15:p.pug.esea.pts>=1800&&p.pug.esea.games>=15;
  if(hot){p.recognized=S.settings.currentDate;addNews(era==='faceit'?`${p.nick} (${ageOf(p)}) is turning heads on FACEIT with ${p.pug.faceit.elo.toLocaleString('en-US')} Elo`:`${p.nick} (${ageOf(p)}) hits ${eseaRank(p.pug.esea.pts)} rank on ESEA and is drawing attention from teams`,'scout',{pid:p.id});}});
}
function genProspects(n){const used=new Set(S.players.map(p=>lc(p.nick))),out=[];
 for(let i=0;i<n;i++){const c=pickCountry(),sk=Math.round(rnd(30,58)),p=newPlayer({nick:nickGen(used),role:pick(ROLES),country:c,skill:sk});
  p.born=fromDn(dn(S.settings.currentDate)-Math.round(rnd(16,18.9)*365.25));p.potential=Math.round(clamp(sk+rnd(10,45)*(Math.random()<.2?1.2:1),40,99));S.players.push(p);addMove('debut',p.id,null);out.push(p);}
 reindex();return out;}

/* ---------- Valve Regional Standings (port of github.com/ValveSoftware/counter-strike_regional_standings, model/*.js) ---------- */
const nth=(arr,n)=>{if(!arr.length)return 0;return[...arr].sort((a,b)=>b-a)[Math.min(n,arr.length)-1];};
const remapC=(v,a,b,c,d)=>{const i=a===b?0.5:(v-a)/(b-a),k=clamp(i,0,1);return k*d+(1-k)*c;};
const curveF=x=>1/(1+Math.abs(Math.log10(x)));
function matchDay(t,si,m){const base=dn(t.date),len=Math.max(1,+t.days||1),s=t.stages[si],mx=Math.max(1,...s.matches.map(x=>x.rd));
 return base+Math.floor(((si+(m.rd-1)/mx)/Math.max(1,t.stages.length))*(len-1));}
function vrs(asOf){
 const key='v'+asOf;if(CACHE.has(key))return CACHE.get(key);
 const end=dn(asOf),start=end-180,gEnd=end-30,tmod=d=>remapC(d,start,gEnd,0,1);
 const ser=[];let seq=0;const events=[];
 for(const t of S.tournaments){
  if(t.status!=='done')continue;const last=dn(t.date)+Math.max(1,+t.days||1)-1;if(last>end)continue;
  const ev={t,last,pp:Math.min(+t.prize||0,1e6),lan:!!t.lan,win:{}};
  tourStandings(t).forEach(g=>g.teams.forEach(id=>{ev.win[id]=prizeFor(t,g.from,g.to);}));
  t.stages.forEach((s,si)=>s.matches.forEach(m=>{if(!playable(m))return;const w=winnerOf(m);if(!w)return;const day=matchDay(t,si,m);if(day<start||day>end)return;
   ser.push({day,seq:seq++,ev,a:m.ta,b:m.tb,w,la:m.la||[],lb:m.lb||[]});}));
  events.push(ev);
 }
 ser.sort((x,y)=>x.day-y.day||x.seq-y.seq);
 // active roster per team: players in 5+ of its last 10 series (team.js setActiveRoster)
 const TM={},get=id=>TM[id]||(TM[id]={id,series:[],won:[],events:new Set(),mods:{}});
 const lineupOf=(x,id)=>x.a===id?x.la:x.lb;
 for(const id of new Set(ser.flatMap(x=>[x.a,x.b]))){const mine=ser.filter(x=>x.a===id||x.b===id).reverse().slice(0,10),cnt={};
  mine.forEach(x=>lineupOf(x,id).forEach(p=>cnt[p]=(cnt[p]||0)+1));
  let act=Object.keys(cnt).filter(p=>cnt[p]>=5).slice(0,5);if(act.length<3&&mine[0])act=lineupOf(mine[0],id);get(id).active=act;}
 const counts=(x,id)=>{const L=lineupOf(x,id),A=(TM[id]||{}).active||[];return!L.length||!A.length||L.filter(p=>A.includes(p)).length>=3;};
 ser.forEach(x=>{x.ca=counts(x,x.a);x.cb=counts(x,x.b);
  if(x.ca){const T=get(x.a);T.series.push(x);T.events.add(x.ev);if(x.w===x.a)T.won.push({x,opp:x.b});}
  if(x.cb){const T=get(x.b);T.series.push(x);T.events.add(x.ev);if(x.w===x.b)T.won.push({x,opp:x.a});}});
 const teams=Object.values(TM);
 // phase 1
 teams.forEach(T=>{const opp=new Map(),lan=[];T.won.forEach(({x,opp:o})=>{if(!opp.has(o)||opp.get(o)<x.day)opp.set(o,x.day);lan.push(tmod(x.day)*(x.ev.lan?1:0));});
  T.distinct=0;opp.forEach(d=>T.distinct+=tmod(d));lan.sort((a,b)=>b-a);T.lanTop=lan.slice(0,10);T.scaledLan=T.lanTop.reduce((a,b)=>a+b,0)/10;
  const w=[];T.events.forEach(ev=>{const base=ev.win[T.id]||0;if(base>0)w.push({ev,base,val:base*tmod(ev.last)});});w.sort((a,b)=>b.val-a.val);T.winnings=w.slice(0,10);T.scaledWin=T.winnings.reduce((a,b)=>a+b.val,0);});
 const refW=nth(teams.map(t=>t.scaledWin),5),refO=nth(teams.map(t=>t.distinct),5),refL=nth(teams.map(t=>t.scaledLan),5);
 teams.forEach(T=>{T.bountyOffered=refW>0?Math.min(T.scaledWin/refW,1):0;T.ownNetwork=refO>0?Math.min(T.distinct/refO,1):0;T.lanPart=refL>0?Math.min(T.scaledLan/refL,1):0;});
 // phase 3
 teams.forEach(T=>{const b=[],n=[];T.won.forEach(({x,opp})=>{const O=TM[opp];if(!O)return;const ctx=tmod(x.day)*curveF(Math.min(Math.max(1,x.ev.pp),1e6)/1e6);b.push(O.bountyOffered*ctx);n.push(O.ownNetwork*ctx);});
  b.sort((p,q)=>q-p);n.sort((p,q)=>q-p);T.oppBounties=b.slice(0,10).reduce((a,c)=>a+c,0)/10;T.oppNetwork=n.slice(0,10).reduce((a,c)=>a+c,0)/10;
  T.mods={bountyCollected:curveF(T.oppBounties),bountyOffered:curveF(T.bountyOffered),opponentNetwork:T.oppNetwork,lanFactor:T.lanPart};
  T.seedValue=(T.mods.bountyCollected+T.mods.bountyOffered+T.mods.opponentNetwork+T.mods.lanFactor)/4;});
 // seeding remap 400..2000, then Glicko with fixed RD 75 (Elo-like), information content = time modifier
 const mn=Math.min(...teams.map(t=>t.seedValue)),mxv=Math.max(...teams.map(t=>t.seedValue));
 teams.forEach(T=>{T.seed=remapC(T.seedValue,mn,mxv,400,2000);T.rank=T.seed;});
 const Q=Math.log(10)/400,RD=75,g=1/Math.sqrt(1+3*Q*Q*RD*RD/(Math.PI*Math.PI));
 ser.forEach(x=>{if(!x.ca||!x.cb)return;const W=TM[x.w],L=TM[x.w===x.a?x.b:x.a],info=tmod(x.day);
  const upd=(me,o,score)=>{const ev=1/(1+10**(g*(me.rank-o.rank)/-400)),adjRDSq=g*g*ev*(1-ev)*info*info,adjRank=g*(score-ev)*info,newRDSq=1/(1/(RD*RD)+Q*Q*adjRDSq);return Q*newRDSq*adjRank;};
  const dw=upd(W,L,1),dl=upd(L,W,0);W.rank+=dw;L.rank+=dl;});
 // standings
 const ranked=teams.filter(T=>T.distinct>0&&tm(T.id)).sort((a,b)=>b.rank-a.rank);let gr=0;const rr={};
 const out=ranked.map(T=>{const ok=T.series.length>=5,region=regionOf((T.active||[]).map(id=>pl(id)&&pl(id).country).filter(Boolean))||teamRegion(tm(T.id));
  const o={id:T.id,vrs:Math.round(T.rank),points:T.rank,seed:Math.round(T.seed),mods:T.mods,winnings:T.winnings,matches:T.series.length,w:T.won.length,l:T.series.length-T.won.length,region,ranked:ok};
  if(ok){o.rank=++gr;rr[region]=(rr[region]||0)+1;o.rrank=rr[region];if(region==='Oceania'){rr.Asia=(rr.Asia||0)+1;o.asiaRank=rr.Asia;}}return o;});
 const seen=new Set(out.map(o=>o.id));
 S.teams.filter(t=>!seen.has(t.id)).sort((a,b)=>(+b.seed||0)-(+a.seed||0)).forEach(t=>out.push({id:t.id,vrs:null,ranked:false,region:teamRegion(t),matches:0,w:0,l:0,mods:{},winnings:[]}));
 out.forEach((o,i)=>o.order=i+1);
 CACHE.set(key,out);return out;
}
const vrsRank=(id,asOf)=>{const r=vrs(asOf||S.settings.currentDate).find(x=>x.id===id);return r&&r.ranked?r.rank:null;};
const vrsOrder=(id,asOf)=>{const r=vrs(asOf||S.settings.currentDate).find(x=>x.id===id);return r?r.order:999;};
