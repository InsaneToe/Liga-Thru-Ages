/* ---------- tournament stat leaders ----------
 Built from every map of the event: simulated maps keep their round-by-round winners and buys, maps played in the game keep
 their round winners and what could be read from the log. */
function eventStats(t){const key='es'+t.id;if(CACHE.has(key))return CACHE.get(key);
 const T={},P={},tt=id=>T[id]||(T[id]={id,rw:0,rl:0,mw:0,ml:0,ecoW:0,forceW:0,pistW:0,pistN:0,leadLost:0,leadLostAt:null,lossRun:0,winRun:0,mapRun:0,curMap:0,perfect:0,ot:0}),
  pp=(id,tid)=>P[id]||(P[id]={id,team:tid,k:0,d:0,hs:0,ace:0,k4:0,k3:0,cl:0,clBig:0,fk:0,fd:0,maps:0});
 const ms=[];t.stages.forEach((s,si)=>s.matches.forEach(m=>{if(playable(m)&&(m.maps||[]).length)ms.push({m,d:matchDay(t,si,m),si});}));ms.sort((a,b)=>a.d-b.d||a.si-b.si);
 const mr=+RL().maxRounds||24,half=mr/2;
 for(const{m}of ms)(m.maps||[]).forEach(mp=>{if(mp.src==='forfeit'||blank(mp.a)||blank(mp.b))return;const a=+mp.a,b=+mp.b,A=tt(m.ta),B=tt(m.tb);
  A.rw+=a;A.rl+=b;B.rw+=b;B.rl+=a;if(a>b){A.mw++;B.ml++;A.curMap++;B.curMap=0;}else if(b>a){B.mw++;A.ml++;B.curMap++;A.curMap=0;}
  A.mapRun=Math.max(A.mapRun,A.curMap);B.mapRun=Math.max(B.mapRun,B.curMap);if(a>mr/2&&!b)A.perfect++;if(b>mr/2&&!a)B.perfect++;if(a+b>mr)A.ot++,B.ot++;
  const rs=mp.rs||(mp.log?mp.log.map(x=>x.w).join(''):'');
  if(rs){let sa=0,sb=0,runA=0,runB=0,maxLeadA=0,maxLeadB=0;const[ea,eb]=(mp.eb||'').split('|');
   [...rs].forEach((w,i)=>{if(w==='A'){sa++;runA++;runB=0;}else{sb++;runB++;runA=0;}A.winRun=Math.max(A.winRun,runA);B.winRun=Math.max(B.winRun,runB);A.lossRun=Math.max(A.lossRun,runB);B.lossRun=Math.max(B.lossRun,runA);
    maxLeadA=Math.max(maxLeadA,sa-sb);maxLeadB=Math.max(maxLeadB,sb-sa);
    if(i===0||i===half){A.pistN++;B.pistN++;if(w==='A')A.pistW++;else B.pistW++;}
    if(ea&&eb){const ba=ea[i],bb=eb[i];if(w==='A'&&ba==='e'&&bb==='F')A.ecoW++;if(w==='B'&&bb==='e'&&ba==='F')B.ecoW++;if(w==='A'&&ba==='f'&&bb==='F')A.forceW++;if(w==='B'&&bb==='f'&&ba==='F')B.forceW++;}
    else if(mp.log&&mp.log[i]&&mp.log[i].eco){const e=mp.log[i].eco;if(w==='A'&&e.bA==='eco'&&e.bB==='full')A.ecoW++;if(w==='B'&&e.bB==='eco'&&e.bA==='full')B.ecoW++;}});
   if(b>a&&maxLeadA>A.leadLost){A.leadLost=maxLeadA;A.leadLostAt={m,mp};}if(a>b&&maxLeadB>B.leadLost){B.leadLost=maxLeadB;B.leadLostAt={m,mp};}}
  for(const id in mp.stats||{}){const x=mp.stats[id];if(!x||blank(x.k))continue;const tid=(m.la||[]).includes(id)?m.ta:(m.lb||[]).includes(id)?m.tb:null,o=pp(id,tid);
   o.maps++;o.k+=+x.k;o.d+=+x.d||0;o.hs+=+x.hs||0;o.fk+=+x.fk||0;o.fd+=+x.fd||0;if(Array.isArray(x.m)){o.k3+=x.m[2]||0;o.k4+=x.m[3]||0;o.ace+=x.m[4]||0;}
   if(Array.isArray(x.cl)){o.cl+=x.cl.reduce((s,v)=>s+v,0);o.clBig+=x.cl.slice(2).reduce((s,v)=>s+v,0);}}});
 const out={teams:Object.values(T).filter(x=>tm(x.id)),players:Object.values(P)};CACHE.set(key,out);return out;}
