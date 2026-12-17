/* ---------- pug profiles (FACEIT / ESEA style), weekly top-10 snapshots and the season timelapse ---------- */
/** Season numbers count from the world's first season of each ladder: a new world always starts in Season 1. */
const slotOf=(iso,era)=>{const y=yr(iso),m=+iso.slice(5,7);return era==='faceit'?y*4+Math.ceil(m/3)-1:y*3+(m<=4?0:m<=8?1:2);};
const slotOfKey=k=>{const m=/^([EF])(\d{4})-(\d)$/.exec(k||'');if(!m)return null;return m[1]==='F'?+m[2]*4+(+m[3])-1:+m[2]*3+(+m[3])-1;};
function seasonNo(iso,era){if(!S)return 1;const P=era==='faceit'?'F':'E',E=S.pugEpoch||(S.pugEpoch={});
 if(E[P]==null){const known=[...(S.pugHistory||[]).map(h=>h.key),S.pugSeason&&S.pugSeason.key].filter(k=>k&&k[0]===P).map(slotOfKey).filter(x=>x!=null);
  E[P]=known.length?Math.min(...known):slotOf(S.settings.currentDate,era);}
 return Math.max(1,slotOf(iso,era)-E[P]+1);}
/** Box-score line for a simulated pug, from the player's performance rating. */
function synthLine(perf,R,p){const k=Math.max(0,Math.round(R*0.7*perf*rnd(0.86,1.14))),d=Math.max(1,Math.round(R*clamp(0.7*(1.5-0.5*perf)*rnd(0.86,1.14),0.25,1))),a=Math.round(R*rnd(0.07,0.22));
 return{k,d,a,adr:Math.round(clamp(76*perf*rnd(0.9,1.1),15,190)),hs:Math.round(clamp(rnd(30,54)+(p?(+p.bot.skill-70)*0.25:0),10,80))};}
/** One row of a player's pug log: [date, map, own score, their score, K, D, A, ADR, HS%, rating×100, value after, change, lobby average, RWS×10]. */
function pugLogRow(x,inA,meta,lob){const my=inA?meta.a:meta.b,op=inA?meta.b:meta.a,R=(my||0)+(op||0)||22,st=meta.stats&&meta.stats[x.id];
 let l;if(st&&!blank(st.k)){const k=+st.k||0;l={k,d:+st.d||0,a:+st.a||0,adr:Math.round(+st.adr||0),hs:st.hs!=null&&k?Math.round(+st.hs/k*100):Math.round(rnd(30,55))};}else l=synthLine(+x.perf||1,R,pl(x.id));
 return[today(),meta.map||'',my??(x.won?13:9),op??(x.won?9:13),l.k,l.d,l.a,l.adr,l.hs,Math.round((+x.perf||1)*100),x.val,x.d,lob,x.rws!=null?Math.round(x.rws*10):null];}
