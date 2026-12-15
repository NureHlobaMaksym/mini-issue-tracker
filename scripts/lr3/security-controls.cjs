// Local observations outside the frozen test suite. Invoke with node --import tsx.
const fs = require("node:fs");
const path = require("node:path");
const os = require("node:os");
const assert = require("node:assert/strict");
const { execFileSync } = require("node:child_process");
const { pathToFileURL } = require("node:url");
const { DatabaseSync } = require("node:sqlite");
const { createHash } = require("node:crypto");
const root = path.resolve(__dirname, "../..");
const output = path.resolve(process.argv[2] || "security-http.json");
const git = (...args) => execFileSync("git",args,{cwd:root,encoding:"utf8"}).trim();
const t1 = "6f6007a460f350b74d2c0c37f854fd462266d36a";
const r0 = "b72512dc4ce1beafacfa08e7c57a44940c396a8f";
const areas = ["backend/src","frontend/src","backend/tests","package.json","package-lock.json"];
function verify() {
  assert.equal(git("rev-parse","HEAD"),t1);
  git("diff","--exit-code",r0,"--","backend/src","frontend/src","package.json","package-lock.json");
  assert.equal(git("status","--porcelain=v1","-uall","--",...areas),"");
  return git("rev-parse","HEAD:backend/src");
}
const log = {head:t1, equivalentSource:r0, backend:verify(), node:process.version,
  sqlite:process.versions.sqlite, started:new Date().toISOString(), transport:"Fastify.inject",
  scriptSha256:createHash("sha256").update(fs.readFileSync(__filename)).digest("hex"),
  exchanges:[], observations:[]};
