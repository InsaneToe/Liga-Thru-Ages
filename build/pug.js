/* ---------- playable pug lobbies (ESEA / FACEIT) ---------- */
const pugGameFor=()=>{const g=S.settings.game;return ERA()==='faceit'?(['csgo','cs2'].includes(g)?g:'cs2'):(['cs16','czero','css'].includes(g)?g:'cs16');};
/** Applies one finished pug to everyone's ladder rating. perf(id) → performance rating (~1.0 average). */
function applyPug(A,B,aWin,perf){
 const era=ERA(),avg=s=>s.reduce((x,id)=>x+pugVal(pl(id)),0)/s.length,ea=1/(1+10**((avg(B)-avg(A))/400)),rows=[];
 for(const id of[...A,...B]){const p=pl(id);if(!p)continue;const inA=A.includes(id),won=inA===aWin,pf=perf(id),rws=+clamp(pf*9+rnd(-1.5,1.5)+(won?2:-1),0,30).toFixed(1);p.pug.month=(p.pug.month||0)+1;
  if(era==='faceit'){const f=p.pug.faceit,exp=inA?ea:1-ea,d=Math.round(clamp(50*((won?1:0)-exp),-45,45))||(won?1:-1);f.elo=Math.max(100,f.elo+d);f.games++;if(won)f.wins++;f.peak=Math.max(f.peak||0,f.elo);f.last=[(won?'W':'L'),...(f.last||[])].slice(0,10);rows.push({id,won,perf:pf,d,val:f.elo});}
  else{const e=p.pug.esea,d=Math.round((won?14:-14)+(rws-10)*1.6);e.pts=Math.round(clamp(e.pts+d,500,2400));e.games++;if(won)e.wins++;e.rws=+(((e.rws||0)*(e.games-1)+rws)/e.games).toFixed(2);e.last=[(won?'W':'L'),...(e.last||[])].slice(0,10);rows.push({id,won,perf:pf,d,val:e.pts,rws});}}
 return rows;
}
function pugGame(ids){
 const sorted=[...ids].sort((a,b)=>pugVal(pl(b))-pugVal(pl(a))),A=[],B=[];sorted.forEach((id,i)=>([0,3,4,7,8].includes(i)?A:B).push(id));
 const str=side=>side.reduce((s,id)=>s+strength(id),0)/side.length+rnd(-0.05,0.05),sa=str(A),sb=str(B),aWin=Math.random()<1/(1+Math.exp(-(sa-sb)*9));
 const rows=applyPug(A,B,aWin,id=>clamp(1+(strength(id)-(A.includes(id)?sa:sb))*2.2+rnd(-0.38,0.38)+((A.includes(id)===aWin)?0.1:-0.1),0.2,2.4));
 return{A,B,aWin,rows};
}
function pugWeek(){
 const q=[],me=S.career.pid;S.players.forEach(p=>{if(p.retired||p.id===me)return;const n=!p.teamId?4:1;for(let i=0;i<n;i++)q.push(p.id);});
 for(let i=q.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[q[i],q[j]]=[q[j],q[i]];}
 for(let c=0;c<q.length;c+=40){const chunk=[...new Set(q.slice(c,c+40))].sort((a,b)=>pugVal(pl(b))-pugVal(pl(a)));for(let k=0;k+10<=chunk.length;k+=10)pugGame(chunk.slice(k,k+10));}
 scout();
}
function pugLobby(){
 const me=pl(S.career.pid);if(!me)return null;
 const near=S.players.filter(p=>!p.retired&&p.id!==me.id).sort((a,b)=>Math.abs(pugVal(a)-pugVal(me))-Math.abs(pugVal(b)-pugVal(me))).slice(0,16);
 for(let i=near.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[near[i],near[j]]=[near[j],near[i]];}
 const ten=[me.id,...near.slice(0,9).map(p=>p.id)].sort((a,b)=>pugVal(pl(b))-pugVal(pl(a)));let A=[],B=[];
 ten.forEach((id,i)=>([0,3,4,7,8].includes(i)?A:B).push(id));if(!A.includes(me.id))[A,B]=[B,A];
 A=[me.id,...A.filter(x=>x!==me.id)];B.sort((a,b)=>pugVal(pl(b))-pugVal(pl(a)));
 const game=pugGameFor(),mapPool=pool({game});
 return{era:ERA(),game,A,B,pool:mapPool,bans:[],turn:Math.random()<.5?'A':'B',map:null,phase:'veto',result:null,id:uid(),ui:{live:null,names:true}};
}
const pugTeamName=(d,side)=>'team_'+((pl((side==='A'?d.A:d.B)[0])||{}).nick||side);
function pugBan(d,map,side){if(d.map||d.bans.some(b=>b.map===map))return;d.bans.push({map,by:side});const left=d.pool.filter(m=>!d.bans.some(b=>b.map===m));
 if(left.length===1){d.map=left[0];d.phase='ready';}else d.turn=side==='A'?'B':'A';}
