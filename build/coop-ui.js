/* ---------- co-op: one host runs the world, friends join and play their own players ---------- */
const COOP={role:null,guests:{},me:{pid:null,name:'',steam:''},hostName:'',hostIp:'',hostPort:0,port:0,addresses:[],chat:[],unread:0,perms:{create:true,claim:true},sendT:null,seen:new Set()};
const CAPI=DESK&&DESK.coop;
const isGuest=()=>COOP.role==='guest',isHost=()=>COOP.role==='host';
/** Players that real people play: never simulated in pugs. */
const coopPids=()=>Object.values(S.coopChars||{}).filter(id=>id&&pl(id));
function coopSend(to,msg){if(CAPI)CAPI.send(to,msg).catch(()=>{});}
function coopChat(from,text,sys){text=String(text||'').slice(0,400);if(!text.trim())return;const m={from,text,sys:!!sys,ts:Date.now()};COOP.chat.push(m);if(COOP.chat.length>200)COOP.chat.shift();
 if(isHost())coopSend('*',{t:'chat',...m});if(VIEW!=='coop')COOP.unread++;drawChat();drawTop();}
function drawChat(){const box=$('#coopChatLog');if(!box)return;box.innerHTML=chatHTML();box.scrollTop=box.scrollHeight;}
const chatHTML=()=>COOP.chat.map(m=>m.sys?`<div class="cm sys">${esc(m.text)}</div>`:`<div class="cm"><b>${esc(m.from)}</b> ${esc(m.text)}</div>`).join('')||'<div class="cm sys">No messages yet.</div>';
/* --- host --- */
function guestList(){return Object.entries(COOP.guests).map(([gid,g])=>({gid,name:g.name,pid:g.pid||null}));}
function stateFor(gid){const g=COOP.guests[gid];return{t:'state',S:JSON.stringify(S),you:{pid:g&&g.pid||null},hostPid:S.career.pid||null,hostName:COOP.hostName,perms:COOP.perms,guests:guestList()};}
function coopPush(){if(!isHost()||!Object.keys(COOP.guests).length)return;clearTimeout(COOP.sendT);COOP.sendT=setTimeout(()=>{for(const gid in COOP.guests)coopSend(gid,stateFor(gid));},350);}
async function coopHostStart(){const port=+(UI.coopPort||27050),name=(UI.coopName||S.settings.leagueName||'Host').trim()||'Host';
 try{const r=await CAPI.host({port,password:UI.coopPass||'',hostName:name});COOP.role='host';COOP.port=r.port;COOP.addresses=r.addresses||[];COOP.hostName=name;COOP.guests={};
  // guests who played before keep their players
  S.coopChars=S.coopChars||{};coopChat('',`Hosting on port ${r.port}.`,true);render();}catch(e){toast('Could not host: '+(e.message||e));}}
async function coopHostStop(){try{await CAPI.stop();}catch(e){}COOP.role=null;COOP.guests={};coopChat('','Stopped hosting.',true);render();}
function hostOnJoin(ev){const pid=(S.coopChars||{})[ev.name]||null;COOP.guests[ev.gid]={name:ev.name,steam:ev.steam,ip:ev.ip,pid:pid&&pl(pid)&&!pl(pid).retired?pid:null};
 coopSend(ev.gid,{t:'welcome',hostName:COOP.hostName,perms:COOP.perms});coopSend(ev.gid,stateFor(ev.gid));
 coopChat('',`${ev.name} joined${pid&&pl(pid)?' and is back playing as '+pl(pid).nick:''}.`,true);toast(ev.name+' joined your game.');if(VIEW==='coop')render();}
