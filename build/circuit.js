/* ---------- the circuit: what a season looked like in its own time ----------
 * Each entry is a recurring event: the years it ran, when in the year, its tier, prize money (key years, interpolated
 * between them and grown ~3% a year after the last), size, format, LAN or online, and region.
 * Anchors from esportsearnings.com and Liquipedia (CPL, WCG, ESWC, IEM, Majors); smaller events are typical figures for their time. */
const ROMAN=n=>{const r=[[10,'X'],[9,'IX'],[5,'V'],[4,'IV'],[1,'I']];let s='';for(const[v,c]of r)while(n>=v){s+=c;n-=v;}return s;};
const E=(name,from,to,slots,tier,prize,size,fmt,o={})=>({name,from,to,slots,tier,prize,size,fmt,lan:o.lan!==false,reg:o.reg||'Global',open:!!o.open,seasonBase:o.sb,perYear:slots.length,cities:o.cities,only:o.only});
const CIRCUIT=[
 // ---- 2000–2008: CPL, WCG, ESWC and the open-LAN era (Bo1, MR15) ----
 E('CPL Summer {y}',2000,2005,[[7,28]],'S',{2000:40e3,2001:75e3,2002:100e3,2003:200e3,2004:150e3,2005:100e3},32,'open',{open:true}),
 E('CPL Winter {y}',2000,2007,[[12,15]],'S',{2000:50e3,2001:100e3,2003:100e3,2006:100e3,2007:25e3},32,'open',{open:true}),
 E('CPL Europe {c} {y}',2001,2005,[[5,18,'Cologne'],[11,13,'Copenhagen'],[3,14,'Cannes']],'A',{2001:15e3,2003:24e3,2005:25e3},16,'open',{open:true,reg:'Europe'}),
 E('Lan Arena {r}',2000,2002,[[4,20],[10,25]],'B',{2000:8e3,2002:12e3},16,'open',{open:true,reg:'Europe'}),
 E('World Cyber Games {y}',2001,2013,[[11,16]],[[2001,'S'],[2009,'A']],{2001:70e3,2005:85e3,2008:60e3,2010:40e3,2013:25e3},16,'groups-de'),
 E('Electronic Sports World Cup {y}',2003,2012,[[7,1]],[[2003,'S'],[2011,'A']],{2003:100e3,2004:100e3,2005:120e3,2006:160e3,2007:76e3,2008:79e3,2010:73.5e3,2012:40e3},16,'groups-de'),
 E('KODE5 {y}',2004,2006,[[11,24]],'A',{2004:30e3,2006:40e3},12,'groups-de'),
 E('WSVG {c} {y}',2006,2007,[[3,30,'Dallas'],[7,7,'London'],[10,20,'Kentucky'],[12,10,'Finals']],'A',{2006:25e3,2007:25e3},8,'de'),
 E('DreamHack {c} {y}',2002,2012,[[6,15,'Summer'],[11,27,'Winter']],[[2002,'B'],[2008,'A']],{2002:5e3,2006:10e3,2008:25e3,2012:30e3},16,'open',{open:true,reg:'Europe'}),
 E('ASUS Open {c} {y}',2003,2011,[[2,20,'Winter'],[6,10,'Summer'],[10,1,'Autumn']],'B',{2003:7e3,2008:12e3,2010:20e3},16,'open',{open:true,reg:'Europe'}),
 E('The Gathering {y}',2001,2012,[[4,8]],'C',{2001:5e3,2010:9e3},16,'open',{open:true,reg:'Europe'}),
 E('ClanBase EuroCup {r}',2001,2010,[[4,20],[10,20]],'B',{2001:6e3,2008:15e3},8,'se',{lan:false,reg:'Europe',sb:5}),
 E('ESL Pro Series Season {s}',2003,2012,[[5,1],[11,10]],'C',{2003:12e3,2010:35e3},8,'gsl-se',{lan:false,reg:'Europe',sb:1}),
 E('WCG {c} Finals {y}',2001,2012,[[9,10,'Europe'],[9,12,'Americas'],[9,14,'Asia'],[9,16,'Oceania']],'C',{2001:5e3,2009:20e3},8,'se',{only:'regional'}),
 E('ESEA Invite Season {s} LAN',2007,2012,[[5,20],[12,5]],'B',{2007:10e3,2011:19.6e3},8,'de',{reg:'Americas',sb:3}),
 E('CEVO-P Season {s} LAN',2009,2012,[[3,25],[9,25]],'C',{2009:5e3,2012:8e3},8,'se',{reg:'Americas',sb:1}),
 E('WEG e-Stars {y}',2008,2011,[[8,10]],'A',{2008:35e3,2011:78e3},8,'gsl-se',{reg:'Asia'}),
 E('Intel Extreme Masters {r} World Championship',2007,2012,[[3,7]],'S',{2007:50e3,2008:122.5e3,2009:100e3,2010:100e3,2011:80e3,2012:100e3},12,'gsl-se',{sb:-2006}),
 E('IEM {r} {c}',2008,2012,[[9,10,'Global Challenge Cologne'],[11,25,'Global Challenge Kiev'],[1,15,'European Championship Finals']],'A',{2008:25e3,2010:50e3},8,'gsl-se',{sb:-2006}),
 E('IEM {r} {c}',2009,2011,[[10,10,'American Championship'],[12,5,'Asian Championship']],'A',{2009:26e3,2011:30e3},8,'gsl-se',{sb:-2006,cities:{'American Championship':'Americas','Asian Championship':'Asia'}}),
 E('Arbalet Cup {c} {y}',2008,2012,[[3,1,'Europe'],[9,15,'Asia'],[12,1,'Dallas']],'B',{2008:12e3,2012:20e3},8,'de'),
 E('Copenhagen Games {y}',2010,2012,[[4,1]],'B',{2010:15e3,2012:20e3},12,'open',{open:true,reg:'Europe'}),
 // ---- 2013–2023: CS:GO ----
 E('DreamHack Open {c} {y}',2013,2019,[[2,27,'Bucharest'],[5,20,'Tours'],[6,18,'Summer'],[9,25,'Leipzig'],[11,28,'Winter'],[10,26,'Montreal']],'B',{2013:30e3,2015:50e3,2016:100e3,2019:100e3},8,'de',{reg:'Europe'}),
 E('DreamHack Masters {c} {y}',2015,2021,[[4,13,'Malmö'],[10,20,'Stockholm']],'S',{2015:250e3,2021:250e3},16,'gsl-se'),
 E('IEM Katowice {y}',2014,2018,[[3,13]],'S',{2014:100e3,2015:250e3,2017:250e3,2018:500e3},16,'gsl-se'),
 E('IEM Katowice {y}',2020,2099,[[2,26]],'S',{2020:500e3,2021:1e6,2026:1e6},16,'gsl-se'),
 E('IEM {c} {y}',2016,2019,[[5,1,'Sydney'],[7,17,'Chicago'],[11,18,'Oakland']],'A',{2016:200e3,2019:250e3},8,'gsl-se'),
 E('ESL One {c} {y}',2017,2019,[[7,2,'Cologne'],[9,28,'New York'],[10,24,'Hamburg']],[[2017,'S']],{2017:250e3,2019:300e3},8,'gsl-se'),
 E('IEM Cologne {y}',2022,2099,[[7,8]],'S',{2022:1e6,2025:1e6},16,'gsl-se'),
 E('ESL Pro League Season {s} Finals',2015,2019,[[5,1],[12,1]],'S',{2015:250e3,2016:750e3,2019:750e3},12,'gsl-se',{sb:1}),
 E('ESL Pro League Season {s}',2020,2099,[[3,1],[9,1]],'S',{2020:750e3,2023:850e3,2025:650e3},24,'gsl-se',{sb:11}),
 E('ECS Season {s} Finals',2016,2019,[[6,20],[12,10]],'S',{2016:750e3,2019:750e3},8,'gsl-se',{sb:1}),
 E('EPICENTER {y}',2016,2019,[[10,25]],'A',{2016:500e3,2019:500e3},8,'gsl-se'),
 E('StarSeries Season {s}',2013,2019,[[4,1],[10,1]],'A',{2013:30e3,2016:200e3,2017:500e3,2019:500e3},16,'swiss-se',{sb:7}),
 E('StarSeries Season {s}',2025,2099,[[4,8],[10,6]],'A',{2025:350e3},16,'swiss-se',{sb:19}),
 E('ELEAGUE {c} {y}',2016,2018,[[6,20,'Premier'],[10,25,'Invitational']],'S',{2016:1.4e6,2017:1e6,2018:500e3},12,'gsl-se'),
 E('BLAST Pro Series {c} {y}',2017,2019,[[2,15,'São Paulo'],[4,13,'Miami'],[6,1,'Istanbul'],[9,14,'Copenhagen'],[11,8,'Lisbon']],'A',{2017:250e3,2019:250e3},6,'blast6'),
 E('BLAST Premier {c} {y}',2020,2023,[[1,20,'Spring Groups'],[6,14,'Spring Final'],[9,22,'Fall Groups'],[11,23,'Fall Final'],[12,14,'World Final']],'S',{2020:425e3,2023:425e3},8,'de',{}),
 E('BLAST Bounty {c} {y}',2025,2099,[[1,13,'Spring'],[7,28,'Fall']],'S',{2025:500e3},16,'se'),
 E('BLAST Open {c} {y}',2025,2099,[[3,19,'Lisbon'],[9,10,'London']],'S',{2025:400e3},16,'swiss-se'),
 E('BLAST Rivals {c} {y}',2025,2099,[[5,5,'Spring'],[11,3,'Fall']],'S',{2025:400e3},8,'gsl-se'),
 E('PGL {c} {y}',2024,2099,[[2,14,'Cluj-Napoca'],[5,10,'Astana'],[8,25,'Belgrade'],[10,9,'Bucharest']],'S',{2024:625e3,2025:1.25e6},16,'swiss-se'),
 E('Esports World Cup {y}',2024,2099,[[8,13]],'S',{2024:1e6,2025:1.25e6},16,'gsl-se'),
 E('Gamers8 {y}',2022,2023,[[8,17]],'S',{2022:1e6,2023:1e6},16,'gsl-se'),
 E('WESG {y} World Finals',2017,2019,[[3,10]],'A',{2017:800e3,2019:500e3},16,'gsl-se'),
 E('cs_summit {s}',2017,2020,[[5,25],[11,1]],'B',{2017:150e3,2020:250e3},8,'de',{sb:1}),
 E('ESEA Season {s} Global Finals',2014,2019,[[5,30],[12,10]],'B',{2014:50e3,2017:250e3,2019:250e3},8,'de',{sb:16}),
 E('FACEIT League {c} {y}',2015,2016,[[6,15,'Stage 2 Finals'],[12,15,'Stage 3 Finals']],'B',{2015:75e3,2016:200e3},8,'se'),
 E('CS:GO Asia Championships {y}',2017,2019,[[11,20]],'A',{2017:300e3,2019:300e3},8,'gsl-se',{reg:'Asia'}),
 E('IEM {c} {y}',2022,2099,[[5,29,'Dallas'],[10,8,'Rio'],[4,20,'Melbourne'],[11,6,'Chengdu']],'A',{2022:250e3,2025:300e3},16,'gsl-se'),
 E('Thunderpick World Championship {y}',2023,2099,[[11,10]],'A',{2023:1e6,2025:500e3},8,'se'),
 E('YaLLa Compass {y}',2024,2099,[[4,15]],'A',{2024:400e3,2025:750e3},16,'gsl-se'),
 E('Elisa Masters {c} {y}',2021,2099,[[11,25,'Espoo'],[5,15,'Invitational']],'B',{2021:100e3,2024:100e3},8,'gsl-se',{reg:'Europe'}),
 E('ESL Challenger {c} {y}',2022,2099,[[4,22,'Melbourne'],[6,11,'Jönköping'],[10,15,'Atlanta']],'B',{2022:100e3,2025:100e3},8,'de'),
 E('CCT Season {s} Global Finals',2023,2099,[[12,4]],'B',{2023:250e3},8,'de',{sb:1}),
 E('CCT {c} Series #{s}',2022,2099,[[2,1,'Europe'],[4,15,'Europe'],[7,1,'Europe'],[9,20,'Europe'],[3,10,'South America'],[8,10,'South America'],[5,5,'Asia'],[10,5,'Oceania']],'C',{2022:40e3,2025:60e3},8,'de',{sb:1,only:'regional'}),
 E('European Pro League Season {s}',2023,2099,[[1,20],[4,10],[6,25],[9,15],[11,20]],'C',{2023:25e3},8,'de',{lan:false,reg:'Europe',sb:5}),
 E('ESEA Advanced {c} Season {s}',2017,2099,[[2,15,'Europe'],[8,15,'Europe'],[2,16,'Americas'],[8,16,'Americas']],'C',{2017:20e3,2025:30e3},8,'de',{lan:false,only:'regional',sb:24}),
 E('Gamers Club Masters {y}',2018,2099,[[7,20]],'C',{2018:15e3,2025:40e3},8,'se',{reg:'Americas'}),
 E('ESL Australia & NZ Championship {c} {y}',2014,2099,[[3,20,'Season 1'],[8,20,'Season 2']],'C',{2014:15e3,2025:30e3},8,'se',{reg:'Oceania'}),
 E('ZOWIE eXTREMESLAND {y}',2015,2021,[[11,10]],'B',{2015:30e3,2018:100e3},8,'gsl-se',{reg:'Asia'}),
 E('CEVO Professional Season {s} Finals',2013,2017,[[4,20],[10,20]],'C',{2013:15e3,2016:50e3},8,'se',{reg:'Americas',sb:3}),
];
/** Valve Majors (2013 on), with the year's real names; later years use rotating organisers and cities. */
const MAJORS={2013:[['DreamHack Winter 2013',11,28,250e3]],2014:[['EMS One Katowice 2014',3,13,250e3],['ESL One Cologne 2014',8,14,250e3],['DreamHack Winter 2014',11,27,250e3]],
 2015:[['ESL One Katowice 2015',3,12,250e3],['ESL One Cologne 2015',8,20,250e3],['DreamHack Open Cluj-Napoca 2015',10,28,250e3]],2016:[['MLG Major Championship: Columbus',3,29,1e6],['ESL One Cologne 2016',7,5,1e6]],
 2017:[['ELEAGUE Major: Atlanta 2017',1,22,1e6],['PGL Major Kraków 2017',7,16,1e6]],2018:[['ELEAGUE Major: Boston 2018',1,12,1e6],['FACEIT Major: London 2018',9,5,1e6]],
 2019:[['IEM Katowice Major 2019',2,13,1e6],['StarLadder Major: Berlin 2019',8,23,1e6]],2020:[],2021:[['PGL Major Stockholm 2021',10,26,2e6]],
 2022:[['PGL Major Antwerp 2022',5,9,1e6],['IEM Rio Major 2022',10,31,1.25e6]],2023:[['BLAST.tv Paris Major 2023',5,8,1.25e6]],
 2024:[['PGL Major Copenhagen 2024',3,17,1.25e6],['Perfect World Shanghai Major 2024',11,30,1.25e6]],2025:[['BLAST.tv Austin Major 2025',6,3,1.25e6],['StarLadder Budapest Major 2025',11,24,1.25e6]],
 2026:[['IEM Cologne Major 2026',6,2,1.25e6],['PGL Singapore Major 2026',11,24,1.25e6]]};
