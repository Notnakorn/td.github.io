// Times rendered frames with the app's own loop stopped. usage: node test/perf.js [W H] [creature]
const {chromium}=require(process.env.PLAYWRIGHT||'playwright');const path=require('path');
(async()=>{
  const W=+(process.argv[2]||1100),H=+(process.argv[3]||700),name=process.argv[4]||'tiger';
  const b=await chromium.launch({executablePath:process.env.CHROME||undefined,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--disable-background-networking','--disable-component-update','--disable-sync','--no-first-run']});
  const pg=await b.newPage({viewport:{width:W,height:H},deviceScaleFactor:1});
  pg.on('pageerror',e=>console.log('[pageerror]',e.message)); pg.on('console',m=>{const t=m.text(); if(m.type()==='error'&&!/fonts|ERR_|Failed to load/.test(t))console.log('[err]',t.slice(0,200));});
  await pg.route(/fonts\.(googleapis|gstatic)\.com/,r=>r.abort());
  await pg.goto('file://'+(process.env.FILE||path.join(__dirname,'../index.html'))+(process.env.HASH?'#'+process.env.HASH:''));
  const ready=()=>pg.waitForFunction(()=>window.Chimera&&Chimera.app&&Chimera.app.S.rig&&document.getElementById('busy').hidden,{timeout:180000});
  await ready();
  await pg.evaluate(n=>{const a=Chimera.app; a.S.lost=true; if(n!=='tiger'){a.S.spec={base:n};} return n!=='tiger'?a.apply():0;},name); await ready();
  const res=await pg.evaluate(async()=>{
    const a=Chimera.app,R=a.R,S=a.S,gl=R.gl,out={}; R.scale=1;
    const px=new Uint8Array(4), sync=()=>gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px); const time=(n)=>{ for(let i=0;i<2;i++){S.M.pose(i/8,i*.1);R.frame({phase:i/8,time:i*.1});sync();} const t=performance.now(); for(let i=0;i<n;i++){S.M.pose(i/n,i*.1);R.frame({phase:i/n,time:i*.1});sync();} return Math.round((performance.now()-t)/n); };
    const js=()=>{const t=performance.now();for(let i=0;i<200;i++){S.M.pose(i/200,i*.01);}return (performance.now()-t)/200;};
    const max=+(new URLSearchParams(location.search).get('shells')||10);
    R.view='skin'; R.shadows=1; R.shells=max; out.full=time(6);
    R.shells=0; out.noFur=time(6);
    R.shadows=0; out.noFurNoShadow=time(6);
    R.view='clay'; out.clayOnly=time(6);
    // a postage-stamp canvas leaves only the per-vertex work and fixed overhead
    R.view='skin'; R.shadows=1; R.scale=.08; R.shells=max; out.tinyFull=time(6); R.shells=0; out.tinyNoFur=time(6); R.env='water'; out.tinyWater=time(6); R.env='land'; R.scale=1;
    R.env='water'; out.noGround=time(4); R.env='land';
    R.view='skin'; R.shadows=1; R.shells=max; out.poseJS=js();
    out.verts=S.rig.stats.verts; out.px=gl.canvas.width+'x'+gl.canvas.height; out.shells=max; out.level=R.level; out.glerr=gl.getError();
    return out; });
  console.log(name, JSON.stringify(res)); await b.close();
})();
