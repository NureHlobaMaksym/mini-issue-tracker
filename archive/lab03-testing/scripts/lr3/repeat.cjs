const fs=require('node:fs'),path=require('node:path'),cp=require('node:child_process');
const dir=path.join(__dirname,'repeat'),fd=fs.openSync(path.join(dir,'coverage.log'),'w');
const r=cp.spawnSync(process.execPath,[path.join(dir,'measure.cjs'),path.join(dir,'coverage.json')],{windowsHide:true,stdio:['ignore',fd,fd]});
fs.closeSync(fd);
console.log('Exit code',r.status);
console.log(fs.readFileSync(path.join(dir,'coverage.log'),'utf8'));
if (r.status!==0)process.exit(1);
