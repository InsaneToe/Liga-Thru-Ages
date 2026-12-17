/* ---------- The veto room ----------
 Before a broadcast, an in-game watch or a match you play, the map veto plays out step by step. The format follows the era:
 before 2006 the organiser set the maps (in a best of three each team picked one and the organiser chose the decider); from
 2006 teams ban and pick. If your player is in the match and is the in-game leader, you make your team's calls. If not, you can
 suggest a map, and the IGL decides: how much they listen depends on how long you have been on the team, your recent form and
 whether you are the team's best player. */
let VETO=null;
const vetoOld=iso=>(iso||today())<'2006-01-01';
function vetoSteps(first,second,P,bo,iso){if(vetoOld(iso)){if(bo>=3)return[[first,'pick'],[second,'pick'],[null,'org']];return[[null,'org']];}
 return vetoSeq(P.length,bo).map(([w,act])=>[w==='A'?first:second,act]);}
/** The in-game leader of a lineup: the player listed as IGL, else the longest-serving player. */
function iglOf(ids,tid){const L=ids.map(pl).filter(Boolean),i=L.find(p=>p.role==='IGL');if(i)return i.id;
 const since=p=>{const s=careerSegments(p.id).filter(x=>x.team===tid&&!x.to)[0];return s?s.from:today();};return(L.sort((a,b)=>since(a)<since(b)?-1:1)[0]||{}).id||null;}
/** How likely the IGL is to take your suggestion, and why. */
function iglTrust(pid,tid){const p=pl(pid),T=tm(tid);if(!p||!T)return{v:0,parts:[]};const seg=careerSegments(pid).filter(x=>x.team===tid&&!x.to)[0],days=seg?dn(today())-dn(seg.from):0;
 const f=formStats(pid,today(),90),st=starters(T),best=st.length&&st.every(x=>x===pid||ovr(pl(x))<=ovr(p));
 const parts=[['Base',0.1],['Time on the team ('+spanText(seg?seg.from:today(),today())+')',Math.min(0.35,days/730*0.35)],['Recent form'+(f&&f.maps?' ('+f2(f.rating)+')':' (no maps)'),f&&f.maps>=5?clamp((f.rating-1)*0.8,-0.1,0.25):0],['Best player on the team',best?0.1:0]];
 return{v:clamp(parts.reduce((a,x)=>a+x[1],0),0.05,0.85),parts};}
function vetoStart(key,next){const[tid,si,mid]=key.split('~'),X=findMatch(tid,si,mid);if(!X)return null;const t=X.t,m=X.m,P=pool(t);if(P.length<1)return null;const iso=typeof m.day==='number'?fromDn(m.day):(m.day||today());
 const[la,lb]=lineups(t,m),me=S.career.pid,mine=la.includes(me)?m.ta:lb.includes(me)?m.tb:null;
 const pre=vetoPick(m.ta,m.tb,P,m.bo,iso),first=pre.first,second=first===m.ta?m.tb:m.ta;
 VETO={key,next,t,m,P,iso,left:[...P],steps:[],picks:[],seq:vetoSteps(first,second,P,m.bo,iso),i:0,first,second,RA:mapRecord(m.ta,iso),RB:mapRecord(m.tb,iso),mine,me,
  igl:mine?iglOf(mine===m.ta?la:lb,mine):null,trust:mine?iglTrust(me,mine):null,log:[],sugg:null,timer:null,wait:false,done:false,rng:srng(hashS(key+'veto'))};
 VETO.isIgl=!!mine&&VETO.igl===me;VETO.log.push({txt:vetoOld(iso)?`The organiser sets the maps for this ${m.bo>1?'series':'match'}.`:`${tname(first)} chose to be Team A and start the veto.`});vetoTick();return VETO;}
const vR=(V,id)=>id===V.m.ta?V.RA:V.RB;
/** What a team's in-game leader would take on this step. */
function vetoAI(V,team,act){const op=team===V.m.ta?V.m.tb:V.m.ta;let best=null,bv=0;
 V.left.forEach(m=>{const v=mapAdv(team,op,m,vR(V,team),vR(V,op))+(V.rng()*2-1)*0.06;if(best==null||(act==='pick'?v>bv:v<bv)){best=m;bv=v;}});return best;}
