/* ---------- procedural player portraits ----------
 * A portrait is a set of choices (skin, face shape, eyes, brows, nose, mouth, hair and colour, facial hair, glasses, headset, hat, background),
 * dressed in the jersey of the team the player is on: the team's colours, one of many jersey designs and collars, the team logo on the chest,
 * seams, folds and a made-up sponsor. Free agents wear a plain tee or hoodie. */
const SKINS=['#fbe0cf','#f5d0b5','#eebd9b','#e0a982','#d29a6f','#c08458','#a86f45','#8d5a36','#74472a','#5c3820','#4a2c19','#3b2214'];
const HAIR_COL=[['Black','#141110'],['Dark brown','#2e1d14'],['Brown','#4f3220'],['Light brown','#7a5332'],['Dark blonde','#a5814d'],['Blonde','#d8b56c'],['Platinum','#ece0c0'],['Ginger','#b4531f'],['Auburn','#7c2f1c'],['Grey','#9a9a9a'],['White','#e8e8e8'],['Blue','#2f6fd6'],['Pink','#e0569a'],['Green','#2fa36a'],['Purple','#7b4bd1'],['Red','#c82f2f']];
const HAIR_M=['buzz','crew','fade','sidepart','quiff','spiky','curly','afro','slick','mullet','mohawk','bald','bowl','messy','manbun','long','undercut','waves','cornrows','dreads','flow','pompadour','frenchcrop','twists'];
const HAIR_F=['longstraight','ponytail','bun','bob','pixie','braids','wavy','spacebuns','long','curly','afro','sidepart','undercut','shag','highpony','twists'];
const FACES=['oval','round','square','long','heart','diamond'];
const EYES=['round','almond','narrow','sleepy','wide','hooded'];
const BROWS=['straight','arched','thick','angled','thin','bushy','flat'];
const NOSES=['small','wide','button','long','hooked','line'];
const MOUTHS=['smile','neutral','smirk','grin','frown','open','tight'];
const BEARDS=['none','stubble','goatee','mustache','full','chinstrap','soul','vandyke','short','heavystubble'];
const GLASSES=['none','round','rect','sport','aviator','thick'];
const HEADSETS=['none','over','overMic','neck','earbuds'];
const HATS=['none','beanie','capBack','cap','headband','bucket'];
const BGS=['team','glow','stripes','split','plain','grid','spot','dark'];
const JERSEYS=['solid','raglan','sash','chevron','band','pinstripe','sidepanel','fade','shards','halftone','split','yoke','hoops','camo','sleeves','gradientSlash'];
const COLLARS=['crew','vneck','polo','zip','highneck','mandarin'];
const EYECOL=['#3d2a1c','#5a3b22','#2f5f8a','#4f7c3a','#6b6b6b','#1d1a18','#8a6a2b'];
const SPONSOR_A=['NO','VEX','KAL','ZEN','TRI','OX','LUM','SAR','KOR','DRA','VEL','QUA','NEX','ORA','PYR','ZY','MER','TAL','BRI','HEX'];
const SPONSOR_B=['RA','TEK','ON','IX','LO','DA','NOVA','ZA','LYN','CORE','VO','RIX','MAX','TA','ON','ZEN','NET','LAB','FY','GO'];
/** Skin shades likely for a player's nationality (any shade can still come up). */
function skinRange(c){const g=NAME_GROUP[lc(c||'')]||'';if(/nordic|finnish|cis|polish|baltic|czsk|uk|german|benelux|hungarian/.test(g))return[0,4];if(/french|iberian|italian|balkan|namerica|oceania/.test(g))return[0,7];
 if(/turkish|israeli|menaar|central|kz|mongolian/.test(g))return[2,7];if(/brazil|latam/.test(g))return[1,10];if(/chinese|korean|japanese/.test(g))return[0,4];if(/sea|southasia/.test(g))return[3,9];if(/african/.test(g))return[7,11];return[0,11];}
/** A fresh, random look for a player. */
function randomLook(p,r=Math.random){const pk=a=>a[Math.floor(r()*a.length)],f=gOf(p)==='f',age=ageOf(p)||22,[s0,s1]=skinRange(p.country);
 const sk=r()<0.9?s0+Math.floor(r()*(s1-s0+1)):Math.floor(r()*SKINS.length);
 let hc=r()<0.88?Math.floor(r()*(sk>=7?2:sk>=4?4:9)):Math.floor(r()*HAIR_COL.length);if(age>=33&&r()<0.35)hc=9;
 return{v:1,skin:sk,face:pk(FACES),eyes:pk(EYES),eyeCol:sk>=5?r()<0.85?0:Math.floor(r()*EYECOL.length):Math.floor(r()*EYECOL.length),brows:pk(BROWS),nose:pk(NOSES),mouth:pk(MOUTHS),
  hair:f?pk(HAIR_F):(age>=32&&r()<0.18?'bald':pk(HAIR_M)),hairCol:hc,beard:f?'none':(age<18?(r()<0.8?'none':'stubble'):r()<0.45?'none':pk(BEARDS)),
  glasses:r()<0.16?pk(GLASSES.slice(1)):'none',headset:r()<0.3?pk(HEADSETS.slice(1)):'none',hat:r()<0.12?pk(HATS.slice(1)):'none',bg:pk(BGS),jersey:pk(JERSEYS),collar:pk(COLLARS),
  freckles:r()<0.1,mole:r()<0.08,earring:r()<(f?0.45:0.12),scar:r()<0.04,blush:f?r()<0.5:r()<0.08,lips:f&&r()<0.5,sponsor:pk(SPONSOR_A)+pk(SPONSOR_B),logoPos:r()<0.6?'chest':'center',hoodie:r()<0.4,seed:Math.floor(r()*1e6)};}
