/* ---------- team logos, esports style ----------
 * Real CS orgs use a bold mark: an angular mascot head, a sharp lettermark or a simple symbol, in two or three flat colours with a heavy outline.
 * A logo is: what it shows (mascot / letters / symbol), which one, an outline style, and an accent colour. Teams without saved choices get a stable one from their id. */
let SVG_N=0;
const hexToHsl=h=>{h=String(h||'#777').replace('#','');if(h.length===3)h=h.split('').map(c=>c+c).join('');const r=parseInt(h.slice(0,2),16)/255,g=parseInt(h.slice(2,4),16)/255,b=parseInt(h.slice(4,6),16)/255,mx=Math.max(r,g,b),mn=Math.min(r,g,b);let H=0,S_=0;const L=(mx+mn)/2;
 if(mx!==mn){const d=mx-mn;S_=L>0.5?d/(2-mx-mn):d/(mx+mn);H=mx===r?(g-b)/d+(g<b?6:0):mx===g?(b-r)/d+2:(r-g)/d+4;H*=60;}return[H,S_*100,L*100];};
const hsl=(h,s,l)=>`hsl(${Math.round(((h%360)+360)%360)} ${Math.round(clamp(s,0,100))}% ${Math.round(clamp(l,0,100))}%)`;
/* Parts: f = colour role (main, dark, light, white, black, accent), p = points (sym: left half from the centre line, mirrored; pair: drawn on both sides), c = circle [x,y,r], o = part of the outlined silhouette. */
const MASCOTS={
 wolf:[{f:'main',o:1,s:'sym',p:[[50,26],[40,28],[30,16],[22,5],[20,30],[17,43],[9,50],[20,56],[11,64],[24,68],[31,79],[42,87],[50,94]]},{f:'dark',s:'pair',p:[[23,12],[29,25],[22,31]]},{f:'dark',s:'sym',p:[[50,29],[44,33],[50,53]]},
  {f:'light',s:'pair',p:[[20,56],[31,58],[35,71],[25,68]]},{f:'dark',s:'pair',p:[[29,41],[46,47],[45,50],[30,45]]},{f:'accent',s:'pair',p:[[33,47],[45,52],[36,55]]},{f:'white',s:'sym',p:[[50,56],[44,60],[42,72],[46,81],[50,83]]},{f:'black',s:'sym',p:[[50,74],[45,76],[50,83]]}],
 fox:[{f:'main',o:1,s:'sym',p:[[50,32],[40,30],[30,14],[19,3],[18,30],[12,46],[3,54],[18,62],[30,73],[42,84],[50,92]]},{f:'dark',s:'pair',p:[[20,9],[28,24],[20,30]]},{f:'white',s:'sym',p:[[50,64],[38,59],[26,51],[11,54],[22,64],[34,76],[44,86],[50,92]]},
  {f:'light',s:'sym',p:[[50,33],[45,35],[50,47]]},{f:'accent',s:'pair',p:[[30,43],[43,49],[33,51]]},{f:'black',s:'sym',p:[[50,84],[45,86],[50,92]]}],
 eagle:[{f:'main',o:1,s:'sym',p:[[50,8],[37,11],[25,19],[17,31],[14,46],[20,60],[30,70],[41,75],[50,92]]},{f:'white',s:'sym',p:[[50,9],[37,12],[26,20],[38,22],[50,18]]},{f:'dark',s:'pair',p:[[19,37],[45,44],[43,50],[21,45]]},
  {f:'accent',s:'pair',p:[[29,44],[42,48],[33,52]]},{f:'accent2',o:1,s:'sym',p:[[50,44],[44,49],[42,61],[46,73],[50,86]]},{f:'dark',s:'sym',p:[[50,66],[47,72],[50,86]]}],
 lion:[{f:'dark',o:1,star:[50,52,49,38,16]},{f:'main',o:1,s:'sym',p:[[50,21],[38,25],[29,36],[27,52],[33,68],[42,78],[50,82]]},{f:'light',s:'sym',p:[[50,23],[46,28],[50,44]]},{f:'dark',s:'pair',p:[[30,41],[46,46],[45,48],[31,44]]},
  {f:'accent',s:'pair',p:[[33,46],[44,50],[35,53]]},{f:'white',s:'sym',p:[[50,58],[42,62],[40,72],[46,78],[50,79]]},{f:'black',s:'sym',p:[[50,57],[43,58],[50,66]]}],
 bull:[{f:'light',o:1,s:'pair',p:[[30,35],[14,30],[3,14],[5,30],[14,41],[28,45]]},{f:'main',o:1,s:'sym',p:[[50,29],[34,30],[25,40],[27,56],[34,70],[38,82],[44,90],[50,92]]},{f:'dark',s:'sym',p:[[50,31],[42,34],[50,53]]},
  {f:'accent',s:'pair',p:[[30,48],[42,52],[33,55]]},{f:'light',s:'sym',p:[[50,70],[40,72],[38,84],[44,92],[50,93]]},{f:'black',s:'pair',p:[[42,80],[46,82],[43,86]]},{f:'accent2',ring:[50,93,6]}],
 dragon:[{f:'dark',o:1,s:'pair',p:[[35,24],[21,1],[31,27]]},{f:'dark',o:1,s:'pair',p:[[27,33],[5,19],[24,39]]},{f:'main',o:1,s:'sym',p:[[50,19],[36,23],[28,33],[24,47],[16,58],[26,66],[34,80],[42,90],[50,94]]},
  {f:'dark',s:'pair',p:[[24,47],[13,44],[27,43]]},{f:'light',s:'sym',p:[[50,21],[44,26],[50,40]]},{f:'accent',s:'pair',p:[[29,50],[44,54],[31,58]]},{f:'dark',s:'sym',p:[[50,69],[42,72],[40,84],[50,90]]},{f:'black',s:'pair',p:[[44,79],[47,81],[44,84]]},{f:'white',s:'pair',p:[[35,82],[38,91],[40,84]]}],
 cobra:[{f:'main',o:1,s:'sym',p:[[50,9],[38,13],[26,27],[16,47],[13,66],[20,80],[32,89],[44,94],[50,96]]},{f:'light',s:'sym',p:[[50,42],[40,47],[36,62],[42,75],[50,79]]},{f:'dark',s:'sym',p:[[50,52],[45,56],[44,64],[50,70]]},
  {f:'dark',s:'sym',p:[[50,13],[42,15],[37,25],[40,36],[46,42],[50,43]]},{f:'accent',s:'pair',p:[[40,25],[47,28],[42,31]]},{f:'white',s:'pair',p:[[44,41],[47,51],[48,41]]}],
 tiger:[{f:'main',o:1,s:'pair',p:[[26,31],[19,13],[35,23]]},{f:'main',o:1,s:'sym',p:[[50,19],[36,21],[26,29],[20,43],[17,58],[24,70],[34,80],[42,86],[50,88]]},{f:'dark',s:'pair',p:[[24,25],[21,17],[30,23]]},
  {f:'dark',s:'pair',p:[[20,44],[33,46],[22,51]]},{f:'dark',s:'pair',p:[[18,58],[31,58],[20,63]]},{f:'dark',s:'sym',p:[[50,22],[46,25],[50,35]]},{f:'dark',s:'pair',p:[[40,23],[37,32],[43,28]]},
  {f:'white',s:'sym',p:[[50,59],[40,61],[28,66],[34,78],[44,84],[50,86]]},{f:'accent',s:'pair',p:[[31,46],[43,50],[33,53]]},{f:'black',s:'sym',p:[[50,59],[44,59],[50,67]]}],
 bear:[{f:'main',o:1,c:[26,24,11],pair:1},{f:'main',o:1,s:'sym',p:[[50,19],[36,21],[24,29],[17,44],[19,62],[27,76],[39,86],[50,88]]},{f:'dark',c:[26,24,5],pair:1},{f:'dark',s:'pair',p:[[29,40],[43,44],[30,45]]},
  {f:'black',s:'pair',p:[[33,46],[41,48],[34,52]]},{f:'light',s:'sym',p:[[50,55],[40,59],[35,72],[44,82],[50,83]]},{f:'black',s:'sym',p:[[50,57],[42,59],[46,66],[50,67]]}],
 skull:[{f:'white',o:1,s:'sym',p:[[50,11],[34,13],[22,23],[17,40],[21,56],[29,64],[31,77],[40,82],[50,82]]},{f:'black',s:'pair',p:[[27,41],[44,43],[42,56],[29,54]]},{f:'black',s:'sym',p:[[50,58],[46,67],[50,69]]},
  {f:'black',s:'pair',p:[[37,71],[39,71],[39,81],[37,81]]},{f:'black',s:'pair',p:[[43,71],[45,71],[45,82],[43,82]]},{f:'main',s:'pair',p:[[22,23],[34,15],[30,26],[19,36]]}],
 spartan:[{f:'accent2',o:1,s:'sym',p:[[50,0],[42,2],[42,30],[50,30]]},{f:'main',o:1,s:'sym',p:[[50,11],[34,13],[22,23],[15,42],[15,64],[21,82],[30,94],[38,96],[40,70],[46,57],[50,57]]},
  {f:'black',s:'sym',p:[[50,38],[27,40],[25,49],[40,51],[42,88],[50,91]]},{f:'light',s:'pair',p:[[21,25],[30,19],[25,34],[19,44]]},{f:'dark',s:'pair',p:[[15,64],[24,62],[30,94],[21,82]]}],
 viking:[{f:'white',o:1,s:'pair',p:[[30,40],[10,36],[1,13],[8,32],[22,48]]},{f:'main',o:1,s:'sym',p:[[50,17],[36,19],[26,29],[21,44],[21,53],[50,53]]},{f:'dark',s:'sym',p:[[50,44],[21,44],[21,53],[50,53]]},
  {f:'accent2',o:1,s:'sym',p:[[50,59],[38,57],[27,52],[25,64],[31,80],[41,92],[50,98]]},{f:'dark',s:'sym',p:[[50,52],[46,52],[47,73],[50,75]]},{f:'black',s:'pair',p:[[31,56],[42,58],[33,61]]},{f:'light',s:'pair',p:[[30,22],[40,19],[33,30]]}],
 owl:[{f:'main',o:1,s:'pair',p:[[28,27],[17,5],[39,22]]},{f:'main',o:1,s:'sym',p:[[50,19],[36,19],[24,27],[17,44],[19,62],[27,78],[39,88],[50,92]]},{f:'white',c:[34,48,11],pair:1},{f:'accent',c:[35,49,6],pair:1},{f:'black',c:[35,49,3],pair:1},
  {f:'accent2',s:'sym',p:[[50,53],[45,56],[50,69]]},{f:'dark',s:'sym',p:[[50,72],[38,70],[50,79]]},{f:'dark',s:'pair',p:[[22,30],[44,38],[24,36]]}],
 phoenix:[{f:'main',o:1,s:'pair',p:[[48,60],[30,58],[12,44],[1,21],[16,30],[9,12],[24,25],[22,6],[34,25],[40,15],[44,40]]},{f:'dark',s:'pair',p:[[44,44],[30,50],[13,40],[30,44]]},
  {f:'accent',o:1,s:'sym',p:[[50,22],[44,28],[42,50],[46,66],[50,77]]},{f:'light',o:1,s:'sym',p:[[50,70],[41,80],[44,97],[50,86]]},{f:'accent2',c:[50,22,6]}],
 raven:[{f:'main',o:1,p:[[13,46],[29,27],[50,18],[71,21],[86,33],[94,46],[80,49],[72,57],[60,67],[50,85],[42,66],[24,62]]},{f:'accent2',o:1,p:[[74,38],[99,51],[73,55]]},{f:'dark',p:[[13,46],[30,41],[24,53]]},
  {f:'dark',p:[[29,27],[42,36],[30,40]]},{f:'accent',p:[[60,34],[70,36],[62,40]]},{f:'light',p:[[50,18],[62,22],[52,28]]}],
 ninja:[{f:'main',o:1,s:'sym',p:[[50,13],[36,15],[26,25],[22,41],[24,61],[32,77],[42,87],[50,89]]},{f:'black',o:1,p:[[72,44],[97,34],[90,46],[97,59],[75,53]]},{f:'black',s:'sym',p:[[50,39],[23,39],[22,54],[50,54]]},
  {f:'white',s:'pair',p:[[29,45],[44,47],[31,50]]},{f:'dark',s:'sym',p:[[50,15],[42,17],[50,30]]}],
 shark:[{f:'main',o:1,p:[[4,58],[24,40],[48,32],[60,10],[66,32],[84,38],[98,50],[84,58],[60,66],[30,68]]},{f:'white',p:[[30,68],[60,66],[84,58],[98,50],[84,62],[58,74],[34,74]]},
  {f:'black',p:[[78,44],[84,44],[80,48]]},{f:'white',p:[[70,58],[72,64],[74,58],[76,64],[78,58],[80,63],[82,57]]},{f:'dark',p:[[50,36],[60,12],[62,34]]}],
 panther:[{f:'main',o:1,p:[[14,40],[22,22],[30,30],[44,22],[62,22],[80,30],[92,44],[96,56],[84,60],[70,58],[60,72],[46,84],[34,74],[22,66]]},{f:'dark',p:[[22,22],[30,30],[24,34]]},
  {f:'accent',p:[[64,36],[78,40],[66,44]]},{f:'white',p:[[70,58],[84,60],[78,66],[72,64]]},{f:'black',p:[[90,46],[96,52],[92,54]]},{f:'dark',p:[[44,26],[58,32],[40,36]]}],
 ram:[{f:'light',o:1,s:'pair',p:[[30,30],[12,24],[4,40],[12,56],[24,56],[16,46],[22,40],[32,42]]},{f:'main',o:1,s:'sym',p:[[50,22],[36,26],[30,38],[30,56],[36,72],[42,86],[50,90]]},{f:'dark',s:'pair',p:[[10,36],[18,34],[14,46]]},
  {f:'accent',s:'pair',p:[[34,46],[44,50],[36,53]]},{f:'white',s:'sym',p:[[50,66],[42,70],[44,84],[50,88]]},{f:'black',s:'pair',p:[[45,78],[48,80],[46,83]]}]};
