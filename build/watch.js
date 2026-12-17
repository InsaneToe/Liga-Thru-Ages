/* ---------- Match broadcasts ----------
 Watching an official match simulates it with a round-by-round log (who killed whom, in what order, how the round
 ended) and saves the result straight away, so the calendar never conflicts. The broadcast then plays that log back as
 an HLTV-style scorebot with a killfeed, an economy and two casters, in the look of the era: HLTV proxies and IRC in 1.6,
 SourceTV, then GOTV and Twitch, then CSTV. The log stays with the match, so it can be watched again later. */
let WATCH=null;
const W_CAST={early:[['Jordan "j0rd" Kent','play-by-play'],['Marcus "mrk" Hale','colour']],mid:[['Paul "pz" Chen','play-by-play'],['Dennis "dnn" Moore','colour']],late:[['Alex "Rush" Turner','play-by-play'],['Jamie "Jkr" Banks','colour']]};
function wEra(){const g=S.settings.game;return g==='cs16'||g==='czero'?'cs16':g==='css'?'css':g==='csgo'?'csgo':'cs2';}
const W_SRC={cs16:'HLTV proxy',css:'SourceTV',csgo:'GOTV',cs2:'CSTV'};
/** Weapons by era and buy: [T rifle, CT rifle, force, T pistol, CT pistol, eco pistol]. */
const W_WPN={cs16:['AK-47','M4A1','Galil','Glock','USP','Deagle'],css:['AK-47','M4A1','Galil','Glock','USP','Deagle'],csgo:['AK-47','M4A4','FAMAS','Glock-18','USP-S','Deagle'],cs2:['AK-47','M4A1-S','Galil AR','Glock-18','USP-S','Deagle']};
function wRoundTime(){const g=wEra();return g==='cs16'?105:g==='css'?105:115;}
function wBombTime(){const g=wEra();return g==='cs16'||g==='css'?35:40;}
const wMMSS=s=>Math.floor(Math.max(0,s)/60)+':'+String(Math.floor(Math.max(0,s)%60)).padStart(2,'0');

