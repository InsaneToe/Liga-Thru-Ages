/* ---------- suggested roster moves (never applied without your approval) ---------- */
const pValue=p=>{const age=ageOf(p),sk=+p.bot.skill,gap=Math.max(0,(+p.potential||sk)-sk);return sk+(age<22?gap*0.25:age<25?gap*0.1:0);};
/** A team in an event that has started and isn't over for them can't change its roster. */
function rosterLocked(id){return S.tournaments.find(t=>t.status==='live'&&t.stages.some(s=>s.status==='live'&&s.teams.includes(id)&&s.matches.some(m=>(m.ta===id||m.tb===id)&&playable(m)&&!winnerOf(m))))||null;}
function joinedOn(pid,team){const seg=careerSegments(pid).filter(s=>s.team===team&&!s.to).pop();return seg?seg.from:null;}
const natOf=T=>lc(T.country)||teamNation(T);
function suggestMoves(){
 const now=dn(today()),n=+S.settings.squadSize||5,out=[],D=today();
 const dis=new Set((S.sugg&&S.sugg.dismissed||[]).filter(x=>now-dn(x.date)<60).map(x=>x.key));
 const add=o=>{o.key=[o.type,o.team,o.pid||'',o.out||''].join('|');if(!dis.has(o.key))out.push(o);};
 for(const T of S.teams){
  if(rosterLocked(T.id))continue;
  const st=starters(T);if(!st.length)continue;
  const form=teamForm(T.id),rk=vrsRank(T.id),wr=form.n?form.w/form.n:0.5,nat=natOf(T),reg=teamRegion(T);
  const fs=st.map(id=>({id,f:formStats(id,D,90)})),withF=fs.filter(x=>x.f&&x.f.maps>=12);
  const avgR=withF.length>=3?withF.reduce((a,x)=>a+x.f.rating,0)/withF.length:null;
  const avgSk=st.reduce((a,id)=>a+(+pl(id).bot.skill),0)/st.length;
  // ---- benching: a clearly struggling starter on a team that isn't winning, with a real replacement
  if(avgR!=null&&wr<0.6&&!(rk&&rk<=5)){
   const worst=withF.slice().sort((a,b)=>a.f.rating-b.f.rating)[0],wp=pl(worst.id),since=joinedOn(worst.id,T.id);
   if(worst.f.rating<=0.93&&worst.f.rating<=avgR-0.1&&(!since||now-dn(since)>=60)){
    const bench=T.roster.filter(id=>!st.includes(id)&&pl(id)&&!pl(id).retired).map(id=>({id,v:pValue(pl(id)),from:'bench'}));
    const fas=S.players.filter(p=>!p.retired&&(!p.teamId||!tm(p.teamId))&&p.id!==S.career.pid&&(pugRegion(p)===reg||lc(p.country)===nat)).map(p=>({id:p.id,v:pValue(p)+(lc(p.country)===nat?2:0),from:'fa'}));
    const need=+wp.bot.skill+3,cands=[...bench,...fas].filter(c=>c.v>=need&&c.v<=avgSk+12).sort((a,b)=>b.v-a.v);
    const c=cands[0];
    if(c){const cp=pl(c.id),reasons=[`${wp.nick}: ${f2(worst.f.rating)} rating over ${worst.f.maps} maps (team average ${f2(avgR)})`];
     if(form.n>=5)reasons.push(`Team is ${form.w}–${form.l} in its last ${form.n}`);
     reasons.push(c.from==='bench'?`${cp.nick} is already on the bench (skill ${Math.round(cp.bot.skill)})`:`${cp.nick} is a free agent (skill ${Math.round(cp.bot.skill)}${ageOf(cp)<22?', '+ageOf(cp)+' years old':''})`);
     if(nat&&lc(cp.country)===nat)reasons.push('Same nationality as the team ('+cName(nat)+')');
     const sc=Math.round((avgR-worst.f.rating)*100+(0.6-wr)*30+(c.v-need)*1.5);
     add({type:'bench',team:T.id,out:worst.id,pid:c.id,from:c.from,score:sc,reasons});}}}
  // ---- signing for an open spot: the free agent or prospect that wants this team most
  const act=T.roster.filter(id=>pl(id)&&!pl(id).retired).length;
  if(act<n){let best=null;
   for(const p of S.players){if(p.retired||(p.teamId&&tm(p.teamId))||p.id===S.career.pid)continue;const it=interestedTeams(p.id,12).find(x=>x.team===T.id);if(!it)continue;
    const sc=it.score+(nat&&lc(p.country)===nat?6:0);if(!best||sc>best.sc)best={p,it,sc};}
   if(best)add({type:'sign',team:T.id,pid:best.p.id,out:null,score:Math.round(best.sc*0.6+20),reasons:[`${n-act} open roster spot${n-act>1?'s':''}`,...best.it.reasons.filter(r=>!/open roster/i.test(r)).slice(0,3)]});}
 }
 // ---- transfers: a standout at a weaker club, wanted by a better team of the same region or nationality
 const rkAll=vrs(D),rOf=id=>{const r=rkAll.find(x=>x.id===id);return r&&r.ranked?r.rank:999;};
 for(const p of S.players){if(p.retired||!p.teamId||!tm(p.teamId)||p.id===S.career.pid)continue;const O=tm(p.teamId);if(rosterLocked(O.id))continue;
  const since=joinedOn(p.id,O.id);if(since&&now-dn(since)<180)continue;if(ageOf(p)<19)continue;
  const f=formStats(p.id,D,90);if(!f||f.maps<15||f.rating<1.08)continue;
  const ost=starters(O),oAvg=ost.reduce((a,id)=>a+(+pl(id).bot.skill),0)/Math.max(1,ost.length),stand=+p.bot.skill-oAvg;
  const oForm=teamForm(O.id),oStruggle=oForm.n>=5&&oForm.w/oForm.n<=0.45;
  if(stand<4&&!oStruggle)continue;
  let best=null;
  for(const T of S.teams){if(T.id===O.id||rosterLocked(T.id))continue;if(rOf(T.id)>=rOf(O.id)-4)continue;
   const tst=starters(T);if(tst.length<n)continue;const weakest=tst.slice().sort((a,b)=>pl(a).bot.skill-pl(b).bot.skill)[0],gap=pValue(p)-(+pl(weakest).bot.skill);if(gap<5)continue;
   const tAvg=tst.reduce((a,id)=>a+(+pl(id).bot.skill),0)/tst.length,fit=pValue(p)-tAvg;if(fit<-4||fit>10)continue;
   const tnat=natOf(T),same=tnat&&tnat===lc(p.country),sameReg=teamRegion(T)===pugRegion(p);if(!same&&!sameReg)continue;
   const joins=S.moves.filter(m=>m.team===T.id&&(m.type==='join'||m.type==='transfer')&&now-dn(m.date)<=90).length;if(joins>=2)continue;
   const tf=teamForm(T.id);let sc=gap*2+(same?14:0)+(sameReg?6:0)+(tf.n>=5&&tf.w/tf.n<0.5?6:0)+(oStruggle?6:0)+Math.round((f.rating-1)*40);
   const reasons=[`${f2(f.rating)} rating over ${f.maps} maps`,`Would replace ${pl(weakest).nick} (skill ${Math.round(pl(weakest).bot.skill)} vs ${Math.round(p.bot.skill)})`];
   if(same)reasons.push('Same nationality ('+cName(tnat)+')');else reasons.push('Same region');
   if(oStruggle)reasons.push(`${O.name} are ${oForm.w}–${oForm.l} in their last ${oForm.n}`);else if(stand>=4)reasons.push(`Stands out at ${O.name}`);
   reasons.push(`${T.name} ${rOf(T.id)<999?'#'+rOf(T.id):''} vs ${O.name} ${rOf(O.id)<999?'#'+rOf(O.id):'unranked'}`);
   if(!best||sc>best.sc)best={T,weakest,sc,reasons};}
  if(best&&best.sc>=24)add({type:'transfer',team:best.T.id,pid:p.id,from:O.id,out:best.weakest,score:best.sc,reasons:best.reasons});
 }
 // best first, one suggestion per team and per player, a handful at a time
 out.sort((a,b)=>b.score-a.score);const usedT=new Set(),usedP=new Set(),list=[];
 for(const o of out){const ps=[o.pid,o.out].filter(Boolean);if(usedT.has(o.team)||(o.from&&o.from!=='fa'&&o.from!=='bench'&&usedT.has(o.from))||ps.some(x=>usedP.has(x)))continue;
  usedT.add(o.team);if(o.from&&o.from!=='fa'&&o.from!=='bench')usedT.add(o.from);ps.forEach(x=>usedP.add(x));list.push(o);if(list.length>=12)break;}
 return list;}