const SYMBOLS={
 bolt:[{f:'main',o:1,p:[[58,4],[22,54],[46,54],[36,96],[80,40],[56,40],[68,4]]},{f:'light',p:[[58,4],[68,4],[50,30]]}],
 crown:[{f:'main',o:1,p:[[12,76],[16,26],[34,48],[50,16],[66,48],[84,26],[88,76]]},{f:'dark',o:1,p:[[12,80],[88,80],[88,92],[12,92]]},{f:'accent',c:[50,60,7]}],
 flame:[{f:'main',o:1,p:[[50,2],[66,26],[80,44],[78,70],[64,92],[36,92],[22,72],[24,48],[38,30],[42,46],[50,30]]},{f:'accent',p:[[50,46],[62,62],[60,80],[50,90],[40,80],[40,64]]}],
 crosshair:[{f:'main',o:1,ring:[50,50,30,9]},{f:'main',o:1,p:[[46,4],[54,4],[54,34],[46,34]]},{f:'main',o:1,p:[[46,66],[54,66],[54,96],[46,96]]},{f:'main',o:1,p:[[4,46],[34,46],[34,54],[4,54]]},{f:'main',o:1,p:[[66,46],[96,46],[96,54],[66,54]]},{f:'accent',c:[50,50,5]}],
 blades:[{f:'main',o:1,p:[[18,10],[26,6],[84,74],[76,82]]},{f:'main',o:1,p:[[82,10],[74,6],[16,74],[24,82]]},{f:'dark',o:1,p:[[10,78],[24,70],[32,82],[20,94]]},{f:'dark',o:1,p:[[90,78],[76,70],[68,82],[80,94]]},{f:'light',p:[[18,10],[26,6],[50,30],[46,34]]}],
 chevrons:[{f:'main',o:1,p:[[8,30],[50,6],[92,30],[92,48],[50,24],[8,48]]},{f:'accent',o:1,p:[[8,62],[50,38],[92,62],[92,80],[50,56],[8,80]]}],
 tri:[{f:'main',o:1,p:[[50,4],[96,88],[4,88]]},{f:'dark',p:[[50,36],[72,76],[28,76]]},{f:'accent',p:[[50,52],[60,70],[40,70]]}],
 wings:[{f:'main',o:1,s:'pair',p:[[46,64],[26,62],[8,46],[2,24],[14,32],[10,16],[24,28],[24,10],[34,28],[42,22],[46,42]]},{f:'dark',s:'pair',p:[[44,46],[30,52],[12,42],[30,46]]},{f:'accent',o:1,s:'sym',p:[[50,30],[44,40],[46,60],[50,70]]}],
 eye:[{f:'main',o:1,p:[[4,50],[30,26],[50,22],[70,26],[96,50],[70,74],[50,78],[30,74]]},{f:'white',c:[50,50,18]},{f:'accent',c:[50,50,10]},{f:'black',p:[[48,38],[52,38],[54,50],[52,62],[48,62],[46,50]]}],
 spark:[{f:'main',o:1,p:[[50,2],[58,40],[98,50],[58,60],[50,98],[42,60],[2,50],[42,40]]},{f:'accent',p:[[50,26],[54,46],[74,50],[54,54],[50,74],[46,54],[26,50],[46,46]]}],
 diamond:[{f:'main',o:1,p:[[24,20],[76,20],[94,40],[50,94],[6,40]]},{f:'light',p:[[24,20],[40,20],[34,40],[6,40]]},{f:'dark',p:[[66,40],[94,40],[50,94]]},{f:'accent',p:[[40,20],[60,20],[66,40],[34,40]]}],
 claws:[{f:'main',o:1,p:[[28,6],[38,6],[24,94],[14,94]]},{f:'main',o:1,p:[[54,6],[64,6],[50,94],[40,94]]},{f:'main',o:1,p:[[80,6],[90,6],[76,94],[66,94]]}],
 star:[{f:'main',o:1,star:[50,52,48,19,5]},{f:'accent',star:[50,52,22,9,5]}],
 arrow:[{f:'main',o:1,p:[[50,2],[90,46],[66,46],[66,96],[34,96],[34,46],[10,46]]},{f:'dark',p:[[50,2],[90,46],[66,46],[50,26]]}],
 hexa:[{f:'main',o:1,p:[[50,4],[90,27],[90,73],[50,96],[10,73],[10,27]]},{f:'dark',p:[[50,50],[90,27],[90,73],[50,96]]},{f:'accent',p:[[50,26],[70,38],[70,62],[50,74],[30,62],[30,38]]}],
 moon:[{f:'main',o:1,arc:1},{f:'accent',star:[66,40,12,5,4]}],
 orbit:[{f:'main',o:1,c:[50,50,22]},{f:'accent',o:1,ellipse:[50,50,46,13,-25]},{f:'light',p:[[40,36],[50,32],[44,44]]}]};
