const fs=require('fs'),path=require('path');
module.exports=function(upto){
  const dir=path.join(__dirname,'../src');
  const files=fs.readdirSync(dir).filter(f=>/^\d\d_.*\.js$/.test(f)&&(!upto||f.slice(0,2)<=upto)&&(upto==='all'||f.slice(0,2)<'10')).sort();
  const src=files.map(f=>fs.readFileSync(path.join(dir,f),'utf8')).join('\n')+'\nreturn CH;';
  return new Function(src)();
};