function vetoApply(V,team,act,map,note){V.left.splice(V.left.indexOf(map),1);V.steps.push({team,act:act==='org'?'left':act,map});if(act==='pick'||act==='org')V.picks.push(map);
 V.log.push({team,act,map,note});V.i++;V.sugg=null;V.wait=false;
 if(V.i>=V.seq.length){if(!vetoOld(V.iso)&&V.left.length===1){V.steps.push({team:null,act:'left',map:V.left[0]});V.picks.push(V.left[0]);V.log.push({act:'left',map:V.left[0]});V.left=[];}
  else if(vetoOld(V.iso)&&V.picks.length<Math.max(1,V.m.bo))V.picks.push(...V.left.splice(0,Math.max(1,V.m.bo)-V.picks.length));V.done=true;}}
function vetoTick(){const V=VETO;if(!V||V.done)return;clearTimeout(V.timer);const[team,act]=V.seq[V.i];
 if(act==='org'){V.timer=setTimeout(()=>{if(VETO!==V)return;vetoApply(V,null,'org',V.left[Math.floor(V.rng()*V.left.length)]);vDraw();vetoTick();},1400/(V.fast?6:1));return;}
 if(team===V.mine&&!V.fast){V.wait=true;vDraw();return;} // your team's call: wait for you (or your IGL)
 V.timer=setTimeout(()=>{if(VETO!==V)return;vetoApply(V,team,act,vetoAI(V,team,act));vDraw();vetoTick();},(1500+V.rng()*900)/(V.fast?8:1));vDraw();}
/** Your team's step: you choose (IGL) or suggest (anyone else), and the IGL decides. */
function vetoMine(map){const V=VETO;if(!V||!V.wait)return;const[team,act]=V.seq[V.i],igl=pl(V.igl),nick=igl?igl.nick:'Your IGL';
 if(V.isIgl){vetoApply(V,team,act,map,'Your call');vDraw();vetoTick();return;}
 const own=vetoAI(V,team,act);if(!map){vetoApply(V,team,act,own,`${nick}'s call`);vDraw();vetoTick();return;}
 let note;if(map===own)note=`You suggested ${mapLabel(map)}. ${nick} agrees.`;else if(V.rng()<V.trust.v)note=`You suggested ${mapLabel(map)}. ${nick} goes with you${act==='ban'?' and bans it':''}.`;
 else{note=`You suggested ${mapLabel(map)}. ${nick} ${pick_(V.rng,['hears you out but','thinks about it, then','shakes his head and'])} ${act==='ban'?'bans':'picks'} ${mapLabel(own)} instead.`.replace('his head',igl&&igl.gender==='f'?'her head':'his head');map=own;}
 vetoApply(V,team,act,map,note);vDraw();vetoTick();}
