const CH=require('./load')();
const names=process.argv.slice(2).length?process.argv.slice(2):CH.presets;
let tot=0;
for(const n of names){
  try{
    const g=CH.resolve({base:n}); const t=Date.now();
    const {rig,geo}=CH.build(g.body,{nodes:1.3e6,verts:32000,density:CH.density(g.skin)}); const ms=Date.now()-t; tot+=ms;
    let bad=0;for(const v of geo.rest)if(!isFinite(v))bad++;
    const M=CH.makeMotion(rig,Object.assign({},g.motion,{alive:0})); const L=CH.lab(rig,M,geo);
    const warn=L.rows.filter(r=>r.ok==='warn').map(r=>r.k.split(' ').slice(0,2).join(' ')+'='+r.v);
    console.log(n.padEnd(10),g.latin.join(' ').padEnd(30),'v',String(geo.V).padStart(6),'b',String(rig.bones.length).padStart(3),'p',String(rig.nP).padStart(3),'h',rig.h.toFixed(4),String(ms).padStart(5)+'ms','mass',rig.massKg<1?(rig.massKg*1000).toFixed(1)+'g':rig.massKg.toFixed(0)+'kg',M.name,'T',M.T.toFixed(2),'v',(M.v*rig.scale).toFixed(2)+'m/s',bad?'NAN!'+bad:'',warn.length?'WARN '+warn.join('; '):'');
  }catch(e){console.log(n.padEnd(10),'ERROR',e.stack.split('\n').slice(0,3).join(' | '));}
}
console.log('total',tot,'ms');