/** A believable map score for a simulated pug. */
function synthScore(aWin){const mr=+RL().maxRounds||24,need=mr/2+1,lose=Math.round(clamp(rnd(1,need-1)+rnd(0,3),1,need-2));return aWin?{a:need,b:lose}:{a:lose,b:need};}
const swingOf=e=>((e[9]/100-1)*2.4+(e[2]>e[3]?0.35:-0.35));
const fmtSw=v=>(v>0?'+':'')+v.toFixed(2)+'%';
function pugGauge(F,v,size,hidden){return F?fLvl(faceitLevel(v),size,hidden):hidden?'<span class="lvl plc">?</span>':`<span class="lvl esea r${eseaRank(v)[0]}" style="${size>30?'font-size:20px;width:52px;height:46px':''}">${eseaRank(v)}</span>`;}
/** The profile tab, laid out like a FACEIT profile: season card, recent performance with an Elo graph, stat tiles and recent matches. */
function pugProfile(p,era){const F=era==='faceit',L=F?p.pug.faceit:p.pug.esea,cur=era===ERA(),SN=pugSeason(today(),era),val=F?L.elo:L.pts,hid=cur&&!!placeLeft(p);
 const log=L.log||[],ss=cur&&p.pug.ss&&p.pug.ss.key===SN.key?p.pug.ss:null,reg=pugRegion(p);
 const rb=cur&&!hid?seasonBoard(reg):[],ri=rb.indexOf(p),nb=rb.filter(x=>lc(x.country)===lc(p.country)),ni=nb.indexOf(p);
 const games=ss?ss.g:L.games,wins=ss?ss.w:L.wins;
 let h=`<div class="fp ${F?'fc':'es'}"><div class="fph"><div><div class="fpt">${F?'<span class="fpx">✕</span>':'<span class="fpx es">E</span>'} ${cur?esc(SN.label):(F?'FACEIT':'ESEA')+' (past era)'}</div><div class="fps">${cur?'Matchmaking · '+esc(fmtD(SN.start))+' – '+esc(fmtD(SN.end)):'Final rating'}</div>
  <div class="row" style="margin-top:14px;gap:14px">${pugGauge(F,val,56,hid)}<span class="fpv">${hid?'?':val.toLocaleString('en-US')}</span>${hid?`<span class="fps">Placement ${10-placeLeft(p)}/10 · ${F?'Elo':'points'} hidden</span>`:''}</div></div><span class="sp"></span>
  <div class="fpr"><div class="row" style="justify-content:flex-end;gap:14px">${ni>=0?`<span title="Rank in ${esc(cName(p.country))} this season">${flag(p.country)}<b>${(ni+1).toLocaleString('en-US')}</b></span>`:''}${ri>=0?`<span title="Rank in ${esc(reg)} this season"><span class="rgi">${RSHORT[reg]}</span><b>${(ri+1).toLocaleString('en-US')}</b></span>`:''}${ni<0&&ri<0?`<span class="fps">${cur?(hid?'Unranked during placements':'Needs '+SEASON_MIN+' games to be ranked'):''}</span>`:''}</div>
  <div class="fps" style="margin-top:10px"><b>${games}</b> Matches · <b>${games?(wins/games*100).toFixed(1):'0.0'}%</b> Win rate</div></div></div>`;
 if(!log.length)return h+`<div class="fpb"><p class="fps" style="padding:18px 20px">No ${F?'FACEIT':'ESEA'} matches recorded yet. Every pug from here on shows up here.</p></div></div>`;
 const N=log.length,old=log.slice().reverse(),dl=log.reduce((a,e)=>a+(+e[11]||0),0),W=log.filter(e=>e[2]>e[3]).length,lob=Math.round(log.reduce((a,e)=>a+e[12],0)/N);
 const r=log.map(e=>e[9]/100),ar=r.reduce((a,b)=>a+b,0)/N,sd=Math.sqrt(r.reduce((a,b)=>a+(b-ar)**2,0)/N),K=log.reduce((a,e)=>a+e[4],0),D=log.reduce((a,e)=>a+e[5],0),A=log.reduce((a,e)=>a+e[6],0),RR=log.reduce((a,e)=>a+e[2]+e[3],0);
 const hs=log.reduce((a,e)=>a+e[8],0)/N,adr=log.reduce((a,e)=>a+e[7],0)/N,sw=log.reduce((a,e)=>a+swingOf(e),0)/N,cons=Math.round(clamp(100-sd*100,0,100)),rws=log.filter(e=>e[13]!=null);
 // the graph: value after each match, oldest to newest
 const vs=old.map(e=>e[10]),lo=Math.min(...vs),hi=Math.max(...vs),pad=Math.max(10,(hi-lo)*0.15),y0=lo-pad,y1=hi+pad,H=150,X=i=>N===1?50:i/(N-1)*100,Y=v=>H-(v-y0)/(y1-y0)*H;
 const pts=old.map((e,i)=>`${(X(i)*10).toFixed(1)},${Y(e[10]).toFixed(1)}`).join(' ');
 const tip=e=>{const w=e[2]>e[3];return`<div class="ftip"><div class="fps">${esc(fmtD(e[0]).toUpperCase())}</div><div class="row" style="gap:8px;margin:4px 0 8px"><span class="wl ${w?'w':'l'}">${w?'W':'L'}</span><b>${e[2]} : ${e[3]}</b><b>${esc(mapLabel(e[1])||'–')}</b></div>
  <div class="ftr"><span>Rating</span><span class="rchip ${e[9]<85?'bad':''}">${f2(e[9]/100)}</span></div>${e[13]!=null?`<div class="ftr"><span>RWS</span><b>${(e[13]/10).toFixed(2)}</b></div>`:''}<div class="ftr"><span>Swing</span><b>${fmtSw(swingOf(e))}</b></div><div class="ftr"><span>K/D/A</span><b>${e[4]} / ${e[5]} / ${e[6]}</b></div><div class="ftr"><span>Skill level</span><span class="row" style="gap:6px">${pugGauge(F,e[12],20)}<b>${e[12].toLocaleString('en-US')}</b></span></div><div class="ftr"><span>${F?'Elo':'Points'} change</span><b class="${e[11]>=0?'up':'dn'}">${e[11]>=0?'↑':'↓'} ${Math.abs(e[11])}</b></div></div>`;};
 const spark=r.slice().reverse().map((v,i)=>`${(i/(Math.max(1,N-1))*100).toFixed(1)},${(26-clamp((v-0.3)/1.6,0,1)*26).toFixed(1)}`).join(' ');
 h+=`<div class="fpb"><div class="row fpsec"><b class="fph3">Recent performance</b><span class="sp"></span><span class="fps">Last <b>${N}</b> Matches · ${pugGauge(F,lob,20)} <b>${lob.toLocaleString('en-US')}</b> Avg skill level of match</span></div>
  <div class="row" style="padding:12px 0 4px"><span class="fps">${F?'Elo':'Points'} change <b style="color:#fff">${dl>0?'+':''}${dl}</b></span><span class="sp"></span><span class="wl w">W</span> <b class="up">${W}</b> <span class="fps">/</span> <span class="wl l">L</span> <b class="dn">${N-W}</b></div>
  <div class="fchart"><svg viewBox="0 0 1000 ${H}" preserveAspectRatio="none" aria-label="${F?'Elo':'Points'} over the last ${N} matches"><defs><linearGradient id="fg${F?'f':'e'}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="var(--fa)" stop-opacity=".35"/><stop offset="1" stop-color="var(--fa)" stop-opacity="0"/></linearGradient></defs><polygon points="0,${H} ${pts} 1000,${H}" fill="url(#fg${F?'f':'e'})"/><polyline points="${pts}" fill="none" stroke="var(--fa)" stroke-width="2.5" vector-effect="non-scaling-stroke"/></svg>
  ${old.map((e,i)=>`<div class="fdot ${X(i)>66?'rt':''}" style="left:${X(i)}%;top:${Y(e[10])}px" tabindex="0"><i></i>${tip(e)}</div>`).join('')}</div>
  <div class="fgrid"><div class="fbig"><div class="row" style="gap:10px"><span class="rchip big ${ar<0.85?'bad':''}">${f2(ar)}</span><span class="fps">avg rating</span><span class="sp"></span><svg width="90" height="28" viewBox="0 0 100 28" preserveAspectRatio="none"><polyline points="${spark}" fill="none" stroke="#fff" stroke-width="1.5" vector-effect="non-scaling-stroke"/></svg></div>
   <div class="ftr"><span title="Estimated share of rounds swung by this player, averaged">Swing</span><b>${fmtSw(sw)}</b></div><div class="ftr"><span title="How steady the match ratings are">Consistency</span><b>${cons}%</b></div>${rws.length?`<div class="ftr"><span>RWS</span><b>${(rws.reduce((a,e)=>a+e[13],0)/rws.length/10).toFixed(2)}</b></div>`:''}</div>
   ${[[`${Math.round(K/N)}/${Math.round(D/N)}/${Math.round(A/N)}`,'K/D/A'],[f2(K/Math.max(1,D)),'K/D'],[f2(K/Math.max(1,RR)),'K/R'],[Math.round(hs)+'%','HS%'],[adr.toFixed(1),'ADR'],[Math.round(W/N*100)+'%','Win rate']].map(([v,l])=>`<div class="ftile"><b>${v}</b><span class="fps">${l}</span></div>`).join('')}</div></div>`;
 const rows=UI.pmAll?log:log.slice(0,8);
 h+=`<div class="fpb"><div class="row fpsec"><b class="fph3">Recent matches</b><span class="sp"></span>${N>8?`<button class="sm fbtn" data-a="pmAll">${UI.pmAll?'Show fewer':'Full match history ('+N+')'}</button>`:''}</div>
  <div class="scroll"><table class="ftab"><thead><tr><th>Date</th><th>Score</th><th></th><th>Rating</th>${F?'':'<th>RWS</th>'}<th>K / D / A</th><th>Map</th></tr></thead><tbody>
  ${rows.map(e=>{const w=e[2]>e[3];return`<tr class="${w?'w':'l'}"><td>${esc(fmtD(e[0]))}</td><td><span class="wl ${w?'w':'l'}">${w?'W':'L'}</span> <b>${e[2]}</b> : ${e[3]}</td><td><span class="row" style="gap:8px">${pugGauge(F,e[10],24)}<b>${e[10].toLocaleString('en-US')}</b><span class="${e[11]>=0?'up':'dn'}">${e[11]>=0?'↑':'↓'} ${Math.abs(e[11])}</span></span></td><td><span class="rchip ${e[9]<85?'bad':''}">${f2(e[9]/100)}</span></td>${F?'':`<td>${e[13]!=null?(e[13]/10).toFixed(1):'–'}</td>`}<td>${e[4]} / ${e[5]} / ${e[6]}</td><td>${esc(mapLabel(e[1])||'–')}</td></tr>`;}).join('')}</tbody></table></div></div></div>`;
 return h;}