/** Turns a map's round log into broadcast events with sides, clock times, bomb plants, buys and weapons. */
function wBuild(m,mi,mp,t){const r=srng(hashS(m.id+':'+mi)),mr=+RL().maxRounds||24,ot=RL().ot?(+RL().otRounds||6):0,half=mr/2,ev=[],era=wEra(),W=W_WPN[era],RT=wRoundTime(),BT=wBombTime();
 const la=m.la||[],lb=m.lb||[],aCT0=mi%2===0;const sideA=ri=>{if(ri<mr)return(ri<half)===aCT0?'CT':'T';const k=Math.floor((ri-mr)/Math.max(1,ot/2));return(k%2===0)===aCT0?'CT':'T';};
 const money={A:800,B:800},lose={A:0,B:0};let sa=0,sb=0;const startMoney=ri=>ri===0||ri===half?800:ri>=mr&&(ri-mr)%(ot/2)===0?(era==='cs16'||era==='css'?16000:10000):null;
 mp.log.forEach((rd,ri)=>{const sA=sideA(ri),sB=sA==='CT'?'T':'CT',sm=startMoney(ri);if(sm!=null){money.A=sm;money.B=sm;if(ri===half||ri===0)lose.A=lose.B=0;}
  const buy=x=>{const mo=money[x];return sm===800?'pistol':mo>=4100?'full':mo>=2200&&(lose[x]>=2||ri===half-1||ri===mr-1)?'force':mo>=2200&&r()<0.3?'force':'eco';},bA=buy('A'),bB=buy('B');
  const spend={pistol:700,full:4300,force:2100,eco:150};money.A=Math.max(0,money.A-spend[bA]);money.B=Math.max(0,money.B-spend[bB]);
  const wpn=(pid,side,b)=>{const p=pl(pid);if(b==='pistol')return side==='T'?W[3]:W[4];if(b==='eco')return r()<0.35?W[5]:side==='T'?W[3]:W[4];if(b==='force')return r()<0.3?W[5]:W[2];return p&&p.role==='AWPer'&&r()<0.85?'AWP':side==='T'?W[0]:W[1];};
  const gear={};la.forEach(id=>gear[id]=wpn(id,sA,bA));lb.forEach(id=>gear[id]=wpn(id,sB,bB));
  ev.push({ty:'start',ri,sA,sB,bA,bB,gear:{...gear},sa,sb,mA:money.A,mB:money.B});
  const tSide=sA==='T'?'A':'B',ctSide=tSide==='A'?'B':'A';let clock=RT,planted=false,ptime=0;const n=rd.k.length;
  const plantAt=rd.b&&rd.w===tSide?Math.floor(n*rnd(0.4,1)):rd.b&&rd.w===ctSide&&r()<0.6?Math.floor(n*r()):r()<0.35?Math.floor(n*r()):-1;
  let aliveA=la.length,aliveB=lb.length,cl=null;
  rd.k.forEach((k,i)=>{if(i===plantAt&&!planted){clock=Math.min(clock,rnd(30,62));planted=true;ptime=clock;ev.push({ty:'plant',ri,clock,by:(tSide==='A'?la:lb).find(x=>!ev.some(e=>e.ty==='kill'&&e.ri===ri&&e.v===x))||null,site:r()<0.5?'A':'B'});}
   clock=planted?Math.max(1,clock-rnd(2,9)):Math.max(planted?1:8,clock-(i===0?rnd(14,40):rnd(2,16)));const kA=la.includes(k[0]);if(kA)aliveB--;else aliveA--;
   ev.push({ty:'kill',ri,clock,k:k[0],v:k[1],as:k[2]||null,hs:!!k[3],wp:gear[k[0]],planted});
   if(!cl&&aliveA===1&&aliveB>=2)cl={side:'A',n:aliveB};if(!cl&&aliveB===1&&aliveA>=2)cl={side:'B',n:aliveA};
   if(cl&&!cl.said){cl.said=1;const who=(cl.side==='A'?la:lb).find(x=>!ev.some(e=>e.ty==='kill'&&e.ri===ri&&e.v===x));cl.who=who;ev.push({ty:'clutch',ri,who,n:cl.n,side:cl.side});}});
  if(rd.b&&rd.w===tSide&&!planted){planted=true;ev.push({ty:'plant',ri,clock:rnd(25,45),site:r()<0.5?'A':'B',by:null});}
  const how=!rd.b?(rd.w==='A'?(sB==='T'?'T eliminated':'CT eliminated'):(sA==='T'?'T eliminated':'CT eliminated')):rd.w===tSide?'Bomb exploded':planted?'Bomb defused':'Time ran out';
  if(how==='Bomb defused')ev.push({ty:'defuse',ri,by:(ctSide==='A'?la:lb).find(x=>!ev.some(e=>e.ty==='kill'&&e.ri===ri&&e.v===x))});
  if(rd.w==='A')sa++;else sb++;const wX=rd.w==='A'?'A':'B',lX=wX==='A'?'B':'A';
  rd.k.forEach(k=>{const x=la.includes(k[0])?'A':'B';money[x]+=300;});money[wX]+=3250+(how==='Bomb exploded'?250:0);lose[wX]=0;lose[lX]++;money[lX]+=1400+500*Math.min(4,lose[lX]-1)+(planted&&lX===tSide?800:0);
  const cap=era==='cs16'||era==='css'?16000:16000;money.A=Math.min(cap,money.A);money.B=Math.min(cap,money.B);
  ev.push({ty:'end',ri,w:wX,how,sa,sb,bA,bB,cl:cl&&cl.who?{...cl,won:cl.side===wX}:null});
  if(ri===half-1)ev.push({ty:'half',ri,sa,sb});});
 ev.push({ty:'mapend',sa,sb});return ev;}

