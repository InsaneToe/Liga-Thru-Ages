/* ---------- Broadcast talent: casters, analysts, interviewers, writers ----------
 The scene has its own people behind the microphone. Each has a personality (hype, analytical, storyteller, comedian,
 calm), catchphrases, a home country and a soft spot for teams from it. Retired players can join them (or coach, or walk
 away); how successful they were shapes the personality: champions become storytellers, stars lean analytical.
 The jobs follow the era: no analyst desks before 2013, no stage interviews before 2010, at most two casters before 2010.
 Every event has its talent (picked by the game, or by you), and each match gets a pair from the event's casters. */
const TAL_ROLES={caster:'Caster',analyst:'Analyst',interviewer:'Interviewer',writer:'Writer'};
const TAL_STYLE={hype:{l:'Hype machine',c:['OH MY GOODNESS!','WHAT A PLAY!','ABSOLUTE SCENES!','ARE YOU KIDDING ME?!','UNBELIEVABLE!']},
 analytical:{l:'Numbers first',c:['Textbook.','The numbers back it up.','That is good structure.','Exactly what the stats said would happen.']},
 storyteller:{l:'Old-school storyteller',c:['Reminds me of the old days.','I have seen that before, believe me.','Proper Counter-Strike.']},
 jokester:{l:'The comedian',c:['Somebody check that mouse.','That is going on the highlight reel. And the blooper reel.','Chat is going to love that.']},
 calm:{l:'Smooth and steady',c:['Lovely stuff.','Very tidy.','Clean.']}};
const TAL_JOKES=['My aim on this map is a lot like my cooking: confident, and wrong.','I tried that jump spot once. Took me forty minutes and a tutorial.','If I had a dollar for every eco round I lost, I could afford a full buy.','Somebody in chat says I have never hit a shot in my life. Fair.'];
const talAvail=(role,y)=>role==='analyst'?y>=2013:role==='interviewer'?y>=2010:true;
const talTarget=(role,y)=>({caster:y<2008?6:y<2013?10:y<2017?14:18,analyst:y<2013?0:y<2016?5:9,interviewer:y<2010?0:y<2015?3:5,writer:y<2009?5:8})[role]||0;
const TAL_CC=['gb','gb','us','us','au','ca','se','dk','de','pl','fr','br','fi','no','nl','ru','ua','nz','za','ie'];
const talName=t=>{const n=String(t.name||'').trim().split(/\s+/);return n.length>1?`${n[0]} "${t.nick}" ${n.slice(1).join(' ')}`:`"${t.nick}"`;};
const talById=id=>(S.talent||[]).find(t=>t.id===id)||null;
const talAge=t=>t.born?Math.floor((dn(today())-dn(t.born))/365.25):null;
function newTalent(o){const t={id:'tl'+uid(),roles:[],since:today(),skill:Math.round(rnd(35,85)),bias:+rnd(0.2,0.9).toFixed(2),...o};if(!t.style)t.style=pick(Object.keys(TAL_STYLE));
 const c=[...TAL_STYLE[t.style].c].sort(()=>Math.random()-0.5);t.catch=t.catch||c.slice(0,2);(S.talent||(S.talent=[])).push(t);return t;}
function genTalent(role){const c=pick(TAL_CC),rn=realName(c),age=rnd(23,44);return newTalent({nick:uniqueNick(c,rn),name:rn,country:c,born:fromDn(dn(today())-Math.round(age*365.25)),roles:[role]});}
/** Fills the pool for the era; new people appear as the scene grows, and some step away. */
function talentTick(){const y=yr(today());if(S.talentV!==1){S.talentV=1;S.talent=S.talent||[];}
 Object.keys(TAL_ROLES).forEach(role=>{const have=(S.talent||[]).filter(t=>!t.retired&&t.roles.includes(role)).length;for(let i=have;i<talTarget(role,y);i++)genTalent(role);});
 (S.talent||[]).forEach(t=>{const a=talAge(t);if(!t.retired&&a!=null&&a>=55&&Math.random()<0.04)t.retired=today();});}
/** A finished career, in numbers. */
function careerSuccess(p){const seg=careerSegments(p.id),titles=S.tournaments.filter(t=>t.status==='done'&&(()=>{const g=tourStandings(t)[0],e=tourSpan(t).end;return g&&g.from===1&&g.teams.some(id=>seg.some(s=>s.team===id&&s.from<=e&&(!s.to||s.to>=e)));})());
 const A=agg(()=>true)[p.id]||{};return{titles:titles.length,majors:titles.filter(t=>t.tier==='Major').length,maps:A.maps||0,rating:A.rating||0,best:titles.length?titles[titles.length-1].name:null,teams:[...new Set(seg.map(s=>s.team))]};}