function refreshSuggestions(){const dismissed=(S.sugg&&S.sugg.dismissed||[]).filter(x=>dn(today())-dn(x.date)<60);CACHE=new Map();S.sugg={date:today(),list:suggestMoves(),dismissed};}
function suggValid(o){const p=pl(o.pid),T=tm(o.team);if(!T)return false;if(rosterLocked(T.id))return'locked';
 if(o.type==='bench')return starters(T).includes(o.out)&&p&&!p.retired&&(o.from==='bench'?p.teamId===T.id:!p.teamId||!tm(p.teamId));
 if(o.type==='sign')return p&&!p.retired&&(!p.teamId||!tm(p.teamId));
 return p&&!p.retired&&p.teamId===o.from&&(!o.out||T.roster.includes(o.out));}
function suggText(o){const p=pl(o.pid),T=tm(o.team),out_=o.out&&pl(o.out);
 if(o.type==='bench')return`<b>${esc(T.name)}</b>: bench <b>${esc(out_?out_.nick:'?')}</b>, ${o.from==='bench'?'bring back':'sign'} <b>${esc(p?p.nick:'?')}</b>`;
 if(o.type==='sign')return`<b>${esc(T.name)}</b>: sign free agent <b>${esc(p?p.nick:'?')}</b>`;
 return`<b>${esc(T.name)}</b>: buy <b>${esc(p?p.nick:'?')}</b> from ${esc(tname(o.from))}${out_?`, bench <b>${esc(out_.nick)}</b>`:''}`;}
