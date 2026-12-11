// Drives the Ask Claude path with scripted replies standing in for the model. usage: node test/ask.js [out.png]
const {chromium}=require(process.env.PLAYWRIGHT||'playwright');const path=require('path');
const scorpion={name:'emperor scorpion',latin:['Pandinus','imperator'],like:'crab',notes:'Flat armoured body on eight legs, two big pincers carried in front, segmented tail arched over the back ending in a sting.',
 body:{scale:.05,torso:{len:1,segs:3,r:[.22,.3,.24],asp:.5,breath:0},head:{len:.12,r:.2,asp:.5,pitch:0,jaw:false,eye:{r:.02,fwd:.3,up:.6,side:.25,look:.5,compound:true}},
  tail:{len:1.6,segs:6,r:[.11,.09,.1],asp:.9,pitch:40,curl:180,sting:.22},
  limbs:[{kind:'arm',at:.97,segs:[.3,.35,.4],r:[.05,.06,.11,.07],dirs:[[.6,-.1,.8],[.95,0,.3],[.9,.05,-.4]],up:-.1,hipW:.7,claw:.3,act:'reach',every:5},
   ...[[.8,50],[.62,80],[.44,105],[.26,130]].map(([at,yaw])=>({kind:'leg',at,segs:[.35,.4,.3,.1],r:[.045,.035,.03,.025,.02],stance:'arthro',yaw,foot:'tip',hipW:.85,drop:.2}))]},
 skin:{surface:'chitin',pattern:'none',base:'#1c1a17',belly:'#2a251e',keratin:'#0f0e0c',eye:'#111111',gloss:.85},motion:{gait:'wave',pace:.35}};
const flawed=JSON.parse(JSON.stringify(scorpion)); flawed.motion.gait='gallop'; flawed.body.limbs[1].segs=[.08,.08,.05,.03]; flawed.body.limbs.push({kind:'wing',at:.5});
(async()=>{
  const b=await chromium.launch({executablePath:process.env.CHROME||undefined,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--disable-background-networking','--no-first-run']});
  const run=async(label,replies,text,shot)=>{
    const pg=await b.newPage({viewport:{width:1000,height:680}}); let errs=0; pg.on('pageerror',e=>{errs++;console.log('[pageerror]',e.message.slice(0,200))});
    await pg.route(/fonts\./,r=>r.abort());
    await pg.addInitScript(r=>{ window.__calls=[]; window.claude={use:async n=>n==='sample'?async(input,opts)=>{ window.__calls.push(String(input).length+(/YOUR PREVIOUS DESIGN/.test(input)?' repair':'')); const t=r[Math.min(window.__calls.length-1,r.length-1)]; if(t==='__busy')throw{code:'rate_limited',message:'busy'}; if(opts&&opts.onText)opts.onText({text:t,delta:t}); return {text:t,truncated:false}; }:null}; },replies);
    await pg.goto('file://'+path.join(__dirname,'../index.html'));
    const ready=()=>pg.waitForFunction(()=>window.Chimera&&Chimera.app&&Chimera.app.S.rig&&document.getElementById('busy').hidden,{timeout:180000});
    await ready(); await pg.waitForFunction(()=>!document.getElementById('ask').hidden,{timeout:20000});
    const n0=await pg.evaluate(()=>document.querySelectorAll('#bestiary .beast').length);
    await pg.evaluate(t=>{document.getElementById('prompt').value=t; document.getElementById('ask').click();},text);
    await pg.waitForFunction(()=>document.getElementById('ask').textContent==='Ask Claude'&&!document.getElementById('ask').disabled,{timeout:180000}); await ready();
    const r=await pg.evaluate(()=>({latin:document.getElementById('latin').textContent,calls:window.__calls,toast:document.getElementById('toast').textContent.slice(0,90),spec:Object.keys(Chimera.app.S.spec).join(','),gait:Chimera.app.S.M.name,beasts:document.querySelectorAll('#bestiary .beast').length,learned:(JSON.parse(localStorage.getItem('chimera.learned')||'[]')).map(d=>d.name)}));
    console.log(label,JSON.stringify(Object.assign(r,{beasts:n0+' -> '+r.beasts,errs})));
    if(shot){ await pg.evaluate(()=>{const a=Chimera.app;a.R.shells=0;a.R.scale=1;}); await pg.waitForTimeout(2500); await pg.screenshot({path:shot}); }
    await pg.close(); };
  await run('good first time',[JSON.stringify(scorpion)],'an emperor scorpion',process.argv[2]);
  await run('flawed then corrected',['Here is the design:\n```json\n'+JSON.stringify(flawed)+'\n```',JSON.stringify(scorpion)],'an emperor scorpion');
  await run('garbage twice',['I cannot help with that.','still no json'],'a six-legged zebra-striped wolf');
  await run('rate limited',['__busy'],'a pangolin');
  await b.close();
})();