let app;
async function request(step,method,url,payload) {
  const options = {method,url};
  if (payload !== undefined) options.payload = payload;
  if (typeof payload === "string") options.headers = {"content-type":"application/json"};
  const response = await app.inject(options);
  const body = response.json();
  log.exchanges.push({step,request:options,status:response.statusCode,headers:response.headers,body});
  return {status:response.statusCode,body};
}
async function expect(step,method,url,status,payload) {
  const response = await request(step,method,url,payload);
  assert.equal(response.status,status,step);
  return response.body;
}
async function state(step) {
  return {
    issues:await expect(step+".issues","GET","/issues",200),
    issue:await expect(step+".issue","GET","/issues/1",200),
    comments:await expect(step+".comments","GET","/issues/1/comments",200)
  };
}
async function observe(id,method,url,payload,expected=422,lock=null) {
  const before = await state(id+".before");
  let res;
  if (lock) lock.exec("BEGIN IMMEDIATE");
  try { res = await request(id,method,url,payload); }
  finally { if (lock) lock.exec("ROLLBACK"); }
  const after = await state(id+".after");
  const err = res.body.error;
  const clear = !/(?:\bat .+:\d+:\d+|SQLITE_|database is locked|traceback|node:|[a-z]:[\\/]|\/(?:home|tmp|Users)\/|INSERT INTO|SELECT \*|\.ts:\d+)/i.test(JSON.stringify(res.body));
  const result = {id,method,url,status:res.status,expected,error:err,
    equal:require("node:util").isDeepStrictEqual(before,after),noInternalDetails:clear};
  log.observations.push(result);
  console.log(id,method,url,res.status,err?.code,err?.field || "-", "unchanged",result.equal,"noInternalDetails",clear);
  assert.equal(res.status,expected,id);
  assert.deepEqual(after,before,id);
  assert.deepEqual(Object.keys(res.body),["error"]);
  assert.ok(clear && typeof err.message === "string" && err.message.length);
  assert.deepEqual(Object.keys(err).sort(),expected===422?["code","field","message"]:["code","message"]);
  assert.equal(err.code,expected===422?"validation_error":expected===404?"issue_not_found":"internal_error");
  if (expected===422) assert.ok(typeof err.field==="string" && err.field.length);
}
async function main() {
  assert.ok(!fs.existsSync(output));
  const {createApp} = await import(pathToFileURL(path.join(root,"backend/src/app.ts")).href);
  const dir = fs.mkdtempSync(path.join(os.tmpdir(),"lr3-http-"));
  const file = path.join(dir,"synthetic.db");
  try {
    assert.ok(!fs.existsSync(file));
    app = await createApp(file);
    await app.ready();
    log.listening = app.server.listening;
    assert.equal(log.listening,false);
    console.log("T1",t1,"backend tree",log.backend,"listening",log.listening);
    const issues = "/issues", item = issues+"/1", comments = item+"/comments";
    for (const title of ["Save button","O'Brien"]) {
      const row = await expect("create","POST",issues,201,{title});
      const read = await expect("read","GET",issues+"/"+row.id,200);
      assert.equal(read.title,title);
      assert.deepEqual(read,row);
      console.log("POST 201 GET 200",row.id,title,read.title);
    }
    const assigned = await expect("assign","PATCH",item,200,{assignee_id:1});
    assert.equal(assigned.priority,"medium");
    assert.equal(assigned.assignee_id,1);
    for (const author_id of [1,2]) {
      const row = await expect("author."+author_id,"POST",comments,201,{author_id,text:"Synthetic "+author_id});
      assert.equal(row.author_id,author_id);
      console.log("synthetic author_id",author_id,"201 no credentials");
    }
    const cases = [
      ["V01","POST",issues,{title:"a".repeat(121)}],
      ["V02","POST",issues,{title:"Length check",description:"b".repeat(2001)}],
      ["V03","POST",comments,{author_id:1,text:"c".repeat(1001)}],
      ["V04","POST",issues,{title:"Unknown field",extra:true}],
      ["V05","PATCH",item,{title:"Valid title",extra:1}],
      ["V06","PATCH",item+"/status",{status:"UNKNOWN"}],
      ["V07","POST",issues,{title:"Case check",priority:"HIGH"}],
      ["V08","PATCH",item,{assignee_id:"1"}],
      ["V09","POST",comments,{author_id:true,text:"Type check"}],
      ["V10","POST",comments,{author_id:999,text:"Unknown author"}],
      ["V11","PATCH",item,{priority:"high",assignee_id:999}],
      ["V12","PATCH",item,{title:"Valid title",priority:"urgent"}],
      ["V13","POST",issues,{title:"Null check",description:null}],
      ["V14","POST",issues,'{"title":'],
      ["V15","POST",issues,{title:"Size check",description:"x".repeat(33000)}],
      ["V16","GET",issues+"?status=unknown"],
      ["V17","GET",issues+"?priority=HIGH"],
      ["V18","GET",issues+"/9007199254740991",undefined,404],
      ["V19","GET",issues+"/9007199254740992"],
      ["V20","PATCH",item,{assignee_id:999}],
    ];
    for (const c of cases) await observe(...c);
    // Hold a writer reservation in this private, synthetic DB during one POST.
    const other = new DatabaseSync(file);
    try {
      await observe("V21","POST",issues,{title:"Temporary write lock"},500,other);
    } finally { other.close(); }
    assert.deepEqual(log.observations.at(-1).error,{code:"internal_error",message:"Внутрішня помилка сервера."});
    await expect("recovery","POST",issues,201,{title:"After lock release"});
    console.log("after lock POST 201");
    log.completed = true;
  } finally {
    if (app) await app.close();
    assert.equal(path.dirname(fs.realpathSync(dir)),fs.realpathSync(os.tmpdir()));
    assert.ok(path.basename(dir).startsWith("lr3-http-") && !fs.lstatSync(dir).isSymbolicLink());
    fs.rmSync(dir,{recursive:true});
    log.cleaned = !fs.existsSync(dir);
    log.after = verify();
    assert.equal(log.after,log.backend);
    log.finished = new Date().toISOString();
    fs.writeFileSync(output,JSON.stringify(log,null,2)+"\n",{flag:"wx"});
    console.log("exchanges",log.exchanges.length,"observations",log.observations.length,
      "cleaned",log.cleaned,"source unchanged",log.after===log.backend);
  }
}
main().catch(e=>{ console.error(e); process.exitCode=1; });