const LOGO_KINDS=['mascot','mascot','mascot','letters','symbol'];
const LOGO_STYLES=['bold','clean','sticker','circle','square','mono'];
const LOGO_ACCENTS=['gold','white','complement','black','light','red','cyan'];
const LOGO_FONTS=[['Bahnschrift, "Barlow Condensed", "Arial Narrow", sans-serif','700'],['Impact, "Arial Black", sans-serif','400'],['"Arial Black", Arial, sans-serif','900'],['"Segoe UI Black", "Arial Black", sans-serif','900'],['"Franklin Gothic Heavy", "Arial Black", sans-serif','900'],['"Barlow Condensed", Bahnschrift, sans-serif','800']];
const initials=name=>{const w=String(name||'?').replace(/[^\p{L}\p{N} ]/gu,'').split(/\s+/).filter(Boolean);return(w.length>1?w.slice(0,2).map(x=>x[0]):[...(w[0]||'?').slice(0,2)]).join('').toUpperCase();};
function randomLogo(r=Math.random){const pk=a=>a[Math.floor(r()*a.length)],kind=pk(LOGO_KINDS);
 return{v:2,kind,mascot:pk(Object.keys(MASCOTS)),symbol:pk(Object.keys(SYMBOLS)),style:r()<0.45?'bold':pk(LOGO_STYLES),accent:pk(LOGO_ACCENTS),font:Math.floor(r()*LOGO_FONTS.length),
  cut:r()<0.6,skew:r()<0.7,letters:r()<0.35?1:2,flip:r()<0.5,hueShift:Math.round((r()-0.5)*16)};}