function wCasters(){return W_CAST[artEra(today())];}
/** Commentary for one broadcast event, or null. Two voices: play-by-play calls it, colour adds context. */
function wCall(e,X){const r=X.rng,[pbp,col]=wCasters(),nk=id=>pl(id)?pl(id).nick:'?',tn=x=>x==='A'?X.A.name:X.B.name,M=X.m,out=[];
 const say=(who,txt)=>out.push({who,txt});
 if(e.ty==='start'){if(e.ri===0)say(pbp,pick_(r,[`Welcome to ${X.t.name}! ${X.A.name} against ${X.B.name} on ${mapLabel(X.map)}.`,`Here we go: ${mapLabel(X.map)}, ${X.A.name} versus ${X.B.name}.`]));
  if(e.bA==='pistol')say(col,pick_(r,['Pistol round. This one sets up the next three.','Pistols out. Huge round.']));
  else if(e.bA!==e.bB&&(e.bA==='eco'||e.bB==='eco'))say(col,`${tn(e.bA==='eco'?'A':'B')} save this round${e.bA==='full'||e.bB==='full'?' against a full buy':''}.`);
  else if((e.bA==='force'||e.bB==='force')&&e.ri-((X.saidBuy||{})[e.bA==='force'?'A':'B']??-9)>=4){(X.saidBuy||(X.saidBuy={}))[e.bA==='force'?'A':'B']=e.ri;say(col,`Force buy from ${tn(e.bA==='force'?'A':'B')}. They need this.`);}
  const mrr=+RL().maxRounds||24,need=mrr/2;
  if((e.sa===need||e.sb===need)&&e.sa!==e.sb&&e.ri<mrr){const k=X.mi+':'+(e.sa>e.sb?'A':'B');if(!(X.saidMP||(X.saidMP=new Set())).has(k)){X.saidMP.add(k);say(pbp,`Map point for ${e.sa>e.sb?X.A.name:X.B.name}.`);}}
  if(e.ri===mrr)say(pbp,'We are going to overtime!');}
 if(e.ty==='kill'){const K=X.rk[e.k]=(X.rk[e.k]||0)+1,first=!X.rf;X.rf=1;
  if(K===5)say(pbp,pick_(r,[`ACE! ${nk(e.k)} WITH THE ACE!`,`${nk(e.k)}... ALL FIVE! An ACE!`]));else if(K===4)say(pbp,`Four for ${nk(e.k)}!`);else if(K===3)say(pbp,pick_(r,[`That's three for ${nk(e.k)}!`,`Triple kill, ${nk(e.k)}!`]));
  else if(first)say(pbp,pick_(r,[`${nk(e.k)} opens it up on ${nk(e.v)}${e.wp==='AWP'?' with the AWP':''}.`,`First blood to ${nk(e.k)}.`,`${nk(e.v)} goes down early to ${nk(e.k)}.`]));
  else if(e.wp==='Deagle'&&r()<0.5)say(pbp,`Deagle${e.hs?' headshot':''} from ${nk(e.k)}!`);
  const mk=X.live[e.k];if(mk&&REC&&REC.by.mKills&&REC.by.mKills.cur&&mk.k>=REC.by.mKills.cur.v-2&&mk.k>=20&&!X.saidRec){X.saidRec=1;say(col,`${nk(e.k)} is on ${mk.k} kills. The record for a map is ${REC.by.mKills.cur.v}, by ${REC.by.mKills.cur.nick}.`);}}
 if(e.ty==='clutch'){const end=X.ev.find(x=>x.ty==='end'&&x.ri===e.ri),won=end&&end.cl&&end.cl.won;if(e.n<=3||won)say(pbp,`It's 1v${e.n} for ${nk(e.who)}...`);else X.skipCl=e.ri;}
 if(e.ty==='plant')say(pbp,pick_(r,[`Bomb down on ${e.site}.`,`They get the plant on ${e.site}.`]));
 if(e.ty==='defuse')say(pbp,pick_(r,[`Defused! ${e.by?nk(e.by)+' gets it.':''}`,`The kit saves it!`]));
 if(e.ty==='end'){X.rk={};X.rf=0;const wn=tn(e.w);
  if(e.cl&&X.skipCl!==e.ri)say(pbp,e.cl.won?pick_(r,[`HE DOES IT! A 1v${e.cl.n} from ${nk(e.cl.who)}!`,`Unbelievable, ${nk(e.cl.who)} wins the 1v${e.cl.n}!`]).replace('HE DOES',pl(e.cl.who)&&pl(e.cl.who).gender==='f'?'SHE DOES':'HE DOES'):`Not this time for ${nk(e.cl.who)}.`);
  if((e.w==='A'?e.bA:e.bB)==='eco'&&(e.w==='A'?e.bB:e.bA)==='full')say(col,`An eco win for ${wn}! That wrecks the economy on the other side.`);
  X.run[e.w]=(X.run[e.w]||0)+1;X.run[e.w==='A'?'B':'A']=0;if(X.run[e.w]===4||X.run[e.w]===6)say(col,`${wn} have won ${X.run[e.w]} in a row.`);}
 if(e.ty==='half'){const top=Object.entries(X.live).sort((a,b)=>b[1].k-a[1].k)[0];say(pbp,`Half time: ${X.A.name} ${e.sa}, ${X.B.name} ${e.sb}.`);if(top)say(col,`${nk(top[0])} leads the server with ${top[1].k} kills.`);}
 if(e.ty==='mapend'){const w=e.sa>e.sb?X.A:X.B,best=bestIn({maps:[X.mp]},today());say(pbp,`${w.name} take ${mapLabel(X.map)}, ${Math.max(e.sa,e.sb)}–${Math.min(e.sa,e.sb)}!`);if(best)say(col,`Player of the map: ${nk(best.pid)}, ${best.k}–${best.d} with a ${f2(best.r)} rating.`);}
 return out;}