function vDraw(){const b=$('#vetobox');if(b&&VETO)b.innerHTML=vetoInner();}
function vetoInner(){const V=VETO,A=tm(V.m.ta)||{name:'?'},B=tm(V.m.tb)||{name:'?'},cur=V.seq[V.i],old=vetoOld(V.iso);
 const st=m=>{const s=V.steps.find(x=>x.map===m);if(!s)return null;return s;},pct=(R,m)=>{const r=R.maps[m];return r&&r.n?Math.round(r.w/r.n*100)+'% ('+r.n+')':'–';};
 const card=m=>{const s=st(m),click=V.wait&&!s;return`<${click?'button':'div'} class="vcard${s?' '+s.act:''}${V.sugg===m?' sugg':''}" ${click?`data-a="vetoMap" data-k="${esc(m)}"`:''}><b>${esc(mapLabel(m))}</b>
  <span class="small"><span class="mut">${esc(A.tag||A.name)}</span> ${pct(V.RA,m)}</span><span class="small"><span class="mut">${esc(B.tag||B.name)}</span> ${pct(V.RB,m)}</span>
  ${s?`<span class="vtag">${s.act==='ban'?'Banned':s.act==='pick'?'Picked':'Decider'}${s.team?' by '+esc(tname(s.team)):old?' (organiser)':''}</span>`:''}</${click?'button':'div'}>`;};
 const prompt=V.done?`<b>Veto done.</b> Maps: ${V.picks.map(mapLabel).join(', ')}.`:cur[1]==='org'?'The organiser is choosing…':cur[0]===V.mine&&V.wait?(V.isIgl?`<b>Your call:</b> ${cur[1]} a map for ${esc(tname(cur[0]))}.`:`<b>${esc(tname(cur[0]))} to ${cur[1]}.</b> Suggest a map to ${esc(pl(V.igl)?pl(V.igl).nick:'your IGL')} (listens ${Math.round(V.trust.v*100)}% of the time), or leave it to them.`):`${esc(tname(cur[0]))} ${cur[1]==='ban'?'are banning':'are picking'}…`;
 const lines=V.log.map(l=>l.map?`<div>${l.act==='left'?`<b>${esc(mapLabel(l.map))}</b> is the decider`:l.act==='org'?`The organiser sets <b>${esc(mapLabel(l.map))}</b>`:`${esc(tname(l.team))} ${l.act==='ban'?'ban':'pick'} <b>${esc(mapLabel(l.map))}</b>`}${l.note?` <span class="mut small">· ${esc(l.note)}</span>`:''}</div>`:`<div class="mut">${esc(l.txt)}</div>`).join('');
 return`<div class="vhead">${teamLogo(A,40)}<b>${esc(A.name)}</b><span class="mut">vs</span><b>${esc(B.name)}</b>${teamLogo(B,40)}</div><p class="mut small" style="text-align:center">${esc(V.t.name)} · best of ${V.m.bo} · ${old?'maps set by the organiser':'ban and pick'} · map records over the last 90 days</p>
 <div class="vprompt">${prompt}</div><div class="vgrid">${V.P.map(card).join('')}</div>
 <div class="row" style="justify-content:center;gap:6px;margin:10px 0">${V.wait&&!V.isIgl?`<button data-a="vetoLeave">Leave it to ${esc(pl(V.igl)?pl(V.igl).nick:'the IGL')}</button>`:''}${!V.done?`<button class="sm" data-a="vetoFast">Skip to the end</button>`:`<button class="pri" data-a="vetoGo">${V.next==='watch'?'▶ Start the broadcast':V.next==='ingame'?'🎮 Launch the game':'Go to the match'}</button>`}</div>
 ${V.mine&&!V.isIgl?`<details class="small"><summary>Why ${esc(pl(V.igl)?pl(V.igl).nick:'the IGL')} listens ${Math.round(V.trust.v*100)}%</summary>${V.trust.parts.map(([l,v])=>`<div>${esc(l)}: ${v>=0?'+':''}${Math.round(v*100)}%</div>`).join('')}</details>`:V.isIgl?'<p class="small mut" style="text-align:center">You are the in-game leader: your team\'s calls are yours.</p>':''}
 <div class="vlog">${lines}</div>`;}
function vetoView(key){if(!VETO||VETO.key!==key)return`<section class="band"><div class="wrap card"><p>No veto running for this match.</p><a href="#match-${esc(key)}">Back to the match</a></div></section>`;
 return`<section class="band"><div class="wrap"><div id="vetobox" class="card vroom">${vetoInner()}</div></div></section>`;}
/** After the veto: carry on with what was asked for, using the vetoed maps. */
function vetoFinish(){const V=VETO;if(!V||!V.done)return;const{t,m}=V,X=findMatch(t.id,V.key.split('~')[1],m.id);m.veto=V.steps;const order=V.picks.slice(0,Math.max(1,m.bo));
 if(V.next==='watch'){simSeries(t,m,{log:true,order});stageUpdate(t,X.s);commit();WATCH=null;VETO=null;location.hash='watch-'+V.key;return;}
 VETO=null;location.hash='match-'+V.key;render();ACT.openMatch({t:t.id,s:X.si,m:m.id});if(M&&M.kind==='match'){const dr=M.draft;dr.maps=order.map(x=>({map:x,a:'',b:'',stats:{}}));if(V.next==='ingame'){dr.ui.playAs=false;dr.ui.spectating=true;dr.ui.panel={i:0,type:'game'};drawM();ACT.launch({i:0});}
  else{const meIn=[...dr.la,...dr.lb].includes(S.career.pid);if(meIn)dr.ui.playAs=true;if(DESK)dr.ui.panel={i:0,type:'game'};drawM();}}
 VETO=null;}