/** The leader boards shown on the event's Stats tab and used by the desk. */
function eventLeaders(t){const E=eventStats(t),T=E.teams,P=E.players,top=(arr,f,min)=>arr.filter(x=>f(x)>=(min||1)).sort((a,b)=>f(b)-f(a))[0]||null;
 const L=[];const add=(label,x,v,who,note)=>{if(x)L.push({label,x,v,who,note});};
 const pT=top(P,x=>x.k);add('Most kills',pT,pT&&pT.k,'p');
 const pA=top(P,x=>x.ace);add('Aces',pA,pA&&pA.ace,'p');const p4=top(P,x=>x.k4);add('4-kill rounds',p4,p4&&p4.k4,'p');const p3=top(P,x=>x.k3);add('3-kill rounds',p3,p3&&p3.k3,'p');
 const pC=top(P,x=>x.cl);add('Clutches won',pC,pC&&pC.cl,'p');const pF=top(P,x=>x.fk);add('Opening kills',pF,pF&&pF.fk,'p');
 const pH=top(P.filter(x=>x.k>=20),x=>x.hs/x.k,0.01);add('Headshot %',pH,pH&&Math.round(pH.hs/pH.k*100)+'%','p');
 const tR=top(T,x=>x.rw);add('Rounds won',tR,tR&&tR.rw,'t');const tE=top(T,x=>x.ecoW);add('Eco rounds won',tE,tE&&tE.ecoW,'t','Saving team beat a full buy');
 const tF=top(T,x=>x.forceW);add('Force buys won',tF,tF&&tF.forceW,'t');const tP=top(T,x=>x.pistW);add('Pistol rounds won',tP,tP&&`${tP.pistW}/${tP.pistN}`,'t');
 const tM=top(T,x=>x.mapRun);add('Most maps won in a row',tM,tM&&tM.mapRun,'t');const tW=top(T,x=>x.winRun,3);add('Longest round streak',tW,tW&&tW.winRun,'t');
 const tL=top(T,x=>x.lossRun,3);add('Most rounds lost in a row',tL,tL&&tL.lossRun,'t');const tB=top(T,x=>x.leadLost,3);add('Biggest lead lost',tB,tB&&`${tB.leadLost} rounds`,'t',tB&&tB.leadLostAt?`on ${mapLabel(tB.leadLostAt.mp.map)}`:'');
 const tPf=top(T,x=>x.perfect);add('Perfect maps',tPf,tPf&&tPf.perfect,'t','Won without dropping a round');
 return L;}
function evLeaders(t){const L=eventLeaders(t);if(!L.length)return'';
 return`<div class="card"><h3>Event leaders</h3><div class="ldg">${L.map(l=>{const nm=l.who==='p'?(pl(l.x.id)?`${flag(pl(l.x.id).country)}<a href="#player-${esc(l.x.id)}">${esc(pl(l.x.id).nick)}</a>`:'?'):`${teamFlag(tm(l.x.id))}<a href="#team-${esc(l.x.id)}">${esc(tname(l.x.id))}</a>`;
  return`<div class="ldc"><span class="mut small">${esc(l.label)}</span><b class="ldv">${esc(String(l.v))}</b><span class="small ldn">${nm}${l.who==='p'&&l.x.team?` <span class="mut">· ${esc(tname(l.x.team)||'')}</span>`:''}${l.note?`<span class="mut"> · ${esc(l.note)}</span>`:''}</span></div>`;}).join('')}</div>
 <p class="mut small" style="margin:8px 0 0">Round streaks, eco and pistol rounds come from maps with a round-by-round record (every simulated map, and maps played in the game).</p></div>`;}