function pugTab(p){const has=k=>{const L=k==='faceit'?p.pug.faceit:p.pug.esea;return L.games>0||(L.log||[]).length>0;},cur=ERA(),other=cur==='faceit'?'esea':'faceit',sel=UI.pugEra&&has(UI.pugEra)?UI.pugEra:cur;
 return`${has(other)?`<div class="tabs sm" style="margin-bottom:10px;display:inline-flex">${[[cur,cur==='faceit'?'FACEIT':'ESEA'],[other,other==='faceit'?'FACEIT':'ESEA']].map(([k,l])=>`<button class="${k===sel?'on':''}" data-a="setPugEra" data-k="${k}">${l}</button>`).join('')}</div>`:''}
 ${pugProfile(p,sel)}${seasonHistTable(p)}
 <p class="mut small">The ladder that counts follows the league's game: ESEA for 1.6, CZ and Source; FACEIT for CS:GO and CS2. Ranks are among players with at least ${SEASON_MIN} games that season. Swing and consistency are estimates from match ratings.</p>`;}

/* --- weekly top 10 --- */
function pugSnapFor(key,iso){const W=S.pugWeeks||(S.pugWeeks={}),SN=pugSeason(iso,key[0]==='F'?'faceit':'esea'),rec=W[key]||(W[key]={label:SN.label,start:SN.start,end:SN.end,weeks:[]});
 if(rec.weeks.some(w=>w.d===iso))return;const val=p=>key[0]==='F'?p.pug.faceit.elo:p.pug.esea.pts,snap={d:iso};
 ['World',...REGIONS].forEach(R=>{const L=S.players.filter(p=>!p.retired&&p.pug.ss&&p.pug.ss.key===key&&p.pug.ss.g>=SEASON_MIN&&(R==='World'||pugRegion(p)===R)&&!(((key[0]==='F'?p.pug.faceit:p.pug.esea).place||{}).key===key&&((key[0]==='F'?p.pug.faceit:p.pug.esea).place.n<10))).sort((a,b)=>val(b)-val(a)).slice(0,10);if(L.length)snap[R]=L.map(p=>[p.id,val(p)]);});
 if(Object.keys(snap).length>1)rec.weeks.push(snap);
 const ks=Object.keys(W);if(ks.length>12)ks.sort((a,b)=>slotOfKey(a)-slotOfKey(b)).slice(0,ks.length-12).forEach(k=>delete W[k]);}