function styleFromCareer(sc){if(sc.majors||sc.titles>=3)return pick(['storyteller','storyteller','hype','analytical']);if(sc.rating>=1.08)return pick(['analytical','analytical','hype','calm']);return pick(['jokester','calm','hype','analytical','jokester']);}
const AFTER_CAREER={auto:'Let them decide',coach:'Coach',caster:'Caster',analyst:'Analyst',interviewer:'Interviewer',writer:'Writer',none:'Walk away'};
/** What a retiring player does next: chosen by you, or by the player (IGLs lean to coaching and analysis, champions to the microphone). */
function afterCareer(p,teamId,choice){const y=yr(today()),sc=careerSuccess(p);let c=choice&&choice!=='auto'?choice:null;
 if(!c){const w={coach:0.16+(p.role==='IGL'?0.22:0),caster:0.1+(sc.titles?0.06:0)+(sc.majors?0.1:0),analyst:talAvail('analyst',y)?0.07+(p.role==='IGL'?0.1:0)+(sc.maps>300?0.06:0):0,interviewer:talAvail('interviewer',y)?0.04:0,writer:0.05,none:0.45};
  let x=Math.random()*Object.values(w).reduce((a,b)=>a+b,0);c='none';for(const[k,v]of Object.entries(w)){x-=v;if(x<=0){c=k;break;}}}
 if(c==='coach'){coachFromRetiree(p,teamId,true);p.after='coach';return c;}
 p.after=c;if(c==='none')return c;
 if(!talAvail(c,y))c='writer';p.after=c;
 newTalent({pid:p.id,nick:p.nick,name:p.name,country:p.country,born:p.born,gender:p.gender,roles:[c],style:styleFromCareer(sc),skill:Math.round(clamp(45+sc.titles*4+sc.maps/60,40,93)),ex:{titles:sc.titles,majors:sc.majors,maps:sc.maps,best:sc.best,teams:sc.teams}});
 addNews(`${p.nick} ${c==='caster'?'picks up the microphone as a caster':c==='analyst'?'joins the analyst desk':c==='interviewer'?'becomes a stage interviewer':'starts writing for '+artOutlet(today())}`,'retire',{pid:p.id});return c;}

/* ---- who works an event ---- */
function staffCaps(t){const y=yr(t.date),tier=t.tier;return{caster:Math.min(y<2010?2:y<2015?4:6,{Major:6,S:4,A:3,B:2,C:1}[tier]||1),analyst:talAvail('analyst',y)?({Major:3,S:2,A:1}[tier]||0):0,interviewer:talAvail('interviewer',y)&&['Major','S','A'].includes(tier)?1:0};}
const spanOf=t=>[dn(t.date),dn(tourSpan(t).end)];
function eventStaff(t){if(t.staff&&(t.staff.caster||[]).length)return{...t.staff,manual:true};if(t.staffAuto&&t.staffAuto.v===2)return t.staffAuto;
 talentTick();const r=srng(hashS(t.id+'staff')),reg=t.region&&t.region!=='Global'?t.region:null,cap=staffCaps(t),[a0,a1]=spanOf(t),busy=new Set();
 S.tournaments.forEach(o=>{if(o===t)return;const st=o.staffAuto||o.staff;if(!st)return;const[b0,b1]=spanOf(o);if(b0<=a1&&a0<=b1)[...(st.caster||[]),...(st.analyst||[]),...(st.interviewer||[])].forEach(id=>busy.add(id));});
 const take=(role,n)=>{const L=(S.talent||[]).filter(x=>!x.retired&&x.roles.includes(role)&&!busy.has(x.id)&&x.since<=t.date).map(x=>({x,s:x.skill*(t.tier==='Major'?1.4:1)+(reg&&cRegion(x.country)===reg?15:0)+r()*30})).sort((a,b)=>b.s-a.s).slice(0,n).map(o=>o.x.id);L.forEach(id=>busy.add(id));return L;};
 const o={v:2,caster:take('caster',cap.caster),analyst:take('analyst',cap.analyst),interviewer:take('interviewer',cap.interviewer)};
 if(t.status!=='upcoming'||dn(t.date)-dn(today())<=14)t.staffAuto=o;return o;}
/** The pair on the microphone for one match: two of the event's casters, different from match to match. */
function matchCasters(t,m){const L=eventStaff(t).caster.map(talById).filter(Boolean);if(!L.length)return null;const r=srng(hashS(m.id+'cast')),a=[...L].sort(()=>r()-0.5);return a.slice(0,Math.min(2,a.length));}
/** Which side a talent quietly wants to win: their own country first, then their region; an ex-player loves their old team. */
function talFavours(c,X){if(!c)return null;const score=(T,ids)=>{let s=0;if(c.ex&&c.ex.teams&&c.ex.teams.includes(T.id))s+=3;s+=ids.filter(id=>pl(id)&&lc(pl(id).country)===lc(c.country)).length*0.8;if(cRegion(c.country)===teamRegion(T))s+=0.3;return s;};
 const a=score(X.A,X.m.la||[]),b=score(X.B,X.m.lb||[]);return a>=1.5&&a>b?'A':b>=1.5&&b>a?'B':null;}
