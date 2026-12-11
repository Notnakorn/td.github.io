const CH=require('./load')();
const P=['a three-headed wolf with bat wings','zebra-striped spider that moves like a crab','giant glowing blue centipede','tiny elephant with huge ears that trots','horse with a dragon tail and eagle wings','eight-legged giraffe','half shark half tiger','albino naga with a sail','six-legged leopard-spotted raptor, running fast','iridescent green beetle',
 'a tiger-striped horse','blue dragon with yellow belly and black stripes that flies','fat fluffy pink cat with long tail','lion-headed eagle','two-legged horse','a spotted horse walking slowly','snake with arms','unicorn galloping','scaly red octopus','cyclops giant with horns','a dog with the skin of a giraffe','shark with legs','kangaroo with spider legs','centaur with wings','ostrich with four legs and a long tail','purple alien','whale','bear','trex','phoenix','scorpion','crocodile swimming','eel','deer','wyvern flying','minotaur','chimera','hippogriff','rabbit hopping','cow','crab with ten legs'];
let ok=0;
for(const t of P){ try{ const sp=CH.parse(t); if(!sp.hits){console.log('NOHIT',t);continue;} delete sp.note; const g=CH.resolve(sp);
  const b=CH.build(g.body,{nodes:5e5,verts:9000,density:CH.density(g.skin)}); const M=CH.makeMotion(b.rig,Object.assign({},g.motion,{alive:0})); const L=CH.lab(b.rig,M,b.geo);
  let bad=0;for(const v of b.geo.rest)if(!isFinite(v))bad++; for(let i=0;i<8;i++){M.pose(i/8,1);for(const h of b.rig.Hd)for(const x of h)if(!isFinite(x))bad++;}
  const legs=b.rig.limbs.filter(l=>l.kind==='leg').length, w=L.rows.filter(r=>r.ok==='warn').map(r=>r.k.split(' ')[0]+'='+r.v);
  console.log((bad?'BAD ':'ok  ')+t.padEnd(52),'→',g.latin.join(' ').padEnd(34),'legs',legs,'heads',g.body.heads||1,g.skin.surface+'/'+g.skin.pattern,M.name,w.length?'WARN '+w.join(';'):''); ok++;
 }catch(e){console.log('ERR ',t,'→',e.stack.split('\n').slice(0,2).join(' | '));}}
console.log(ok+'/'+P.length);
