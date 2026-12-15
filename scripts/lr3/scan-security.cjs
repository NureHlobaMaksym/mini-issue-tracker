// Run from the integration checkout. The three commits must exist locally.
// node scripts/lr3/scan-security.cjs [new-or-empty-output-directory]
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const os = require("node:os");
const { spawnSync } = require("node:child_process");
const { createHash } = require("node:crypto");
const { createRequire } = require("node:module");
const root = path.resolve(__dirname, "../..");
const out = process.argv[2] ? path.resolve(process.argv[2]) :
  fs.mkdtempSync(path.join(os.tmpdir(), "lr3-scan-results-"));
const logs = path.join(out, "security-logs");
const versions = [
  ["r0-repeat", "b72512dc4ce1beafacfa08e7c57a44940c396a8f"],
  ["m3", "bd4c77cf0c49df489782819b48cd8d5a549cad93"],
  ["m3-fixed", "2bc711dd2d3a1106815dbe5d661101f69d97dbe9"],
];
const t1 = "6f6007a460f350b74d2c0c37f854fd462266d36a";
const read = p => fs.readFileSync(p, "utf8");
const json = p => JSON.parse(read(p));
const lf = s => s.replace(/\r\n/g, "\n");
const sha = s => createHash("sha256").update(s).digest("hex");
const config = lf(read(path.join(__dirname, "security.cjs")));
const lockPath = path.join(__dirname, "tools-lock.json");
const baseline = path.join(root, "reports/lr3/security-r0.json");
const baselineSha = "2c80fe0f0772fc2bf48fcf75ca5512a71a23ff0a4f52cf6e42206494cae70830";
assert.equal(sha(config), "0a2ea95c0bbc7a7f071be8cd21044980c5e71fbc668a60407c87d18a101477f3");
assert.equal(sha(fs.readFileSync(baseline)), baselineSha);
assert.equal(process.version, "v24.12.0");
for (const name of ["NODE_OPTIONS","NODE_PATH","ESLINT_USE_FLAT_CONFIG","GIT_DIR","GIT_WORK_TREE"])
  assert.ok(!process.env[name], name);
fs.mkdirSync(logs, { recursive:true });
for (const [label] of versions)
  assert.ok(!fs.existsSync(path.join(out, "security-" + label + ".json")));
for (const label of ["setup", ...versions.map(v=>v[0])])
  assert.ok(!fs.existsSync(path.join(logs, "scan-" + label + ".log")));
let log;
function start(label) {
  log = path.join(logs, "scan-" + label + ".log");
  fs.writeFileSync(log, "UTC " + new Date().toISOString() + "\n", {flag:"wx"});
}
const logLine = s => fs.appendFileSync(log, s + "\n");
function run(cwd, bin, ...args) {
  logLine("cwd " + cwd + "\nargv " + JSON.stringify([bin, ...args]));
  const p = spawnSync(bin, args, {cwd, encoding:"utf8", windowsHide:true});
  logLine("stdout\n" + (p.stdout || "") + "stderr\n" + (p.stderr || "") + "exit " + p.status);
  if (p.error) throw p.error;
  assert.equal(p.status, 0, "see " + log);
  return p.stdout.trim();
}
const git = (cwd,...args) => run(cwd,"git",...args);
const npm = (cwd,...args) => process.platform === "win32" ?
  run(cwd,process.env.ComSpec,"/d","/s","/c","npm.cmd " + args.join(" ")) :
  run(cwd,"npm",...args);
