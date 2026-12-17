const ECO_W={cs16:{p:{T:'Glock',CT:'USP'},dg:'Deagle',smg:{T:'MP5',CT:'MP5'},fr:{T:'Galil',CT:'FAMAS'},r:{T:'AK-47',CT:'M4A1'}},
 css:{p:{T:'Glock',CT:'USP'},dg:'Deagle',smg:{T:'MP5',CT:'MP5'},fr:{T:'Galil',CT:'FAMAS'},r:{T:'AK-47',CT:'M4A1'}},
 csgo:{p:{T:'Glock-18',CT:'USP-S'},dg:'Deagle',smg:{T:'MAC-10',CT:'MP9'},fr:{T:'Galil AR',CT:'FAMAS'},r:{T:'AK-47',CT:'M4A4'}},
 cs2:{p:{T:'Glock-18',CT:'USP-S'},dg:'Deagle',smg:{T:'MAC-10',CT:'MP9'},fr:{T:'Galil AR',CT:'FAMAS'},r:{T:'AK-47',CT:'M4A1-S'}}};
const EQV={p:0.3,dg:0.42,smg:0.58,fr:0.78,r:1,awp:1.08};
const wName=(era,w,side)=>w==='awp'?'AWP':w==='dg'?ECO_W[era].dg:(ECO_W[era][w]||ECO_W[era].p)[side];
/** Money rules of the era. CS:GO changed the loss bonus twice: from October 2018 each half starts on one loss ($1,900 after a lost
 pistol round), and from March 2019 a win takes one step off the loss counter instead of resetting it. CS2 kept both. */
function econRules(era,iso){const gold=era==='cs16'||era==='css',go18=era==='cs2'||(era==='csgo'&&iso>='2018-10-10'),go19=era==='cs2'||(era==='csgo'&&iso>='2019-03-13');
 return{max:16000,start:+RL().startMoney||800,ot:gold?16000:era==='csgo'?10000:12500,win:3250,obj:3500,plant:800,loss:[1400,1900,2400,2900,3400],halfLoss:go18?1:0,decr:go19,
  kill:{p:300,dg:300,smg:gold?300:600,fr:300,r:300,awp:gold?300:100},
  price:{dg:gold?650:700,smg:gold?1500:1150,fr:{T:gold?2000:1800,CT:gold?2250:2050},r:{T:gold?2500:2700,CT:era==='cs2'?2900:3100},awp:4750,armor:650,helmet:gold?350:350,kit:gold?200:400,util:gold?500:900}};}
const isAwper=id=>{const p=pl(id);return!!(p&&p.role==='AWPer');};