const ADJ={gb:'British',us:'American',au:'Australian',ca:'Canadian',se:'Swedish',dk:'Danish',de:'German',pl:'Polish',fr:'French',br:'Brazilian',fi:'Finnish',no:'Norwegian',nl:'Dutch',ru:'Russian',ua:'Ukrainian',nz:'Kiwi',za:'South African',ie:'Irish'};
/** Gives a line the caster's voice. */
function wVoice(l,e,X){const nm=Array.isArray(l.who)?l.who[0]:l.who,c=(X.cast||[]).find(x=>talName(x)===nm);if(!c)return l;const r=X.rng,big=/ACE|Four for|three|Triple|DOES IT|wins the 1v|ECO WIN|eco win/i.test(l.txt);let t=l.txt;
 if(c.style==='hype'){t=t.replace(/\.$/,'!');if(big&&r()<0.6)t+=' '+pick(c.catch);}
 else if(c.style==='calm'){t=t.replace(/!+/g,'.').replace(/\b([A-Z]{3,})\b/g,w=>w[0]+w.slice(1).toLowerCase());if(big&&r()<0.35)t+=' '+pick(c.catch);}
 else if(c.style==='jokester'){if(big&&r()<0.35)t+=' '+pick(c.catch);}
 else if(c.style==='analytical'){if(e.ty==='kill'&&big&&X.live[e.k]&&r()<0.5)t+=` That's ${X.live[e.k].k}–${X.live[e.k].d} on the map now.`;else if(big&&r()<0.25)t+=' '+pick(c.catch);}
 else if(c.style==='storyteller'){if(big&&r()<0.35)t+=c.ex&&c.ex.best&&r()<0.5?` Reminds me of ${c.ex.best}.`:' '+pick(c.catch);}
 return{...l,txt:t};}
/** Bias showing through at the end of a round. */
function wBias(e,X){const out=[];if(e.ty!=='end'||!X.cast)return out;X.cast.forEach(c=>{const f=talFavours(c,X);if(!f||X.rng()>c.bias*0.28)return;const T=f==='A'?X.A:X.B;
 out.push({who:talName(c),txt:e.w===f?pick([`Come on, ${T.name}!`,`Yes! That's the ${T.name} I know.`,`Get in there!`]):pick([`Ah, ${T.name}, come on...`,`That one hurts.`,`Not like this, ${T.name}.`]),talk:1});});return out;}
/** Personality talking points for the two on the microphone. */
function wPersonaTopics(X){const out=[],cs=X.cast||[];cs.forEach((c,i)=>{const o=1-i,other=cs[o]?o:i,f=talFavours(c,X),T=f&&(f==='A'?X.A:X.B);
 if(T)out.push([[i,c.ex&&c.ex.teams&&c.ex.teams.includes(T.id)?`I'll be honest, I played for ${T.name}. Part of me is still wearing that jersey today.`:`Full disclosure, I'm ${ADJ[lc(c.country)]||cName(c.country)}, so I'm hoping ${T.name} get it done.`],[other,pick(['We know. We all know.','Professional neutrality, everybody.','At least you said it out loud.'])]]);
 if(c.ex&&c.ex.titles)out.push([[i,`I won ${c.ex.titles} title${c.ex.titles>1?'s':''} in my day${c.ex.best?`, ${c.ex.best} the last of them`:''}. What I learned: the team that stays calm in the close rounds wins.`],[other,'Spoken like a champion.']]);
 else if(c.pid)out.push([[i,`When I was playing, I'd have killed for a crowd like this.`],[other,'And now you just get to talk about it.']]);
 if(c.style==='jokester')out.push([[i,pick(TAL_JOKES)],[other,pick(['Please never say that on air again.','I\'m not laughing. Okay, I am.','That\'s going in the clip compilation.'])]]);
 if(c.style==='hype')out.push([[i,`I have been looking forward to this one all week. ${X.A.name} against ${X.B.name}. Let's go!`]]);
 if(c.style==='analytical'){const L=[...(X.m.la||[]),...(X.m.lb||[])].map(id=>({id,f:formStats(id,today(),90)})).filter(x=>x.f&&x.f.maps>=5).sort((a,b)=>b.f.rating-a.f.rating);
  if(L[0])out.push([[i,`Stat of the day: ${pl(L[0].id).nick} has the best rating on this server over three months, ${f2(L[0].f.rating)}${L[1]?`, ahead of ${pl(L[1].id).nick} on ${f2(L[1].f.rating)}`:''}.`],[other,'You and your spreadsheets.']]);}
 if(c.style==='storyteller'&&c.ex&&c.ex.maps)out.push([[i,`I played ${c.ex.maps.toLocaleString('en-US')} official maps. You never forget the ones you lost.`]]);});
 return out;}

