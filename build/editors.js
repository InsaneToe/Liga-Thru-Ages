/* ---------- logo and portrait editors ---------- */
const nice=k=>String(k).replace(/([A-Z])/g,' $1').replace(/^./,c=>c.toUpperCase());
const optsN=arr=>arr.map(x=>[x,nice(x)]);
function logoEditor(d){const T={...d,id:d.id||'new'};if(!d.logo)d.logo=clone(logoOf(T));const L=d.logo;
 const sel=(k,arr,lab,num)=>`<label>${lab}<select data-b="logo.${k}" data-rr ${num?'data-n':''}>${opts(arr,String(L[k]))}</select></label>`;
 return`<div class="card edbox"><h3 style="margin:0 0 8px">Logo</h3><div class="row" style="gap:18px;align-items:flex-start;flex-wrap:wrap"><div class="edprev">${logoSVG(T,120,L)}
  <button class="pri sm" data-a="logoRand">🎲 Generate new logo</button><div class="row" style="gap:4px;flex-wrap:wrap;justify-content:center">${[['emblem','Emblem'],['shape','Shape'],['fill','Pattern'],['colors','Colours'],['type','Lettering']].map(([k,l])=>`<button class="sm" data-a="logoRandK" data-k="${k}">${l}</button>`).join('')}</div></div>
  <div class="form" style="flex:1;min-width:280px">${sel('shape',optsN(Object.keys(LOGO_SHAPES)),'Shape')}${sel('fill',optsN(LOGO_FILLS),'Pattern')}${sel('emblem',optsN(Object.keys(LOGO_EMBLEMS)),'Emblem')}
  ${sel('layout',[['emblem','Emblem'],['mono','Monogram'],['emblemMono','Emblem + monogram'],['monoOver','Monogram over emblem'],['emblemBanner','Emblem + banner'],['ringText','Ring with name']],'Layout')}
  ${sel('scheme',optsN(LOGO_SCHEMES),'Colour scheme')}${sel('font',LOGO_FONTS.map((f,i)=>[String(i),f[0].split(',')[0].replace(/"/g,'')]),'Font',1)}${sel('border',[['0','None'],['1','Thin'],['2','Medium'],['3','Thick']],'Border',1)}
  <label>Hue shift<input type="range" min="-40" max="40" value="${+L.hueShift||0}" data-b="logo.hueShift" data-n data-rr></label>
  <label class="chk"><input type="checkbox" data-b="logo.inner" data-rr ${L.inner?'checked':''}> Inner trim</label><label class="chk"><input type="checkbox" data-b="logo.shadow" data-rr ${L.shadow?'checked':''}> Emblem shadow</label><label class="chk"><input type="checkbox" data-b="logo.italic" data-rr ${L.italic?'checked':''}> Italic letters</label></div></div>
  <p class="mut small" style="margin:8px 0 0">The team colour above is the logo's main colour. Players' jerseys use the same colours and wear this logo.</p></div>`;}
function lookEditor(d){if(!d.look)d.look=clone(lookOf(d));const L=d.look,f=gOf(d)==='f';
 const sel=(k,arr,lab,num)=>`<label>${lab}<select data-b="look.${k}" data-rr ${num?'data-n':''}>${opts(arr,String(L[k]))}</select></label>`;
 const hairList=[...new Set([...(f?HAIR_F:HAIR_M),L.hair])];
 return`<div class="card edbox"><h3 style="margin:0 0 8px">Appearance</h3><div class="row" style="gap:18px;align-items:flex-start;flex-wrap:wrap"><div class="edprev">${portrait(d,120)}
  <button class="pri sm" data-a="lookRand">🎲 New look</button><div class="row" style="gap:4px;flex-wrap:wrap;justify-content:center">${[['hair','Hair'],['face','Face'],['beard',f?'Make-up':'Beard'],['gear','Gear'],['kit','Jersey']].map(([k,l])=>`<button class="sm" data-a="lookRandK" data-k="${k}">${l}</button>`).join('')}</div></div>
  <div class="form" style="flex:1;min-width:280px">${sel('skin',SKINS.map((_,i)=>[String(i),'Shade '+(i+1)]),'Skin',1)}${sel('face',optsN(FACES),'Face')}${sel('hair',optsN(hairList),'Hair')}${sel('hairCol',HAIR_COL.map((h,i)=>[String(i),h[0]]),'Hair colour',1)}
  ${f?'':sel('beard',optsN(BEARDS),'Facial hair')}${sel('eyes',optsN(EYES),'Eyes')}${sel('eyeCol',EYECOL.map((_,i)=>[String(i),['Dark brown','Brown','Blue','Green','Grey','Black','Hazel'][i]]),'Eye colour',1)}${sel('brows',optsN(BROWS),'Brows')}${sel('nose',optsN(NOSES),'Nose')}${sel('mouth',optsN(MOUTHS),'Mouth')}
  ${sel('glasses',optsN(GLASSES),'Glasses')}${sel('headset',[['none','None'],['over','Over-ear'],['overMic','Over-ear with mic'],['neck','Round the neck'],['earbuds','Earbuds']],'Headset')}${sel('hat',[['none','None'],['beanie','Beanie'],['capBack','Cap (backwards)'],['cap','Cap'],['headband','Headband'],['bucket','Bucket hat']],'Hat')}
  ${sel('jersey',optsN(JERSEYS),'Jersey design')}${sel('collar',[['crew','Crew neck'],['vneck','V-neck'],['polo','Polo collar'],['zip','Zip collar'],['highneck','High neck'],['mandarin','Mandarin']],'Collar')}${sel('logoPos',[['chest','Logo on the chest'],['center','Logo in the middle']],'Logo')}${sel('bg',optsN(BGS),'Background')}
  <label>Sponsor<input value="${esc(L.sponsor||'')}" data-b="look.sponsor" maxlength="12"></label>
  ${[['freckles','Freckles'],['mole','Beauty mark'],['earring','Earrings'],['scar','Scar'],['blush','Rosy cheeks'],['lips','Lip colour'],['hoodie','Hoodie when teamless']].map(([k,l])=>`<label class="chk"><input type="checkbox" data-b="look.${k}" data-rr ${L[k]?'checked':''}> ${l}</label>`).join('')}</div></div>
  <p class="mut small" style="margin:8px 0 0">The jersey always follows the team the player is on: its colours, design and logo. Free agents wear a plain tee or hoodie.</p></div>`;}
