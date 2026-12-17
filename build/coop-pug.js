/* ---------- co-op pugs: friends in one party, one lobby, the host's game is the server ---------- */
/** Who controls a player: 'host', a guest's connection id, or null for the AI. */
function ownerOf(pid){if(!pid)return null;if(isHost()){if(pid===S.career.pid||(S.pugManual||[]).includes(pid))return'host';const e=Object.entries(COOP.guests).find(([g,x])=>x.pid===pid);return e?e[0]:null;}return null;}
const humanName=pid=>{const o=ownerOf(pid);return o==='host'?COOP.hostName:o?COOP.guests[o].name:'';};
/** Is this player played by another real person who is online right now? (works on host and guest) */
function humanOnline(pid){if(isHost())return!!ownerOf(pid);if(isGuest())return pid===COOP.hostPid||(COOP.others||[]).some(o=>o.pid===pid);return false;}
function humanLabel(pid){if(isHost()){const o=ownerOf(pid);return o==='host'?'You':o?COOP.guests[o].name:'';}if(isGuest()){if(pid===COOP.hostPid)return COOP.hostName;const o=(COOP.others||[]).find(x=>x.pid===pid);return o?o.name:'';}return'';}
/** Party leader for a player, if they're in someone else's party. */
function partyLeaderOf(pid){for(const k in S.party||{})if(k!==pid&&(S.party[k]||[]).includes(pid))return k;return null;}
const partyHumans=pid=>partyOf(pid).filter(id=>humanOnline(id)||Object.values(S.coopChars||{}).includes(id)||id===S.career.pid);
/* --- host side --- */
let LT=null;
function sharedLobbyStart(leader){const me=pl(leader);if(!me)return'Pick a player first.';
 const hum=[leader,...partyOf(leader).filter(id=>ownerOf(id))];
 for(const id of hum.slice(1)){const st=friendStatus(pl(id));if(st.k!=='on')return pl(id).nick+(st.k==='busy'?"'s team plays today.":' has played the daily limit.');}
 if(Object.values(COOP.lobbies||{}).some(L=>L.humans.some(h=>hum.includes(h))))return'That party is already in a lobby.';
 const d=pugLobby(leader);if(typeof d==='string')return d;
 const sec=+S.settings.queueSec>0?+S.settings.queueSec:8;
 const L=Object.assign(d,{shared:true,leader,humans:hum.filter(id=>d.A.includes(id)||d.B.includes(id)),mode:{},q:{phase:'search',t0:Date.now(),dur:sec*1000*(0.8+Math.random()*0.45),est:Math.round(sec),step:420*Math.min(1,sec/8),acc:{},ai:0,deadline:0},phase:'queue'});
 L.humans.forEach(id=>L.mode[id]='play');COOP.lobbies=COOP.lobbies||{};COOP.lobbies[L.id]=L;lobbySync(L);if(!LT)LT=setInterval(lobbyTick,250);return L;}
function lobbyTick(){const now=Date.now(),ids=Object.keys(COOP.lobbies||{});if(!ids.length){clearInterval(LT);LT=null;return;}
 for(const id of ids){const L=COOP.lobbies[id],q=L.q;
  if(q.phase==='search'){if(now-q.t0>=q.dur){q.phase='found';q.deadline=now+15000;q.ai=0;if(L.humans.some(h=>ownerOf(h)==='host'))popSound();lobbySync(L);}continue;}
  if(q.phase==='found'){const need=10-L.humans.length,t=Math.min(need,Math.floor((now-(q.deadline-15000))/q.step));if(t!==q.ai){q.ai=t;lobbySync(L,true);}
   if(L.humans.every(h=>q.acc[h])&&q.ai>=need){q.phase='done';L.phase='veto';lobbySync(L);continue;}
   if(now>=q.deadline){const miss=L.humans.filter(h=>!q.acc[h]).map(h=>pl(h).nick);lobbyEnd(L,(miss.length?miss.join(', '):'A player')+" didn't accept the match.");}continue;}
  if(L.phase==='veto'&&L.turn==='B'){if(!L.aiAt)L.aiAt=now+1100;else if(now>=L.aiAt){L.aiAt=0;const left=L.pool.filter(m=>!L.bans.some(b=>b.map===m));pugBan(L,pick(left),'B');lobbySync(L);}}
  if(L.phase==='done'&&now-(L.doneAt||now)>10*60000)delete COOP.lobbies[id];}}
const lobbyCopy=L=>JSON.parse(JSON.stringify(L));
/** Sends the lobby to every guest in it and refreshes the host's own window. */
function lobbySync(L,light){const c=lobbyCopy(L);new Set(L.humans.map(ownerOf).filter(o=>o&&o!=='host')).forEach(g=>coopSend(g,{t:'lobby',L:c,light:!!light}));
 const hostIn=L.humans.some(h=>ownerOf(h)==='host');
 if(M&&M.kind==='coopPug'&&M.draft.id===L.id){if(light)lobbyDots(L);else drawM();}
 else if(!M&&(hostIn||L.phase==='ready'||L.phase==='live'))openM('coopPug',L);
 else if(!hostIn&&L.phase==='ready'&&!L.told){L.told=true;toast(L.humans.map(h=>pl(h).nick).join(' & ')+"'s pug is ready: start the server from the Co-op page.");}}
