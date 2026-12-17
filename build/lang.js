/* ---------- languages ----------
 * Everyone speaks their native language (from their country), and usually some English, Russian or a neighbouring language too.
 * A team plays in the language most of its players speak well (or one you set). Players who don't speak it well lose a little in team matches.
 * Languages are learned very slowly: mostly by playing maps with a team, a little in pugs. Languages that go unused fade slowly. */
const LANGS={en:'English',ru:'Russian',uk:'Ukrainian',pt:'Portuguese',es:'Spanish',fr:'French',de:'German',nl:'Dutch',pl:'Polish',cs:'Czech',sk:'Slovak',hu:'Hungarian',ro:'Romanian',bg:'Bulgarian',
 sr:'Serbo-Croatian',sl:'Slovenian',sq:'Albanian',el:'Greek',tr:'Turkish',az:'Azerbaijani',ka:'Georgian',hy:'Armenian',et:'Estonian',lv:'Latvian',lt:'Lithuanian',da:'Danish',sv:'Swedish',no:'Norwegian',fi:'Finnish',
 is:'Icelandic',he:'Hebrew',ar:'Arabic',fa:'Persian',ur:'Urdu',hi:'Hindi',bn:'Bengali',si:'Sinhala',ne:'Nepali',zh:'Chinese',ja:'Japanese',ko:'Korean',mn:'Mongolian',vi:'Vietnamese',th:'Thai',id:'Indonesian',
 ms:'Malay',tl:'Filipino',it:'Italian',ca:'Catalan',mt:'Maltese',uz:'Uzbek'};
const C_LANG={ar:'es',cl:'es',co:'es',mx:'es',pe:'es',uy:'es',ve:'es',ec:'es',bo:'es',py:'es',cr:'es',gt:'es',pa:'es',do:'es',pr:'es',es:'es',ad:'es',br:'pt',pt:'pt',
 us:'en',ca:'en',gb:'en',ie:'en',au:'en',nz:'en',za:'en',jm:'en',tt:'en',fj:'en',pg:'en',ng:'en',ke:'en',mt:'en',sg:'en',
 ru:'ru',by:'ru',kz:'ru',kg:'ru',tj:'ru',tm:'ru',uz:'ru',md:'ro',ua:'uk',fr:'fr',be:'fr',lu:'fr',de:'de',at:'de',ch:'de',nl:'nl',pl:'pl',cz:'cs',sk:'sk',hu:'hu',ro:'ro',bg:'bg',
 rs:'sr',ba:'sr',me:'sr',hr:'sr',mk:'sr',si:'sl',al:'sq',xk:'sq',gr:'el',cy:'el',tr:'tr',az:'az',ge:'ka',am:'hy',ee:'et',lv:'lv',lt:'lt',dk:'da',fo:'da',se:'sv',no:'no',fi:'fi',is:'is',
 il:'he',eg:'ar',sa:'ar',ae:'ar',jo:'ar',lb:'ar',qa:'ar',kw:'ar',ma:'ar',tn:'ar',dz:'ar',ir:'fa',pk:'ur',in:'hi',bd:'bn',lk:'si',np:'ne',cn:'zh',tw:'zh',hk:'zh',mo:'zh',jp:'ja',kr:'ko',mn:'mn',
 vn:'vi',th:'th',id:'id',my:'ms',ph:'tl',it:'it'};
/** Languages close enough that speaking one gets you part of the way in the other. */
const LANG_NEAR={'sv|no':70,'sv|da':60,'da|no':75,'cs|sk':85,'ru|uk':85,'id|ms':80,'es|pt':40,'es|ca':70,'es|it':35,'pt|it':30,'fr|it':25,'sr|sl':55,'sr|bg':35,'ru|bg':30,'tr|az':65,'de|nl':35,'fi|et':40,'ar|mt':35,'hi|ur':80};
const nearOf=(a,b)=>LANG_NEAR[a+'|'+b]||LANG_NEAR[b+'|'+a]||0;
const nativeLang=p=>C_LANG[lc(p&&p.country||'')]||'en';
/** Typical school-and-internet English by country, and Russian around the former Soviet states (before each player's own spread). */
function langBase(c){c=lc(c||'');const g=NAME_GROUP[c]||'';const o={};
 o.en={nordic:85,finnish:80,benelux:82,german:70,uk:100,namerica:100,oceania:100,polish:55,czsk:55,baltic:62,hungarian:50,balkan:58,iberian:45,italian:42,french:42,turkish:42,israeli:75,menaar:48,cis:28,kz:25,central:15,brazil:35,latam:38,chinese:25,korean:35,japanese:22,sea:55,southasia:58,mongolian:25,african:65}[g]??45;
 if(['ua','by','kz','kg','tj','tm','uz','md','ge','am','az','lv','ee','lt','mn'].includes(c))o.ru={ua:90,by:95,kz:92,kg:85,tj:80,tm:80,uz:80,md:65,ge:45,am:60,az:50,lv:50,ee:35,lt:35,mn:30}[c];
 if(['ma','tn','dz','lb'].includes(c))o.fr=60;if(c==='fi')o.sv=30;if(c==='ca')o.fr=25;if(c==='be')o.nl=40;if(c==='ch')o.fr=35;if(c==='pr')o.en=55;return o;}