/* ---- after the match ---- */
function stageRecord(t,tid,m){let w=0,l=0;const st=(m&&t.stages.find(s=>s.matches.includes(m)))||t.stages.find(s=>s.status==='live')||t.stages[t.stages.length-1];(st.matches||[]).forEach(m=>{const x=winnerOf(m);if(!x||(m.ta!==tid&&m.tb!==tid))return;if(x===tid)w++;else l++;});return{w,l,st};}
function nextMatchFor(t,tid){for(const s of t.stages)for(const m of s.matches){if(!winnerOf(m)&&(m.ta===tid||m.tb===tid)&&m.ta&&m.tb)return m;}return null;}
function wWrap(X){const[a,b]=seriesScore(X.m),W=a>b?X.A:X.B,L=W===X.A?X.B:X.A,cs=wCasters(),best=bestIn(X.m,today()),st=stageRecord(X.t,W.id,X.m),sl=stageRecord(X.t,L.id,X.m),nx=nextMatchFor(X.t,W.id),D=eventStaff(X.t);
 const all={};(X.m.maps||[]).forEach(mp=>{const R=(+mp.a||0)+(+mp.b||0);for(const id in mp.stats||{}){const s=mp.stats[id];if(!s||blank(s.k))continue;const o=all[id]||(all[id]={k:0,d:0,dmg:0,R:0});o.k+=+s.k;o.d+=+s.d;o.dmg+=(+s.adr||0)*R;o.R+=R;}});
 const top=Object.entries(all).sort((x,y)=>y[1].k-x[1].k)[0],adr=Object.entries(all).sort((x,y)=>y[1].dmg/y[1].R-x[1].dmg/x[1].R)[0],nk=id=>pl(id)?pl(id).nick:'?';
 const L_=[[0,`${W.name} win it ${Math.max(a,b)}–${Math.min(a,b)}. ${X.m.bo>1&&Math.min(a,b)>0?'What a series that was.':'Convincing.'}`],
  best&&[1,`Player of the series for me: ${nk(best.pid)}, a ${f2(best.r)} rating, ${best.k}–${best.d}.`],
  top&&[0,`Most kills: ${nk(top[0])} with ${top[1].k}.${adr&&adr[0]!==top[0]?` Highest ADR: ${nk(adr[0])}, ${(adr[1].dmg/adr[1].R).toFixed(0)}.`:''}`],
  [1,`${W.name} ${st.st.type==='swiss'?`move to ${st.w}–${st.l}`:'go through'}${nx?`; next up, ${tname(nx.ta===W.id?nx.tb:nx.ta)}`:''}. ${L.name} ${st.st.type==='swiss'?`drop to ${sl.w}–${sl.l}`:st.st.type==='single'?'are out':'will have to do it the hard way'}.`]].filter(Boolean);
 (X.cast||[]).forEach((c,i)=>{const f=talFavours(c,X);if(f)L_.push([i,(f==='A'?X.A:X.B)===W?`I won't pretend I'm not happy about that one.`:`I'm gutted, honestly. They'll be back.`]);});
 L_.push([0,D.analyst.length?`That's it from us. Let's send it over to the desk: ${D.analyst.map(id=>talById(id)&&talById(id).nick).filter(Boolean).join(' and ')}.`:D.interviewer.length?`Stay with us: we'll hear from ${nk(best?best.pid:W.id)} in a moment.`:'That is all from us. Thanks for watching.']);
 return L_.map(([w,txt])=>({who:cs[Math.min(w,cs.length-1)][0],txt}));}
