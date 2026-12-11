const CH=require('./load')();
let pass=0,warn=0,rows=[],slipMax=0,drift=[],n=0,res=[];
for(const name of CH.presets){ const g=CH.resolve({base:name}); const b=CH.build(g.body,{nodes:9e5,verts:19000,density:CH.density(g.skin)});
 const gaits=CH.gaitsFor(b.rig).filter(x=>x!=='idle'&&x!=='contort');
 for(const gt of gaits){ const M=CH.makeMotion(b.rig,Object.assign({},g.motion,{gait:gt,alive:0})); const L=CH.lab(b.rig,M,b.geo); n++;
  const w=L.rows.filter(r=>r.ok==='warn'), o=L.rows.filter(r=>r.ok==='ok'); pass+=o.length; warn+=w.length; if(L.slip!=null&&M.mode==='gait')slipMax=Math.max(slipMax,L.slip); if(L.skin){drift.push(L.skin.driftMax/b.rig.length); res.push([L.skin.res/b.rig.h,L.skin.resMax/b.rig.h,name+'/'+gt]);}
  if(w.length) rows.push(name+'/'+gt+': '+w.map(r=>r.k.replace(/ \(.*/,'')+' '+r.v+' (exp '+r.exp+')').join('; ')); } }
console.log('creature×gait runs',n,'checks passed',pass,'off',warn,'max foot slip',(slipMax*100).toFixed(2)+'%');
drift.sort((a,b)=>a-b); console.log('naive skin drift, max per run as % of body length: median',(drift[drift.length>>1]*100).toFixed(1),'worst',(drift[drift.length-1]*100).toFixed(1));
console.log(rows.join('\n'));

res.sort((a,b)=>b[0]-a[0]); console.log('field residual (mean, in voxels) worst 6:',res.slice(0,6).map(r=>r[2]+' '+r[0].toFixed(2)+'/'+r[1].toFixed(1)).join(' | '));