function portable(rows) {
  return rows.map(({filePath,source,...other}) => {
    const file = filePath.replaceAll("\\","/");
    const i = file.lastIndexOf("/backend/src/");
    assert.ok(i >= 0);
    return {...other,filePath:file.slice(i+1),source:source === undefined ? undefined : lf(source)};
  }).sort((a,b)=>a.filePath.localeCompare(b.filePath));
}
const temp = fs.mkdtempSync(path.join(os.tmpdir(), "lr3-sec-"));
const project = path.join(temp,"snapshot");
const tools = path.join(temp,"isolated");
const cfg = path.join(tools,"security.cjs");
function snapshot(commit) {
  assert.equal(git(project, "rev-parse","HEAD"),commit);
  assert.equal(git(project,"status","--porcelain=v1","--untracked-files=all"),"");
  git(project,"diff","--exit-code","HEAD","--","backend/src");
  const files = git(project,"ls-tree","-r","--name-only",commit,"--","backend/src")
    .split(/\r?\n/).filter(f=>f.endsWith(".ts")).sort();
  assert.equal(files.length,27);
  const hashes = Object.fromEntries(files.map(f=>[f,sha(fs.readFileSync(path.join(project,f)))]));
  logLine("backend/src SHA-256 " + JSON.stringify(hashes));
  assert.equal(sha(read(cfg)),sha(config));
  return hashes;
}
start("setup");
try {
  logLine("node " + process.version + "\noriginal security-r0.json SHA-256 " + baselineSha);
  for (const f of ["scripts/lr3/security.cjs","scripts/lr3/tools-lock.json"])
    git(root,"diff","--exit-code",t1,"--",f);
  for (const [,hash] of versions) assert.equal(git(root,"rev-parse",hash+"^{commit}"), hash);
  const npmVersion = npm(root,"--version");
  assert.equal(npmVersion, "11.6.2");
  git(root,"clone","--no-tags","--no-hardlinks","--no-checkout",".",project);
  const checkout = hash => git(project,"-c","core.autocrlf=false","switch","--detach",hash);
  checkout(versions[0][1]);
  npm(project,"ci","--no-audit","--no-fund");
  fs.mkdirSync(tools);
  const lock = json(lockPath);
  fs.writeFileSync(path.join(tools,"package.json"),JSON.stringify({private:true,...lock.packages[""]}));
  fs.copyFileSync(lockPath,path.join(tools,"package-lock.json"));
  npm(tools,"ci","--ignore-scripts","--no-audit","--no-fund");
  const installed = json(path.join(tools,"node_modules/.package-lock.json")).packages;
  const keys = Object.keys(lock.packages).filter(Boolean).sort();
  assert.equal(keys.length,47);
  assert.deepEqual(Object.keys(installed).sort(),keys);
  for (const k of keys) {
    for (const field of ["version","integrity"]) assert.equal(installed[k][field],lock.packages[k][field]);
  }
  fs.writeFileSync(cfg,config,{flag:"wx"});
  logLine("verified package versions and integrity " + keys.length + "\nconfig SHA-256 " + sha(config));
  const plugin = createRequire(cfg)("eslint-plugin-security");
  const rules = Object.keys(plugin.configs.recommended.rules);
  assert.equal(rules.length,15);
  logLine("recommended " + JSON.stringify(rules) + "\nadditional no-restricted-syntax");
  const toolsInfo = {
    node:process.version,npm:npmVersion,
    eslint:json(path.join(project,"node_modules/eslint/package.json")).version,
    typescriptEslint:json(path.join(project,"node_modules/typescript-eslint/package.json")).version,
    parser:json(path.join(project,"node_modules/@typescript-eslint/parser/package.json")).version,
    security:json(path.join(tools,"node_modules/eslint-plugin-security/package.json")).version
  };
  assert.deepEqual(Object.values(toolsInfo),["v24.12.0","11.6.2","9.39.5","8.75.0","8.75.0","4.2.1"]);
  logLine(JSON.stringify(toolsInfo));
  const original = portable(json(baseline));
  for (const [label,hash] of versions) {
    start(label);
    logLine("version " + label + " " + hash + "\n" + JSON.stringify(toolsInfo) +
      "\nrules 15 recommended + no-restricted-syntax\nconfig SHA-256 " + sha(config));
    if (hash !== versions[0][1]) checkout(hash);
    git(project,"diff","--exit-code",versions[0][1],"HEAD","--","package-lock.json",
      "package.json","backend/package.json","frontend/package.json");
    logLine("BEFORE");
    const before = snapshot(hash);
    const file = path.join(out,"security-" + label + ".json");
    assert.ok(!fs.existsSync(file));
    run(project,process.execPath,"node_modules/eslint/bin/eslint.js",
      "--no-config-lookup","--no-inline-config","--config",cfg,"backend/src/**/*.ts",
      "--format","json","--output-file",file);
    logLine("AFTER");
    assert.deepEqual(snapshot(hash),before);
    const raw = json(file);
    const data = portable(raw);
    assert.deepEqual(data.map(x=>x.filePath).sort(),Object.keys(before));
    for (const row of data) if (row.source !== undefined)
      assert.equal(row.source,lf(read(path.join(project,row.filePath))));
    const counts = {files:raw.length,errors:0,warnings:0,suppressed:0,byRule:{}};
    for (const r of data) {
      counts.errors += r.errorCount;
      counts.warnings += r.warningCount;
      counts.suppressed += r.suppressedMessages.length;
      for (const m of r.messages) {
        counts.byRule[m.ruleId] = (counts.byRule[m.ruleId] || 0) + 1;
        logLine(JSON.stringify({file:r.filePath,...m}));
      }
    }
    logLine("JSON SHA-256 " + sha(fs.readFileSync(file)) + "\n" + JSON.stringify(counts));
    logLine("sources unchanged, clean before and after");
    if (label !== "m3") {
      assert.deepEqual(data,original);
      logLine("identical to original after path and CRLF normalization");
    }
    console.log(label,hash,counts);
  }
  assert.equal(sha(fs.readFileSync(baseline)),baselineSha);
  console.log("Output",out);
} catch (e) {
  logLine("Stopped " + e.message);
  throw e;
} finally {
  // Only the fresh private clone and its private npm tree are disposable.
  assert.equal(path.dirname(fs.realpathSync(temp)),fs.realpathSync(os.tmpdir()));
  assert.ok(path.basename(temp).startsWith("lr3-sec-") && !fs.lstatSync(temp).isSymbolicLink());
  fs.rmSync(temp,{recursive:true,maxRetries:3,retryDelay:300});
}