const logoOf=T=>T.logo&&T.logo.v===2?T.logo:randomLogo(rng32(hashS('logo2'+T.id)));
/** Colours: main from the team colour, a darker and a lighter shade, an accent, and the outline. Jerseys use P (main), S (dark) and A (accent). */
function logoPalette(T,L){L=L||logoOf(T);const[h,s,l]=hexToHsl(T.color||'#777'),H=h+(L.hueShift||0),sat=Math.max(s,45),lum=clamp(l,32,56);
 const P=hsl(H,sat,lum),D=hsl(H,sat*0.95,lum-16),Li=hsl(H,sat*0.8,Math.min(86,lum+22));
 const A={gold:'#f4b81e',white:'#f5f5f5',complement:hsl(H+180,70,52),black:'#16171b',light:hsl(H,55,82),red:'#e3262c',cyan:'#2bc8e8'}[L.accent]||'#f4b81e';
 return{P,S:D,A,O:'#101114',L:Li,H};}
function partsSVG(parts,col,out,ow,sticker){const pts=a=>a.map(q=>q.join(',')).join(' '),mir=a=>a.map(([x,y])=>[100-x,y]);
 const geo=pt=>{const o=[];if(pt.c){o.push(`<circle cx="${pt.c[0]}" cy="${pt.c[1]}" r="${pt.c[2]}"/>`);if(pt.pair)o.push(`<circle cx="${100-pt.c[0]}" cy="${pt.c[1]}" r="${pt.c[2]}"/>`);}
  else if(pt.star){const[cx,cy,r1,r2,n]=pt.star,a=Array.from({length:n*2},(_,i)=>{const r=i%2?r2:r1,an=(-90+i*180/n)*Math.PI/180;return[+(cx+r*Math.cos(an)).toFixed(1),+(cy+r*Math.sin(an)).toFixed(1)];});o.push(`<polygon points="${pts(a)}"/>`);}
  else if(pt.ring){const[cx,cy,r,w=7]=pt.ring;o.push(`<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke-width="${w}"/>`);}
  else if(pt.ellipse){const[cx,cy,rx,ry,rot]=pt.ellipse;o.push(`<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="none" stroke-width="7" transform="rotate(${rot} ${cx} ${cy})"/>`);}
  else if(pt.arc){o.push(`<path d="M64 6 A44 44 0 1 0 64 94 A34 34 0 1 1 64 6 Z"/>`);}
  else if(pt.s==='sym'){const L=pt.p,R=mir(L).reverse();o.push(`<polygon points="${pts([...L,...R.slice(L[L.length-1][0]===50?1:0,R[R.length-1][0]===50?-1:undefined)])}"/>`);}
  else if(pt.s==='pair'){o.push(`<polygon points="${pts(pt.p)}"/>`,`<polygon points="${pts(mir(pt.p))}"/>`);}else o.push(`<polygon points="${pts(pt.p)}"/>`);return o.join('');};
 const isStroke=pt=>pt.ring||pt.ellipse;let h='';const sil=parts.filter(p=>p.o);
 if(sticker)h+=`<g fill="#f5f5f5" stroke="#f5f5f5" stroke-width="${ow+7}" stroke-linejoin="round">${sil.map(p=>isStroke(p)?geo(p).replace(/stroke-width="[\d.]+"/,`stroke-width="${(p.ring?p.ring[3]||7:7)+ow+7}"`):geo(p)).join('')}</g>`;
 if(ow)h+=`<g fill="${out}" stroke="${out}" stroke-width="${ow}" stroke-linejoin="round">${sil.map(p=>isStroke(p)?geo(p).replace(/stroke-width="[\d.]+"/,`stroke-width="${(p.ring?p.ring[3]||7:7)+ow}"`):geo(p)).join('')}</g>`;
 for(const pt of parts){const c=col[pt.f]||col.main;h+=isStroke(pt)?`<g stroke="${c}">${geo(pt)}</g>`:`<g fill="${c}">${geo(pt)}</g>`;}return h;}
