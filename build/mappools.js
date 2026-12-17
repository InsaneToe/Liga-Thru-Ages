/* ---------- map pools through the eras ----------
 1.6, Condition Zero and Source: there was no official pool. Each tournament organiser chose the maps for his event, so
 every event gets its own mix from the maps of its game (the classics turn up more often).
 CS:GO and CS2: Valve's Active Duty pool of 7 maps. Now and then (at random, months apart) a map leaves and a reserve map
 comes in, and the news covers it. Events keep the pool they started with. */
const ERA_MAPSETS={
 cs16:['de_aztec','de_cbble','de_clan1_mill','de_cpl_mill','de_dust','de_dust2','de_inferno','de_nuke','de_mirage','de_prodigy','de_train','de_tuscan'],
 czero:['de_cbble_cz','de_czl_freight','de_czl_karnak','de_czl_silo','de_dust2_cz','de_inferno_cz','de_russka_cz'],
 css:['de_cbble','de_contra','de_cpl_strike','de_dust2','de_inferno','de_nuke','de_russka','de_season','de_train','de_tuscan'],
 csgo:['de_inferno','de_mirage','de_nuke','de_overpass','de_vertigo','de_ancient','de_anubis','de_dust2','de_train','de_cache'],
 cs2:['de_ancient','de_anubis','de_cache','de_dust2','de_inferno','de_mirage','de_nuke','de_overpass','de_train','de_vertigo']};
const MAP_WEIGHT={de_dust2:5,de_inferno:5,de_nuke:4,de_train:4,de_cbble:3,de_tuscan:3,de_cpl_mill:3,de_mirage:3,de_cpl_strike:3,de_aztec:2,de_dust:2,de_clan1_mill:2,de_prodigy:2,de_contra:2,de_season:2,de_russka:2};
const orgEra=g=>g==='cs16'||g==='czero'||g==='css';
const duty=g=>g==='csgo'||g==='cs2';
/** The organiser's choice for one event: 5 to 7 maps, weighted towards the classics. */
function orgPool(t){const g=tGame(t),set=ERA_MAPSETS[g]||[];if(t.orgPool&&t.orgPool.g===g)return t.orgPool.maps;const r=srng(hashS(t.id+':maps')),n=Math.min(set.length,5+Math.floor(r()*3)),left=[...set],out=[];
 while(out.length<n&&left.length){const W=left.map(m=>MAP_WEIGHT[m]||2),tot=W.reduce((a,b)=>a+b,0);let x=r()*tot,i=0;for(;i<left.length-1;i++){x-=W[i];if(x<=0)break;}out.push(left.splice(i,1)[0]);}
 t.orgPool={g,maps:out};return out;}
/** The Active Duty pool, started the first time the world is in the CS:GO era. */
function dutyState(iso){if(S.duty)return S.duty;const set=ERA_MAPSETS.csgo,core=['de_dust2','de_inferno','de_nuke','de_train','de_mirage'],r=srng(hashS((S.worldStart||iso)+':duty'));
 const rest=set.filter(m=>!core.includes(m)).sort(()=>r()-0.5),maps=[...core,...rest.slice(0,2)];
 S.duty={maps,reserve:set.filter(m=>!maps.includes(m)),since:{},next:fromDn(dn(iso)+120+Math.floor(r()*300)),hist:[{date:iso,start:true,maps:[...maps]}]};maps.forEach(m=>S.duty.since[m]=iso);return S.duty;}
/** Once a day in the CS:GO and CS2 eras: is it time for Valve to change the pool? */
function dutyTick(iso){if(S.settings.mapRotation===false||!duty(eraGameD(iso)))return;const D=dutyState(iso);if(iso<D.next)return;const r=srng(hashS(iso+':rot'));
 // a map that has just come in stays at least a year; one or (sometimes) two maps change
 const can=D.maps.filter(m=>dn(iso)-dn(D.since[m]||'2000-01-01')>=365);if(!can.length||!D.reserve.length){D.next=fromDn(dn(iso)+90);return;}
 const n=Math.min(r()<0.25?2:1,can.length,D.reserve.length),outs=[],ins=[];
 for(let i=0;i<n;i++){const o=can.splice(Math.floor(r()*can.length),1)[0],nw=D.reserve.splice(Math.floor(r()*D.reserve.length),1)[0];outs.push(o);ins.push(nw);D.maps[D.maps.indexOf(o)]=nw;D.reserve.push(o);D.since[nw]=iso;}
 D.hist.unshift({date:iso,in:ins,out:outs,maps:[...D.maps]});D.next=fromDn(dn(iso)+150+Math.floor(r()*420));
 addNews(`Map pool update: ${ins.map(mapLabel).join(' and ')} ${ins.length>1?'enter':'enters'} the Active Duty pool; ${outs.map(mapLabel).join(' and ')} ${outs.length>1?'leave':'leaves'}. The change applies to events starting from today.`,'era',{});
 genArt('pool',{d:iso},{big:true});}
/** The maps of an event: the organiser's own list, the override set on the event, or the Active Duty pool it started with. */
function eventPool(t){const g=tGame(t);
 if(t&&t.mapPool)return String(t.mapPool).split(/[\s,]+/).filter(Boolean);
 if(S.settings.mapRotation===false||!t)return String(S.settings.mapPools[g]||DEF_POOLS[g]||'').split(/[\s,]+/).filter(Boolean);
 if(orgEra(g))return orgPool(t);
 if(duty(g)){if(t.dutyPool)return t.dutyPool;const D=dutyState(today()),maps=D.maps.filter(m=>(ERA_MAPSETS[g]||[]).includes(m));if(t.status&&t.status!=='upcoming')t.dutyPool=[...maps];return maps;}
 return String(S.settings.mapPools[g]||DEF_POOLS[g]||'').split(/[\s,]+/).filter(Boolean);}
function poolNote(t){const g=tGame(t);if(t.mapPool)return'Maps set for this event';if(S.settings.mapRotation===false)return'Fixed map pool (Settings)';if(orgEra(g))return'Maps chosen by the organiser';if(duty(g))return t.dutyPool?'Active Duty pool at the start of the event':'Current Active Duty pool';return'';}
