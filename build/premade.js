/* ---------- premades: players who queue together for the day ---------- */
/** Today's AI premades, formed once per day: teammates first, then friends and countrymen, at a similar rating. A premade sticks together all day. */
function premades(){const D=today();if(S.premade&&S.premade.day===D)return S.premade;
 const P={day:D,groups:{},of:{}},busy=teamsPlaying(D),inMine=new Set(Object.entries(S.party||{}).flatMap(([k,v])=>[k,...v]));
 const want=S.players.filter(p=>!p.retired&&!isManual(p.id)&&!inMine.has(p.id)&&pugAvailable(p,busy)&&pugWant(p)>0&&!soloOnly(p));
 const byReg={};want.forEach(p=>(byReg[pugRegion(p)]=byReg[pugRegion(p)]||[]).push(p));
 const r=rng32(hashS('premade'+D));
 for(const reg in byReg){const L=byReg[reg].slice().sort(()=>r()-0.5);
  for(const p of L){if(P.of[p.id])continue;if(r()>0.28)continue;
   const roll=r(),size=roll<0.45?2:roll<0.7?3:roll<0.8?4:5,g=[p.id];
   while(g.length<size){const pool=L.filter(q=>!P.of[q.id]&&!g.includes(q.id));if(!pool.length)break;
    const ref=g.reduce((a,id)=>a+pugVal(pl(id)),0)/g.length;
    const w=pool.map(q=>{let v=Math.abs(pugVal(q)-ref)<=350?1:0.15;if(g.some(id=>pl(id).teamId&&pl(id).teamId===q.teamId))v*=10;if(g.some(id=>(pl(id).friends||[]).includes(q.id)))v*=5;if(g.some(id=>lc(pl(id).country)===lc(q.country)))v*=3;return v;});
    const tot=w.reduce((a,b)=>a+b,0);if(tot<0.6)break;let x=r()*tot,k=0;for(;k<w.length-1;k++){x-=w[k];if(x<=0)break;}g.push(pool[k].id);}
   if(g.length<2)continue;const gid='g'+p.id;P.groups[gid]=g;g.forEach(id=>P.of[id]=gid);}}
 S.premade=P;return P;}
const premadeOf=pid=>{const P=premades(),g=P.of[pid];return g?P.groups[g]:null;};
function leavePremade(ids){const P=premades();ids.forEach(id=>{const g=P.of[id];if(!g)return;P.groups[g]=P.groups[g].filter(x=>x!==id);delete P.of[id];if(P.groups[g].length<2){P.groups[g].forEach(x=>delete P.of[x]);delete P.groups[g];}});}
/** Splits queue units (premades and solos) into two teams of five, premades always on one side, balancing the average rating. Returns null if they don't fit. */
function splitUnits(units){const A=[],B=[],sum=L=>L.reduce((a,id)=>a+pugVal(pl(id)),0);
 for(const u of units.slice().sort((a,b)=>b.length-a.length||sum(b)/b.length-sum(a)/a.length)){
  const fa=A.length+u.length<=5,fb=B.length+u.length<=5;if(!fa&&!fb)return null;
  const toA=fa&&(!fb||A.length<B.length||(A.length===B.length&&sum(A)<=sum(B)));
  (toA?A:B).push(...u);}
 return A.length===5&&B.length===5?{A,B}:null;}
/** Builds lobbies of 10 from units of a region: a unit joins the lobby if it still fits on one side. */
function packLobbies(units){const out=[];let cur=null;const left=[];
 for(const u of units){if(!cur)cur={units:[],a:0,b:0};
  if(cur.a+u.length<=5)cur.a+=u.length;else if(cur.b+u.length<=5)cur.b+=u.length;else{left.push(u);continue;}
  cur.units.push(u);if(cur.a===5&&cur.b===5){out.push(cur.units);cur=null;}}
 return{lobbies:out,left:cur?[...left,...cur.units]:left};}
/** Players in the same premade (or your party) in a lobby, so the lobby can bracket them. */
function lobbyGroups(d){const out=[],seen=new Set();const mine=[d.me,...(d.party||[])].filter(id=>[...d.A,...d.B].includes(id));if(mine.length>1){out.push(mine);mine.forEach(x=>seen.add(x));}
 for(const g of d.groups||[]){const h=g.filter(id=>!seen.has(id));if(h.length>1){out.push(h);h.forEach(x=>seen.add(x));}}return out;}
/** FACEIT-style rank pill for players in their region's top 100 (or top 1000, from Settings). */
const rankPill=pid=>{const r=pugRanks()[pid];return r?`<span class="rkpill" title="#${r.rank} in ${esc(r.region)}">#${r.rank}</span>`:'';};
const pugTop=()=>+S.settings.pugRankTop||100;
/** One side of a lobby: the captain first, players who queued together kept next to each other under a bracket. */
function sideRows(d,side,row){const ids=side==='A'?d.A:d.B,cap=capOf(d,side),gs=lobbyGroups(d).map(g=>g.filter(id=>ids.includes(id))).filter(g=>g.length>1),blocks=[],used=new Set();
 const cg=gs.find(g=>g.includes(cap));blocks.push(cg?[cap,...cg.filter(x=>x!==cap)]:[cap]);(cg||[cap]).forEach(x=>used.add(x));
 gs.forEach(g=>{if(g.some(x=>used.has(x)))return;blocks.push(g);g.forEach(x=>used.add(x));});ids.forEach(id=>{if(!used.has(id)){blocks.push([id]);used.add(id);}});
 return blocks.map(b=>b.length>1?`<div class="pgrp" title="Queued together">${b.map(row).join('')}</div>`:row(b[0])).join('');}