/** The analyst desk: the breakdown, the tournament picture, predictions and the post-match interview. */
function deskStats(m,mi,mp,t){const ev=wBuild(m,mi,mp,t),out={pist:{A:0,B:0},eco:{A:0,B:0},fk:{A:0,B:0},cl:{A:0,B:0},plants:0,half:{a:0,b:0},ace:[],big:null};const mr=+RL().maxRounds||24;let seen=new Set(),rk={},cur=null;
 ev.forEach(e=>{if(e.ty==='start'){cur=e;seen=new Set();rk={};}if(e.ty==='kill'){if(!seen.size){out.fk[(m.la||[]).includes(e.k)?'A':'B']++;}seen.add(e.k);rk[e.k]=(rk[e.k]||0)+1;if(rk[e.k]===5)out.ace.push(e.k);}
  if(e.ty==='plant')out.plants++;if(e.ty==='end'){if(e.ri===0||e.ri===mr/2)out.pist[e.w]++;const bw=e.w==='A'?e.bA:e.bB,bl=e.w==='A'?e.bB:e.bA;if(bw==='eco'&&bl==='full')out.eco[e.w]++;if(e.cl&&e.cl.won){out.cl[e.w]++;if(!out.big||e.cl.n>out.big.n)out.big={who:e.cl.who,n:e.cl.n};}if(e.ri===mr/2-1)out.half={a:e.sa,b:e.sb};}});return out;}