const MAJOR_ORGS=[['BLAST','Copenhagen'],['IEM','Katowice'],['PGL','Bucharest'],['StarLadder','Kyiv'],['Perfect World','Shanghai'],['BLAST','Rio de Janeiro'],['IEM','Sydney'],['PGL','Stockholm'],['FACEIT','London'],['ESL','Dallas']];
function majorsFor(y){if(MAJORS[y])return MAJORS[y];if(y<2013)return[];const a=MAJOR_ORGS[(y*2)%MAJOR_ORGS.length],b=MAJOR_ORGS[(y*2+1)%MAJOR_ORGS.length];return[[`${a[0]} ${a[1]} Major ${y}`,6,2,1.25e6],[`${b[0]} ${b[1]} Major ${y}`,11,24,1.25e6]];}
const majorFmt=y=>y<2017?'m16':y<2025?'m24':'m32';
function interpKP(kp,y){const ks=Object.keys(kp).map(Number).sort((a,b)=>a-b);if(y<=ks[0])return kp[ks[0]];const last=ks[ks.length-1];if(y>=last)return kp[last]*Math.pow(1.03,y-last);
 for(let i=0;i<ks.length-1;i++)if(y>=ks[i]&&y<=ks[i+1])return kp[ks[i]]+(kp[ks[i+1]]-kp[ks[i]])*(y-ks[i])/(ks[i+1]-ks[i]);return kp[last];}