function lobbyEnd(L,why){L.phase='gone';L.why=why;lobbySync(L);delete COOP.lobbies[L.id];if(M&&M.kind==='coopPug'&&M.draft.id===L.id){M=null;drawM();}toast(why);}
function lobbyDots(L){const n=Object.keys(L.q.acc).length+L.q.ai,dd=$('#qdots'),nn=$('#qn');if(dd)dd.innerHTML=Array.from({length:10},(_,i)=>`<i class="${i<n?'ok':''}"></i>`).join('');if(nn)nn.textContent=n;}
/** A guest (or the host) acts in a shared lobby. `who` is 'host' or a guest id. */
function lobbyAct(id,who,a){const L=(COOP.lobbies||{})[id];if(!L)return;const mine=pid=>ownerOf(pid)===who;
 if(a.act==='accept'){L.humans.filter(mine).forEach(h=>L.q.acc[h]=true);lobbySync(L);return;}
 if(a.act==='ban'){if(L.phase!=='veto'||L.turn!=='A')return;if(!mine(L.A[0]))return who==='host'?toast('The party leader bans.'):coopSend(who,{t:'notice',text:'The party leader bans.'});pugBan(L,a.map,'A');lobbySync(L);return;}
 if(a.act==='mode'){if(!mine(a.pid)||!['play','spec'].includes(a.mode))return;L.mode[a.pid]=a.mode;lobbySync(L);return;}
 if(a.act==='leave'){if(L.phase==='live')return;const who_=who==='host'?COOP.hostName:(COOP.guests[who]||{}).name;lobbyEnd(L,(who_||'Someone')+' left the lobby.');return;}}
/** Launch payload for a shared lobby: every human who plays takes their own slot; the host spectates unless they play. */
function sharedPayload(L){const play=L.humans.filter(h=>L.mode[h]==='play'),p=pugPayload(L,new Set(play));p.spectate=!play.some(h=>ownerOf(h)==='host');p.bindIp=S.settings.coopBind||undefined;return p;}
async function sharedLaunch(L){if(!DESK)return;L.ui.live={busy:true,msg:'Preparing game files…'};L.phase='live';lobbySync(L);
 const p=sharedPayload(L),guests=L.humans.map(h=>({h,o:ownerOf(h)})).filter(x=>x.o&&x.o!=='host'),gmap={};
 guests.forEach(x=>{const g=COOP.guests[x.o];if(g&&g.steam&&L.mode[x.h]==='play')gmap[g.steam.toLowerCase()]=x.h;});
 setTimeout(()=>guests.forEach(x=>coopSend(x.o,{t:'joinServer',game:p.game,map:p.map,leagueMap:L.map,port:27015,label:(L.era==='faceit'?'FACEIT':'ESEA')+' pug',pid:x.h,spec:L.mode[x.h]!=='play'})),4000);
 let res;try{res=await DESK.match.launch(p);}catch(e){res={ok:false,error:e.message,text:''};}
 L.ui.live={busy:false,msg:res.ok?'':(res.error||'The match did not finish.')};
 if(res.ok&&res.text&&res.text.trim()){const parsed=parseLog(res.text);if(parsed.rounds.length){const ids=[...L.A,...L.B],map=autoMap(parsed,ids);
   for(const n in map){const pid=gmap[n.toLowerCase()];if(pid&&!Object.values(map).includes(pid))map[n]=pid;}
   const hostP=L.humans.find(h=>ownerOf(h)==='host'&&L.mode[h]==='play');if(hostP&&!Object.values(map).includes(hostP)){const free=Object.keys(map).filter(n=>!map[n]);if(free.length===1)map[free[0]]=hostP;}
   const r=applyLog(parsed,map,L.A,L.B);sharedFinish(L,r.a,r.b,r.stats,'log');return;}}
 L.phase='ready';lobbySync(L);}
