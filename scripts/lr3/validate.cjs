const fs=require('node:fs'),path=require('node:path'), assert=require('node:assert/strict');
const root=process.cwd();
const git=(...args)=>require('node:child_process').execFileSync('git',args,{encoding:'utf8'}).trim();
const list=git('ls-files','backend/src').split(/\r?\n/).sort();
const coverage = require('./coverage.json'), results = require('./security-r0.json');
assert.deepEqual(list,Object.keys(coverage.files).sort());
assert.deepEqual(list,results.map(r=>path.relative(root,r.filePath).split(path.sep).join('/')).sort());
assert.equal(coverage.commit,git('rev-parse','HEAD'));
const raw=fs.readdirSync(__dirname).filter(n=>n.startsWith('raw-')).flatMap(d=>fs.readdirSync(path.join(__dirname,d)).filter(n=>n.endsWith('.json')).map(f=>require(path.join(__dirname,d,f))));
const inst=require('istanbul-lib-instrument').createInstrumenter({esModules:true,parserPlugins:['typescript']});
let lines=[], arms=[];
for(const name of list) {
 const file=coverage.files[name];
 const src=fs.readFileSync(name,'utf8');
 inst.instrumentSync(src, name);
 const blank=inst.lastFileCoverage();
 const actual=raw.map(r=>r[name]).filter(Boolean);
 assert.equal(!!actual.length,file.loaded);
 const seen={};
 for(const [k,s] of Object.entries(blank.statementMap)){
  const line=s.start.line;
  const hits=actual.reduce((n,a)=>n+a.s[k],0);
  seen[line]=Math.max(hits,seen[line]||0);
 }
 assert.deepEqual(seen,file.lineHits);
 const hits=Object.entries(blank.b).flatMap(([k,a])=>a.map((_,j)=>actual.reduce((n,d)=>n+d.b[k][j],0)));
 assert.deepEqual(hits,file.branchHits.flatMap(b=>b.hits));
 lines.push(...Object.values(seen));
 arms.push(...hits);
 for (const [k,ch] of [['lines',Object.values(seen)], ['branches',hits]]) {
   assert.equal(ch.length,file[k].total);
   assert.equal(ch.filter(n=>n>0).length,file[k].covered);
 }
}
for(const [k,arr] of [['lines',lines],['branches',arms]]) {
 const num=arr.filter(n=>n>0).length,pct=+(100*num/arr.length).toFixed(2);
 assert.deepEqual(coverage.total[k],{covered:num,total:arr.length,pct});
 console.log(k,num,arr.length,pct);
}
console.log('Sources / coverage / scanner file sets identical:',list.length);
console.log('SAST totals',[...new Set(results.flatMap(r=>r.messages.map(m=>m.ruleId)))].map(rule=>[rule,results.flatMap(r=>r.messages).filter(m=>m.ruleId===rule).length]));
console.log('err/warn/suppressed',results.reduce((a,r)=>a+r.errorCount,0),results.reduce((a,r)=>a+r.warningCount,0),results.reduce((a,r)=>a+r.suppressedMessages.length,0));
console.log('Direct references vs lock');
const lock = require(path.resolve('package-lock.json'));
for(const k of ['','backend','frontend']){
 const manifest=require(path.resolve(k,'package.json'));
 for(const f of ['dependencies','devDependencies','workspaces','engines']) assert.deepEqual(manifest[f],lock.packages[k][f]);
}
console.log('3 manifests OK, link entries',Object.entries(lock.packages).filter(([_,v])=>v.link).map(a=>a[0]));
console.log('Packages resolved:',Object.values(lock.packages).filter(v=>v.resolved&&!v.link).length,'integrity:',Object.values(lock.packages).filter(v=>v.integrity).length);
console.log('TS parser',require(path.resolve('node_modules/@typescript-eslint/parser/package.json')).version);