function deskView(key){const[tid,si,mid]=key.split('~'),X=findMatch(tid,si,mid);if(!X||!winnerOf(X.m))return`<section class="band"><div class="wrap card"><p>The desk opens after the match.</p></div></section>`;
 const t=X.t,m=X.m,A=tm(m.ta),B=tm(m.tb),D=eventStaff(t),an=D.analyst.map(talById).filter(Boolean),iv=D.interviewer.map(talById).filter(Boolean)[0],iso=today(),[sa,sb]=seriesScore(m),W=sa>sb?A:B,L=W===A?B:A,nk=id=>pl(id)?pl(id).nick:'?',best=bestIn(m,iso),r=srng(hashS(key+'desk'));
 const maps=(m.maps||[]).map((mp,i)=>{if(!mp.log)return null;const d=deskStats(m,i,mp,t),cl=ids=>ids.reduce((a,id)=>a+((mp.stats[id]&&Array.isArray(mp.stats[id].cl))?mp.stats[id].cl.reduce((x,y)=>x+y,0):0),0);d.cl={A:cl(m.la||[]),B:cl(m.lb||[])};return{mp,i,d};}).filter(Boolean);
 const voices=an.length?an:(matchCasters(t,m)||[]);
 const mapCard=({mp,i,d})=>`<div class="card"><h3 style="margin-top:0">${esc(mapLabel(mp.map))}: ${esc(A.name)} ${mp.a}–${mp.b} ${esc(B.name)}</h3><table class="atab"><tbody>
  <tr><td>First half</td><td class="n">${d.half.a}–${d.half.b}</td></tr><tr><td>Pistol rounds</td><td class="n">${d.pist.A}–${d.pist.B}</td></tr><tr><td>Opening duels</td><td class="n">${d.fk.A}–${d.fk.B}</td></tr><tr><td>Clutches won</td><td class="n">${d.cl.A}–${d.cl.B}</td></tr><tr><td>Eco wins</td><td class="n">${d.eco.A}–${d.eco.B}</td></tr><tr><td>Bomb plants</td><td class="n">${d.plants}</td></tr></tbody></table>
  ${d.big?`<p class="small">Biggest moment: ${esc(nk(d.big.who))}'s 1v${d.big.n}.</p>`:''}${d.ace.length?`<p class="small">Ace${d.ace.length>1?'s':''}: ${d.ace.map(id=>esc(nk(id))).join(', ')}.</p>`:''}</div>`;
 const used2=new Set();
 const take=(c,i)=>{const wS=W===A?'A':'B',lines=[],lm=(m.maps||[]).filter(x=>x.stats)[(m.maps||[]).filter(x=>x.stats).length-1],sum=(ids,k)=>ids.reduce((a,id)=>a+(lm&&lm.stats[id]&&lm.stats[id][k]!=null?+lm.stats[id][k]:0),0);
  const d=(maps[maps.length-1]&&maps[maps.length-1].d)||{fk:{A:sum(m.la||[],'fk'),B:sum(m.lb||[],'fk')},pist:{A:0,B:0},eco:{A:0,B:0}};
  const fkL=`Opening duels told the story: ${W.name} won ${d.fk[wS]} of ${d.fk.A+d.fk.B}${maps.length?' on the last map':''}. Win the first fight and the round follows.`;
  const ST={analytical:[fkL,`Look at the KAST and ADR numbers on that scoreboard. ${W.name} traded better all series.`,`On paper ${L.name} had the firepower. On the server, ${W.name} were more disciplined.`],
   storyteller:[`${c.ex&&c.ex.titles?`I've lifted ${c.ex.titles>1?'trophies':'a trophy'} myself, and `:''}series like this are won in the head. ${W.name} never looked rattled.`,`Back in my day we'd have called that a statement win. ${W.name} meant business.`,`You learn more from a loss like that than from ten wins. ${L.name} will be better for it.`],
   hype:[`${best?nk(best.pid):W.name} was unreal. ${best?`A ${f2(best.r)} rating in a series like this?`:''} That's a statement.`,`I'm still buzzing from that. ${W.name} came to play!`,`Give me more of this! ${W.name} are a problem for everyone now.`],
   calm:[`${L.name} weren't far off. A couple of rounds go the other way and we're having a different conversation.`,`Composure won it. ${W.name} didn't panic once.`,`A professional performance from ${W.name}. Nothing flashy, just right.`],
   jokester:[`${L.name}'s economy on that last map was like my bank account: lots of eco rounds and not much to show for them.`,`If ${L.name} want to borrow my lucky mousepad, it's available. It has never won anything either.`,`${W.name} made that look easy. It is not easy. I know. I've tried.`]};
  const opts_=ST[c.style]||ST.calm;lines.push(opts_[i%opts_.length]);
  const lb=(m.la||[]).concat(m.lb||[]).filter(id=>(W===A?(m.lb||[]):(m.la||[])).includes(id)).map(id=>({id,f:formStats(id,iso,7)})).filter(x=>x.f&&x.f.maps).sort((a,b)=>b.f.rating-a.f.rating)[0],vp=(m.veto||[]).find(v=>v.act==='pick'&&v.team===W.id),fm=teamForm(W.id);
  const second=[best&&`The difference was ${nk(best.pid)}: ${best.k}–${best.d} and a ${f2(best.r)} rating.`,c.style!=='analytical'&&fkL,vp&&`Picking ${mapLabel(vp.map)} paid off for ${W.name}.`,fm.n>=3&&`That's ${fm.w} wins from their last ${fm.n} series for ${W.name}.`,lb&&`Credit to ${nk(lb.id)} on ${L.name}: did what ${pl(lb.id)&&pl(lb.id).gender==='f'?'she':'he'} could.`,d.pist.A+d.pist.B?(d.pist[wS]===2?`Both pistols to ${W.name}. That's six or seven rounds of momentum.`:`The pistol rounds were split; the gun rounds decided it.`):null].filter(Boolean);
  const s2=second.find(x=>!used2.has(x))||second[i%Math.max(1,second.length)];if(s2){used2.add(s2);lines.push(s2);}
  const f=talFavours(c,{A,B,m});if(f)lines.push((f==='A'?A:B)===W?'And yes, I enjoyed watching it.':'Not the result I wanted, I won\'t lie.');
  return`<div class="dtake">${c.pid&&pl(c.pid)?photo(pl(c.pid),48):'<span class="dav">🎙</span>'}<div><b>${esc(talName(c))}</b> <span class="mut small">${esc(TAL_STYLE[c.style].l)}${c.pid?' · former player':''}</span>${lines.map(x=>`<p>${esc(x)}</p>`).join('')}</div></div>`;};
 const rem=[...new Set(t.stages.flatMap(s=>s.teams||[]))].filter(id=>{const nm=nextMatchFor(t,id);return nm||t.stages.some(s=>s.status==='pending'&&(s.teams||[]).includes(id));}),cand=(rem.length?rem:[W.id]).map(id=>({id,rk:rankAt(id,iso)||999})).sort((a,b)=>a.rk-b.rk);
 const pool_=[...new Set(t.stages.flatMap(s=>s.teams||[]).concat(t.entries.map(e=>e.teamId)))].filter(id=>tm(id)).map(id=>({id,rk:rankAt(id,iso)||999,f:teamForm(id)})).sort((a,b)=>a.rk-b.rk).slice(0,6);
 const pickFor=c=>{const fav=pool_.find(x=>{const T=tm(x.id);return talFavours(c,{A:T,B:T,m:{la:starters(T),lb:[]}})==='A';});if(fav&&r()<c.bias)return{id:fav.id,why:'heart over head'};if(c.style==='hype'&&pool_.length>3&&r()<0.5){const x=pool_[3+Math.floor(r()*(pool_.length-3))];return{id:x.id,why:'a dark horse pick'};}if(c.style==='analytical')return{id:pool_.slice().sort((a,b)=>(b.f.n?b.f.w/b.f.n:0)-(a.f.n?a.f.w/a.f.n:0))[0].id,why:'the numbers'};const x=pool_[Math.floor(r()*Math.min(3,pool_.length))]||pool_[0];return{id:x.id,why:'form and the ranking'};};
 const iq=iv&&best?(()=>{const p=pl(best.pid),sc=p?formStats(p.id,iso,90):null,nx=nextMatchFor(t,W.id),proud=p&&careerSuccess(p).titles>=2;
  const qa=[[`${p.nick}, ${f2(best.r)} rating, ${best.k} kills. How did that feel?`,proud?`Good. We expect this from ourselves. It's one series; the job isn't done.`:`Honestly, it felt amazing. I just tried to play my game and the shots went in.`],
   [`What was the key out there?`,`Our prep on ${mapLabel(m.maps[0].map)}. We knew what they like to do, and we stayed patient.`],
   [nx?`Next up is ${tname(nx.ta===W.id?nx.tb:nx.ta)}. Thoughts?`:`What does this result mean for you?`,nx?`They're a good team. We'll watch some demos, rest up, and go again.`:`It means a lot. We've been working hard and nobody really believed in us.`]];
  return`<div class="card"><h3 style="margin-top:0">Post-match interview</h3><p class="mut small">${esc(talName(iv))} with ${esc(p.nick)} (${esc(W===tm(p.teamId)?W.name:tname(p.teamId))})</p>${qa.map(([q,a])=>`<p><b>${esc(iv.nick)}:</b> ${esc(q)}</p><p><b>${esc(p.nick)}:</b> ${esc(a)}</p>`).join('')}</div>`;})():'';
 return`<section class="band"><div class="wrap"><div class="row"><h1>The desk: ${esc(A.name)} ${sa}–${sb} ${esc(B.name)}</h1><span class="sp"></span><a class="btn" href="#match-${esc(key)}">Match page</a></div>
 <p class="mut">${esc(t.name)}${an.length?' · with '+an.map(c=>esc(c.nick)).join(', '):''}</p>
 ${voices.length?`<div class="card"><h3 style="margin-top:0">${an.length?'The analysts':'The casters\' take'}</h3>${an.length?'':'<p class="mut small">No analyst desk at this event, so the casters stay on.</p>'}${voices.map(take).join('')}</div>`:''}
 ${iq}<div class="g2" style="align-items:start">${maps.map(mapCard).join('')}</div>
 ${hltvBoard(m,iso,A,B)}
 <div class="card"><h3 style="margin-top:0">The tournament picture</h3><p>${esc(W.name)} ${(()=>{const s=stageRecord(t,W.id,m);return s.st.type==='swiss'?`are ${s.w}–${s.l} in the ${esc(s.st.name.toLowerCase())}`:'go through'})()}; ${esc(L.name)} ${(()=>{const s=stageRecord(t,L.id,m);return s.st.type==='swiss'?`are ${s.w}–${s.l}`:s.st.type==='single'?'are out':'live to fight another day, the hard way'})()}.${(()=>{const nx=nextMatchFor(t,W.id);return nx?` Next for ${esc(W.name)}: ${esc(tname(nx.ta===W.id?nx.tb:nx.ta))}.`:'';})()}</p>
 ${voices.length?`<h3>Who wins ${esc(t.name)}?</h3>${voices.map(c=>{const p=pickFor(c);return`<p><b>${esc(c.nick)}:</b> ${esc(tname(p.id))} <span class="mut small">(${esc(p.why)})</span></p>`;}).join('')}`:''}</div></div></section>`;}

/* ---- pages ---- */
function talentView(){talentTick();const role=UI.talR||'caster',L=(S.talent||[]).filter(t=>!t.retired&&t.roles.includes(role)).sort((a,b)=>b.skill-a.skill),y=yr(today());
 return`<section class="band"><div class="wrap"><div class="row"><h1>Broadcast talent</h1><span class="sp"></span><a class="btn" href="#coaches">Coaches</a></div>
 <p class="mut" style="max-width:820px">The people behind the microphone. Each has a style and a soft spot for teams from home (or the team they used to play for). ${y<2013?'There are no analyst desks yet in this era':'Analyst desks are part of every big event'}${y<2010?', and no stage interviews.':'.'} Retiring players can join them.</p>
 <div class="tabs">${Object.entries(TAL_ROLES).map(([k,l])=>`<button class="${k===role?'on':''}" data-a="talR" data-k="${k}">${l}s <span class="mut small">${(S.talent||[]).filter(t=>!t.retired&&t.roles.includes(k)).length}</span></button>`).join('')}</div>
 <div class="card scroll"><table><thead><tr><th>Name</th><th>Style</th><th>Catchphrase</th><th class="n">Age</th><th class="n">Skill</th><th>Background</th></tr></thead><tbody>
 ${L.map(t=>`<tr class="click" data-a="go" data-v="tal-${esc(t.id)}"><td>${flag(t.country)}<b>${esc(t.nick)}</b> <span class="mut small">${esc(t.name||'')}</span></td><td>${esc(TAL_STYLE[t.style].l)}</td><td class="small mut">"${esc(t.catch[0])}"</td><td class="n">${talAge(t)??'–'}</td><td class="n">${t.skill}</td><td class="small">${t.pid?`Former player${t.ex&&t.ex.titles?`, ${t.ex.titles} title${t.ex.titles>1?'s':''}`:''}`:'<span class="mut">Never played</span>'}</td></tr>`).join('')||'<tr><td colspan="6" class="mut">Nobody in this role yet.</td></tr>'}</tbody></table></div></div></section>`;}
function talPage(id){const t=talById(id);if(!t)return`<section class="band"><div class="wrap card"><p>Not found.</p></div></section>`;const p=t.pid&&pl(t.pid);
 const evs=S.tournaments.filter(x=>{const st=x.staff||x.staffAuto;return st&&[...(st.caster||[]),...(st.analyst||[]),...(st.interviewer||[])].includes(t.id);}).sort((a,b)=>a.date<b.date?1:-1);
 return`<section class="band"><div class="wrap"><div class="row"><h1>${flag(t.country)}${esc(talName(t))}</h1><span class="sp"></span><a class="btn" href="#talent">All talent</a></div>
 <div class="g2"><div class="card"><h3 style="margin-top:0">${t.roles.map(r=>TAL_ROLES[r]).join(', ')}${t.retired?' (retired)':''}</h3><p><b>${esc(TAL_STYLE[t.style].l)}</b>. Catchphrases: ${t.catch.map(c=>`"${esc(c)}"`).join(', ')}.</p>
 <p class="small">${talAge(t)!=null?talAge(t)+' years old · ':''}${esc(cName(t.country))} · skill ${t.skill} · roots for ${esc(ADJ[lc(t.country)]||cName(t.country))} teams${t.bias>0.6?' (and doesn\'t hide it)':''}</p>
 ${p?`<p>Played as <a href="#player-${esc(p.id)}">${esc(p.nick)}</a>${t.ex?`: ${t.ex.maps.toLocaleString('en-US')} maps, ${t.ex.titles} title${t.ex.titles===1?'':'s'}${t.ex.majors?`, ${t.ex.majors} Major${t.ex.majors>1?'s':''}`:''}`:''}.</p>`:'<p class="mut small">Never played at a high level.</p>'}</div>
 <div class="card"><h3 style="margin-top:0">Events worked</h3>${evs.length?evs.slice(0,30).map(x=>`<div><a href="#ev-${esc(x.id)}">${esc(x.name)}</a> <span class="mut small">${esc(fmtD(x.date))}</span></div>`).join(''):'<p class="mut">None yet.</p>'}</div></div></div></section>`;}
function staffCard(t){if(t.women===undefined&&!t.stages)return'';const D=eventStaff(t),cap=staffCaps(t),ed=UI.staffEd===t.id;
 const chip=id=>{const x=talById(id);return x?`<a class="pill" href="#tal-${esc(id)}">${flag(x.country)}${esc(x.nick)}</a>`:'';};
 const row=(role,label)=>cap[role]?`<div class="row" style="gap:6px;margin:4px 0"><b style="min-width:110px">${label}</b>${(D[role]||[]).map(chip).join('')||'<span class="mut small">None</span>'}</div>`:'';
 const editor=ed?Object.keys(cap).filter(r=>cap[r]).map(role=>{const sel=new Set((t.staff&&t.staff[role])||D[role]||[]);return`<h3>${TAL_ROLES[role]}s <span class="mut small">up to ${cap[role]}</span></h3><div class="row" style="flex-wrap:wrap;gap:6px">${(S.talent||[]).filter(x=>!x.retired&&x.roles.includes(role)).sort((a,b)=>b.skill-a.skill).map(x=>`<button class="sm ${sel.has(x.id)?'pri':''}" data-a="staffTog" data-t="${esc(t.id)}" data-r="${role}" data-k="${esc(x.id)}">${flag(x.country)}${esc(x.nick)} <span class="mut small">${esc(TAL_STYLE[x.style].l)}</span></button>`).join('')}</div>`;}).join(''):'';
 return`<div class="card"><div class="row"><h3 style="margin:0">Broadcast talent</h3><span class="sp"></span><span class="mut small">${D.manual?'Chosen by you':'Picked automatically'}</span>${D.manual?`<button class="sm" data-a="staffAuto" data-t="${esc(t.id)}">Back to automatic</button>`:''}<button class="sm" data-a="staffEd" data-t="${esc(t.id)}">${ed?'Done':'Choose'}</button></div>
 ${row('caster','Casters')}${row('analyst','Analysts')}${row('interviewer','Interviewer')}${cap.analyst?'':`<p class="mut small" style="margin:4px 0 0">${talAvail('analyst',yr(t.date))?'No analyst desk at a '+esc(t.tier)+'-tier event.':'No analyst desks in this era.'}${cap.interviewer||!talAvail('interviewer',yr(t.date))?'':' No stage interviews either.'}</p>`}${ed?`<div class="edbox">${editor}</div>`:''}</div>`;}