/** Every 7 days of a season (and on the last day before it closes) the top 10 of each board is saved for the timelapse. */
function pugWeekTick(iso){const SN=pugSeason(iso),day=dn(iso)-dn(SN.start);if(day>0&&day%7===0)pugSnapFor(SN.key,iso);}
/* --- the timelapse ("bar chart race") --- */
function tlFrames(d){const W=(S.pugWeeks||{})[d.key];return W?W.weeks.filter(w=>w[d.reg]):[];}
function tlScale(fr,reg){const vs=fr.flatMap(w=>w[reg].map(x=>x[1]));return{lo:Math.min(...vs),hi:Math.max(...vs)};}
const tlHue=id=>{let h=0;for(const c of String(id))h=(h*31+c.charCodeAt(0))%360;return h;};
function tlRowStyle(pid,f,sc){const i=f?f.findIndex(x=>x[0]===pid):-1;if(i<0)return{top:10*34,op:0,w:30,v:''};const v=f[i][1],w=34+(sc.hi>sc.lo?(v-sc.lo)/(sc.hi-sc.lo):1)*62;return{top:i*34,op:1,w,v};}
function tlApply(){const d=M&&M.kind==='timelapse'?M.draft:null,box=$('#tlRace');if(!d||!box){clearInterval(UI.tlTimer);UI.tlTimer=null;return;}
 const fr=tlFrames(d),f=fr[d.i]&&fr[d.i][d.reg],sc=tlScale(fr,d.reg);
 box.querySelectorAll('.tlr').forEach(el=>{const s=tlRowStyle(el.dataset.pid,f,sc);el.style.top=s.top+'px';el.style.opacity=s.op;el.querySelector('.tlb').style.width=s.w+'%';el.querySelector('.tlv').textContent=s.v?Number(s.v).toLocaleString('en-US'):'';
  el.querySelector('.tln').textContent=s.op?((f.findIndex(x=>x[0]===el.dataset.pid)+1)+'. '):'';});
 const wk=$('#tlWk');if(wk)wk.textContent=fr[d.i]?`Week ${d.i+1} of ${fr.length} · ${fmtD(fr[d.i].d)}`:'';const sl=$('#tlSl');if(sl)sl.value=d.i;const pb=$('#tlPlay');if(pb)pb.textContent=UI.tlTimer?'❚❚ Pause':'▶ Play';}