const nicePrize=v=>v>=1e6?Math.round(v/50e3)*50e3:v>=1e5?Math.round(v/5e3)*5e3:v>=1e4?Math.round(v/500)*500:Math.round(v/100)*100;
const tierAt=(t,y)=>Array.isArray(t)?t.filter(([from])=>y>=from).pop()[1]:t;
/** Stages for a format, sized to n teams, with the best-of conventions of the year. Returns stages and invites per stage. */
function makeStages(fmt,n,y,tier){n=Math.max(2,n-(n%2));const early=y<2009,mid=y<2013,big=tier==='S'||tier==='Major';
 const gBo=y<2015?1:3,pBo=early?1:3,fBo=early?3:(y>=2017&&big?5:3),dec=y<2013?1:3;
 const sw=(name,W,L,bo)=>({name,type:'swiss',cfg:{wins:W,losses:L,bo,boDecider:Math.max(bo,dec)}}),se=name=>({name,type:'single',cfg:{bo:pBo,boFinal:fBo}}),de=(name,gf=true)=>({name,type:'double',cfg:{bo:pBo,boFinal:fBo,grandFinal:gf}});
 let st,inv=[n];
 switch(fmt){
  case'open':st=n>=12?[sw('Group stage',2,2,1),de('Playoffs')]:[de('Main event')];break;
  case'groups-de':st=n>=8?[sw('Group stage',2,2,gBo),de('Playoffs')]:[de('Playoffs')];break;
  case'gsl-se':st=n>=8?[sw('Group stage',2,2,gBo),se('Playoffs')]:[se('Playoffs')];break;
  case'swiss-se':st=n>=12?[sw('Swiss stage',3,3,gBo),se('Playoffs')]:n>=8?[sw('Group stage',2,2,gBo),se('Playoffs')]:[se('Playoffs')];break;
  case'de':st=[de('Playoffs')];break;
  case'blast6':st=[sw('Group stage',2,2,3),{name:'Final',type:'single',cfg:{bo:3,boFinal:3}}];break;
  case'm16':st=[sw('Group stage',3,3,1),se('Playoffs')];inv=[16];break;
  case'm24':st=[sw(y<2024?'New Challengers Stage':'Opening Stage',3,3,1),sw(y<2024?'New Legends Stage':'Elimination Stage',3,3,y<2023?1:3),se(y<2024?'New Champions Stage':'Playoff Stage')];inv=[16,8,0];break;
  case'm32':st=TEMPLATES.major.stages.map(s=>clone(s));inv=[16,8,8];break;
  default:st=[se('Playoffs')];}
 return{stages:st.map(s=>({id:uid(),name:s.name,type:s.type,cfg:clone(s.cfg),status:'pending',teams:[],matches:[]})),inv};}