function hostOnLeave(ev){const g=COOP.guests[ev.gid];delete COOP.guests[ev.gid];if(g){coopChat('',`${g.name} left.`,true);}if(VIEW==='coop')render();coopPush();}
/** Everything a guest asks for goes through here; the host's copy is the only one that's saved. */
function hostOnMsg(gid,msg){const g=COOP.guests[gid];if(!g||!msg)return;const reply=text=>coopSend(gid,{t:'notice',text});
 switch(msg.t){
  case 'chat':coopChat(g.name,msg.text);return;
  case 'claim':{if(!COOP.perms.claim)return reply('The host has turned off picking existing players.');const p=pl(msg.pid);if(!p||p.retired)return reply('That player is not available.');
   if(p.id===S.career.pid||(S.pugManual||[]).includes(p.id))return reply('The host plays '+p.nick+'.');const taken=Object.entries(S.coopChars||{}).find(([n,id])=>id===p.id&&n!==g.name);if(taken)return reply(taken[0]+' already plays '+p.nick+'.');
   S.coopChars=S.coopChars||{};S.coopChars[g.name]=p.id;g.pid=p.id;addNews(`${g.name} takes control of ${p.nick}`,'info',{pid:p.id});coopChat('',`${g.name} now plays as ${p.nick}.`,true);commit();return;}
  case 'release':{if(S.coopChars)delete S.coopChars[g.name];coopChat('',`${g.name} let go of ${g.pid&&pl(g.pid)?pl(g.pid).nick:'their player'}.`,true);g.pid=null;commit();return;}
  case 'create':{if(!COOP.perms.create)return reply('The host has turned off creating players.');const x=msg.p||{},nick=String(x.nick||'').trim().slice(0,20);
   if(!nick)return reply('Give your player a nickname.');if(S.players.some(p=>p.nick.toLowerCase()===nick.toLowerCase()))return reply('The nickname '+nick+' is taken.');
   const c=COUNTRIES[lc(x.country)]?lc(x.country):'us',age=clamp(+x.age||18,15,35),role=ROLES.includes(x.role)?x.role:'Rifler';
   const [p]=genPlayers(1,44,54,null,()=>c,()=>age);p.nick=nick;if(String(x.name||'').trim())p.name=String(x.name).trim().slice(0,40);p.role=role;
   if(PRESETS&&PRESETS[role])Object.assign(p.bot,PRESETS[role]);p.base={aggr:+p.bot.aggression,tw:+p.bot.teamwork,delay:+p.bot.attackDelay||0};
   S.coopChars=S.coopChars||{};S.coopChars[g.name]=p.id;g.pid=p.id;addNews(`${g.name} enters the scene as ${p.nick} (${age}, ${cName(c)})`,'youth',{pid:p.id});coopChat('',`${g.name} created ${p.nick}.`,true);commit();return;}
  case 'pugResult':{const d=msg.d;if(!d||d.me!==g.pid||COOP.seen.has(d.id))return;COOP.seen.add(d.id);if(![...d.A,...d.B].every(id=>pl(id)))return;
   const R=d.a+d.b||1,perf=id=>{const st=d.stats[id];if(!st||blank(st.k))return 1;const l=mapLine(st,R);return rate(l.k/R,l.d/R,l.a/R,l.adr,l.kast);};
   const rows=applyPug(d.A,d.B,d.a>d.b,perf);S.pugHist=S.pugHist||[];S.pugHist.unshift({id:d.id,date:today(),era:d.era,game:d.game,map:d.map,A:d.A,B:d.B,score:[d.a,d.b],stats:d.stats,me:d.me,delta:(rows.find(r=>r.id===d.me)||{}).d,src:d.src,by:g.name});if(S.pugHist.length>80)S.pugHist.length=80;
   if(d.party)setParty(d.me,partyOf(d.me).filter(id=>friendStatus(pl(id)).k==='on'));scout();commit();return;}
  case 'friend':{const a=pl(g.pid),b=pl(msg.b);if(!a||!b)return;a.friends=[...new Set([...(a.friends||[]),b.id])];b.friends=[...new Set([...(b.friends||[]),a.id])];commit();return;}
  case 'unfriend':{const a=pl(g.pid),b=pl(msg.b);if(a)a.friends=(a.friends||[]).filter(x=>x!==msg.b);if(b)b.friends=(b.friends||[]).filter(x=>x!==g.pid);setParty(g.pid,partyOf(g.pid).filter(x=>x!==msg.b));commit();return;}
  case 'party':{if(!g.pid)return;const fr=friendsOf(pl(g.pid));setParty(g.pid,(msg.list||[]).filter(id=>fr.includes(id)).slice(0,4));commit();return;}
 }}
