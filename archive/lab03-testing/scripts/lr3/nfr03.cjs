// From the project root on Windows: node --import tsx scripts/lr3/nfr03.cjs
const fs = require("node:fs");
const path = require("node:path");
const os = require("node:os");
const { execFileSync, spawn } = require("node:child_process");
const { createHash } = require("node:crypto");
const { DatabaseSync } = require("node:sqlite");
const { pathToFileURL } = require("node:url");
const assert = require("node:assert/strict");
const t1 = "6f6007a460f350b74d2c0c37f854fd462266d36a";
const root = path.resolve(__dirname, "../..");
const git = (...args) => execFileSync("git", args, {cwd:root,encoding:"utf8"});
const sha = b => createHash("sha256").update(b).digest("hex");
function verify() {
  const paths = ["backend/src","backend/tests","package.json","backend/package.json","package-lock.json"];
  git("diff","--exit-code",t1,"--",...paths);
  assert.equal(git("status","--short","-uall","--",...paths),"");
  const files = git("ls-tree","-r","--name-only",t1,"--","backend/tests").trim().split(/\r?\n/);
  assert.deepEqual(files.sort(),fs.readdirSync(path.join(root,"backend/tests")).map(f=>"backend/tests/"+f).sort());
  return Object.fromEntries(files.map(f=>{
    const lf = fs.readFileSync(path.join(root,f),"utf8").replace(/\r\n/g,"\n");
    assert.equal(lf,git("show",t1+":"+f));
    return [f,sha(lf)];
  }));
}
function snapshot(file) {
  const db = new DatabaseSync(file,{readOnly:true});
  try {
    assert.equal(db.prepare("PRAGMA integrity_check").get().integrity_check,"ok");
    const schema = db.prepare("SELECT * FROM sqlite_schema ORDER BY name").all();
    const tables = schema.filter(o=>o.type==="table").map(o=>o.name);
    assert.deepEqual(tables,["comments","issues","sqlite_sequence","users"]);
    const data = Object.fromEntries(tables.map(t=>[t,db.prepare("SELECT * FROM "+t+" ORDER BY rowid").all()]));
    return {sha256:sha(fs.readFileSync(file)),schemaSha256:sha(JSON.stringify(schema)),data};
  } finally { db.close(); }
}
async function main() {
  assert.equal(process.platform,"win32");
  for (const name of ["NODE_OPTIONS","NODE_TEST_CONTEXT","NODE_V8_COVERAGE","LR3_RUN"])
    assert.ok(!process.env[name],name);
  const hashes = verify();
  console.log("NFR-03 UTC",new Date().toISOString(),"Node",process.version,"SQLite",process.versions.sqlite);
  console.log("HEAD",git("rev-parse","HEAD").trim(),"T1",t1,"test hashes (LF)",JSON.stringify(hashes));
  const {createApp} = await import(pathToFileURL(path.join(root,"backend/src/app.ts")).href);
  const dir = fs.mkdtempSync(path.join(os.tmpdir(),"lr3-nfr03-"));
  const file = path.join(dir,"control","synthetic.db");
  const temp = path.join(dir,"isolated");
  fs.mkdirSync(temp);
  let watcher;
  try {
    assert.ok(!fs.existsSync(file));
    const app = await createApp(file);
    try {
      await app.ready();
      assert.equal(app.server.listening,false);
      for (const [method,url,payload,status] of [
        ["POST","/issues",{title:"NFR-03 control",priority:"high",description:"Synthetic record"},201],
        ["PATCH","/issues/1",{assignee_id:2},200],
        ["POST","/issues/1/comments",{author_id:1,text:"NFR-03 sentinel"},201]
      ]) assert.equal((await app.inject({method,url,payload})).statusCode,status);
    } finally { await app.close(); }
    const before = snapshot(file);
    assert.equal(before.data.issues[0].title,"NFR-03 control");
    assert.equal(before.data.issues[0].assignee_id,2);
    assert.equal(before.data.comments[0].text,"NFR-03 sentinel");
    console.log("before",JSON.stringify(before));
    console.log("cwd . | DATABASE_PATH=<private>/control/synthetic.db | TEMP=TMP=<private>/isolated");
    const seen = new Set();
    watcher = fs.watch(temp,{recursive:true},(_,f)=>{
      const s = f && f.replaceAll("\\","/");
      if (s && /^tracker-test-[^/]+\/test\.db$/.test(s)) seen.add(s);
    });
    const env = {...process.env,TEMP:temp,TMP:temp,DATABASE_PATH:file};
    console.log("cmd /d /s /c npm.cmd test");
    const child = spawn(env.ComSpec,["/d","/s","/c","npm.cmd test"],{env,cwd:root,windowsHide:true});
    let stdout = "";
    child.stdout.setEncoding("utf8").on("data",s=>{stdout+=s;process.stdout.write(s);});
    child.stderr.pipe(process.stderr);
    const code = await new Promise((ok,fail)=>{child.on("error",fail);child.on("close",ok);});
    watcher.close();
    const after = snapshot(file);
    console.log("npm test exit",code,"\nafter",JSON.stringify(after));
    const left = fs.readdirSync(temp).filter(x=>x.startsWith("tracker-test-"));
    console.log("SQLite paths",seen.size,JSON.stringify([...seen].sort()),"remaining",JSON.stringify(left));
    assert.deepEqual(after,before);
    assert.equal(code,0);
    const names = text => [...text.matchAll(/^✔ (.+) \([\d.]+ms\)\r?$/gm)].map(m=>m[1]).sort();
    assert.equal(names(stdout).length,31);
    assert.deepEqual(names(stdout),names(git("show",t1+":reports/lr3/t1-test.log")));
    for (const k of ["tests 31","pass 31","skipped 0","fail 0","todo 0","cancelled 0"])
      assert.ok(stdout.includes("ℹ "+k),k);
    assert.equal(seen.size,31);
    assert.deepEqual(left,[]);
    assert.deepEqual(verify(),hashes);
    console.log("PASS NFR-03 | 31/31 | same T1 names, hashes, data, schema and database bytes");
  } finally {
    watcher?.close();
    assert.equal(path.dirname(fs.realpathSync(dir)),fs.realpathSync(os.tmpdir()));
    assert.ok(path.basename(dir).startsWith("lr3-nfr03-") && !fs.lstatSync(dir).isSymbolicLink());
    fs.rmSync(dir,{recursive:true,maxRetries:3});
    console.log("Private fixture removed",!fs.existsSync(dir));
  }
}
main().catch(e=>{ console.error(e);process.exitCode=1; });