/** All the events of a year, before they're cut to the size of your world. */
function circuitFor(y){const out=[];
 for(const e of CIRCUIT){if(y<e.from||y>e.to)continue;
  e.slots.forEach(([m,d,c],i)=>{const k=e.seasonBase!=null?(e.seasonBase<0?y+e.seasonBase:e.seasonBase+(y-e.from)*e.perYear+i):null;
   const name=e.name.replace('{y}',y).replace('{c}',c||'').replace('{s}',k!=null?k:'').replace('{r}',ROMAN(e.seasonBase<0?y+e.seasonBase:(e.seasonBase||1)+(y-e.from)*e.perYear+i)).replace(/\s+/g,' ').trim();
   const reg=e.only==='regional'?(['Europe','Americas','Asia','Oceania'].includes(c)?c:c==='South America'?'Americas':'Europe'):(e.cities&&e.cities[c])||e.reg;
   out.push({name,month:m,day:d,tier:tierAt(e.tier,y),prize:nicePrize(interpKP(e.prize,y)*rnd(0.92,1.08)),size:e.size,fmt:e.fmt,lan:e.lan,region:reg,open:e.open,location:c&&!/Season|Stage|Spring|Fall|Summer|Winter|Autumn|Finals|Premier|Invitational|Groups|Final|Championship|Europe|Americas|Asia|Oceania/.test(c)?c:''});});}
 majorsFor(y).forEach(([name,m,d,p])=>out.push({name,month:m,day:d,tier:'Major',prize:p,size:majorFmt(y)==='m16'?16:majorFmt(y)==='m24'?24:32,fmt:majorFmt(y),lan:true,region:'Global',major:true}));
 return out.sort((a,b)=>a.month-b.month||a.day-b.day);}