/** SVG for a team's logo. */
function logoSVG(T,size=44,Lx){const L=Lx&&Lx.v===2?Lx:logoOf(T),pal=logoPalette(T,L),id='lg'+(++SVG_N),st=L.style||'bold';
 const onBg=st==='circle'||st==='square',mono=st==='mono';
 const col=onBg?{main:'#f5f5f5',dark:hsl(pal.H,25,80),light:'#ffffff',white:pal.P,black:pal.O,accent:pal.A==='#f5f5f5'?pal.O:pal.A,accent2:pal.A==='#f5f5f5'?'#f4b81e':pal.A}
  :mono?{main:pal.P,dark:pal.O,light:pal.P,white:'#f5f5f5',black:pal.O,accent:'#f5f5f5',accent2:'#f5f5f5'}
  :{main:pal.P,dark:pal.S,light:pal.L,white:'#f5f5f5',black:pal.O,accent:pal.A,accent2:L.accent==='gold'?'#f4b81e':pal.A==='#16171b'?'#f4b81e':pal.A};
 const ow=st==='clean'?3:st==='mono'?4:onBg?0:6,sticker=st==='sticker',out=pal.O;
 let bg='',inner='',sc=onBg?0.72:1;
 if(st==='circle')bg=`<circle cx="50" cy="50" r="49" fill="${pal.P}"/><circle cx="50" cy="50" r="45" fill="none" stroke="${pal.S}" stroke-width="3"/>`;
 if(st==='square')bg=`<rect x="1" y="1" width="98" height="98" rx="18" fill="${pal.P}"/><rect x="5" y="5" width="90" height="90" rx="15" fill="none" stroke="${pal.S}" stroke-width="3"/>`;
 if(L.kind==='letters'){const txt=initials(T.tag&&T.tag.length<=3?T.tag:T.name).slice(0,L.letters===1?1:2),ff=LOGO_FONTS[(L.font||0)%LOGO_FONTS.length],fs=txt.length>1?58:78,fill=onBg?'#f5f5f5':col.main;
  const cut=L.cut?`<mask id="${id}m"><rect x="-10" y="-10" width="120" height="120" fill="#fff"/><polygon points="-10,66 110,40 110,46 -10,72" fill="#000"/></mask>`:'';
  const text=(paint)=>`<text x="50" y="${50+fs*0.36}" text-anchor="middle" font-family='${ff[0]}' font-weight="${ff[1]}" font-size="${fs}" letter-spacing="-2" ${paint}>${esc(txt)}</text>`;
  inner=`${cut}<g transform="${L.skew?'translate(8 0) skewX(-12)':''}">${sticker?text(`fill="#f5f5f5" stroke="#f5f5f5" stroke-width="${ow+7+6}" stroke-linejoin="round"`):''}${ow?text(`fill="${out}" stroke="${out}" stroke-width="${ow+5}" stroke-linejoin="round"`):''}<g ${L.cut?`mask="url(#${id}m)"`:''}>${text(`fill="${fill}"`)}</g>
   <polygon points="18,${50+fs*0.44} 82,${50+fs*0.44} 78,${50+fs*0.44+5} 22,${50+fs*0.44+5}" fill="${col.accent2}" ${ow?`stroke="${out}" stroke-width="2"`:''}/></g>`;}
 else{const parts=L.kind==='symbol'?SYMBOLS[L.symbol]||SYMBOLS.bolt:MASCOTS[L.mascot]||MASCOTS.wolf;inner=`<g transform="translate(50 50) scale(${L.flip&&L.kind==='mascot'&&!parts.some(p=>p.s)?-sc:sc} ${sc}) translate(-50 -50)">${partsSVG(parts,col,out,ow,sticker)}</g>`;}
 return`<svg class="tlogo" width="${size}" height="${size}" viewBox="-6 -6 112 112" role="img" aria-label="${esc(T.name||'')} logo">${bg}${inner}</svg>`;}
