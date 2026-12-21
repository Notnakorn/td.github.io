// Mouths, measured against real animals: where the mouth sits, how big it is, the teeth, and how the bite goes.
// usage: node test/anatomy.js [name,name,...]   The measuring is CH.mouthCheck; the figures and their sources are CH.ANATOMY.
const CH=require('./load')(); const names=(process.argv[2]||'shark,orca,dolphin,whale,koi,crocodile,eel,wolf,horse,eagle').split(','); let bad=0;
for(const name of names){ const spec=name.includes(' ')?CH.parse(name):(CH.DESIGNS&&CH.DESIGNS[name]?{design:name}:{base:name}), g=CH.resolve(spec), rig=CH.buildRig(g.body), M=CH.makeMotion(rig,Object.assign({},g.motion)), C=CH.mouthCheck(rig,M);
  if(!C){ console.log(name+': no measured animal to compare with'); continue; }
  console.log(name+' against a '+C.name+'  ('+C.src+')'); for(const r of C.rows) console.log((r.ok?'  ok   ':'  OFF  ')+r.what.padEnd(44)+String(r.got).padStart(10)+'   measured '+r.want); bad+=C.bad; }
console.log(bad?bad+' off':'all within tolerance');
