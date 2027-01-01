// Example for tools/run_js.py: simulate 120 days, then count rumours by kind and state.
(()=>{const E=window.__cslm.vT.dbg,S=E('S');S.setupReview=0;
 for(let i=0;i<120;i++)E('advanceTo')(E('fromDn')(E('dn')(E('today')())+1));E('CACHE=new Map()');
 const L=S.rumors||[],by={};L.forEach(r=>{const k=r.kind+':'+r.st;by[k]=(by[k]||0)+1;});
 return {total:L.length,by:JSON.stringify(by),latest:L.slice(0,5).map(r=>r.d+' '+r.st+' '+E('rumHead')(r)).join(' | ')};})()
