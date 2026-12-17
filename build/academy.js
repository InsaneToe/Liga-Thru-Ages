/* ---------- academies, women's teams and who may play where ----------
 * Main teams sign players from 17. 14–16 year olds can only play for an academy team.
 * Women's ("fe") teams are women only; men never join them. A woman can join a men's team, but it draws scrutiny until she proves herself. */
const gOf=p=>p&&p.gender==='f'?'f':'m';
const isAcad=T=>!!T&&T.kind==='academy';
const isFem=T=>!!T&&T.kind==='fe';
const orgOf=T=>T?(T.parent&&tm(T.parent)?T.parent:T.id):null;
const academyOf=T=>T?S.teams.find(x=>x.kind==='academy'&&x.parent===T.id):null;
const feOf=T=>T?S.teams.find(x=>x.kind==='fe'&&x.parent===T.id):null;
/** Overall: skill plus aggression, out of 200. */
const ovr=p=>p&&p.bot?Math.round(+p.bot.skill+(+p.bot.aggression||0)):0;
const potOvr=p=>p&&p.bot?Math.round(Math.max(+p.potential||0,+p.bot.skill)+Math.max(+p.bot.aggression||0,(p.base&&+p.base.aggr)||0)):0;
const kindTag=T=>!T?'':isAcad(T)?'<span class="pill kt" title="Academy team">Academy</span>':isFem(T)?'<span class="pill kt fe" title="Women\'s team">Women</span>':'';
const femTag=p=>gOf(p)==='f'?'<span class="femi" title="Female player">♀</span>':'';
/** Why p can't play for T ('' if they can). */
function whyNot(p,T){if(!p||!T)return'';const a=ageOf(p);
 if(a!=null&&a<14)return`${p.nick} is ${a}: players have to be 14 to compete`;
 if(isFem(T)&&gOf(p)==='m')return`${T.name} is a women's team`;
 if(!isAcad(T)&&a!=null&&a<17)return`${p.nick} is ${a}: under-17s can only play for an academy team`;
 return'';}
/** A rare wave of top women players makes teams take them more seriously. */
function womenSurge(){const k='surge'+today();if(CACHE.has(k))return CACHE.get(k);const v=S.players.filter(p=>!p.retired&&gOf(p)==='f'&&+p.bot.skill>=80).length>=5;CACHE.set(k,v);return v;}
/** Why team T can't enter event t ('' if it can): women's events, and one team per organisation. */
function entryBlock(T,t){if(!T||!t)return'';if(t.women&&!isFem(T))return"Women's event";
 const org=orgOf(T),sib=t.entries.find(e=>e.teamId!==T.id&&tm(e.teamId)&&orgOf(tm(e.teamId))===org)||null;
 return sib?`${tname(sib.teamId)} is already in (one team per organisation)`:'';}

/* --- women's names --- */
const FEM_F={nordic:'Emma Julia Maja Ida Sara Linnea Elin Frida Ebba Nora Ingrid Sofie Freja Amalie',finnish:'Aino Emilia Sanni Veera Iida Ella Noora Laura Anni Venla',cis:'Anastasia Daria Maria Anna Polina Alina Ekaterina Sofia Viktoria Kseniya Yulia Olga',kz:'Aruzhan Aigerim Dana Kamila Madina Ayana Zhanel Saule',polish:'Zuzanna Julia Maja Aleksandra Natalia Wiktoria Karolina Martyna Oliwia Kinga',french:'Léa Manon Chloé Camille Inès Sarah Lucie Océane Pauline Margaux',german:'Lena Anna Laura Lea Hannah Lisa Julia Sophie Marie Jana',benelux:'Emma Sanne Lotte Fleur Eva Lisa Julie Noor Femke Anouk',iberian:'Lucía María Paula Carla Laura Marta Sofía Ana Inês Beatriz',italian:'Giulia Sofia Martina Chiara Francesca Sara Alessia Giorgia Elisa',uk:'Olivia Amelia Emily Jessica Chloe Sophie Lucy Ellie Hannah Megan',czsk:'Tereza Eliška Anna Karolína Natálie Adéla Kristýna Lucie Barbora',baltic:'Laura Gabija Emilija Liepa Elīza Anete Kristiina Grete',balkan:'Ana Milica Jovana Marija Sara Teodora Ivana Elena Katarina',hungarian:'Anna Hanna Zsófia Luca Réka Eszter Dóra Petra Lilla',turkish:'Zeynep Elif Ecem Merve Ayşe Defne Ece Buse Selin',israeli:'Noa Tamar Maya Shira Yael Noga Michal Adi',menaar:'Mariam Nour Layla Sara Yasmin Huda Rania Lina',brazil:'Ana Beatriz Júlia Mariana Gabriela Larissa Camila Fernanda Letícia Bianca',latam:'Valentina Camila Sofía Daniela Valeria Florencia Lucía Agustina',namerica:'Emily Madison Ashley Sarah Jessica Taylor Hannah Samantha Kayla Lauren',chinese:'Li Na Wang Fang Zhang Wei Liu Yang Chen Jing Xiaoyu Mengqi Yutong',mongolian:'Anu Saruul Khulan Nomin Oyun Solongo',korean:'Ji-woo Seo-yeon Min-ji Ha-eun Soo-ah Ye-jin Da-eun Yu-na',japanese:'Yui Haruka Aoi Sakura Mio Rin Hina Yuna',sea:'Nguyen Linh Mai Anh Siti Nurul Ploy Fah Angel Bea',southasia:'Priya Ananya Aisha Sneha Kavya Riya Fatima Zara',central:'Madina Dilnoza Nigora Malika Gulnora',oceania:'Charlotte Mia Ruby Isla Grace Chloe Zoe Matilda',african:'Amara Zanele Thandiwe Ama Nala Imani Aisha Naledi'};
function femSurname(l,g){if(g==='cis'||g==='kz'){if(/(ov|ev|in|yn)$/.test(l))return l+'a';if(/sky$/.test(l))return l.replace(/sky$/,'skaya');if(/iy$/.test(l))return l.replace(/iy$/,'aya');return l;}
 if(g==='polish')return l.replace(/ski$/,'ska').replace(/cki$/,'cka').replace(/dzki$/,'dzka');
 if(g==='czsk'){if(/ý$/.test(l))return l.replace(/ý$/,'á');if(/(ová|á)$/.test(l))return l;return l.replace(/(ek)$/,'k').replace(/[aeo]$/,'')+'ová';}
 if(g==='baltic'){if(/as$/.test(l))return l.replace(/as$/,'aitė');if(/is$/.test(l))return l.replace(/is$/,'ytė');if(/us$/.test(l))return l.replace(/us$/,'utė');if(/s$/.test(l))return l.replace(/s$/,'a');}
 if(g==='hungarian'||g==='balkan')return l;return l;}