/** Builds a season's calendar in the world, scaled to how many teams there are. */
function generateCalendar(y,{from=null,density=S.settings.calDensity||'real',quiet=false}={}){
 const T=S.teams.filter(t=>starters(t).length>=(+S.settings.squadSize||5)).length||S.teams.length,keepB=clamp(T/90,0.3,1)*(density==='light'?0.5:density==='packed'?1.6:1),keepC=clamp(T/150,0.15,1)*(density==='light'?0.4:density==='packed'?1.8:1);
 const regCount=r=>S.teams.filter(t=>teamRegion(t)===r).length,made=[];
 for(const ev of circuitFor(y)){const date=`${y}-${String(ev.month).padStart(2,'0')}-${String(clamp(ev.day+Math.round(rnd(-2,2)),1,28)).padStart(2,'0')}`;if(from&&date<from)continue;
  if(ev.tier==='B'&&Math.random()>keepB)continue;if(ev.tier==='C'&&Math.random()>keepC)continue;
  const avail=ev.region==='Global'?T:regCount(ev.region);if(avail<4)continue;
  let n=ev.major?Math.min(ev.size,T-(T%2)):Math.min(ev.size,Math.max(4,Math.floor(avail*(ev.tier==='S'?0.6:ev.tier==='A'?0.45:0.4))));if(n<4)continue;
  if(ev.major&&n<ev.size){n=Math.min(16,n);}
  const fmt=ev.major&&n<ev.size?'gsl-se':ev.fmt,{stages,inv}=makeStages(fmt,n,y,ev.tier);
  const t={id:uid(),name:ev.name,tier:ev.tier,date,location:ev.location||'',lan:ev.lan,squad:null,mapPool:'',game:eraGame(y),region:ev.region,prize:ev.prize,status:'upcoming',entries:[],stages,gen:{fmt,n,inv,open:!!ev.open,lead:ev.major&&fmt==='m32'?0:(ev.lan?14:7)}};
  S.tournaments.push(t);made.push(t);}
 S.genYears=[...new Set([...(S.genYears||[]),y])];CACHE=new Map();
 made.forEach(t=>{if(dn(today())>=dn(t.date)-(t.gen.lead||0))genInvite(t,true);});
 if(!quiet&&made.length){const tot=made.reduce((a,t)=>a+(+t.prize||0),0),big=made.slice().sort((a,b)=>b.prize-a.prize)[0];
  addNews(`The ${y} calendar is out: ${made.length} events and ${money(tot)} in prize money. The biggest: ${big.name} (${money(big.prize)}).`,'season');}
 return made;}