function sharedFinish(L,a,b,stats,src){const me=L.me;L.me=L.leader;pugFinish(L,a,b,stats,src);L.me=me;L.doneAt=Date.now();L.phase='done';lobbySync(L);}
/* --- shared lobby window (host and guests) --- */
function coopPugHTML(L){const q=L.q,F=L.era==='faceit',N=F?'FACEIT':'ESEA',myPid=isGuest()?COOP.me.pid:null,iOwn=h=>isHost()?ownerOf(h)==='host':h===myPid;
 if(L.phase==='gone')return`<div class="qbox"><div class="qbrand">${N}</div><div class="qfound" style="font-size:26px">LOBBY CLOSED</div><p>${esc(L.why||'')}</p><button class="qbtn ghost" data-a="close">OK</button></div>`;
 const humansRow=`<div class="qparty">${L.humans.map(h=>`<span>${flag(pl(h).country)}${esc(pl(h).nick)} <i class="mut small">${esc(humanLabel(h))}</i></span>`).join('')}</div>`;
 if(q.phase==='search')return`<div class="qbox ${F?'fq':'eq'}"><div class="qbrand">${N}</div><div class="qmode">Party queue · ${esc(L.region)}</div><div class="qspin"></div><div class="qtime" id="qtime">${mmss((Date.now()-q.t0)/1000)}</div><div class="mut small">Estimated wait ${mmss(q.est)}</div>${humansRow}<button class="qbtn ghost" data-a="lobbyLeave">Cancel search</button></div>`;
 if(q.phase==='found'){const mineAll=L.humans.filter(iOwn),accepted=mineAll.length&&mineAll.every(h=>q.acc[h]),n=Object.keys(q.acc).length+q.ai,left=Math.max(0,Math.ceil((q.deadline-Date.now())/1000));
  return`<div class="qbox found ${F?'fq':'eq'}"><div class="qbrand">${N}</div><div class="qfound">${F?'MATCH FOUND':'SERVER READY'}</div><div class="mut small">${esc(L.region)} · ${esc(GAMES[L.game])}</div>
  <div class="qdots" id="qdots">${Array.from({length:10},(_,i)=>`<i class="${i<n?'ok':''}"></i>`).join('')}</div><div class="small"><span id="qn">${n}</span>/10 accepted</div>
  ${!mineAll.length?'<div class="small mut">Waiting for the players to accept…</div>':accepted?'<div class="qtime" style="font-size:20px">Waiting for other players…</div>':`<button class="qbtn acc" data-a="lobbyAccept">Accept <span>${left}</span></button>`}</div>`;}
 // after the pop: the normal pug room, plus who plays and who watches
 const modes=`<div class="hmodes"><h3>Real players</h3>${L.humans.map(h=>{const own=iOwn(h),m=L.mode[h];return`<div class="row frow">${flag(pl(h).country)}<b>${esc(pl(h).nick)}</b><span class="mut small">${esc(humanLabel(h))} · ${L.A.includes(h)?esc(pugTeamName(L,'A')):esc(pugTeamName(L,'B'))}</span><span class="sp"></span>
  ${own&&L.phase!=='live'&&L.phase!=='done'?`<div class="tabs sm"><button class="${m==='play'?'on':''}" data-a="lobbyMode" data-id="${esc(h)}" data-m="play">Play</button><button class="${m==='spec'?'on':''}" data-a="lobbyMode" data-id="${esc(h)}" data-m="spec">Spectate</button></div>`:`<span class="pill">${m==='play'?'Plays':'Spectates (bot plays)'}</span>`}</div>`;}).join('')}
  ${isHost()&&!L.humans.some(h=>ownerOf(h)==='host')?'<p class="small mut">You host the server and spectate.</p>':''}</div>`;
 return pugHTML(L)+(L.phase!=='done'?modes:'');}
MODALS.coopPug={wide:true,cls:d=>d.q&&d.q.phase!=='done'||d.phase==='gone'?'bare':(d.era==='faceit'?'proom fdark':'proom edark'),html:d=>coopPugHTML(d)};
setInterval(()=>{if(M&&M.kind==='coopPug'&&M.draft.q&&M.draft.q.phase==='search'){const el=$('#qtime');if(el)el.textContent=mmss((Date.now()-M.draft.q.t0)/1000);}},500);
/* --- guest side --- */
function guestLobby(msg){const L=msg.L;if(!L)return;L.me=COOP.me.pid;const prev=COOP.lobby;COOP.lobby=L;
 if(L.q&&L.q.phase==='found'&&(!prev||prev.id!==L.id||prev.q.phase!=='found'))popSound();
 if(L.phase==='gone'){if(M&&M.kind==='coopPug'&&M.draft.id===L.id){M.draft=L;drawM();}else toast(L.why||'The lobby closed.');COOP.lobby=null;return;}
 if(M&&M.kind==='coopPug'&&M.draft.id===L.id){M.draft=L;if(msg.light)lobbyDots(L);else drawM();}else if(!M||M.kind==='coopPug'){M={kind:'coopPug',draft:L,ctx:{}};drawM();}}
Object.assign(ACT,{
 lobbyAccept:()=>{const L=M&&M.draft;if(!L)return;if(isHost())lobbyAct(L.id,'host',{act:'accept'});else coopSend(null,{t:'lobbyAct',id:L.id,act:'accept'});},
 lobbyMode:d=>{const L=M&&M.draft;if(!L)return;if(isHost())lobbyAct(L.id,'host',{act:'mode',pid:d.id,mode:d.m});else coopSend(null,{t:'lobbyAct',id:L.id,act:'mode',pid:d.id,mode:d.m});},
 lobbyLeave:()=>{const L=M&&M.draft;if(!L)return;if(isHost())lobbyAct(L.id,'host',{act:'leave'});else coopSend(null,{t:'lobbyAct',id:L.id,act:'leave'});M=null;drawM();},
});