function tlHTML(d){const W=(S.pugWeeks||{})[d.key],keys=Object.keys(S.pugWeeks||{}).sort((a,b)=>slotOfKey(b)-slotOfKey(a)),fr=tlFrames(d);
 const head_=`${head('Season timelapse','The top 10 at the end of every week of the season.')}
 <div class="row" style="gap:8px;margin-bottom:10px">${keys.length?`<select data-ch="tlKey" aria-label="Season">${opts(keys.map(k=>[k,(S.pugWeeks[k].label||k)+(k===pugSeason(today()).key?' (current)':'')]),d.key)}</select>`:''}<div class="tabs sm">${['World',...REGIONS].map(R=>`<button class="${R===d.reg?'on':''}" data-a="tlReg" data-r="${R}">${R==='Oceania'?'OCE':R}</button>`).join('')}</div></div>`;
 if(!fr.length)return head_+`<p class="mut">No weekly standings for this ${W?'board':'season'} yet. A snapshot is taken every 7 days once players have finished their placements and played ${SEASON_MIN} games.</p><footer><button data-a="close">Close</button></footer>`;
 const sc=tlScale(fr,d.reg),ids=[...new Set(fr.flatMap(w=>w[d.reg].map(x=>x[0])))],f=fr[d.i][d.reg];
 return head_+`<div class="row" style="gap:10px;margin-bottom:8px"><button class="pri sm" id="tlPlay" data-a="tlPlay">▶ Play</button><button class="sm" data-a="tlStep" data-d="-1" aria-label="Previous week">◀</button><button class="sm" data-a="tlStep" data-d="1" aria-label="Next week">▶</button><input type="range" id="tlSl" min="0" max="${fr.length-1}" value="${d.i}" data-ch="tlSeek" style="flex:1" aria-label="Week"><b id="tlWk" class="small">Week ${d.i+1} of ${fr.length} · ${esc(fmtD(fr[d.i].d))}</b></div>
 <div id="tlRace" class="tlrace" style="height:${10*34+4}px">${ids.map(id=>{const p=pl(id),s=tlRowStyle(id,f,sc),i=f.findIndex(x=>x[0]===id);return`<div class="tlr" data-pid="${esc(id)}" style="top:${s.top}px;opacity:${s.op}"><span class="tlname"><span class="tln">${i>=0?(i+1)+'. ':''}</span>${p?flag(p.country)+esc(p.nick):'?'}</span><div class="tlbw"><div class="tlb" style="width:${s.w}%;background:hsl(${tlHue(id)} 55% 48%)"><b class="tlv">${s.v?Number(s.v).toLocaleString('en-US'):''}</b></div></div></div>`;}).join('')}</div>
 <footer><button data-a="close">Close</button></footer>`;}
