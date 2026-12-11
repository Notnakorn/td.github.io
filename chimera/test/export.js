const CH=require('./load')('all'); const fs=require('fs'); fs.mkdirSync('out',{recursive:true});
for(const n of ['horse','eagle','snake']){
 const g=CH.resolve({base:n}); const b=CH.build(g.body,{nodes:6e5,verts:12000,density:CH.density(g.skin)}); const M=CH.makeMotion(b.rig,Object.assign({},g.motion));
 const col=new Uint8Array(b.geo.V*4).fill(200); const glb=CH.exportGLB(b.rig,b.geo,M,col,n);
 const dv=new DataView(glb.buffer); const magic=dv.getUint32(0,true), len=dv.getUint32(8,true), jl=dv.getUint32(12,true); const j=JSON.parse(new TextDecoder().decode(glb.subarray(20,20+jl)));
 const bl=dv.getUint32(20+jl,true); let bad=0; for(const v of j.bufferViews) if(v.byteOffset+v.byteLength>bl) bad++; for(const a of j.accessors){const v=j.bufferViews[a.bufferView]; const cs={5126:4,5121:1,5125:4}[a.componentType]*{SCALAR:1,VEC3:3,VEC4:4,MAT4:16}[a.type]; if(cs*a.count>v.byteLength) bad++;}
 // check a rotation track is unit quaternions and finite
 const acc=j.accessors[j.animations[0].samplers[0].output], bv=j.bufferViews[acc.bufferView]; const q=new Float32Array(glb.buffer, 20+jl+8+bv.byteOffset, acc.count*4); let qn=0; for(let i=0;i<acc.count;i++){const l=Math.hypot(q[i*4],q[i*4+1],q[i*4+2],q[i*4+3]); if(Math.abs(l-1)>1e-3||!isFinite(l))qn++;}
 console.log(n,'glb',(glb.length/1024).toFixed(0)+'KB magic',magic.toString(16),'len ok',len===glb.length,'nodes',j.nodes.length,'joints',j.skins[0].joints.length,'channels',j.animations[0].channels.length,'bad',bad,'badquat',qn,'dur',j.accessors[j.animations[0].samplers[0].input].max[0].toFixed(2)+'s');
 const zip=CH.zip([{name:n+'.glb',data:glb},{name:'genome.json',data:'{}'}]); fs.writeFileSync('out/'+n+'.zip',zip);
}