function wStart(key){const[tid,si,mid]=key.split('~'),X=findMatch(tid,si,mid);if(!X)return null;const maps=(X.m.maps||[]).filter(mp=>mp.log&&mp.log.length);if(!maps.length)return null;
 WATCH={key,t:X.t,m:X.m,A:tm(X.m.ta)||{name:'?'},B:tm(X.m.tb)||{name:'?'},mi:0,ei:0,ev:wBuild(X.m,0,maps[0],X.t),maps,map:maps[0].map,mp:maps[0],playing:true,speed:+(UI.wSpeed||1),feed:[],live:{},rk:{},rf:0,run:{},rng:srng(hashS(key)),alive:{},clock:null,last:null,kf:[],timer:null,viewers:0,done:false};
 wResetLive();wSchedule();return WATCH;}
function wResetLive(){const X=WATCH;X.live={};[...(X.m.la||[]),...(X.m.lb||[])].forEach(id=>X.live[id]={k:0,d:0,a:0});X.alive={};X.kf=[];X.state=null;X.score={a:0,b:0};
 X.viewers=Math.round(artViewers(X.t,X.rng)*(0.4+0.6*X.rng())/10)*10;}
function wDelay(e){const base={start:1700,kill:1100,plant:1300,defuse:1300,clutch:900,end:2300,half:3500,mapend:6000}[e.ty]||1000;return base/(WATCH.speed||1);}
function wStep(){const X=WATCH;if(!X||X.done)return;const e=X.ev[X.ei];if(!e){wNextMap();return;}
 if(e.ty==='start'){X.state=e;X.alive={};[...(X.m.la||[]),...(X.m.lb||[])].forEach(id=>X.alive[id]=1);X.clock=wRoundTime();X.kf=[];X.planted=false;}
 if(e.ty==='kill'){X.alive[e.v]=0;X.live[e.k].k++;X.live[e.v].d++;if(e.as&&X.live[e.as])X.live[e.as].a++;X.clock=e.clock;X.kf.unshift(e);X.kf=X.kf.slice(0,6);}
 if(e.ty==='plant'){X.planted=e;X.clock=wBombTime();}
 if(e.ty==='end'){X.score={a:e.sa,b:e.sb};X.lastEnd=e;}
 if(e.ty==='mapend')X.score={a:e.sa,b:e.sb};
 wCall(e,X).forEach(l=>X.feed.unshift({...l,ri:e.ri}));X.feed=X.feed.slice(0,80);X.ei++;wDraw();if(X.playing)wSchedule();}