const lookOf=p=>p.look||randomLook(p,rng32(hashS('look'+p.id)));
const shade=(hex,amt)=>{const[h,s,l]=hexToHsl(hex);return hsl(h,s,l+amt);};
/** The player's portrait in their current jersey (or any team's, for history). */
function portrait(p,size=96,teamId){if(!p)return'';const L=lookOf(p),T=tm(teamId===undefined?p.teamId:teamId),id='pf'+(++SVG_N),f=gOf(p)==='f',age=ageOf(p)||22;
 const sk=SKINS[clamp(L.skin|0,0,SKINS.length-1)],skD=shade(sk,-10),skL=shade(sk,6),hcol=(HAIR_COL[L.hairCol]||HAIR_COL[0])[1],hD=shade(hcol,-8),R=rng32(L.seed||1);
 const pal=T?logoPalette(T):{P:hsl((L.seed%360),15,38),S:hsl((L.seed%360),12,24),A:'#e9e9e9',O:'#111'};
 // ---- background
 const bgs={team:`<rect width="120" height="150" fill="${T?pal.P:'#5b6472'}"/><rect width="120" height="150" fill="url(#${id}bg)"/>`,glow:`<rect width="120" height="150" fill="${T?shade(pal.P,-18):'#2c3038'}"/><circle cx="60" cy="58" r="58" fill="${T?pal.S:'#8a94a6'}" opacity=".45"/>`,
  stripes:`<rect width="120" height="150" fill="${T?shade(pal.P,-12):'#3a3f48'}"/>${[0,1,2,3,4,5].map(i=>`<path d="M${-40+i*36} 150 L${20+i*36} 0 H${32+i*36} L${-28+i*36} 150 Z" fill="${T?pal.S:'#59606d'}" opacity=".35"/>`).join('')}`,
  split:`<rect width="120" height="150" fill="${T?pal.P:'#4a515e'}"/><path d="M0 150 L120 40 V150 Z" fill="${T?pal.S:'#2e333c'}" opacity=".8"/>`,plain:`<rect width="120" height="150" fill="#d9dce2"/>`,
  grid:`<rect width="120" height="150" fill="${T?shade(pal.P,-25):'#22252b'}"/>${Array.from({length:9},(_,i)=>`<path d="M${i*15} 0 V150 M0 ${i*18} H120" stroke="${T?pal.A:'#fff'}" stroke-width=".6" opacity=".18"/>`).join('')}`,
  spot:`<rect width="120" height="150" fill="#14161b"/><ellipse cx="60" cy="40" rx="60" ry="70" fill="${T?pal.P:'#596273'}" opacity=".55"/>`,dark:`<rect width="120" height="150" fill="#101216"/><rect width="120" height="150" fill="url(#${id}bg)" opacity=".5"/>`};
 const defs=`<linearGradient id="${id}bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".18"/><stop offset="1" stop-color="#000" stop-opacity=".35"/></linearGradient>
  <linearGradient id="${id}sh" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#000" stop-opacity=".32"/><stop offset=".22" stop-color="#000" stop-opacity="0"/><stop offset=".78" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".32"/></linearGradient>
  <linearGradient id="${id}fd" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${pal.P}"/><stop offset="1" stop-color="${pal.S}"/></linearGradient>
  <clipPath id="${id}b"><path d="M2 152 C4 126 18 112 40 106 L50 104 Q60 112 70 104 L80 106 C102 112 116 126 118 152 Z"/></clipPath>
  <radialGradient id="${id}fc" cx=".42" cy=".38" r=".75"><stop offset="0" stop-color="${skL}"/><stop offset=".7" stop-color="${sk}"/><stop offset="1" stop-color="${skD}"/></radialGradient>`;
 // ---- hair behind the head
 const back={long:`<path d="M34 54 C30 80 30 104 38 116 H82 C90 104 90 80 86 54 Z" fill="${hcol}"/>`,longstraight:`<path d="M33 52 C30 84 30 108 36 122 H84 C90 108 90 84 87 52 Z" fill="${hcol}"/>`,wavy:`<path d="M32 52 C26 72 34 84 28 98 C26 110 34 120 40 122 H80 C86 120 94 110 92 98 C86 84 94 72 88 52 Z" fill="${hcol}"/>`,
  braids:`<path d="M34 56 V118 H44 V60 Z M76 60 V118 H86 V56 Z" fill="${hcol}"/>${[64,74,84,94,104,114].map(y=>`<path d="M34 ${y} H44 M76 ${y} H86" stroke="${hD}" stroke-width="1.4"/>`).join('')}`,
  afro:`<circle cx="60" cy="54" r="36" fill="${hcol}"/>`,ponytail:`<path d="M78 50 C96 60 94 92 86 108 C84 96 80 80 74 62 Z" fill="${hcol}"/>`,highpony:`<path d="M60 22 C82 14 92 36 84 70 C80 54 74 40 62 34 Z" fill="${hcol}"/>`,
  mullet:`<path d="M38 60 C36 84 40 98 46 104 H74 C80 98 84 84 82 60 Z" fill="${hcol}"/>`,bob:`<path d="M32 50 C28 70 30 86 34 92 H86 C90 86 92 70 88 50 Z" fill="${hcol}"/>`,dreads:Array.from({length:10},(_,i)=>`<rect x="${32+i*5.6}" y="48" width="4.6" height="${50+(i%3)*8}" rx="2.3" fill="${i%2?hcol:hD}"/>`).join(''),
  shag:`<path d="M32 52 C28 74 34 92 38 100 L46 94 L52 102 L60 96 L68 102 L74 94 L82 100 C86 92 92 74 88 52 Z" fill="${hcol}"/>`,flow:`<path d="M36 56 C34 76 38 92 42 96 H78 C82 92 86 76 84 56 Z" fill="${hcol}"/>`,curly:f?`<g fill="${hcol}">${Array.from({length:14},(_,i)=>`<circle cx="${34+(i%7)*8.6}" cy="${70+Math.floor(i/7)*16}" r="8"/>`).join('')}</g>`:'',
  manbun:`<circle cx="60" cy="26" r="9" fill="${hcol}"/>`,spacebuns:`<circle cx="40" cy="30" r="10" fill="${hcol}"/><circle cx="80" cy="30" r="10" fill="${hcol}"/>`,bun:`<circle cx="60" cy="22" r="11" fill="${hcol}"/>`,twists:f?Array.from({length:8},(_,i)=>`<rect x="${34+i*7}" y="50" width="5" height="${44+(i%2)*10}" rx="2.5" fill="${hcol}"/>`).join(''):''}[L.hair]||'';
 // ---- jersey
 const J=L.jersey,c1=T?pal.P:(L.hoodie?'#4b515c':'#cfd2d8'),c2=T?pal.S:(L.hoodie?'#3b4049':'#b9bdc5'),c3=T?pal.A:'#eeeeee';
 const shards=Array.from({length:6},()=>{const x=R()*120,y=104+R()*46;return`<path d="M${x} ${y} L${x+14+R()*20} ${y-10-R()*14} L${x+8+R()*26} ${y+12+R()*10} Z" fill="${R()<0.5?c2:c3}" opacity="${(0.35+R()*0.4).toFixed(2)}"/>`;}).join('');
 const design=!T?'':({solid:'',raglan:`<path d="M0 150 C2 124 16 110 38 106 L50 128 L40 152 Z M120 150 C118 124 104 110 82 106 L70 128 L80 152 Z" fill="${c2}"/>`,sash:`<path d="M20 104 L40 102 L104 152 H78 Z" fill="${c2}"/><path d="M28 103 L33 103 L92 152 H86 Z" fill="${c3}" opacity=".8"/>`,
  chevron:`<path d="M0 118 L60 140 L120 118 V130 L60 152 L0 130 Z" fill="${c2}"/>`,band:`<rect y="126" width="120" height="10" fill="${c2}"/><rect y="136" width="120" height="2.5" fill="${c3}"/>`,pinstripe:Array.from({length:14},(_,i)=>`<rect x="${i*9}" y="100" width="1.4" height="52" fill="${c2}" opacity=".75"/>`).join(''),
  sidepanel:`<path d="M0 152 L6 116 L20 110 L28 152 Z M120 152 L114 116 L100 110 L92 152 Z" fill="${c2}"/><path d="M28 152 L22 112 M92 152 L98 112" stroke="${c3}" stroke-width="1.6"/>`,fade:`<rect y="100" width="120" height="52" fill="url(#${id}fd)" opacity=".9"/>`,shards,
  halftone:Array.from({length:60},(_,i)=>{const x=(i%12)*10+5,y=106+Math.floor(i/12)*9;return`<circle cx="${x}" cy="${y}" r="${(0.6+(y-104)/20).toFixed(1)}" fill="${c2}"/>`;}).join(''),split:`<rect x="60" y="100" width="60" height="52" fill="${c2}"/>`,
  yoke:`<path d="M0 118 C20 112 40 116 60 120 C80 116 100 112 120 118 V100 H0 Z" fill="${c2}"/><path d="M0 118 C20 112 40 116 60 120 C80 116 100 112 120 118" stroke="${c3}" stroke-width="1.6" fill="none"/>`,
  hoops:[116,128,140].map(y=>`<rect y="${y}" width="120" height="6" fill="${c2}"/>`).join(''),camo:Array.from({length:12},()=>`<ellipse cx="${(R()*120).toFixed(0)}" cy="${(106+R()*46).toFixed(0)}" rx="${(6+R()*10).toFixed(0)}" ry="${(3+R()*6).toFixed(0)}" fill="${R()<0.5?c2:shade(c1,-12)}" opacity=".8" transform="rotate(${(R()*60-30).toFixed(0)} 60 128)"/>`).join(''),
  sleeves:`<path d="M0 150 C2 128 10 116 26 110 L30 152 Z M120 150 C118 128 110 116 94 110 L90 152 Z" fill="${c2}"/><path d="M28 152 L25 112 M92 152 L95 112" stroke="${c3}" stroke-width="2"/>`,
  gradientSlash:`<path d="M-10 152 L70 100 H120 V112 L36 152 Z" fill="${c2}" opacity=".85"/><path d="M36 152 L120 112 V118 L48 152 Z" fill="${c3}" opacity=".7"/>`}[J]||'');
 const collarFill=T?c2:shade(c1,-10),coll={crew:`<path d="M46 104 Q60 118 74 104" fill="none" stroke="${collarFill}" stroke-width="5" stroke-linecap="round"/>`,
  vneck:`<path d="M46 103 L60 124 L74 103" fill="none" stroke="${collarFill}" stroke-width="4.5" stroke-linejoin="round" stroke-linecap="round"/><path d="M49 104 L60 120 L71 104 Z" fill="${skD}"/>`,
  polo:`<path d="M44 102 L58 112 L52 122 Z M76 102 L62 112 L68 122 Z" fill="${collarFill}" stroke="#0004" stroke-width=".8"/><path d="M60 112 V128" stroke="#0005" stroke-width="1"/><circle cx="60" cy="118" r="1.1" fill="#0006"/><circle cx="60" cy="124" r="1.1" fill="#0006"/>`,
  zip:`<path d="M46 100 Q60 108 74 100 L73 108 Q60 114 47 108 Z" fill="${collarFill}"/><path d="M60 110 V152" stroke="#0005" stroke-width="1.6" stroke-dasharray="1.4 1"/><rect x="58.4" y="110" width="3.2" height="6" rx="1" fill="#bbb"/>`,
  highneck:`<path d="M46 96 H74 V106 Q60 112 46 106 Z" fill="${collarFill}"/>`,mandarin:`<path d="M46 100 Q60 110 74 100 V106 Q60 116 46 106 Z" fill="${collarFill}"/><path d="M60 108 V120" stroke="#0004"/>`}[L.collar]||'';
 const hood=!T&&L.hoodie?`<path d="M30 112 C30 96 44 90 60 92 C76 90 90 96 90 112 C82 104 72 102 60 104 C48 102 38 104 30 112 Z" fill="${shade(c1,-8)}"/><path d="M54 108 V126 M66 108 V126" stroke="#ddd" stroke-width="1.4"/>`:'';
 const sponsor=T?`<text x="60" y="${L.logoPos==='chest'?141:144}" text-anchor="middle" font-family="'Arial Black',Impact,sans-serif" font-size="8" fill="${c3}" letter-spacing=".6" opacity=".92">${esc(L.sponsor||'NOVATEK')}</text>`:'';
 const logo=T?(L.logoPos==='chest'?`<g transform="translate(70 112)">${logoSVG(T,15)}</g>`:`<g transform="translate(51.5 114)">${logoSVG(T,17)}</g>`):'';
 const seams=`<path d="M38 106 C34 120 32 136 31 152 M82 106 C86 120 88 136 89 152" fill="none" stroke="#000" stroke-opacity=".22" stroke-width=".9" stroke-dasharray="1.6 1.2"/><path d="M44 132 C50 136 56 135 60 132 M66 142 C72 145 78 144 84 140" fill="none" stroke="#000" stroke-opacity=".14" stroke-width="1.2"/>`;
 const body=`<g clip-path="url(#${id}b)"><rect y="98" width="120" height="54" fill="${c1}"/>${design}${seams}<rect y="98" width="120" height="54" fill="url(#${id}sh)"/></g>${hood}${coll}${logo}${sponsor}`;
 // ---- head
 const faceD={oval:'M60 38 C76 38 82 52 82 66 C82 82 72 94 60 94 C48 94 38 82 38 66 C38 52 44 38 60 38 Z',round:'M60 39 C78 39 84 54 84 67 C84 84 72 93 60 93 C48 93 36 84 36 67 C36 54 42 39 60 39 Z',
  square:'M60 38 C76 38 82 48 82 62 V76 C82 86 72 93 60 93 C48 93 38 86 38 76 V62 C38 48 44 38 60 38 Z',long:'M60 36 C75 36 80 50 80 64 C80 84 71 96 60 96 C49 96 40 84 40 64 C40 50 45 36 60 36 Z',
  heart:'M60 38 C78 38 83 52 82 64 C81 78 70 92 60 94 C50 92 39 78 38 64 C37 52 42 38 60 38 Z',diamond:'M60 37 C72 37 80 48 82 62 C83 74 74 88 60 95 C46 88 37 74 38 62 C40 48 48 37 60 37 Z'}[L.face]||'';
 const ears=`<ellipse cx="37.5" cy="68" rx="4.5" ry="7" fill="${sk}"/><ellipse cx="82.5" cy="68" rx="4.5" ry="7" fill="${sk}"/><path d="M36 65 q2 3 0 6 M84 65 q-2 3 0 6" stroke="${skD}" stroke-width="1" fill="none"/>${L.earring?`<circle cx="37" cy="76" r="1.4" fill="#e6c25a"/><circle cx="83" cy="76" r="1.4" fill="#e6c25a"/>`:''}`;
 const neck=`<path d="M51 86 V104 Q60 110 69 104 V86 Z" fill="${skD}"/><path d="M51 96 Q60 102 69 96" stroke="#000" stroke-opacity=".12" fill="none"/>`;
 const ec=EYECOL[L.eyeCol%EYECOL.length],eye=(x)=>({round:`<circle cx="${x}" cy="65" r="3.4" fill="#fff"/><circle cx="${x}" cy="65.3" r="2.1" fill="${ec}"/><circle cx="${x}" cy="65.3" r="1" fill="#111"/>`,
  almond:`<path d="M${x-4.5} 65 Q${x} 61.5 ${x+4.5} 65 Q${x} 68 ${x-4.5} 65 Z" fill="#fff"/><circle cx="${x}" cy="65" r="1.9" fill="${ec}"/><circle cx="${x}" cy="65" r=".9" fill="#111"/>`,
  narrow:`<path d="M${x-4.5} 65 Q${x} 63 ${x+4.5} 65 Q${x} 66.6 ${x-4.5} 65 Z" fill="#fff"/><circle cx="${x}" cy="65" r="1.4" fill="${ec}"/>`,
  sleepy:`<path d="M${x-4.2} 65 Q${x} 62.5 ${x+4.2} 65 Q${x} 67.6 ${x-4.2} 65 Z" fill="#fff"/><circle cx="${x}" cy="65.6" r="1.8" fill="${ec}"/><path d="M${x-4.4} 64.6 Q${x} 62.2 ${x+4.4} 64.6" stroke="${skD}" stroke-width="2" fill="none"/>`,
  wide:`<ellipse cx="${x}" cy="65" rx="4.4" ry="3.4" fill="#fff"/><circle cx="${x}" cy="65" r="2.2" fill="${ec}"/><circle cx="${x}" cy="65" r="1" fill="#111"/><circle cx="${x+0.8}" cy="64.2" r=".5" fill="#fff"/>`,
  hooded:`<path d="M${x-4.4} 65.4 Q${x} 63 ${x+4.4} 65.4 Q${x} 67.6 ${x-4.4} 65.4 Z" fill="#fff"/><circle cx="${x}" cy="65.6" r="1.8" fill="${ec}"/><path d="M${x-5} 63.6 Q${x} 61.6 ${x+5} 64" stroke="${skD}" stroke-width="1.6" fill="none"/>`}[L.eyes]||'')+(f?`<path d="M${x-4.6} 64.4 l-1.4 -1.2 M${x+4.6} 64.4 l1.4 -1.2" stroke="#111" stroke-width=".8"/>`:'');
 const bc=L.hair==='bald'?shade(hcol,10):hD,brow=(x,s)=>({straight:`<path d="M${x-5} 59 H${x+5}" stroke="${bc}" stroke-width="1.8" stroke-linecap="round"/>`,arched:`<path d="M${x-5} 60 Q${x} 56.4 ${x+5} 59.4" stroke="${bc}" stroke-width="1.7" fill="none" stroke-linecap="round"/>`,
  thick:`<path d="M${x-5.4} 59.6 Q${x} 57 ${x+5.4} 59" stroke="${bc}" stroke-width="2.8" fill="none" stroke-linecap="round"/>`,angled:`<path d="M${x-5*s} ${58} L${x+5*s} ${60.6}" stroke="${bc}" stroke-width="2" stroke-linecap="round"/>`,
  thin:`<path d="M${x-5} 59.4 Q${x} 57.6 ${x+5} 59.2" stroke="${bc}" stroke-width="1" fill="none"/>`,bushy:`<path d="M${x-5.6} 60 Q${x} 56 ${x+5.6} 59.6" stroke="${bc}" stroke-width="3.4" fill="none" stroke-linecap="round" opacity=".9"/>`,flat:`<path d="M${x-5} 59.8 H${x+5}" stroke="${bc}" stroke-width="2.4" stroke-linecap="round"/>`}[L.brows]||'');
 const nose={small:`<path d="M60 67 Q58.5 73 60 74.4 Q61.6 74.6 62.4 73.6" stroke="${skD}" stroke-width="1.3" fill="none"/>`,wide:`<path d="M57 73.6 Q60 76 63 73.6 M60 66 V72" stroke="${skD}" stroke-width="1.4" fill="none"/>`,button:`<circle cx="60" cy="73" r="2.4" fill="${skD}" opacity=".55"/>`,
  long:`<path d="M60 64 Q58.4 74 59 76 Q61 77 62.6 75.6" stroke="${skD}" stroke-width="1.3" fill="none"/>`,hooked:`<path d="M59 64 Q63 70 61.6 75 Q60 76.4 58 75.2" stroke="${skD}" stroke-width="1.4" fill="none"/>`,line:`<path d="M60 67 V74" stroke="${skD}" stroke-width="1.2"/>`}[L.nose]||'';
 const lip=L.lips?'#b5484f':shade(sk,-22),mouth={smile:`<path d="M54 81 Q60 85.4 66 81" stroke="${lip}" stroke-width="1.8" fill="none" stroke-linecap="round"/>`,neutral:`<path d="M54.6 82 H65.4" stroke="${lip}" stroke-width="1.7" stroke-linecap="round"/>`,smirk:`<path d="M54.6 82.4 Q61 83.6 66 80" stroke="${lip}" stroke-width="1.7" fill="none" stroke-linecap="round"/>`,
  grin:`<path d="M53.6 80.6 Q60 87.6 66.4 80.6 Z" fill="#fff" stroke="${lip}" stroke-width="1.4" stroke-linejoin="round"/>`,frown:`<path d="M55 83.4 Q60 80.6 65 83.4" stroke="${lip}" stroke-width="1.7" fill="none" stroke-linecap="round"/>`,open:`<ellipse cx="60" cy="82" rx="4" ry="2.6" fill="#5a1f24"/>`,tight:`<path d="M56 82 H64" stroke="${lip}" stroke-width="1.2" stroke-linecap="round"/>`}[L.mouth]||'';
 const bd=hD,beard={none:'',stubble:`<path d="M42 76 C44 88 52 94 60 94 C68 94 76 88 78 76 C74 84 68 88 60 88 C52 88 46 84 42 76 Z" fill="${bd}" opacity=".3"/>`,heavystubble:`<path d="M40 70 C42 88 52 95 60 95 C68 95 78 88 80 70 C76 82 70 88 60 88 C50 88 44 82 40 70 Z" fill="${bd}" opacity=".5"/>`,
  goatee:`<path d="M54 86 Q60 96 66 86 Q60 89 54 86 Z" fill="${bd}"/><path d="M54 79 Q60 77 66 79" stroke="${bd}" stroke-width="2.2" fill="none"/>`,mustache:`<path d="M52.6 79.6 Q60 75.6 67.4 79.6 Q60 78.4 52.6 79.6 Z" fill="${bd}" stroke="${bd}" stroke-width="1.6"/>`,
  full:`<path d="M39 66 C39 88 50 98 60 98 C70 98 81 88 81 66 C78 78 74 84 66 84 Q60 80 54 84 C46 84 42 78 39 66 Z" fill="${bd}"/><path d="M53 79 Q60 76.6 67 79" stroke="${bd}" stroke-width="2.4" fill="none"/>`,
  chinstrap:`<path d="M39 64 C40 86 50 95 60 95 C70 95 80 86 81 64 C79 82 70 90 60 90 C50 90 41 82 39 64 Z" fill="${bd}"/>`,soul:`<path d="M58 85.6 H62 L60 89.4 Z" fill="${bd}"/>`,
  vandyke:`<path d="M53.4 79.4 Q60 76.4 66.6 79.4" stroke="${bd}" stroke-width="2.4" fill="none"/><path d="M55 87 Q60 97 65 87 Q60 90 55 87 Z" fill="${bd}"/>`,short:`<path d="M41 72 C42 88 51 96 60 96 C69 96 78 88 79 72 C76 82 70 86 64 86 Q60 84 56 86 C50 86 44 82 41 72 Z" fill="${bd}" opacity=".85"/>`}[L.beard]||'';
 // ---- hair in front
 const H=hcol,front={buzz:`<path d="M38 64 C37 42 48 37 60 37 C72 37 83 42 82 64 C80 52 74 46 60 46 C46 46 40 52 38 64 Z" fill="${H}" opacity=".85"/>`,
  crew:`<path d="M37 64 C35 36 52 31 60 31 C72 31 86 37 83 64 C80 52 76 46 66 44 C58 47 48 47 42 50 C40 54 38 58 37 64 Z" fill="${H}"/>`,
  fade:`<path d="M37 64 C35 38 50 32 60 32 C72 32 85 38 83 64 C82 56 80 50 78 48 C70 44 50 44 42 48 C40 52 38 58 37 64 Z" fill="${H}"/><path d="M37 64 C37 56 38 52 41 49 L43 58 Z M83 64 C83 56 82 52 79 49 L77 58 Z" fill="${H}" opacity=".4"/>`,
  sidepart:`<path d="M36 66 C32 34 50 28 62 28 C78 28 88 40 84 66 C82 54 80 48 76 44 C66 46 52 42 46 40 C42 48 38 56 36 66 Z" fill="${H}"/><path d="M46 40 C50 34 56 31 62 30" stroke="${hD}" stroke-width="1.2" fill="none"/>`,
  quiff:`<path d="M37 62 C34 36 44 20 66 20 C82 20 88 34 84 62 C82 50 76 44 70 42 C64 46 50 44 44 48 C40 52 38 56 37 62 Z" fill="${H}"/><path d="M48 30 C56 22 70 20 78 28" stroke="${hD}" stroke-width="1.4" fill="none"/>`,
  pompadour:`<path d="M37 62 C33 30 46 16 64 16 C84 16 90 32 84 62 C82 48 78 42 72 40 C62 42 50 40 44 46 C40 50 38 56 37 62 Z" fill="${H}"/><path d="M44 30 C54 20 70 18 82 26 M46 36 C56 28 70 26 80 32" stroke="${hD}" stroke-width="1.3" fill="none"/>`,
  frenchcrop:`<path d="M37 62 C35 38 48 32 60 32 C72 32 85 38 83 62 C80 54 78 50 76 48 L40 48 C39 52 38 56 37 62 Z" fill="${H}"/><path d="M40 48 H80" stroke="${hD}" stroke-width="2"/>`,
  spiky:`<path d="M36 62 L36 44 L42 28 L46 40 L52 22 L56 38 L62 20 L66 38 L72 24 L74 40 L80 30 L84 46 L84 62 C80 50 72 46 60 46 C48 46 40 50 36 62 Z" fill="${H}"/>`,
  curly:`<g fill="${H}">${Array.from({length:11},(_,i)=>{const a=Math.PI*(1.02+i*0.096);return`<circle cx="${(60+25*Math.cos(a)).toFixed(1)}" cy="${(60+24*Math.sin(a)).toFixed(1)}" r="7.6"/>`;}).join('')}<circle cx="60" cy="38" r="9"/><circle cx="50" cy="40" r="7"/><circle cx="70" cy="40" r="7"/></g>`,
  afro:`<path d="M38 60 C38 46 48 40 60 40 C72 40 82 46 82 60 C78 52 70 48 60 48 C50 48 42 52 38 60 Z" fill="${hD}"/>`,
  slick:`<path d="M36 64 C34 40 46 30 60 30 C74 30 86 40 84 64 C80 48 72 40 60 40 C48 40 40 48 36 64 Z" fill="${H}"/><path d="M44 36 C54 32 66 32 76 36 M42 42 C54 38 66 38 78 42" stroke="${hD}" stroke-width="1.2" fill="none"/>`,
  mullet:`<path d="M37 64 C35 36 52 31 60 31 C72 31 86 37 83 64 C80 52 76 46 66 44 C58 47 48 47 42 50 C40 54 38 58 37 64 Z" fill="${H}"/>`,
  mohawk:`<path d="M38 64 C37 44 48 38 60 38 C72 38 83 44 82 64 C80 52 74 46 60 46 C46 46 40 52 38 64 Z" fill="${H}" opacity=".35"/><path d="M54 48 L52 22 L60 12 L68 22 L66 48 Z" fill="${H}"/>`,
  bald:`<ellipse cx="54" cy="44" rx="7" ry="3" fill="#fff" opacity=".25"/>`,
  bowl:`<path d="M34 68 C32 36 46 28 60 28 C74 28 88 36 86 68 L82 56 H38 Z" fill="${H}"/>`,
  messy:`<path d="M36 64 C32 40 42 28 52 30 C54 24 64 22 70 28 C80 26 88 38 84 64 C82 52 78 46 74 46 L70 40 L66 46 L60 40 L54 46 L48 42 L44 48 C40 52 38 58 36 64 Z" fill="${H}"/>`,
  manbun:`<path d="M36 64 C34 40 46 30 60 30 C74 30 86 40 84 64 C80 48 72 40 60 40 C48 40 40 48 36 64 Z" fill="${H}"/>`,
  long:`<path d="M34 70 C30 36 48 28 62 28 C80 28 90 40 86 70 C84 56 80 48 74 44 C64 46 54 42 46 40 C40 48 36 58 34 70 Z" fill="${H}"/>`,
  flow:`<path d="M35 68 C31 36 48 28 62 28 C80 28 90 40 85 68 C83 54 79 46 72 42 C62 46 50 42 44 42 C39 50 36 58 35 68 Z" fill="${H}"/>`,
  undercut:`<path d="M38 64 C37 50 40 46 44 46 L44 54 Z M82 64 C83 50 80 46 76 46 L76 54 Z" fill="${H}" opacity=".35"/><path d="M42 50 C40 30 54 24 64 24 C78 24 84 34 80 50 C72 44 52 44 42 50 Z" fill="${H}"/>`,
  waves:`<path d="M38 64 C37 42 48 37 60 37 C72 37 83 42 82 64 C80 52 74 46 60 46 C46 46 40 52 38 64 Z" fill="${H}"/><path d="M42 46 q4 -3 8 0 t8 0 t8 0 t8 0 M42 52 q4 -3 8 0 t8 0 t8 0 t8 0" stroke="${hD}" stroke-width="1" fill="none"/>`,
  cornrows:`<path d="M38 64 C37 42 48 37 60 37 C72 37 83 42 82 64 C80 52 74 46 60 46 C46 46 40 52 38 64 Z" fill="${H}"/><path d="M46 40 V52 M52 38 V48 M60 37 V47 M68 38 V48 M74 40 V52" stroke="${hD}" stroke-width="1.4"/>`,
  dreads:`<path d="M37 64 C35 36 52 31 60 31 C72 31 86 37 83 64 C80 50 72 44 60 44 C48 44 40 50 37 64 Z" fill="${H}"/>`,twists:`<path d="M37 62 C35 34 52 28 60 28 C72 28 86 34 83 62 C80 48 72 42 60 42 C48 42 40 48 37 62 Z" fill="${H}"/>${[44,50,56,62,68,74].map(x=>`<path d="M${x} 30 v14" stroke="${hD}" stroke-width="1.2"/>`).join('')}`,
  longstraight:`<path d="M34 72 C30 36 48 28 60 28 C74 28 90 36 86 72 C84 56 80 46 72 42 C64 44 58 44 60 36 C54 44 44 46 40 52 C36 58 35 64 34 72 Z" fill="${H}"/>`,
  ponytail:`<path d="M36 64 C34 38 48 30 60 30 C74 30 86 38 84 64 C80 48 72 40 60 40 C48 40 40 48 36 64 Z" fill="${H}"/>`,highpony:`<path d="M36 64 C34 38 48 30 60 30 C74 30 86 38 84 64 C80 48 72 40 60 40 C48 40 40 48 36 64 Z" fill="${H}"/>`,
  bun:`<path d="M36 64 C34 38 48 30 60 30 C74 30 86 38 84 64 C80 48 72 40 60 40 C48 40 40 48 36 64 Z" fill="${H}"/>`,spacebuns:`<path d="M36 64 C34 38 48 30 60 30 C74 30 86 38 84 64 C80 48 72 40 60 40 C48 40 40 48 36 64 Z" fill="${H}"/>`,
  bob:`<path d="M34 76 C30 38 46 28 60 28 C74 28 90 38 86 76 C84 60 82 52 78 48 C70 50 56 50 48 44 C42 52 36 62 34 76 Z" fill="${H}"/>`,
  pixie:`<path d="M37 64 C34 36 50 28 62 28 C78 28 87 38 84 62 C80 52 76 48 70 46 C62 50 50 52 44 46 C40 52 38 58 37 64 Z" fill="${H}"/>`,
  braids:`<path d="M36 64 C34 38 48 30 60 30 C74 30 86 38 84 64 C80 48 72 40 60 40 C48 40 40 48 36 64 Z" fill="${H}"/><path d="M60 30 V40" stroke="${hD}" stroke-width="1.4"/>`,
  wavy:`<path d="M34 70 C30 36 48 28 62 28 C80 28 90 40 86 70 C84 56 80 48 74 44 C66 48 52 44 46 42 C40 50 36 58 34 70 Z" fill="${H}"/>`,
  shag:`<path d="M35 68 C31 36 48 28 60 28 C76 28 90 36 85 68 C82 56 78 50 74 50 L70 44 L66 50 L60 44 L54 50 L48 44 L44 50 C40 54 37 60 35 68 Z" fill="${H}"/>`}[L.hair]||'';
 const glasses=L.glasses==='none'?'':({round:`<g fill="none" stroke="#1b1b1b" stroke-width="1.4"><circle cx="51" cy="65" r="5.4"/><circle cx="69" cy="65" r="5.4"/><path d="M56.4 65 H63.6 M45.6 64 L39 63 M74.4 64 L81 63"/></g>`,
  rect:`<g fill="none" stroke="#1b1b1b" stroke-width="1.5"><rect x="44.6" y="61" width="12.6" height="8" rx="1.6"/><rect x="62.8" y="61" width="12.6" height="8" rx="1.6"/><path d="M57.2 64 H62.8 M44.6 64 L39 63 M75.4 64 L81 63"/></g>`,
  sport:`<path d="M41 62 Q60 58 79 62 L77 68 Q69 71 62 67 H58 Q51 71 43 68 Z" fill="${T?pal.S:'#222'}" opacity=".85" stroke="#111" stroke-width="1"/>`,
  aviator:`<g stroke="#b9a46a" stroke-width="1.1"><path d="M45 61 H57 Q57 71 50 71 Q45 71 45 61 Z M63 61 H75 Q75 71 70 71 Q63 71 63 61 Z" fill="#2a2a2a" fill-opacity=".55"/><path d="M57 62 H63 M45 62 L39 61 M75 62 L81 61" fill="none"/></g>`,
  thick:`<g fill="none" stroke="#111" stroke-width="2.6"><rect x="44" y="60.6" width="13.4" height="9" rx="2.4"/><rect x="62.6" y="60.6" width="13.4" height="9" rx="2.4"/><path d="M57.4 64 H62.6 M44 64 L39 63 M76 64 L81 63"/></g>`}[L.glasses]||'');
 const hsC=T?pal.S:'#2b2d33',hsA=T?pal.A:'#777',headset=L.headset==='none'?'':({over:`<path d="M34 68 C32 34 88 34 86 68" fill="none" stroke="${hsC}" stroke-width="4.6"/><rect x="29" y="60" width="9" height="17" rx="4" fill="${hsC}"/><rect x="82" y="60" width="9" height="17" rx="4" fill="${hsC}"/><rect x="30.5" y="63" width="2.2" height="11" rx="1" fill="${hsA}"/><rect x="87.3" y="63" width="2.2" height="11" rx="1" fill="${hsA}"/>`,
  overMic:`<path d="M34 68 C32 34 88 34 86 68" fill="none" stroke="${hsC}" stroke-width="4.6"/><rect x="29" y="60" width="9" height="17" rx="4" fill="${hsC}"/><rect x="82" y="60" width="9" height="17" rx="4" fill="${hsC}"/><path d="M34 74 C38 86 46 88 52 86" stroke="${hsC}" stroke-width="2.2" fill="none"/><rect x="51" y="84" width="5" height="3.6" rx="1.8" fill="${hsA}"/>`,
  neck:`<path d="M36 100 C38 92 82 92 84 100" fill="none" stroke="${hsC}" stroke-width="4"/><rect x="30" y="94" width="10" height="13" rx="4" fill="${hsC}"/><rect x="80" y="94" width="10" height="13" rx="4" fill="${hsC}"/>`,
  earbuds:`<circle cx="37.6" cy="69" r="2.4" fill="#f2f2f2" stroke="#999" stroke-width=".6"/><circle cx="82.4" cy="69" r="2.4" fill="#f2f2f2" stroke="#999" stroke-width=".6"/>`}[L.headset]||'');
 const hatC=T?pal.P:'#2f3440',hatS=T?pal.S:'#1f232b',hat=L.hat==='none'?'':({beanie:`<path d="M35 58 C33 30 48 22 60 22 C72 22 87 30 85 58 Z" fill="${hatC}"/><rect x="34" y="50" width="52" height="10" rx="3" fill="${hatS}"/>${[40,46,52,58,64,70,76].map(x=>`<path d="M${x} 50 V60" stroke="#0003"/>`).join('')}`,
  capBack:`<path d="M36 58 C34 34 48 26 60 26 C72 26 86 34 84 58 Z" fill="${hatC}"/><path d="M40 56 Q60 50 80 56" stroke="${hatS}" stroke-width="3" fill="none"/><rect x="54" y="52" width="12" height="6" rx="2" fill="${hatS}"/>`,
  cap:`<path d="M36 56 C34 32 48 24 60 24 C72 24 86 32 84 56 Z" fill="${hatC}"/><path d="M34 56 Q60 50 90 58 Q66 66 34 58 Z" fill="${hatS}"/>${T?`<g transform="translate(53 33)">${logoSVG(T,14)}</g>`:''}`,
  headband:`<rect x="36" y="48" width="48" height="7" rx="3" fill="${hatC}"/>`,bucket:`<path d="M38 54 C38 32 48 26 60 26 C72 26 82 32 82 54 Z" fill="${hatC}"/><path d="M28 58 Q60 46 92 58 Q60 64 28 58 Z" fill="${hatS}"/>`}[L.hat]||'');
 const extras=`${L.freckles?[[48,72],[50,74],[52,71],[68,72],[70,74],[72,71]].map(([x,y])=>`<circle cx="${x}" cy="${y}" r=".7" fill="${shade(sk,-24)}"/>`).join(''):''}${L.mole?`<circle cx="69" cy="78" r=".9" fill="${shade(sk,-35)}"/>`:''}${L.scar?`<path d="M71 56 L74 64" stroke="${shade(sk,-20)}" stroke-width="1.2"/>`:''}${L.blush?`<ellipse cx="47" cy="74" rx="4" ry="2" fill="#e5767a" opacity=".22"/><ellipse cx="73" cy="74" rx="4" ry="2" fill="#e5767a" opacity=".22"/>`:''}${age>=33?`<path d="M45 70 q2 1.4 4 0 M71 70 q2 1.4 4 0" stroke="${skD}" stroke-width=".7" fill="none"/>`:''}`;
 const hideHairForHat=L.hat==='beanie'||L.hat==='cap'||L.hat==='bucket'||L.hat==='capBack';
 return`<svg class="pface" width="${size}" height="${Math.round(size*1.25)}" viewBox="0 0 120 150" role="img" aria-label="${esc(p.nick)}"><defs>${defs}</defs>${bgs[L.bg]||bgs.team}${back}${neck}${body}${ears}<path d="${faceD}" fill="url(#${id}fc)"/>${extras}${beard}${eye(51)}${eye(69)}${brow(51,1)}${brow(69,-1)}${nose}${mouth}${hideHairForHat&&!['long','longstraight','wavy','bob','braids','dreads','shag','flow'].includes(L.hair)?'':front}${glasses}${hat}${headset}</svg>`;}
