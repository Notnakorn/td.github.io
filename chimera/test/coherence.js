// Coat coherence: does each creature's head wear the same coat as its body?  usage: node test/coherence.js [name,name,...]
const {chromium}=require(process.env.PLAYWRIGHT||'playwright');const fs=require('fs'),path=require('path');
(async()=>{
  const CH=require('./load')(); const names=(process.argv[2]||CH.presets.join(',')).split(',');
  const dir=path.join(__dirname,'../src'); const core=fs.readdirSync(dir).filter(f=>/^\d\d_.*\.js$/.test(f)&&f.slice(0,2)<='10').sort().map(f=>fs.readFileSync(path.join(dir,f),'utf8')).join('\n');
  fs.mkdirSync(path.join(__dirname,'../out'),{recursive:true});fs.writeFileSync(path.join(__dirname,'../out/sheet.html'),fs.readFileSync(path.join(__dirname,'sheet.html'),'utf8').replace('__CORE__',()=>core));
  const b=await chromium.launch({executablePath:process.env.CHROME||undefined,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--disable-background-networking','--no-first-run']});
  const pg=await b.newPage({viewport:{width:1202,height:602}}); const out={};
  pg.on('console',m=>{const t=m.text(); if(t.startsWith('COAT ')){const i=t.indexOf(' ',5); out[t.slice(5,i)]=JSON.parse(t.slice(i+1));} else if(/ERR|rror/.test(t)&&!/403|net::/.test(t)) console.log('[page]',t);}); pg.on('pageerror',e=>console.log('[pageerror]',e.message));
  await pg.goto('file://'+path.join(__dirname,'../out/sheet.html')+'?c='+names.join(',')+'&ph=0&cols=1&cw=1200&ch=600&coat=1&jaw=0');
  await pg.waitForFunction(()=>document.title==='done',{timeout:1800000}).catch(()=>console.log('timeout')); await b.close();
  const cm=v=>v==null?'   -  ':((v*100).toFixed(v<.1?1:0)+' cm').padStart(6); let bad=0;
  for(const n of names){ const r=out[n]; if(!r){console.log(n.padEnd(10),'no report');continue;} if(!r.zones.length){console.log(n.padEnd(10),r.note||'nothing to measure');continue;}
    console.log(n.padEnd(10), r.problems.length?'WARN':'ok  ', r.zones.map(z=>z.name+': marks '+(r.twoTone?(z.cover*100).toFixed(0).padStart(2)+'%':' -')+' every'+cm(z.spacing)+', fur'+cm(z.fur)).join(' | '));
    for(const p of r.problems){ console.log('             ! '+p); } for(const p of r.notes||[]){ console.log('             (by design) '+p); } if(r.problems.length) bad++; }
  console.log(names.length+' creatures, '+bad+' with a break between head and body');
})();