/* --- guest --- */
async function coopJoin(){const ip=String(UI.coopIp||'').trim(),port=+(UI.coopJPort||27050),name=String(UI.coopName||'').trim(),steam=String(UI.coopSteam||'').trim();
 if(!ip)return toast('Enter the host\'s IP address.');if(!name)return toast('Enter your name.');
 if(DIRTY&&!isGuest())await save();
 try{COOP.role='joining';render();const w=await CAPI.join({ip,port,name,steam,password:UI.coopJPass||''});COOP.role='guest';COOP.hostIp=ip;COOP.hostPort=port;COOP.hostName=w.hostName||'Host';COOP.perms=w.perms||COOP.perms;COOP.me.name=name;COOP.me.steam=steam;
  coopChat('',`Connected to ${COOP.hostName}'s world.`,true);render();}catch(e){COOP.role=null;render();toast('Could not join: '+(e.message||e));}}
async function coopLeave(why){try{await CAPI.leave();}catch(e){}guestExit(why||'You left the co-op game.');}
/** Back to your own league, exactly as it was saved before you joined. */
function guestExit(why){if(!isGuest()&&COOP.role!=='joining')return;COOP.role=null;COOP.me.pid=null;COOP.chat=[];
 try{const t=DESK.load();S=t?JSON.parse(t):fresh();}catch(e){S=fresh();}if(!S.settings)S=fresh();normalize();CACHE=new Map();reindex();DIRTY=false;VY=yr(S.settings.currentDate);if(M)M=null;drawM();render();toast(why);}
function guestOnState(msg){let next;try{next=JSON.parse(msg.S);}catch(e){return;}
 const keepFocus=document.activeElement&&document.activeElement.id,val=keepFocus?document.activeElement.value:null,sel=keepFocus?document.activeElement.selectionStart:null;
 S=next;COOP.me.pid=msg.you&&msg.you.pid||null;COOP.hostName=msg.hostName||COOP.hostName;COOP.perms=msg.perms||COOP.perms;COOP.others=msg.guests||[];
 // in your copy, "your player" is yours; the host's player is someone you don't simulate
 S.pugManual=[...new Set([...(S.pugManual||[]),msg.hostPid].filter(Boolean))];S.career=S.career||{};S.career.pid=COOP.me.pid;
 CACHE=new Map();reindex();VY=yr(S.settings.currentDate);DIRTY=false;render();
 if(keepFocus){const el=document.getElementById(keepFocus);if(el){el.focus();if(val!=null&&el.value!==val)el.value=val;try{el.setSelectionRange(sel,sel);}catch(e){}}}}
function guestOnMsg(msg){switch(msg.t){
 case 'state':guestOnState(msg);return;
 case 'chat':COOP.chat.push(msg);if(COOP.chat.length>200)COOP.chat.shift();if(VIEW!=='coop')COOP.unread++;drawChat();drawTop();return;
 case 'notice':toast(msg.text);return;
 case 'joinServer':openM('coopJoinGame',msg);popSound();return;
 case 'kicked':case 'closed':guestExit(msg.reason||'Disconnected.');return;
}}
if(CAPI)CAPI.onEvent(ev=>{try{
 if(ev.type==='join')hostOnJoin(ev);else if(ev.type==='leave')hostOnLeave(ev);
 else if(ev.type==='msg'){if(isHost())hostOnMsg(ev.gid,ev.msg);else if(isGuest()||COOP.role==='joining')guestOnMsg(ev.msg);}
 else if(ev.type==='close'){if(isGuest())guestExit('Lost the connection to the host.');}
 else if(ev.type==='error')console.warn('co-op:',ev.message);}catch(e){console.error(e);}});
/** Actions a guest may use: looking around, their own pugs, friends and party. Everything else is the host's. */
const GUEST_OK=new Set(['go','close','m2no','m2yes','toggle','cmpPick','mstat','evTab','vrsNoEv','evStage','copyText','setReg','setPreg','setTab','setPTab','setPq','setNk',
 'queuePug','qCancel','qAccept','pugFriend','pugInvite','pugKick','pugUnfriend','pugBan','pugSim','pugLeave','pugLaunch','abortMatch','deskDetect','deskBrowse','plugInstall','plugBrowse','openData','dlProfile',
 'careerPick','careerStop','setMain','coopJoin','coopLeave','coopSay','coopClaim','coopCreate','coopRelease','coopConnect','openMatch']);
