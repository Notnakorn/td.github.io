const fs=require('fs'),path=require('path');
const dir=path.join(__dirname,'src');
const files=fs.readdirSync(dir).filter(f=>/^\d\d_.*\.js$/.test(f)).sort();
const js='(function(){"use strict";\n'+files.map(f=>fs.readFileSync(path.join(dir,f),'utf8')).join('\n')+`
window.Chimera = CH;
const start = d => CH.startApp(d || {});
if (window.claude && window.claude.hot && window.claude.hot.ready) window.claude.hot.ready(start); else start(window.claude && window.claude.hot ? window.claude.hot.data : {});
})();`;
const html=fs.readFileSync(path.join(dir,'index.tpl.html'),'utf8').replace('/*__JS__*/',()=>js.replace(/<\/script/g,'<\\/script'));
fs.writeFileSync(path.join(__dirname,'index.html'),html);
console.log('built',(html.length/1024).toFixed(0)+' KB',files.join(' '));
