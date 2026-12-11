const {chromium}=require(process.env.PLAYWRIGHT||'playwright');const path=require('path');
(async()=>{
  const b=await chromium.launch({executablePath:process.env.CHROME||undefined,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--disable-background-networking','--disable-component-update','--disable-sync','--no-first-run']});
  const pg=await b.newPage({viewport:{width:390,height:800},deviceScaleFactor:1,hasTouch:true});
  let errs=0; pg.on('console',m=>{const t=m.text(); if(/GPU stall|GL Driver|fonts.g|ERR_|Failed to load resource/.test(t))return; if(m.type()==='error'||/error|Error|INVALID|WebGL/.test(t)){errs++;console.log('[page '+m.type()+']',t.slice(0,300));}});pg.on('pageerror',e=>{errs++;console.log('[pageerror]',e.message)});
  await pg.route(/fonts\.(googleapis|gstatic)\.com/,r=>r.abort());
  await pg.goto('file://'+path.join(__dirname,'../index.html'));
  const ready=async()=>{await pg.waitForTimeout(300);await pg.waitForFunction(()=>window.Chimera&&Chimera.app&&Chimera.app.S.rig&&document.getElementById('busy').hidden,{timeout:120000});await pg.waitForTimeout(700);};
  await ready(); require('fs').mkdirSync(path.join(__dirname,'../out'),{recursive:true}); const shot=n=>pg.screenshot({path:path.join(__dirname,'../out/flow_'+n+'.png')});
  await pg.click('.beast[data-n=dragon]'); await ready(); await shot('1dragon');
  await pg.click('[data-t=body]'); await pg.waitForTimeout(200); await shot('2body');
  await pg.click('#toggles [data-k=sail]'); await ready();
  await pg.click('#steppers [data-k=heads][data-d="1"]'); await ready();
  await pg.click('[data-t=skin]'); await pg.waitForTimeout(200);
  await pg.selectOption('#s-pattern','stripes'); await ready(); await shot('3skin');
  await pg.click('[data-t=motion]'); await pg.selectOption('#m-gait','fly'); await ready(); await shot('4motion');
  await pg.click('[data-t=lab]'); await ready(); await pg.waitForTimeout(600); await shot('5lab');
  await pg.click('[data-t=summon]'); await pg.fill('#prompt','a six-legged zebra-striped wolf that gallops'); await pg.click('#summon'); await ready(); await shot('6summon');
  for(const v of ['clay','bones','strain','grain','coords','weights','skin']){ await pg.click('#views [data-v='+v+']'); await pg.waitForTimeout(250);} 
  await pg.click('#mutate'); await ready(); await pg.click('#splice'); await ready(); await shot('7splice');
  await pg.click('#grip'); await pg.waitForTimeout(600); await shot('8shut');
  const info=await pg.evaluate(()=>({latin:document.getElementById('latin').textContent,stats:document.getElementById('stats').textContent,spec:JSON.stringify(Chimera.app.S.spec),glerr:Chimera.app.R.gl.getError()}));
  console.log(JSON.stringify(info)); console.log('errors',errs); await b.close();
})();