const GUEST_CH=new Set(['year','asof','pickMajor','pickSeason','pugMe']);
/** The host's match screen: which online guests play their own player in this match. */
function coopMatchGuests(ids){if(!isHost())return[];return Object.entries(COOP.guests).filter(([gid,g])=>g.pid&&ids.includes(g.pid)).map(([gid,g])=>({gid,name:g.name,steam:g.steam,pid:g.pid}));}
function coopTellJoin(list,info){list.forEach(x=>coopSend(x.gid,{t:'joinServer',...info,pid:x.pid}));}
/* --- page --- */
function coopView(){
 if(!CAPI)return`<section class="band"><div class="wrap"><h1>Co-op</h1><div class="card"><p>Co-op needs the desktop app: one copy hosts the world and friends connect to it with their own copy.</p></div></div></section>`;
 COOP.unread=0;
 const chat=`<div class="card"><h3>Chat</h3><div class="chatlog" id="coopChatLog">${chatHTML()}</div><div class="row" style="margin-top:8px"><input id="coopSay" placeholder="Say something…" style="flex:1" onkeydown="if(event.key==='Enter'){event.preventDefault();ACT.coopSay();}"><button data-a="coopSay">Send</button></div></div>`;
 if(isHost()){const gs=Object.entries(COOP.guests);
  return`<section class="band"><div class="wrap"><div class="row"><h1>Co-op · hosting</h1><span class="sp"></span><button class="ghost" data-a="coopStop">Stop hosting</button></div>
  <div class="g2" style="margin-top:14px;align-items:start"><div>
  <div class="card"><h3>Tell your friends to connect to</h3>${COOP.addresses.map(a=>`<div class="row" style="padding:4px 0"><code class="big" style="font-size:22px">${esc(a.address)}:${COOP.port}</code><span class="mut small">${esc(a.name)}</span><button class="sm" data-a="copyText" data-t="${esc(a.address+':'+COOP.port)}">Copy</button></div>`).join('')||'<p class="mut">No network found.</p>'}
   <p class="mut small">Same house or LAN: use the address above. Over the internet: forward TCP port ${COOP.port} on your router to this PC and give friends your public IP, or use a virtual LAN like Tailscale, ZeroTier or Radmin VPN and give them that address. For matches they play in game, they also need to reach your game server (UDP 27015).</p>
   <label style="margin-top:8px">Game server address for matches<select data-ch="coopBind">${opts([['','Automatic'],...COOP.addresses.map(a=>[a.address,a.address+' ('+a.name+')'])],S.settings.coopBind||'')}</select></label></div>
  <div class="card"><h3>Players here (${gs.length+1})</h3>
   <div class="row frow"><i class="dot on"></i><b>${esc(COOP.hostName)}</b><span class="pill">Host</span><span class="mut small">${S.career.pid&&pl(S.career.pid)?'plays '+esc(pl(S.career.pid).nick):'no player picked'}</span></div>
   ${gs.map(([gid,g])=>`<div class="row frow"><i class="dot on"></i><b>${esc(g.name)}</b><span class="mut small">${g.pid&&pl(g.pid)?'plays <a href="#player-'+esc(g.pid)+'">'+esc(pl(g.pid).nick)+'</a>':'hasn\'t picked a player'}${g.steam?' · in game: '+esc(g.steam):''} · ${esc(g.ip)}</span><span class="sp"></span><button class="sm ghost" data-a="coopKick" data-g="${esc(gid)}">Kick</button></div>`).join('')||'<p class="mut small">Nobody has joined yet.</p>'}
   ${Object.keys(S.coopChars||{}).length?`<p class="mut small">Remembered players: ${Object.entries(S.coopChars).filter(([n,id])=>pl(id)).map(([n,id])=>esc(n)+' → '+esc(pl(id).nick)).join(', ')}. When they rejoin with the same name they get their player back. Nobody else's pugs are simulated for these players.</p>`:''}</div>
  <div class="card"><h3>What guests can do</h3><label class="chk"><input type="checkbox" ${COOP.perms.create?'checked':''} data-ch="coopPerm" data-k="create"> Create their own player</label><label class="chk"><input type="checkbox" ${COOP.perms.claim?'checked':''} data-ch="coopPerm" data-k="claim"> Play as an existing player</label>
   <p class="mut small">Guests can always look around, play their player's pugs (on their own PC), add friends and make parties. You keep control of everything else: time, tournaments, teams, transfers and settings. When their player's team plays, tick them in the match window and they join your game server.</p></div>
  </div><div>${chat}</div></div></div></section>`;}
 if(isGuest()){const me=COOP.me.pid&&pl(COOP.me.pid);
  const free=S.players.filter(p=>!p.retired&&p.id!==COOP.me.pid&&!(S.pugManual||[]).includes(p.id)&&!Object.values(S.coopChars||{}).includes(p.id)).sort((a,b)=>a.nick.localeCompare(b.nick));
  return`<section class="band"><div class="wrap"><div class="row"><h1>Co-op · ${esc(COOP.hostName)}'s world</h1><span class="sp"></span><button class="ghost" data-a="coopLeave">Leave</button></div>
  <p class="mut">You're connected to ${esc(COOP.hostIp)}:${COOP.hostPort}. The host controls time, tournaments and teams; you play your own player. Your own league is safe and comes back when you leave.</p>
  <div class="g2" style="margin-top:14px;align-items:start"><div>
  <div class="card"><h3>Your player</h3>${me?`<div class="row">${flag(me.country)}<a href="#player-${esc(me.id)}"><b class="big" style="font-size:28px">${esc(me.nick)}</b></a>${pugBadge(me)}<span class="mut small">${ageOf(me)} · ${me.teamId&&tm(me.teamId)?esc(tm(me.teamId).name):'Free agent'} · skill ${Math.round(me.bot.skill)}</span></div>
    <div class="row" style="margin-top:10px"><a class="btn pri" href="#pugs">Play pugs</a><a class="btn" href="#player-${esc(me.id)}">Profile</a><span class="sp"></span><button class="ghost sm" data-a="coopRelease">Stop playing ${esc(me.nick)}</button></div>`
   :`<p class="mut">Pick a player to play as, or create your own.</p>
    ${COOP.perms.create?`<h3 style="margin-top:10px">Create a player</h3><div class="form"><label>Nickname<input id="ccNick" maxlength="20"></label><label>Real name<input id="ccName" maxlength="40"></label>
     <label>Country<select id="ccCountry">${opts(Object.keys(COUNTRIES).map(c=>[c,cName(c)]).sort((a,b)=>a[1].localeCompare(b[1])),'us')}</select></label><label>Age<input id="ccAge" type="number" min="15" max="35" value="18"></label>
     <label>Role<select id="ccRole">${opts(ROLES.map(r=>[r,r]),'Rifler')}</select></label></div><button class="pri" style="margin-top:10px" data-a="coopCreate">Create and play</button><p class="mut small">New players start as unsigned prospects (skill around 50). Grind pugs to get noticed.</p>`:''}
    ${COOP.perms.claim?`<h3 style="margin-top:14px">Or play as someone</h3><div class="row"><select id="ccPick" style="flex:1">${opts(free.map(p=>[p.id,p.nick+' ('+(p.teamId&&tm(p.teamId)?tm(p.teamId).tag||tm(p.teamId).name:'FA')+', '+ageOf(p)+')']))}</select><button data-a="coopClaim">Play as</button></div>`:''}`}</div>
  ${(COOP.others||[]).length?`<div class="card"><h3>Also here</h3><div class="row frow"><i class="dot on"></i><b>${esc(COOP.hostName)}</b><span class="pill">Host</span></div>${COOP.others.filter(o=>o.name!==COOP.me.name).map(o=>`<div class="row frow"><i class="dot on"></i><b>${esc(o.name)}</b><span class="mut small">${o.pid&&pl(o.pid)?'plays '+esc(pl(o.pid).nick):''}</span></div>`).join('')}</div>`:''}
  </div><div>${chat}</div></div></div></section>`;}
 const joining=COOP.role==='joining';
 return`<section class="band"><div class="wrap"><h1>Co-op</h1><p class="mut" style="max-width:860px">Play the same world with friends. One person hosts: their app runs the world, saves it and controls time, tournaments and teams. Friends connect to the host's IP address with their own copy of the app, create a player (or take over one) and play as them: pugs, friends, parties, and their team's matches on the host's game server.</p>
 <div class="g2" style="margin-top:14px;align-items:start">
 <div class="card"><h3>Host a game</h3><p class="mut small">Your current league becomes the shared world.</p><div class="form"><label>Your name<input value="${esc(UI.coopName||'')}" data-ui-x="coopName" oninput="UI.coopName=this.value" placeholder="Host"></label><label>Port<input type="number" value="${esc(UI.coopPort||27050)}" oninput="UI.coopPort=this.value"></label><label>Password (optional)<input value="${esc(UI.coopPass||'')}" oninput="UI.coopPass=this.value"></label></div>
  <button class="pri" style="margin-top:12px" data-a="coopHost">Start hosting</button></div>
 <div class="card"><h3>Join a game</h3><p class="mut small">Your own league is saved and put away while you play in theirs.</p><div class="form"><label>Host IP<input value="${esc(UI.coopIp||'')}" oninput="UI.coopIp=this.value" placeholder="192.168.1.20"></label><label>Port<input type="number" value="${esc(UI.coopJPort||27050)}" oninput="UI.coopJPort=this.value"></label>
  <label>Your name<input value="${esc(UI.coopName||'')}" oninput="UI.coopName=this.value"></label><label>Your in-game name<input value="${esc(UI.coopSteam||'')}" oninput="UI.coopSteam=this.value" placeholder="Your Steam name"></label><label>Password<input value="${esc(UI.coopJPass||'')}" oninput="UI.coopJPass=this.value"></label></div>
  <button class="pri" style="margin-top:12px" data-a="coopJoin" ${joining?'disabled':''}>${joining?'Connecting…':'Join'}</button><p class="mut small">Your in-game name is how the host's app recognises you in match logs, so use the name you'll have in CS.</p></div></div></div></section>`;}
MODALS.coopJoinGame={html:d=>`<div class="qbox fq"><div class="qbrand">CO-OP</div><div class="qfound" style="font-size:30px">YOUR MATCH IS READY</div><div class="mut small">${esc(d.label||'')} · ${esc(GAMES[d.game]||d.game)} · ${esc(mapLabel(d.leagueMap||d.map||''))}</div>
 <p class="small">${esc(COOP.hostName)} started the server. Join and take your player's slot${pl(d.pid)?' ('+esc(pl(d.pid).nick)+')':''}; type <code>.ready</code> when everyone's in.</p>
 <button class="qbtn acc" data-a="coopConnect">Join server</button><div class="mut small">Address: ${esc(COOP.hostIp)}:${d.port||27015}</div><button class="qbtn ghost" data-a="close">Not now</button></div>`,cls:()=>'bare'};
Object.assign(ACT,{
 coopHost:()=>coopHostStart(),coopStop:()=>ask('Stop hosting? Everyone connected will be sent back to their own league.',()=>coopHostStop(),'Stop hosting'),
 coopKick:d=>{const g=COOP.guests[d.g];ask('Kick '+(g?g.name:'this player')+'?',()=>CAPI.kick(d.g),'Kick');},
 coopJoin:()=>coopJoin(),coopLeave:()=>ask('Leave this co-op game and go back to your own league?',()=>coopLeave(),'Leave'),
 coopSay:()=>{const el=$('#coopSay');if(!el||!el.value.trim())return;const t=el.value;el.value='';if(isHost())coopChat(COOP.hostName,t);else if(isGuest())coopSend(null,{t:'chat',text:t});el.focus();},
 coopClaim:()=>{const v=$('#ccPick')&&$('#ccPick').value;if(v){coopSend(null,{t:'claim',pid:v});toast('Asked the host…');}},
 coopRelease:()=>coopSend(null,{t:'release'}),
 coopCreate:()=>{const g=id=>($('#'+id)||{}).value;coopSend(null,{t:'create',p:{nick:g('ccNick'),name:g('ccName'),country:g('ccCountry'),age:g('ccAge'),role:g('ccRole')}});toast('Creating your player…');},
 coopConnect:async()=>{const d=M&&M.draft;if(!d)return;try{const r=await CAPI.connectGame({game:d.game,ip:COOP.hostIp,port:d.port||27015});toast(r.via==='steam'?'Opening the server through Steam…':'Starting your game and connecting…');}catch(e){toast('Could not start the game: '+(e.message||e));}M=null;drawM();},
});
Object.assign(CH,{coopPerm:el=>{COOP.perms[el.dataset.k]=el.checked;coopPush();},coopBind:el=>{S.settings.coopBind=el.value;commit(false);}});