function pugAiTurn(){if(!M||M.kind!=='pug')return;const d=M.draft;if(d.phase!=='veto'||d.turn!=='B')return;
 setTimeout(()=>{if(!M||M.kind!=='pug'||M.draft!==d||d.phase!=='veto'||d.turn!=='B')return;const left=d.pool.filter(m=>!d.bans.some(b=>b.map===m));pugBan(d,pick(left),'B');drawM();pugAiTurn();},700);}
function pugPayload(d){
 const game=d.ui.game||d.game,nm=profileNames(),r=RL(),me=S.career.pid,tIds=d.A,ctIds=d.B,label=(d.era==='faceit'?'FACEIT':'ESEA')+' pug';
 const bot=(id,side)=>({name:nm[id],team:side,difficulty:ligaTier(pl(id).bot.skill)[2]});
 return{game,map:convMap(d.map,game),leagueMap:d.map,hostname:label,matchStat:label,stage:'Pug',lan:false,maxRounds:+r.maxRounds||24,otRounds:r.ot?(+r.otRounds||6):0,
  t:{name:pugTeamName(d,'A'),tag:'',country:''},ct:{name:pugTeamName(d,'B'),tag:'',country:''},
  home:tIds.filter(id=>id!==me).map(id=>ligaBlock(pl(id),nm[id],game)),away:ctIds.map(id=>ligaBlock(pl(id),nm[id],game)),
  bots:[...tIds.filter(id=>id!==me).map(id=>bot(id,'t')),...ctIds.map(id=>bot(id,'ct'))],launchArgs:S.settings.launchArgs||'',
  spectate:false,freezetime:+r.freezeTime||0,startmoney:+r.startMoney||800,bombTimer:+r.bombTimer||40,defuserAllocation:r.kits?2:0,extraCfg:rulesCvars(game)};
}
/** Finishes a pug from a score and per-player stats (from a game log or a simulated map). */
function pugFinish(d,a,b,stats,src){
 const aWin=a>b,R=a+b||1,perf=id=>{const st=stats[id];if(!st||blank(st.k))return 1;const l=mapLine(st,R);return rate(l.k/R,l.d/R,l.a/R,l.adr,l.kast);};
 const rows=applyPug(d.A,d.B,aWin,perf);
 d.result={a,b,aWin,stats,rows,src};d.phase='done';
 S.pugHist=S.pugHist||[];S.pugHist.unshift({id:d.id,date:S.settings.currentDate,era:d.era,game:d.ui.game||d.game,map:d.map,A:d.A,B:d.B,score:[a,b],stats,me:S.career.pid,
  delta:(rows.find(r=>r.id===S.career.pid)||{}).d,src});if(S.pugHist.length>80)S.pugHist.length=80;
 scout();commit(false);
}
function pugHTML(d){
 const N=d.era==='faceit'?'FACEIT':'ESEA',me=S.career.pid,left=d.pool.filter(m=>!d.bans.some(b=>b.map===m));
 const row=id=>{const p=pl(id);return`<div class="prow ${id===me?'me':''}">${flag(p.country)}<b>${esc(p.nick)}</b>${id===me?' <span style="color:var(--hot)">★</span>':''}<span class="sp"></span>${pugBadge(p)}<span class="mut small" style="width:44px;text-align:right">${pugVal(p)}</span></div>`;};
 const avg=s=>Math.round(s.reduce((x,id)=>x+pugVal(pl(id)),0)/s.length);
 const res=d.result,live=d.ui.live||{};
 let mid='';
 if(d.phase==='veto'){
  mid=`<h3 style="margin-top:16px">Map veto</h3><p class="small" style="margin:2px 0 10px"><b>${d.turn==='A'?'Your turn: ban a map.':esc(pugTeamName(d,'B'))+' is banning…'}</b> Captains ban in turn until one map is left.</p>
  <div class="maps">${d.pool.map(m=>{const b=d.bans.find(x=>x.map===m);return`<button class="mapt ${b?'ban':''}" ${!b&&d.turn==='A'?`data-a="pugBan" data-m="${esc(m)}"`:'disabled'}><span>${esc(mapLabel(m))}</span><small>${b?'Banned by '+esc(pugTeamName(d,b.by)):esc(m)}</small></button>`;}).join('')}</div>`;
 }else if(d.phase==='ready'||d.phase==='live'){
  mid=`<div class="mapsel"><span class="mut small">Map</span><span class="big">${esc(mapLabel(d.map))}</span><span class="mut small">${esc(GAMES[d.ui.game||d.game])} · ${esc(convMap(d.map,d.ui.game||d.game))}</span></div>
  ${DESK?`<div class="row" style="margin-top:12px"><label>Game<select data-b="ui.game" data-rr ${live.busy?'disabled':''}>${opts(Object.entries(GAMES),d.ui.game||d.game)}</select></label>
   <button class="pri" data-a="pugLaunch" ${live.busy?'disabled':''}>${live.busy?'Match running…':'Play it in '+esc(GAMES[d.ui.game||d.game])}</button>${live.busy?'<button data-a="abortMatch">Stop waiting</button>':''}<span class="sp"></span><button class="ghost" data-a="pugSim" ${live.busy?'disabled':''}>Simulate instead</button></div>
   <p class="small" id="live-status" style="font-weight:600;margin:8px 0 0">${esc(live.msg||'')}</p>
   <ol class="small"><li>The game opens on ${esc(mapLabel(d.map))} with your four teammates and five opponents as bots; you join your team.</li><li>Type <code>.ready</code> in chat to go live.</li><li>When the map ends, your Elo${d.era==='esea'?'/RWS':''} and stats update here.</li></ol>`
  :`<p class="small mut">Playing pugs in game needs the desktop app. Here you can simulate it.</p><div class="row"><button class="pri" data-a="pugSim">Simulate the match</button></div>`}`;
 }else if(res){
  const mine=res.rows.find(r=>r.id===me)||{},won=d.A.includes(me)===res.aWin,st=res.stats[me];
  mid=`<div class="mapsel"><span class="mut small">${esc(mapLabel(d.map))} · ${res.src==='log'?'played in game':'simulated'}</span><span class="big" style="color:${won?'var(--ok)':'var(--hot)'}">${won?'Victory':'Defeat'} ${res.a}–${res.b}</span>
   <span class="small">${N==='FACEIT'?(mine.d>0?'+':'')+mine.d+' Elo → '+mine.val:(mine.d>0?'+':'')+mine.d+' pts → '+mine.val+' ('+eseaRank(mine.val)+')'}${st?' · '+st.k+'–'+st.d+' · '+(blank(st.adr)?'':st.adr+' ADR · ')+'rating '+f2(mine.perf):''}</span></div>
   <table class="st" style="margin-top:10px"><thead><tr><th>Player</th><th class="n">K</th><th class="n">D</th><th class="n">A</th><th class="n">ADR</th><th class="n">Rating</th><th class="n">${N==='FACEIT'?'Elo':'Pts'}</th></tr></thead><tbody>
   ${[...d.A,...d.B].map((id,i)=>{const s=res.stats[id]||{},r=res.rows.find(x=>x.id===id)||{};return`${i===5?'<tr><td colspan="7"><hr style="border:0;border-top:1px dashed var(--line);margin:2px 0"></td></tr>':''}<tr class="${id===me?'me':''}"><td>${flag(pl(id).country)}${esc(pl(id).nick)}</td><td class="n">${s.k??'–'}</td><td class="n">${s.d??'–'}</td><td class="n">${s.a??'–'}</td><td class="n">${blank(s.adr)?'–':s.adr}</td><td class="n">${f2(r.perf)}</td><td class="n" style="color:${r.d>0?'var(--ok)':'var(--hot)'}">${r.d>0?'+':''}${r.d}</td></tr>`;}).join('')}</tbody></table>`;
 }
 return`${head(`${N} pug`,`${d.phase==='done'?'Match finished':'Match found'} · ${esc(GAMES[d.ui.game||d.game])} · average ${N==='FACEIT'?'Elo':'points'} ${avg(d.A)} vs ${avg(d.B)}`)}
 <div class="sides"><div class="side-a"><div class="sideh">${esc(pugTeamName(d,'A'))} <span class="mut small">(you are captain)</span></div>${d.A.map(row).join('')}</div><div class="side-b"><div class="sideh">${esc(pugTeamName(d,'B'))}</div>${d.B.map(row).join('')}</div></div>
 ${mid}
 <footer>${d.phase==='done'?`<button data-a="close">Close</button><button class="pri" data-a="queuePug">Queue again</button>`:`<button class="ghost" data-a="pugLeave" ${live.busy?'disabled':''}>Leave lobby</button>`}</footer>`;
}
