// Gestures, measured: does each animal's bite (or strike) and threat display do what is expected of it, in the expected order?
// usage: node test/gesture.js [name,name,...]   The measuring is CH.gestCheck in src/03_motion.js, the same code the app's Lab tab runs.
const CH=require('./load')(); const names=(process.argv[2]||'tiger,lion,cat,leopard,jaguar,cheetah,panther,shark,orca,a dolphin,a fish,crab,octopus').split(','); let bad=0;
for(const name of names){ const spec=name.includes(' ')?CH.parse(name):(CH.DESIGNS&&CH.DESIGNS[name]?{design:name}:{base:name}), g=CH.resolve(spec), rig=CH.buildRig(g.body), M=CH.makeMotion(rig,Object.assign({},g.motion)), C=CH.gestCheck(rig,M);
  if(!C){ console.log(name,'has no gestures: nothing to measure'); continue; }
  for(const k of ['roar','bite']){ console.log(name+' '+((M.gestName||{})[k]||k).toLowerCase()); for(const r of C[k]) console.log((r.ok?'  ok   ':'  OFF  ')+r.what.padEnd(52)+String(r.val).padStart(22)+'   expected '+r.exp); } bad+=C.bad; }
console.log(bad?bad+' checks off':'all gesture checks pass');
