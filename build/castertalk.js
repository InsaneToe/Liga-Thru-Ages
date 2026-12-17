/* ---------- Caster talk between the action ----------
 At the start of a broadcast the casters build a pile of talking points from the world: the event and what is at stake,
 results elsewhere in the event, head-to-head history, each team's form and map record, who is on fire, who is in a slump,
 players drawing interest from other teams, new signings, coaches, rankings, milestones and records, league news, the odd
 pug note, and their predictions. They use them in freeze time, quiet stretches of a round and map breaks, two voices
 bouncing off each other, without repeating themselves. */
function wTopics(X){const out=[],iso=today(),A=X.A,B=X.B,t=X.t,r=X.rng,nk=id=>pl(id)?pl(id).nick:'?',add=(...lines)=>out.push(lines),P=x=>pick_(r,x);
 const safe=f=>{try{f();}catch(e){console.warn('caster',e);}};const la=X.m.la||[],lb=X.m.lb||[],ids=[...la,...lb],teamOf=id=>la.includes(id)?A:B;
 const F={};ids.forEach(id=>{F[id]=formStats(id,iso,90);F[id+'30']=formStats(id,iso,30);});
 // the event and the stakes
 safe(()=>{const st=t.stages.find(s=>s.matches.includes(X.m))||t.stages[0],T=t.stages.length;
  add([0,`${t.name}${+t.prize?`, ${money(+t.prize)} on the line`:''}${t.lan?', and what an atmosphere here on LAN':', played online'}.`],[1,`${st.type==='swiss'?`It's the ${st.name.toLowerCase().replace(/ stage$/,'')} stage, Swiss, so every series counts toward that record.`:`We're in the ${st.name.toLowerCase()}.`} ${t.stages.indexOf(st)===T-1?'This is the business end of it.':'Playoff spots are what everyone is thinking about.'}`]);
  if(X.m.bo>1)add([1,`Best of ${X.m.bo}. You can lose a map here and still be fine, but nobody wants to go down 0–1.`]);});
 // results elsewhere in the event
 safe(()=>{const done=[];t.stages.forEach((s,si)=>s.matches.forEach(m=>{if(m!==X.m&&playable(m)&&winnerOf(m))done.push({m,d:matchDay(t,si,m)});}));done.sort((a,b)=>b.d-a.d);
  done.slice(0,3).forEach(({m})=>{const w=winnerOf(m),l=w===m.ta?m.tb:m.ta,sc=seriesScore(m);add([0,`Elsewhere in the event, ${tname(w)} beat ${tname(l)} ${Math.max(...sc)}–${Math.min(...sc)}.`],[1,P([`${tname(l)} will be disappointed with that.`,`Big result for ${tname(w)}.`,`That one went the way most people expected.`,`Didn't see that coming, honestly.`])]);});
  const rows=eventMvpRows(t).filter(o=>o.maps>=2).slice(0,1);if(rows[0])add([1,`Best player at the event so far: ${nk(rows[0].pid)}, a ${f2(rows[0].rating)} rating over ${rows[0].maps} maps.`]);});
 // head to head
 safe(()=>{const h=teamMatches(A.id).filter(x=>x.m!==X.m&&(x.m.ta===B.id||x.m.tb===B.id));if(!h.length){add([0,`As far as I can tell these two have never met in an official match.`],[1,`First meetings are always a bit of a feel-out. Nobody has anti-stratted anybody.`]);return;}
  const aw=h.filter(x=>winnerOf(x.m)===A.id).length,last=h[0],sc=seriesScore(last.m);add([0,`Head to head: ${A.name} ${aw}, ${B.name} ${h.length-aw}.`],[1,`Last time out, ${tname(winnerOf(last.m))} won it ${Math.max(...sc)}–${Math.min(...sc)} at ${last.t.name}.`]);});
 // form and map records
 safe(()=>{[A,B].forEach(T=>{const f=teamForm(T.id),R=mapRecord(T.id,iso).maps[X.map];
  if(f.n)add([0,`${T.name} come in ${f.w}–${f.l} over their last ${f.n} series.`],[1,f.w/f.n>=0.7?'That is a team in form. Confidence is everything.':f.w/f.n<=0.35?`They need something to turn it around, and this would do it.`:'Up and down, but dangerous on their day.']);
  if(R&&R.n>=2)add([1,`On ${mapLabel(X.map)}: ${T.name} are ${R.w}–${R.n-R.w} in the last three months.${R.pick?` They've picked it ${R.pick} time${R.pick>1?'s':''}.`:''}`]);});});
 // on fire, in a slump, drawing interest
 safe(()=>{const L=ids.filter(id=>F[id+'30']&&F[id+'30'].maps>=4).map(id=>({id,f:F[id+'30'],g:F[id]}));
  const hot=L.slice().sort((a,b)=>b.f.rating-a.f.rating)[0];if(hot&&hot.f.rating>=1.12)add([0,`Who's on fire? ${nk(hot.id)}. A ${f2(hot.f.rating)} rating over the last month.`],[1,P([`Every duel seems to go ${pl(hot.id)&&pl(hot.id).gender==='f'?'her':'his'} way right now.`,`${teamOf(hot.id).name} need ${nk(hot.id)} to keep it going today.`,`When you're in that kind of form you take the fights other people don't.`])]);
  const cold=L.filter(x=>x.g&&x.g.maps>=10).sort((a,b)=>(a.f.rating-a.g.rating)-(b.f.rating-b.g.rating))[0];if(cold&&cold.f.rating<0.95&&cold.g.rating-cold.f.rating>0.06)add([0,`${nk(cold.id)} has been quiet: ${f2(cold.f.rating)} this month against ${f2(cold.g.rating)} over three.`],[1,P(['Everyone goes through it. One good map turns it around.','You can see the confidence isn\'t quite there.','Slumps happen. The good ones come out of them.'])]);
  const want=ids.map(id=>({id,it:interestedTeams(id,3)})).filter(x=>x.it.length&&F[x.id]&&F[x.id].maps>=6&&F[x.id].rating>=1.05).sort((a,b)=>F[b.id].rating-F[a.id].rating)[0];
  if(want)add([1,`I'm hearing ${nk(want.id)} is drawing interest. ${want.it.slice(0,2).map(x=>tname(x.id||x.team||x)).filter(Boolean).join(' and ')} have been asking about ${pl(want.id)&&pl(want.id).gender==='f'?'her':'him'}.`],[0,`Play like that and the phone rings. ${teamOf(want.id).name} will want to keep hold.`]);});
 // star and youngsters
 safe(()=>{[A,B].forEach(T=>{const L=(T===A?la:lb).filter(id=>F[id]&&F[id].maps>=5).sort((a,b)=>F[b].rating-F[a].rating);if(L[0])add([0,`The player to watch for ${T.name}: ${nk(L[0])}, ${f2(F[L[0]].rating)} over three months${pl(L[0])&&pl(L[0]).role?', the '+String(pl(L[0]).role).toLowerCase():''}.`]);});
  const kid=ids.map(pl).filter(Boolean).sort((a,b)=>ageOf(a)-ageOf(b))[0];if(kid&&ageOf(kid)<=19)add([1,`${kid.nick} is only ${ageOf(kid)}.`],[0,P(['Scary to think how good that player can get.','Nerves of steel for that age.','Remember that name.'])]);
  const vet=ids.map(pl).filter(Boolean).sort((a,b)=>ageOf(b)-ageOf(a))[0];if(vet&&ageOf(vet)>=28)add([1,`And at the other end, ${vet.nick} at ${ageOf(vet)}. Still going.`]);});
 // signings, coaches, language
 safe(()=>{const since=fromDn(Math.max(dn(iso)-90,dn(S.worldStart||'1900-01-01')+1));ids.forEach(id=>{const mv=S.moves.find(m=>m.pid===id&&(m.type==='join'||m.type==='transfer')&&m.date>=since);if(mv)add([0,`${nk(id)} only joined ${tname(mv.team)} on ${fmtD(mv.date)}${mv.from?`, from ${tname(mv.from)}`:''}.`],[1,P(['Still settling in, but the early signs are good.','It takes time to learn how a team plays.','That signing raised a few eyebrows.'])]);});
  [A,B].forEach(T=>{const c=coachOf(T.id);if(c)add([1,`${T.name} have ${c.nick} in the coach's chair${c.pid?', a former player':''}. ${c.tac>=70?'Prep is a real strength there.':c.mot>=70?'Keeps the mood right.':'Still building something.'}`]);});
  [A,B].forEach(T=>{const L=teamLang(T),miss=(T===A?la:lb).filter(id=>pl(id)&&fluency(pl(id),L)<60);if(miss.length)add([0,`Comms are in ${langName(L)} for ${T.name}, and ${miss.map(nk).join(' and ')} ${miss.length>1?'are':'is'} still learning it.`],[1,'Mid-round calls get lost when you\'re translating in your head.']);});});
 // ranking
 safe(()=>{const ra=rankAt(A.id,iso),rb=rankAt(B.id,iso),L=rankLabel(iso);if(ra||rb)add([0,`In the ${L}: ${A.name} ${ra?'#'+ra:'unranked'}, ${B.name} ${rb?'#'+rb:'unranked'}.`],[1,ra&&rb&&Math.abs(ra-rb)>8?`On paper that's a mismatch. On the server, we'll see.`:`Close enough that either can win this.`]);});
 // milestones and records
 safe(()=>{const C=agg(()=>true);ids.forEach(id=>{const k=(C[id]||{}).k||0,next=Math.ceil((k+1)/1000)*1000;if(k>=900&&next-k<=60)add([1,`Milestone watch: ${nk(id)} is ${next-k} kills short of ${next.toLocaleString('en-US')} career kills.`]);});
  if(REC){const held=REC.list.filter(rc=>rc.cur&&rc.who==='p'&&ids.includes(rc.cur.who)&&rc.kind!=='list').slice(0,2);held.forEach(rc=>add([0,`Did you know ${nk(rc.cur.who)} holds the record for ${rc.label.charAt(0).toLowerCase()+rc.label.slice(1)}? ${recFmt(rc,rc.cur.v)}.`]));}});
 // around the league
 safe(()=>{const since=fromDn(dn(iso)-10);(S.news||[]).filter(n=>n.date>=since&&['transfer','retire','record','result'].includes(n.kind)&&!/^New record/.test(n.text)).slice(0,4).forEach(n=>add([0,`Around the scene: ${n.text.replace(/\.$/,'')}.`],[1,P(['Interesting times.','We\'ll see how that one works out.','Plenty to talk about this week.','That\'s the talk of the scene right now.'])]));
  const art=(S.arts||[]).find(a=>dn(iso)-dn(a.date)<=7&&artRender(a));if(art)add([1,`If you missed it, ${artOutlet(iso)} has a piece out: "${artRender(art).head}".`]);});
 // the odd pug note
 safe(()=>{const F2=ERA()==='faceit',L=ids.map(pl).filter(p=>p&&p.pug).map(p=>({p,v:pugVal(p)})).sort((a,b)=>b.v-a.v)[0];if(L&&L.v>0)add([1,`Off-server note: ${L.p.nick} has been grinding ${ERAN()} too, sitting on ${L.v.toLocaleString('en-US')} ${F2?'Elo':'points'}.`],[0,'Takes the practice seriously, clearly.']);});
 // a profile of every starter
 safe(()=>{ids.forEach(id=>{const p=pl(id),f=F[id];if(!p||!f||f.maps<5)return;const role=String(p.role||'player').toLowerCase();
  add([P([0,1]),`${p.nick}, ${ageOf(p)}, ${cName(p.country)}, the ${role} for ${teamOf(id).name}: ${f2(f.rating)} rating${f.adr?`, ${(+f.adr).toFixed(0)} ADR`:''} over the last three months.`],[P([0,1]),P([p.role==='IGL'?'Calls the shots and still finds frags.':p.role==='AWPer'?'The AWP sets the tempo for that whole team.':p.role==='Entry'?'First through the door, every round.':p.role==='Lurker'?'You never quite know where that player is.':'Does a bit of everything.','Consistent, that\'s the word.','Big-game player.'])]);});});
 // each team's last event and silverware
 safe(()=>{[A,B].forEach(T=>{const last=S.tournaments.filter(x=>x!==t&&x.status==='done'&&tourStandings(x).some(g=>g.teams.includes(T.id))).sort((a,b)=>a.date<b.date?1:-1)[0];
  if(last){const g=tourStandings(last).find(g=>g.teams.includes(T.id));add([1,`Last time out, ${T.name} finished ${g.from===1?'first':ordinal(g.from)+(g.to>g.from?'–'+ordinal(g.to):'')} at ${last.name}.`],[0,g.from===1?'Champions coming in. That brings a swagger.':g.from<=4?'A deep run. They will want to go one better.':'They will want to forget that one.']);}
  const ti=teamTitles(T.id).length;if(ti)add([0,`${T.name} have ${ti} title${ti>1?'s':''} in the cabinet.`],[1,ti>=3?'A team that knows how to win.':'Hungry for more.']);});});
 // the event's leaders
 safe(()=>{const rows=eventMvpRows(t).filter(o=>o.maps>=2).slice(0,3);if(rows.length>=2)add([0,`Top of the event stats right now: ${rows.map(o=>`${nk(o.pid)} ${f2(o.rating)}`).join(', ')}.`],[1,rows.some(o=>ids.includes(o.pid))?`And one of them is on this server.`:'Nobody on this server has cracked that list yet.']);});
 // predictions
 safe(()=>{const ra=rankAt(A.id,iso)||999,rb=rankAt(B.id,iso)||999,fav=ra<=rb?A:B,dog=fav===A?B:A,bo=X.m.bo,c1=P([fav,fav,dog]),c2=P([fav,dog]);
  const call=T=>bo>1?`${T.name} ${Math.ceil(bo/2)}–${T===fav?P([0,1]):P([1,Math.floor(bo/2)])}`:T.name;add([0,`Prediction time. I'm going ${call(c1)}.`],[1,c1===c2?`Same. ${c2.name} have looked sharper lately.`:`I'll go the other way: ${call(c2)}. ${dog.name} have nothing to lose.`]);});
 const lead=out.filter(x=>/on the line|what an atmosphere|played online/.test(x[0][1])),pred=out.filter(x=>/^Prediction time/.test(x[0][1])),rest=out.filter(x=>!lead.includes(x)&&!pred.includes(x));
 for(let i=rest.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[rest[i],rest[j]]=[rest[j],rest[i]];}out.length=0;out.push(...lead,...pred,...rest);
 return out;}
/** Talking points from the map so far, worked out when they are needed. */
function wLiveTopic(X){const r=X.rng,nk=id=>pl(id)?pl(id).nick:'?',L=Object.entries(X.live).filter(([id])=>pl(id)),P=x=>pick_(r,x),c=[];const sa=X.score.a,sb=X.score.b,n=sa+sb;if(n<3)return null;
 const top=L.slice().sort((a,b)=>b[1].k-a[1].k)[0];const T_=(k,x)=>{x.k=k;c.push(x);};if(top)T_('top',[[0,`${nk(top[0])} leads the server with ${top[1].k} kills${top[1].d?` to ${top[1].d} deaths`:''}.`],[1,P(['Carrying the load so far.','Every time they need a pick, that\'s where it comes from.','Hard to stop when they\'re seeing it like this.'])]]);
 const quiet=L.filter(([,v])=>v.k<=Math.max(1,n*0.25)).sort((a,b)=>a[1].k-b[1].k)[0];if(quiet&&n>=6)T_('quiet',[[1,`${nk(quiet[0])} has just ${quiet[1].k} kill${quiet[1].k===1?'':'s'} so far.`],[0,P(['Doing the unglamorous work, maybe. Not everything shows on the scoreboard.','Needs to get involved.','The other team has done a good job keeping them out of it.'])]]);
 const fa=X.fk.A||0,fb=X.fk.B||0;if(fa+fb>=5)T_('fk',[[1,`Opening duels: ${X.A.name} ${fa}, ${X.B.name} ${fb}.`],[0,Math.abs(fa-fb)>=3?`That's the story of the map. Win the first fight, win the round.`:'Pretty even on the entries.']]);
 if(X.plants>=3)T_('plants',[[0,`${X.plants} bomb plants already this map.`],[1,'The T sides are getting in. It\'s the retakes that decide it.']]);
 const mr=+RL().maxRounds||24,need=mr/2+1;if(sa!==sb&&Math.max(sa,sb)<need&&n<mr)T_('need',[[0,`${sa>sb?X.A.name:X.B.name} need ${need-Math.max(sa,sb)} more rounds; ${sa>sb?X.B.name:X.A.name} need ${need-Math.min(sa,sb)}.`],[1,Math.abs(sa-sb)>=5?'A long way back, but this game has seen comebacks before.':'Anybody\'s map.']]);
 if(Math.abs(sa-sb)<=1&&n>=10)T_('close',[[1,`${sa}–${sb}. Neither team has been able to pull away.`],[0,'This is why we love this game.']]);
 const cd=X.liveCD||(X.liveCD={}),fresh=c.filter(x=>cd[x.k]==null||(X.talkN-cd[x.k])>=9);if(!fresh.length)return null;const pickd=fresh[Math.floor(r()*fresh.length)];cd[pickd.k]=X.talkN;return pickd;}
/** Called on every tick: if it has been quiet, the casters fill it. Lines from one talking point come a few seconds apart. */
function wTalk(X){if(!X.topics){X.topics=wTopics(X);X.talkQ=[];X.lastTalk=-99;}
 const T=W_TIMES[wEra()],idle=X.gt-(X.lastFeedAt??-99),inFreeze=X.rs&&X.gt<X.rs.live&&!X.roundOver,inBreak=!X.ev[X.ei]&&X.breakEnd!=null;
 if(X.talkQ.length){if(X.gt-X.lastTalk>=4){const[w,txt]=X.talkQ.shift(),cs=wCasters();X.feed.unshift({who:cs[w][0],txt,talk:1});X.lastTalk=X.gt;X.lastFeedAt=X.gt;return true;}return false;}
 const gap=inBreak?14:inFreeze?Math.max(4,T.F-2):22;if((inFreeze||inBreak||idle>=18)&&X.gt-X.lastTalk>=gap){X.talkN=(X.talkN||0)+1;const live=X.talkN%3===0||!X.topics.length?wLiveTopic(X):null,next=live||X.topics.shift();if(next){X.talkQ=[...next];return wTalk(X);}X.lastTalk=X.gt;}
 return false;}
