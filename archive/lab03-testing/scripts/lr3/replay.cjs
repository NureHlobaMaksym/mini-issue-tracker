// Reproduce from a full lab03-testing checkout, including when experimental
// branches were not published. Only the new private repository is modified.
const fs = require("node:fs");
const path = require("node:path");
const os = require("node:os");
const { execFileSync } = require("node:child_process");
const assert = require("node:assert/strict");
const mode = process.argv[2] || "--all";
assert.ok(["--restore","--all"].includes(mode));
assert.equal(process.platform, "win32");
assert.equal(process.version, "v24.12.0");
for (const k of ["GIT_DIR","GIT_WORK_TREE","GIT_INDEX_FILE","GIT_OBJECT_DIRECTORY",
  "GIT_ALTERNATE_OBJECT_DIRECTORIES","NODE_OPTIONS","LR3_ROOT","LR3_RUN"])
  assert.ok(!process.env[k], k);
const origin = path.resolve(__dirname,"../..");
const temp = fs.mkdtempSync(path.join(os.tmpdir(),"lr3-replay-all-"));
const lab = path.join(temp,"lab03-testing");
const results = path.join(temp,"results");
fs.mkdirSync(results);
const t1 = "6f6007a460f350b74d2c0c37f854fd462266d36a";
const r0 = "b72512dc4ce1beafacfa08e7c57a44940c396a8f";
const mutations = [
  ["m1","f454d6af025aafd8ec1be0c0c1dcff5af4975b63",1797289585,"experiment(lr3): introduce M1 invalid status transition"],
  ["m2","ad2262a293bb752875956540d0b3ccbdbefc2329",1797289586,"experiment(lr3): introduce M2 partial PATCH persistence"],
  ["m3","bd4c77cf0c49df489782819b48cd8d5a549cad93",1797289586,"experiment(lr3): introduce M3 unsafe title persistence"],
  ["m1-fixed","4ac66ec0d9dae52235943e9c55fbfc88403a617a",1797291399,"fix(lr3): restore forbidden CLOSED to OPEN transition using tracker-slice"],
  ["m3-fixed","2bc711dd2d3a1106815dbe5d661101f69d97dbe9",1797292487,"fix(lr3): restore parameterized title persistence"]
];
const run = (cwd,bin,args) => execFileSync(bin,args,{cwd,stdio:"inherit",windowsHide:true});
const git = (args,extra={}) => execFileSync("git",args,{cwd:lab,windowsHide:true,encoding:"utf8",...extra}).trim();
const ci = cwd => run(cwd,process.env.ComSpec,["/d","/s","/c","npm.cmd ci --no-audit --no-fund"]);
const node = (cwd,...args) => run(cwd,process.execPath,args);
const script = f => path.join(lab,"scripts/lr3",f+".cjs");
function copy(f) {
  fs.mkdirSync(path.dirname(path.join(lab,f)),{recursive:true});
  fs.copyFileSync(path.join(origin,f),path.join(lab,f),fs.constants.COPYFILE_EXCL);
}
console.log("New workspace",temp);
fs.mkdirSync(lab);
git(["init","-q","--initial-branch=lab03-testing"]);
git(["config","core.autocrlf","false"]);
// Fetch just T1 and its ancestors by local path. No network Git remote.
git(["fetch","--quiet","--no-tags",origin,t1]);
git(["switch","--quiet","-c","lab03-testing",t1]);
assert.equal(git(["rev-parse","HEAD^"]),r0);
git(["tag","lab02-implemented",r0]);
const identities = git(["cat-file","commit",t1]).split("\n").filter(l=>/^(author|committer) /.test(l));
assert.equal(identities.length,2);
const ids = {};
for (const [label,hash,stamp,subject] of mutations) {
  const fix = label.endsWith("-fixed");
  const key = label.slice(0,2);
  const parent = fix ? ids[key] : r0;
  const patch = path.join(origin,"reports/lr3",fix ? "fixes/"+key+"-fix.patch" : "mutations/"+key+".patch");
  const env = {...process.env,GIT_INDEX_FILE:path.join(temp,label+".index")};
  git(["read-tree",parent],{env});
  git(["apply","--cached","--check",patch],{env});
  git(["apply","--cached",patch],{env});
  const tree = git(["write-tree"],{env});
  if (fix) assert.equal(tree,git(["rev-parse",r0+"^{tree}"]));
  // Original author and committer fields match T1. Restore only byte-identical
  // objects. Never write an approximation, a new identity or a replacement ref.
  const authors = identities.map(l=>l.replace(/ \d+ [+-]\d{4}$/," "+stamp+" +0100"));
  const input = ["tree "+tree,"parent "+parent,...authors,"",subject,""].join("\n");
  assert.equal(git(["hash-object","-t","commit","--stdin"],{input}),hash);
  assert.equal(git(["hash-object","-t","commit","-w","--stdin"],{input}),hash);
  ids[label]=hash;
  const b = "lab03-"+label;
  git(["worktree","add","--quiet","-b",b,path.join(temp,b),hash]);
  console.log("Verified",b,hash,tree);
  if (!fix) {
    copy("reports/lr3/mutations/r0-"+key+".json");
    copy("reports/lr3/mutations/mutant-"+key+".json");
  }
}
const base = path.join(temp,"r0");
git(["worktree","add","--quiet","--detach",base,r0]);
for (const f of ["run-mutation-experiment","mutation-control","scan-security","review-tracked","security-controls","nfr03"])
  copy("scripts/lr3/"+f+".cjs");
assert.equal(git(["diff","--name-only","HEAD"]),"");
console.log("Verified T1 and five exact reconstructions from patches",lab);
if (mode==="--all") {
  ci(lab);
  ci(base);
  for (const id of ["m1","m2","m3"]) ci(path.join(temp,"lab03-"+id));
  node(base,script("reproduce"),"t0");
  node(lab,script("reproduce"),"t1");
  node(lab,script("run-mutation-experiment"),results,"--run");
  node(lab,script("scan-security"),results);
  node(lab,"--import","tsx",script("security-controls"),path.join(results,"http.json"));
  node(lab,script("review-tracked"));
  node(lab,"--import","tsx",script("nfr03"));
  assert.equal(git(["diff","--name-only","HEAD"]),"");
  console.log("Completed. Fresh results",results);
}