function wSchedule(){const X=WATCH;if(!X)return;clearTimeout(X.timer);const e=X.ev[X.ei]||{ty:'mapend'};X.timer=setTimeout(()=>{if(WATCH===X&&VIEW==='watch-'+X.key)wStep();},X.ei===0?400:wDelay(X.ev[X.ei-1]||e));}
function wNextMap(){const X=WATCH;if(X.mi+1>=X.maps.length){X.done=true;X.playing=false;const[a,b]=seriesScore(X.m);X.feed.unshift({who:wCasters()[0][0],txt:`That's the series! ${a>b?X.A.name:X.B.name} win it ${Math.max(a,b)}–${Math.min(a,b)}.`});wDraw();return;}
 X.mi++;X.mp=X.maps[X.mi];X.map=X.mp.map;X.ev=wBuild(X.m,X.mi,X.mp,X.t);X.ei=0;const keep=X.feed;wResetLive();X.feed=keep;wSchedule();wDraw();}
function wSkipRound(){const X=WATCH;if(!X)return;while(X.ev[X.ei]&&X.ev[X.ei].ty!=='end')wStepQuiet();if(X.ev[X.ei])wStepQuiet();wDraw();}
function wStepQuiet(){const X=WATCH,p=X.playing;X.playing=false;wStep();X.playing=p;}
function wSkipMap(){const X=WATCH;if(!X)return;if(!X.ev[X.ei]){if(!X.done)wNextMap();return;}while(X.ev[X.ei])wStepQuiet();wDraw();if(X.playing)wSchedule();}

function wDraw(){const box=$('#watchbox');if(box&&WATCH)box.innerHTML=wInner();}
function wPlayerRow(id,side,X){const p=pl(id),L=X.live[id]||{k:0,d:0,a:0},al=X.alive[id]!==0,st=X.state,g=st&&st.gear&&st.gear[id];const me=id===S.career.pid;
 return`<tr class="${al?'':'dead'}${me?' me':''}"><td>${flag(p&&p.country)}<b>${esc(p?p.nick:'?')}</b>${me?' <span style="color:var(--hot)">★</span>':''}</td><td class="wpn">${al&&g?esc(g):al?'':'<span class="mut">dead</span>'}</td><td class="n">${L.k}</td><td class="n">${L.a}</td><td class="n">${L.d}</td><td class="n ${L.k-L.d>0?'pos':L.k-L.d<0?'neg':''}">${L.k-L.d>0?'+':''}${L.k-L.d}</td></tr>`;}