function simMap(la,lb,ctx){
 ctx=ctx||{};const mr=+RL().maxRounds||24,ot=RL().ot?(+RL().otRounds||6):0,half=mr/2,st={},str={},era=wEra(),E=econRules(era,ctx.iso||today()),P=E.price;
 [...la,...lb].forEach(id=>{st[id]={k:0,d:0,a:0,dmg:0,kast:0,hs:0,mk:0,fk:0,fd:0,sw:0,m:[0,0,0,0,0],cl:[0,0,0,0,0]};str[id]=strength(id)+(ctx.ta||ctx.tb?coachBoost(la.includes(id)?ctx.ta:ctx.tb)-commsHit(id,la.includes(id)?ctx.ta:ctx.tb):0);});
 const fa=rnd(-.06,.06)+(ctx.map?0.03*mapPref(ctx.ta,ctx.map):0),fb=rnd(-.06,.06)+(ctx.map?0.03*mapPref(ctx.tb,ctx.map):0);let A=0,B=0,need=mr/2+1,cap=mr,guard=0;
 const LOG=ctx.log?[]:null,aCT0=((ctx.mi||0)%2)===0,team={A:la,B:lb};
 const sideOf=(x,ri)=>{let ct;if(ri<mr)ct=(ri<half)===aCT0;else{const k=Math.floor((ri-mr)/Math.max(1,ot/2));ct=(k%2===0)===aCT0;}return(x==='A')===ct?'CT':'T';};
 const money={},gear={},lc={A:0,B:0};
 const reset=(m)=>{[...la,...lb].forEach(id=>{money[id]=m;gear[id]=null;});lc.A=lc.B=E.halfLoss;};
 const eqv=id=>{const g=gear[id];return g?EQV[g.w]+(g.armor?0.1:0):EQV.p;};
 const buyRound=(x,ri,first,score)=>{const ids=team[x],side=sideOf(x,ri),out={call:'eco'};
  const rifle=id=>isAwper(id)&&money[id]>=P.awp+P.armor+P.helmet+200?'awp':'r',cost=w=>w==='awp'?P.awp:w==='r'?P.r[side]:w==='fr'?P.fr[side]:w==='smg'?P.smg:w==='dg'?P.dg:0;
  const has=id=>gear[id]&&(gear[id].w==='r'||gear[id].w==='awp');
  const full=id=>(has(id)?0:cost(rifle(id)))+P.armor+P.helmet+P.util+(side==='CT'?P.kit:0)*0.5;
  if(first){out.call='pistol';ids.forEach(id=>{const g={w:'p',armor:false};if(money[id]>=P.armor&&Math.random()<0.55){g.armor=true;money[id]-=P.armor;}else if(money[id]>=P.dg&&Math.random()<0.18){g.w='dg';money[id]-=P.dg;}money[id]-=Math.min(money[id],Math.round(rnd(0,250)/50)*50);gear[id]=g;});return out;}
  const afford=ids.filter(id=>money[id]>=full(id)),poor=ids.filter(id=>money[id]<full(id));
  let spare=afford.reduce((s,id)=>s+Math.max(0,money[id]-full(id)-1000),0),drops=0;poor.forEach(id=>{if(spare>=P.r[side]&&money[id]>=P.armor){spare-=P.r[side];drops++;}});
  const avg=ids.reduce((s,id)=>s+money[id],0)/ids.length,avgNeed=ids.reduce((s,id)=>s+full(id),0)/ids.length,nextLoss=E.loss[Math.min(4,lc[x])];
  const crucial=score.me===need-1||score.op===need-1||ri===half-1||ri===cap-1,afterPistolWin=(ri===1||ri===half+1)&&score.wonPrev;
  if(afford.length+drops>=4)out.call='full';
  else if(afterPistolWin)out.call='bonus';
  else if(crucial&&avg>=1500)out.call='force';
  else if(avg+nextLoss<avgNeed&&avg>=2000&&lc[x]>=2)out.call='force';
  else if(avg>=2600&&Math.random()<0.12)out.call='force';
  // drops: the richest buy a second rifle for those short
  let donors=[...afford].sort((p,q)=>money[q]-money[p]);
  ids.forEach(id=>{const keep=gear[id]&&has(id)?gear[id]:null,g=keep?{...keep}:{w:'p',armor:false};
   if(out.call==='full'){if(!keep){const w=rifle(id);if(money[id]>=full(id)){g.w=w;money[id]-=cost(w);}else{const d=donors.find(dn=>money[dn]-full(dn)>=P.r[side]+1000);if(d&&out.call==='full'){g.w='r';money[d]-=P.r[side];}else if(money[id]>=P.fr[side]+P.armor){g.w='fr';money[id]-=P.fr[side];}else if(money[id]>=P.smg+P.armor){g.w='smg';money[id]-=P.smg;}}}
    if(money[id]>=P.armor+P.helmet){g.armor=true;money[id]-=P.armor+P.helmet;}else if(money[id]>=P.armor){g.armor=true;money[id]-=P.armor;}
    if(side==='CT'&&money[id]>=P.kit&&Math.random()<0.6)money[id]-=P.kit;money[id]-=Math.min(money[id],P.util);}
   else if(out.call==='force'||out.call==='bonus'){if(!keep){const opts=out.call==='bonus'?['smg','dg']:['fr','smg','dg'];for(const w of opts)if(money[id]>=cost(w)+P.armor){g.w=w;money[id]-=cost(w);break;}}
    if(money[id]>=P.armor){g.armor=true;money[id]-=P.armor;}money[id]-=Math.min(money[id],Math.round(P.util/2));}
   else{if(!keep&&money[id]>=3200&&Math.random()<0.3){g.w='dg';money[id]-=P.dg;}if(keep&&money[id]>=P.armor+500){g.armor=true;money[id]-=P.armor;}}
   gear[id]=g;});
  return out;};
 const round=(ri)=>{const al=[...la],bl=[...lb],K={},As={},D={},Tr={},RL_=LOG?[]:null,pk=[];let last=null,steps=0,clA=null,clB=null,saved=null;
  const first=ri===0||ri===half||(ri>=mr&&(ri-mr)%Math.max(1,ot/2)===0);
  if(ri===0)reset(E.start);else if(ri===half)reset(E.start);else if(ri>=mr&&(ri-mr)%Math.max(1,ot/2)===0)reset(E.ot);
  const prevW=LOG_W[ri-1],bA=buyRound('A',ri,first,{me:A,op:B,wonPrev:prevW==='A'}),bB=buyRound('B',ri,first,{me:B,op:A,wonPrev:prevW==='B'});
  const eco=LOG?{bA:bA.call==='bonus'?'force':bA.call,bB:bB.call==='bonus'?'force':bB.call,mo:{},g:{}}:null;
  if(eco)[...la,...lb].forEach(id=>{eco.mo[id]=money[id];eco.g[id]=wName(era,gear[id].w,sideOf(la.includes(id)?'A':'B',ri))+(gear[id].armor?'':'');});
  while(al.length&&bl.length){steps++;if(steps>3&&Math.random()<0.045)break;
   // a lone survivor with a good gun against three or more often saves it
   if(al.length===1&&bl.length>=3&&eqv(al[0])>=0.9&&Math.random()<0.18){saved=al[0];break;}if(bl.length===1&&al.length>=3&&eqv(bl[0])>=0.9&&Math.random()<0.18){saved=bl[0];break;}
   const p0=winP(al.length,bl.length),pa=pickAg(al),pb=pickAg(bl);
   const sk=clamp((str[pa]+fa-str[pb]-fb)*3.6,-0.85,0.85),d=sk+(al.length-bl.length)*0.2+2.1*(eqv(pa)-eqv(pb));
   const aw=Math.random()<1/(1+Math.exp(-d)),killer=aw?pa:pb,victim=aw?pb:pa,kt=aw?al:bl,vt=aw?bl:al;
   st[killer].k++;st[victim].d++;K[killer]=(K[killer]||0)+1;D[victim]=1;
   const kw=gear[killer].w;money[killer]+=E.kill[kw]||300;
   const skl=pl(killer)?+pl(killer).bot.skill:50,hs_=kw==='awp'?Math.random()<0.12:Math.random()<0.25+skl/100*0.35;if(hs_)st[killer].hs++;
   let kd=100;if(kt.length>1&&Math.random()<0.3){const as=pick(kt.filter(x=>x!==killer)),ad=Math.round(rnd(35,80));st[as].a++;st[as].dmg+=ad;As[as]=1;As._last=steps;As._who=as;kd=100-ad;}
   st[killer].dmg+=kd;if(Math.random()<.45)st[victim].dmg+=Math.round(rnd(8,45));
   if(last&&last.killer===victim)Tr[last.victim]=1;if(!last){st[killer].fk++;st[victim].fd++;}last={killer,victim};vt.splice(vt.indexOf(victim),1);
   if(RL_)RL_.push([killer,victim,As._last===steps?As._who:0,hs_?1:0,wName(era,kw,sideOf(la.includes(killer)?'A':'B',ri))]);
   // picking up the dead man's gun: not always possible in the middle of a fight, but it can turn an eco round
   if(EQV[gear[victim].w]>EQV[kw]&&Math.random()<0.55){gear[killer]={...gear[killer],w:gear[victim].w};pk.push([killer,victim,wName(era,gear[victim].w,sideOf(la.includes(victim)?'A':'B',ri))]);}
   gear[victim]=null;
   const p1=winP(al.length,bl.length),sw=Math.abs(p1-p0)*100;st[killer].sw+=As._last===steps?sw*0.75:sw;if(As._last===steps)st[As._who].sw+=sw*0.25;st[victim].sw-=sw;
   if(al.length===1&&!clA&&bl.length)clA={id:al[0],n:bl.length};if(bl.length===1&&!clB&&al.length)clB={id:bl[0],n:al.length};}
  const win=saved?(la.includes(saved)?'B':'A'):!bl.length?'A':!al.length?'B':al.length>bl.length?'A':bl.length>al.length?'B':(Math.random()<.5?'A':'B');
  if(al.length&&bl.length){const p=winP(al.length,bl.length),dA=((win==='A'?1:0)-p)*100;al.forEach(id=>st[id].sw+=dA/al.length);bl.forEach(id=>st[id].sw-=dA/bl.length);}
  [...la,...lb].forEach(id=>{if(K[id]||As[id]||!D[id]||Tr[id])st[id].kast++;if(K[id]>=2)st[id].mk++;if(K[id])st[id].m[Math.min(5,K[id])-1]++;});
  if(win==='A'&&clA)st[clA.id].cl[clA.n-1]++;if(win==='B'&&clB)st[clB.id].cl[clB.n-1]++;
  // round money: objective wins pay more, a T side that planted gets $800 even when it loses
  const lose=win==='A'?'B':'A',tX=sideOf('A',ri)==='T'?'A':'B',obj=al.length&&bl.length&&!saved,planted=obj&&(win===tX||Math.random()<0.55);
  team[win].forEach(id=>money[id]+=obj?E.obj:E.win);team[lose].forEach(id=>money[id]+=E.loss[Math.min(4,lc[lose])]+(lose===tX&&planted?E.plant:0));
  lc[lose]=Math.min(4,lc[lose]+1);lc[win]=E.decr?Math.max(0,lc[win]-1):0;
  [...la,...lb].forEach(id=>{money[id]=Math.min(E.max,money[id]);if(gear[id]&&gear[id].armor&&Math.random()<0.5)gear[id].armor=false;});
  LOG_W[ri]=win;
  if(LOG)LOG.push({w:win,b:al.length&&bl.length?1:0,k:RL_,eco,pk,sv:saved||undefined});
  return win;};
 const LOG_W=[];let ri=0;
 while(guard++<300){round(ri++)==='A'?A++:B++;if(A>=need||B>=need)break;if(A+B===cap){if(!ot)break;need=A+ot/2+1;cap=A+B+ot;}}
 const R=A+B,stats={};
 for(const id in st){const x=st[id];stats[id]={k:x.k,d:x.d,a:x.a,adr:+(x.dmg/R).toFixed(1),kast:Math.round(x.kast/R*100),hs:x.hs,mk:x.mk,fk:x.fk,fd:x.fd,sw:+x.sw.toFixed(1),m:x.m};if(x.cl.some(Boolean))stats[id].cl=x.cl;}
 const out={a:A,b:B,stats,src:'sim'};if(LOG)out.log=LOG;return out;
}