/** How likely a team at position i in the rankings is to take an invite, by tier: top teams skip small events. */
function inviteOdds_(tier,i,open){if(open)return 0.85;if(tier==='S'||tier==='Major')return 0.97;if(tier==='A')return i<4?0.45:0.9;if(tier==='B')return i<8?0.08:i<20?0.55:0.9;return i<16?0.03:i<30?0.4:0.9;}
/** Sends a generated event's invites from the rankings. Events that can't get 4 teams are called off. */
function genInvite(t,quiet){const g=t.gen;if(!g||t.invited||t.entries.length||t.status!=='upcoming')return;
 if(isMajor(t)&&majorFormatOk(t))return; // Valve's regional invites handle these
 const reg=t.region&&t.region!=='Global'?t.region:null,list=vrs(today()).filter(r=>{const T=tm(r.id);return T&&canEnter(T,t)&&(!reg||teamRegion(T)===reg);});
 const need=g.inv.reduce((a,b)=>a+b,0),pick_=[];
 list.forEach((r,i)=>{if(pick_.length<need&&Math.random()<inviteOdds_(t.tier,i,g.open))pick_.push(r.id);});
 if(pick_.length<need)for(const r of list){if(pick_.length>=need)break;if(!pick_.includes(r.id))pick_.push(r.id);}
 let n=pick_.length;if(n<4){S.tournaments=S.tournaments.filter(x=>x!==t);if(!quiet&&t.tier!=='C')addNews(`${t.name} is called off: not enough teams could make it`,'info');return;}
 if(n<need){n-=n%2;const re=makeStages(g.fmt.startsWith('m')?'gsl-se':g.fmt,n,yr(t.date),t.tier);t.stages=re.stages;g.inv=re.inv;g.n=n;}
 const ord=pick_.slice(0,n).sort((a,b)=>vrsOrder(a,today())-vrsOrder(b,today()));
 // the best teams go straight into later stages (e.g. Legends), the rest start at the beginning
 const entries=[];let k=0;for(let si=g.inv.length-1;si>=0;si--){for(let j=0;j<g.inv[si]&&k<ord.length;j++)entries.push({teamId:ord[k++],stage:si});}
 t.entries=entries.sort((a,b)=>vrsOrder(a.teamId,today())-vrsOrder(b.teamId,today()));t.invited=today();CACHE=new Map();
 if(!quiet&&(t.tier==='S'||t.tier==='Major'))addNews(`${t.name}: ${t.entries.length} teams confirmed, led by ${t.entries.slice(0,3).map(e=>tname(e.teamId)).join(', ')}`,'info');}
function calendarTick(iso){for(const t of [...S.tournaments]){if(t.gen&&!t.invited&&t.status==='upcoming'&&dn(iso)>=dn(t.date)-(t.gen.lead||0))genInvite(t);}
 // next year's calendar is announced in October
 if(S.settings.autoCalendar!==false&&iso.slice(5)==='10-01'){const ny=yr(iso)+1;if(!(S.genYears||[]).includes(ny)&&!S.tournaments.some(t=>yr(t.date)===ny))generateCalendar(ny);}}
/** A one-line picture of an era's circuit, for the generate dialog. */
function circuitSummary(y){const c=circuitFor(y),tot=c.reduce((a,e)=>a+e.prize,0),by=k=>c.filter(e=>e.tier===k).length,top=c.slice().sort((a,b)=>b.prize-a.prize).slice(0,3);
 return{count:c.length,total:tot,tiers:{Major:by('Major'),S:by('S'),A:by('A'),B:by('B'),C:by('C')},top};}