/** A player's languages (0–100, native not stored), set up once from their country with some personal spread. */
function langsOf(p){if(p.langs)return p.langs;const r=rng32(hashS('lang'+p.id)),b=langBase(p.country),nat=nativeLang(p),o={};
 for(const k in b){if(k===nat)continue;o[k]=Math.round(clamp(b[k]+(r()-0.5)*40,0,96));}
 p.langs=o;p.langBase={...o};p.langApt=+(0.7+r()*0.6).toFixed(2);return o;}
/** How well p speaks l, 0–100. */
function fluency(p,l){if(!p||!l)return 0;const nat=nativeLang(p);if(l===nat)return 100;const own=langsOf(p)[l]||0;return Math.max(own,nearOf(nat,l));}
/** The language a team plays in: set by you, or the one most of its players speak well (international squads end up in English). */
function teamLang(T){if(!T)return null;if(T.lang)return T.lang;const k='tl'+T.id;if(CACHE.has(k))return CACHE.get(k);
 const ids=starters(T).length?starters(T):T.roster,ps=ids.map(pl).filter(Boolean);if(!ps.length)return'en';
 const cand=[...new Set([...ps.map(nativeLang),'en'])];let best='en',bs=-1;
 for(const l of cand){const fl=ps.map(p=>fluency(p,l)),n=fl.filter(v=>v>=70).length,sum=fl.reduce((a,b)=>a+b,0),sc=n*1000+sum+(l==='en'?1:0);if(sc>bs){bs=sc;best=l;}}
 CACHE.set(k,best);return best;}
/** What poor comms cost a player in a team match (duel-strength units): nothing from 70% fluency up, about 10 skill points at zero. */
function commsHit(pid,teamId){const p=pl(pid),T=teamId&&tm(teamId);if(!p||!T)return 0;const f=fluency(p,teamLang(T));return f>=70?0:(70-f)/70*0.045;}
/** Pug exposure: who you played next to. Counted per game, learned once a month. */
function pugLangExposure(side){const nats=side.map(id=>pl(id)).filter(Boolean).map(nativeLang),mixed=new Set(nats).size>1;
 side.forEach(id=>{const p=pl(id);if(!p)return;const nat=nativeLang(p),ex=p.langEx||(p.langEx={});nats.forEach(l=>{if(l!==nat)ex[l]=(ex[l]||0)+1;});if(mixed&&nat!=='en')ex.en=(ex.en||0)+1;});}
/** Monthly: learning from team maps (the main way), a little from pugs, and slow fading of languages not used for 3+ months. */
function langMonth(p,maps,ym){const L=langsOf(p),nat=nativeLang(p),use=p.langUse||(p.langUse={}),a=ageOf(p)||22,ageF=a<20?1.25:a<25?1.1:a<30?0.9:0.7,apt=+p.langApt||1;
 const T=p.teamId&&tm(p.teamId);if(T){const l=teamLang(T);if(l&&l!==nat){use[l]=ym;if(maps>0){const cur=L[l]||0,g=maps*0.1*apt*ageF*Math.max(0.15,1-cur/110);L[l]=+clamp(cur+g,0,100).toFixed(2);}}}
 const ex=p.langEx||{};for(const l in ex){if(l===nat)continue;use[l]=ym;const cur=L[l]||0,g=Math.min(0.6,ex[l]*0.003)*apt*ageF*Math.max(0.1,1-cur/100);L[l]=+clamp(cur+g,0,100).toFixed(2);}p.langEx={};
 const base=p.langBase||{},mo=k=>{const [y,m]=k.split('-').map(Number),[Y,M]=ym.split('-').map(Number);return(Y-y)*12+(M-m);};
 for(const l in L){if(l===nat)continue;const last=use[l];if(last&&mo(last)<3)continue;if(!last&&(base[l]||0)>=L[l])continue;const floor=(base[l]||0)*0.8;if(L[l]>floor)L[l]=+Math.max(floor,L[l]-(l==='en'?0.2:0.4)).toFixed(2);}}
const langName=l=>LANGS[l]||String(l||'').toUpperCase();
/** Chips for a player page: native first, then the rest by fluency. */
function langChips(p){const nat=nativeLang(p),L=langsOf(p),list=Object.entries(L).filter(([l,v])=>l!==nat&&v>=8).sort((a,b)=>b[1]-a[1]).slice(0,5);
 const T=p.teamId&&tm(p.teamId),tl=T&&teamLang(T),tf=tl?fluency(p,tl):100;
 return`<div class="langs small"><span class="lchip nat" title="Native">${esc(langName(nat))}</span>${list.map(([l,v])=>`<span class="lchip" title="${esc(langName(l))}: ${Math.round(v)}%"><i style="width:${Math.round(v)}%"></i>${esc(langName(l))} ${Math.round(v)}%</span>`).join('')}
 ${T&&tf<70?`<span class="pill" style="color:var(--hot)" title="${esc(T.name)} plays in ${esc(langName(tl))}. Below 70% fluency costs a little in team matches; it improves slowly with every map played together.">Comms: ${Math.round(tf)}% ${esc(langName(tl))}</span>`:''}</div>`;}