function wInner(){const X=WATCH,st=X.state,sA=st?st.sA:'CT',sB=st?st.sB:'T',era=wEra(),[c1,c2]=wCasters(),mr=+RL().maxRounds||24;
 const rounds=X.ev.filter((e,i)=>e.ty==='end'&&i<X.ei);
 const team=(T,ids,side,x)=>`<div class="wteam ${side==='CT'?'ct':'t'}"><div class="wth">${teamLogo(T,26)}<b>${esc(T.name)}</b><span class="wside">${side}</span><span class="sp"></span><span class="mut small">${st?(x==='A'?st.bA:st.bB):''}${st?' · $'+(x==='A'?st.mA:st.mB).toLocaleString('en-US'):''}</span></div>
  <table class="wtab"><thead><tr><th>Player</th><th>Weapon</th><th class="n">K</th><th class="n">A</th><th class="n">D</th><th class="n">+/−</th></tr></thead><tbody>${ids.map(id=>wPlayerRow(id,side,X)).join('')}</tbody></table></div>`;
 const kf=X.kf.map(e=>`<div class="wkf"><span class="${(X.m.la||[]).includes(e.k)?(sA==='CT'?'ct':'t'):(sB==='CT'?'ct':'t')}">${esc(pl(e.k)?pl(e.k).nick:'?')}</span>${e.as?` + <span class="mut">${esc(pl(e.as)?pl(e.as).nick:'')}</span>`:''} <i>[${esc(e.wp||'')}${e.hs?' ◎':''}]</i> <span class="${(X.m.la||[]).includes(e.v)?(sA==='CT'?'ct':'t'):(sB==='CT'?'ct':'t')}">${esc(pl(e.v)?pl(e.v).nick:'?')}</span></div>`).join('');
 const tlbar=`<div class="wtl">${Array.from({length:Math.max(mr,rounds.length)},(_,i)=>{const e=rounds.find(x=>x.ri===i);return`<span class="${e?(e.w==='A'?'wa':'wb'):''}${i===mr/2?' hl':''}" title="${e?esc('Round '+(i+1)+': '+(e.w==='A'?X.A.name:X.B.name)+' · '+e.how):'Round '+(i+1)}">${e?{'Bomb exploded':'💥','Bomb defused':'✂','Time ran out':'⏱'}[e.how]||'☠':''}</span>`;}).join('')}</div>`;
 const maps=X.m.maps.map((mp,i)=>`<span class="wmap ${i===X.mi?'on':''}">${esc(mapLabel(mp.map))}${i<X.mi||(i===X.mi&&X.ev[X.ei]==null)?` ${mp.a}–${mp.b}`:i===X.mi?` ${X.score.a}–${X.score.b}`:''}</span>`).join('');
 return`<div class="wtop"><div class="wsrc"><span class="live">${X.done?'ENDED':'LIVE'}</span> ${esc(W_SRC[era])}${era==='cs16'?' · connect via HLTV':''} · ${X.viewers.toLocaleString('en-US')} ${era==='cs16'||era==='css'?'spectators':'viewers'}</div><div class="mut small">${esc(X.t.name)} · ${maps}</div></div>
 <div class="wscore"><div>${teamLogo(X.A,44)}<b>${esc(X.A.name)}</b></div><div class="wnum"><span>${X.score.a}</span><small>${st?esc(wMMSS(X.clock))+(X.planted?' 💣':''):'–'}<br>${st?'Round '+(st.ri+1):''}</small><span>${X.score.b}</span></div><div><b>${esc(X.B.name)}</b>${teamLogo(X.B,44)}</div></div>
 ${tlbar}<div class="wgrid"><div>${team(X.A,X.m.la||[],sA,'A')}${team(X.B,X.m.lb||[],sB,'B')}</div>
 <div><div class="wkfbox">${kf||'<span class="mut small">Killfeed</span>'}</div><div class="wfeed"><div class="wfh">Casters: ${esc(c1[0])} & ${esc(c2[0])}</div>${X.feed.map(l=>`<div class="wl${l.who==='You'?' you':''}"><b>${esc(String(l.who).replace(/^(\w+) "([^"]+)".*/,'$2'))}:</b> ${esc(l.txt)}</div>`).join('')}</div>
</div></div>
 <div class="row wctl"><button data-a="wPlay">${X.playing?'❚❚ Pause':'▶ Play'}</button>${[1,2,4,8].map(v=>`<button class="sm ${X.speed===v?'pri':''}" data-a="wSpeed" data-v="${v}">${v}×</button>`).join('')}<button class="sm" data-a="wRound">Next round</button><button class="sm" data-a="wMap">Skip map</button><span class="sp"></span><a class="btn sm" href="#match-${esc(X.key)}">Match page</a></div>`;}
function watchView(key){if(!WATCH||WATCH.key!==key){if(!wStart(key))return`<section class="band"><div class="wrap card"><p>There's no broadcast for this match. Only matches you choose to watch are recorded round by round.</p><a href="#match-${esc(key)}">Back to the match</a></div></section>`;}
 else if(WATCH.playing)setTimeout(wSchedule,0);
 return`<section class="band watch w-${wEra()}"><div class="wrap"><div id="watchbox">${wInner()}</div><div class="row" style="margin-top:8px"><input id="wcast" placeholder="Cast it yourself: type a call and press Enter" style="flex:1" aria-label="Your commentary"></div></div></section>`;}
