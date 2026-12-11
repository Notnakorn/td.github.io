// usage: node sheet.js out.png "c=horse,tiger&ph=.3&cols=4&cw=300&ch=220"
const {chromium}=require(process.env.PLAYWRIGHT||'playwright');const fs=require('fs'),path=require('path');
(async()=>{
  const [out,query]=process.argv.slice(2); const q=new URLSearchParams(query);
  const dir=path.join(__dirname,'../src');
  const core=fs.readdirSync(dir).filter(f=>/^\d\d_.*\.js$/.test(f)&&f.slice(0,2)<='10').sort().map(f=>fs.readFileSync(path.join(dir,f),'utf8')).join('\n');
  fs.mkdirSync(path.join(__dirname,'../out'),{recursive:true});fs.writeFileSync(path.join(__dirname,'../out/sheet.html'),fs.readFileSync(path.join(__dirname,'sheet.html'),'utf8').replace('__CORE__',()=>core));
  const b=await chromium.launch({executablePath:process.env.CHROME||undefined,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--disable-background-networking','--disable-component-update','--disable-sync','--no-first-run']});
  const cols=+(q.get('cols')||4),cw=+(q.get('cw')||300),ch=+(q.get('ch')||220);
  const n=(q.get('c')||'horse').split(',').length*(q.get('ph')||'.3').split(',').length*(q.get('view')||'skin').split(',').length*(q.get('yaw')||'.62').split(',').length*(q.get('g')||'').split(',').length;
  const pg=await b.newPage({viewport:{width:cols*(cw+2),height:Math.ceil(n/cols)*(ch+2)}});
  pg.on('console',m=>{const t=m.text(); if(!/GPU stall|GL Driver/.test(t))console.log('[page]',t)});pg.on('pageerror',e=>console.log('[pageerror]',e.message));
  await pg.goto('file://'+path.join(__dirname,'../out/sheet.html')+'?'+query);
  await pg.waitForFunction(()=>document.title==='done',{timeout:300000}).catch(e=>console.log('timeout'));
  await pg.screenshot({path:out});await b.close();
})();