function femName(country){const g=NAME_GROUP[lc(country)]||'uk',F=(FEM_F[g]||FEM_F.uk).split(' ');return pick(F)+' '+femSurname(pick(NL[g]?NL[g].l:NL.uk.l),g);}
/** New women players: the women's scene is smaller and a step below the men's, with the odd exceptional talent. */
function genWomen(n,teamId,region,nat,{lo=50,hi=70}={}){const out=[];
 for(let i=0;i<n;i++){const c=nat&&Math.random()<0.6?nat:pickCountry(region),rn=femName(c),ex=Math.random()<0.03,sk=Math.round(ex?rnd(74,86):rnd(lo,hi)),age=rnd(17.5,28);
  const p=newPlayer({nick:uniqueNick(c,rn),name:rn,role:i===0&&teamId?'IGL':i===1&&teamId?'AWPer':pick(ROLES),country:c,skill:sk,teamId,age});p.gender='f';
  if(ex)p.potential=Math.round(clamp(sk+rnd(3,10),sk,94));S.players.push(p);out.push(p);}reindex();return out;}
/** Academy youngsters: 15–19, well below the main team now, with room to grow. */
function genYouth(n,P,teamId,region,nat){const st=P?starters(P):[],avg=st.length?st.reduce((a,id)=>a+(+pl(id).bot.skill),0)/st.length:65,out=[];
 for(let i=0;i<n;i++){const c=nat&&Math.random()<0.65?nat:pickCountry(region),rn=realName(c),sk=Math.round(clamp(avg-rnd(13,24),35,80)),age=rnd(15,19.9);
  const p=newPlayer({nick:uniqueNick(c,rn),name:rn,role:i===0?'IGL':i===1?'AWPer':pick(ROLES),country:c,skill:sk,teamId,age});
  p.potential=Math.round(clamp(sk+rnd(14,34)*(Math.random()<0.15?1.25:1),sk+8,98));S.players.push(p);out.push(p);}reindex();return out;}
/** Creates an academy or women's team under P. fill: 'scout' = sign the best fitting free agents first, 'gen' = all new players, 'empty'. */
function createSpin(P,kind,{name='',fill='scout',quiet=false}={}){
 const reg=teamRegion(P)||P.region||'Europe',nat=natOf(P),n=+S.settings.squadSize||5,ac=kind==='academy';
 const nm=(name||'').trim()||P.name+(ac?' Academy':' fe');
 const t={id:uid(),name:nm,tag:((P.tag||uniqueTag(P.name))+(ac?'.A':' fe')).slice(0,10),country:P.country||'',region:reg,color:P.color,seed:Math.round((+P.seed||200)*(ac?0.55:0.4)),roster:[],bench:[],kind,parent:P.id,created:today()};
 S.teams.push(t);reindex();
 if(fill!=='empty'){
  let take=[];
  if(fill==='scout'){const pool=S.players.filter(p=>!p.retired&&(!p.teamId||!tm(p.teamId))&&p.id!==S.career.pid&&!whyNot(p,t)&&(ac?gOf(p)==='m'&&ageOf(p)<=20:gOf(p)==='f')&&(pugRegion(p)===reg||lc(p.country)===nat));
   const sc=p=>(ac?pValue(p)+(+p.potential)*0.4:ovr(p)/2)+(lc(p.country)===nat?4:0);take=pool.sort((a,b)=>sc(b)-sc(a)).slice(0,n);}
  take.forEach(p=>setPlayerTeam(p.id,t.id,{silent:true}));
  const need=n-take.length;if(need>0){const ps=ac?genYouth(need,P,t.id,reg,nat):genWomen(need,t.id,reg,nat);ps.forEach(p=>{addMove('debut',p.id,null);t.roster.push(p.id);addMove('join',p.id,t.id);});}}
 CACHE=new Map();
 if(!quiet)addNews(ac?`${P.name} launch an academy: ${t.name}${t.roster.length?', built around '+t.roster.slice(0,3).map(id=>pl(id).nick).join(', '):''}`:`${P.name} open a women's team: ${t.name}${t.roster.length?' with '+t.roster.slice(0,3).map(id=>pl(id).nick).join(', '):''}`,'transfer',{team:t.id});
 return t;}