function applySuggestion(o){const T=tm(o.team);
 if(o.type==='bench'){setBench(T.id,o.out,true);if(o.from==='bench')setBench(T.id,o.pid,false);else setPlayerTeam(o.pid,T.id);}
 else{setPlayerTeam(o.pid,T.id);if(o.out&&T.roster.includes(o.out)&&activeCount(T)>(+S.settings.squadSize||5))setBench(T.id,o.out,true);
  // make sure the new player starts: move them ahead of any benched players
  T.roster=[...T.roster.filter(x=>x!==o.pid&&!benchOf(T).includes(x)),o.pid,...T.roster.filter(x=>benchOf(T).includes(x))];}}
function suggCard(list,{teamId=null,title='Suggested roster moves'}={}){
 const L=(list||[]).filter(o=>!teamId||o.team===teamId||o.from===teamId);
 const when=S.sugg?S.sugg.date:null;
 if(!L.length&&teamId)return'';
 return`<div class="card sugg"><div class="row"><h3 style="margin:0">${title}${L.length?` <span class="pill">${L.length}</span>`:''}</h3><span class="sp"></span>${teamId?'':`<span class="mut small">${when?'Updated '+esc(fmtD(when)):''}</span><button class="sm" data-a="suggRefresh">Refresh</button>`}</div>
 ${L.length?L.map(o=>{const v=suggValid(o);return`<div class="sg ${v?'':'dim'}"><div class="row"><span class="tag sgt ${o.type}">${o.type==='bench'?'Bench':o.type==='sign'?'Sign':'Transfer'}</span>${teamLogo(tm(o.team),24)}<span>${suggText(o)}</span><span class="sp"></span>
  ${v===true?`<button class="sm pri" data-a="suggOk" data-k="${esc(o.key)}">Approve</button>`:`<span class="mut small">${v==='locked'?'Wait until their event is over':'No longer possible'}</span>`}<button class="sm ghost" data-a="suggNo" data-k="${esc(o.key)}">Dismiss</button></div>
  <div class="chips" style="margin-top:6px">${o.reasons.map(r=>`<span class="chip">${esc(r)}</span>`).join('')}</div></div>`;}).join('')
  :'<p class="mut small">No moves worth making right now. Suggestions only appear for a clear reason: a starter in a real slump with a better option available, an open spot, or a standout at a weaker team wanted by a better one. They refresh every week.</p>'}
 ${teamId?'':'<p class="mut small" style="margin-bottom:0">Nothing happens until you approve it. Dismissed suggestions stay hidden for 60 days. Teams in the middle of an event are left alone.</p>'}</div>`;}
