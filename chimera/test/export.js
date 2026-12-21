const CH=require('./load')('all'); const fs=require('fs'); fs.mkdirSync('out',{recursive:true});
for(const n of ['horse','eagle','snake','tiger','shark','crab']){
 const g=CH.resolve({base:n}); const b=CH.build(g.body,{nodes:6e5,verts:12000,density:CH.density(g.skin)}); const M=CH.makeMotion(b.rig,Object.assign({},g.motion));
 const col=new Uint8Array(b.geo.V*4).fill(200); const glb=CH.exportGLB(b.rig,b.geo,M,col,n);
 const dv=new DataView(glb.buffer); const magic=dv.getUint32(0,true), len=dv.getUint32(8,true), jl=dv.getUint32(12,true); const j=JSON.parse(new TextDecoder().decode(glb.subarray(20,20+jl)));
 const bl=dv.getUint32(20+jl,true); let bad=0; for(const v of j.bufferViews) if(v.byteOffset+v.byteLength>bl) bad++; for(const a of j.accessors){const v=j.bufferViews[a.bufferView]; const cs={5126:4,5121:1,5125:4}[a.componentType]*{SCALAR:1,VEC3:3,VEC4:4,MAT4:16}[a.type]; if(cs*a.count>v.byteLength) bad++;}
 // every rotation track of every clip is unit quaternions and finite, and every translation track finite
 let qn=0; const f32=(ai,k)=>{const acc=j.accessors[ai], bv=j.bufferViews[acc.bufferView]; return new Float32Array(glb.buffer.slice(20+jl+8+bv.byteOffset, 20+jl+8+bv.byteOffset+acc.count*k*4));};
 for(const an of j.animations) for(const c of an.channels){ const smp=an.samplers[c.sampler]; if(c.target.path==='rotation'){ const q=f32(smp.output,4); for(let i=0;i<q.length;i+=4){const l=Math.hypot(q[i],q[i+1],q[i+2],q[i+3]); if(Math.abs(l-1)>1e-3||!isFinite(l))qn++;} } else { const t=f32(smp.output,3); for(let i=0;i<t.length;i++) if(!isFinite(t[i])) qn++; } }
 const clips=j.animations.map(an=>an.name+' '+j.accessors[an.samplers[0].input].max[0].toFixed(2)+'s').join(', ');
 // a gesture clip has to actually move the jaw, and end where it began
 let gest=''; for(const an of j.animations.slice(1)){ const jn=j.nodes.findIndex(x=>/^jaw/.test(x.name||'')), ch=an.channels.find(c=>c.target.node===jn&&c.target.path==='rotation'); if(jn<0){ gest+=' '+an.name+': '+an.channels.length+' tracks;'; continue; } if(!ch){gest+=' '+an.name+': no jaw track'; bad++; continue;} const q=f32(an.samplers[ch.sampler].output,4), n4=q.length/4; let mx=0; for(let i=0;i<n4;i++){ const d=Math.abs(q[0]*q[i*4]+q[1]*q[i*4+1]+q[2]*q[i*4+2]+q[3]*q[i*4+3]); mx=Math.max(mx,2*Math.acos(Math.min(1,d))*57.3); } const e=(n4-1)*4, back=2*Math.acos(Math.min(1,Math.abs(q[0]*q[e]+q[1]*q[e+1]+q[2]*q[e+2]+q[3]*q[e+3])))*57.3; gest+=' '+an.name+': jaw swings '+mx.toFixed(0)+' deg, ends '+back.toFixed(1)+' deg from start;'; if(mx<15||back>.5) bad++; }
 console.log(n,'glb',(glb.length/1024).toFixed(0)+'KB magic',magic.toString(16),'len ok',len===glb.length,'nodes',j.nodes.length,'joints',j.skins[0].joints.length,'channels',j.animations[0].channels.length,'bad',bad,'badquat',qn,'clips:',clips,gest);
 const zip=CH.zip([{name:n+'.glb',data:glb},{name:'genome.json',data:'{}'}]); fs.writeFileSync('out/'+n+'.zip',zip);
}