/** An academy that outgrew its parent goes its own way under a new name. */
function rebrandAcademy(A,newName){const P=tm(A.parent),old=A.name,reg=teamRegion(A)||A.region;
 A.name=(newName||'').trim()||uniqueTeamName(reg);A.tag=uniqueTag(A.name);A.kind='main';A.formerly=(A.formerly||[]).concat([{name:old,until:today(),parent:A.parent}]);delete A.parent;
 if(!A.color||(P&&A.color===P.color))A.color='#'+Math.floor(rnd(0x222222,0xdddddd)).toString(16).padStart(6,'0');CACHE=new Map();
 addNews(`${old} outgrow academy status and rebrand as ${A.name}${P?', an official team in their own right, no longer tied to '+P.name:''}`,'transfer',{team:A.id});}

/* --- monthly: potential and the spotlight --- */
/** Per player this month: maps played and the average skill of the opponents they faced. */
function monthOpp(fromIso,toIso){const o={};for(const t of S.tournaments){if(t.date<fromIso||t.date>=toIso)continue;
 t.stages.forEach(s=>s.matches.forEach(m=>{const la=m.la||[],lb=m.lb||[];if(!la.length||!lb.length)return;const av=L=>L.reduce((a,id)=>a+(pl(id)?+pl(id).bot.skill:50),0)/L.length,A=av(la),B=av(lb);
  (m.maps||[]).forEach(mp=>{if(!mp.stats)return;la.forEach(id=>{const x=o[id]||(o[id]={n:0,s:0});x.n++;x.s+=B;});lb.forEach(id=>{const x=o[id]||(o[id]={n:0,s:0});x.n++;x.s+=A;});});}));}
 for(const k in o)o[k].avg=o[k].s/o[k].n;return o;}
/** Facing better players stretches what a young player can become; so does training under a strong main roster. */
function growPotential(p,opp){const a=ageOf(p);if(a==null||a>27)return 0;let g=0;const s=+p.bot.skill,young=a<21?1:a<24?0.6:0.3;
 if(opp&&opp.n>=3){const d=opp.avg-s;if(d>0)g+=Math.min(0.5,d*0.035)*Math.min(1,opp.n/10)*young;}
 // pugs against stronger lobbies count a little
 if((p.pug.month||0)>=10&&pugVal(p)>0){const hi=ERA()==='faceit'?p.pug.faceit.elo>=2400:p.pug.esea.pts>=1800;if(hi)g+=0.05*young;}
 const T=p.teamId&&tm(p.teamId);if(isAcad(T)){const P=tm(T.parent);if(P){const pst=starters(P),pa=pst.length?pst.reduce((x,id)=>x+(+pl(id).bot.skill),0)/pst.length:0;if(pa>s)g+=Math.min(0.25,(pa-s)*0.012)*young;}}
 if(g>0)p.potential=+clamp((+p.potential||s)+g,1,100).toFixed(2);return g;}
/** A woman on a men's roster plays under a spotlight until her numbers answer the critics. */
function scrutinyTick(p){const z=p.scrutiny;if(!z||z.proven)return;const T=p.teamId&&tm(p.teamId);if(!T||T.id!==z.team||isFem(T)){delete p.scrutiny;return;}
 const f=formStats(p.id,today(),120);if(!f||f.maps<12)return;const since=dn(today())-dn(z.since);
 if(f.rating>=1.05){z.proven=today();if(p.base)p.base.aggr=Math.min(100,(+p.base.aggr||50)+5);addNews(`${p.nick} silences the doubters: a ${f2(f.rating)} rating over ${f.maps} maps for ${T.name}`,'scout',{pid:p.id,team:T.id});}
 else if(f.rating<0.92&&(!z.lastCrit||dn(today())-dn(z.lastCrit)>=120)&&since>=60){z.lastCrit=today();addNews(`The critics are loud: ${p.nick} is on a ${f2(f.rating)} rating at ${T.name}, and questions about the signing won't go away`,'info',{pid:p.id,team:T.id});}}
