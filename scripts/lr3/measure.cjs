const fs = require('node:fs'), path = require('node:path');
const { fileURLToPath } = require('node:url');
const { registerHooks } = require('node:module');
const { execFileSync, spawn } = require('node:child_process');
const { createInstrumenter } = require('istanbul-lib-instrument');
const { createCoverageMap } = require('istanbul-lib-coverage');
const inst = createInstrumenter({ esModules: true, parserPlugins: ['typescript'] });
const posix = p => p.split(path.sep).join('/');
const read = f => fs.readFileSync(f, 'utf8');
const env = process.env;
if (env.LR3_RUN && env.NODE_TEST_CONTEXT) {
  const root = env.LR3_ROOT;
  registerHooks({ load(url, ctx, next) {
    const result = next(url, ctx);
    if (!url.startsWith('file:')) return result;
    const name = posix(path.relative(root, fileURLToPath(url)));
    if (!/^backend\/src\/.*\.ts$/.test(name)) return result;
    const source = Buffer.from(result.source).toString('utf8');
    if (source !== read(path.join(root, name))) throw Error('Not raw TS: ' + name);
    return { ...result, source: inst.instrumentSync(source, name) };
  }});
  process.on('exit', () => fs.writeFileSync(
    path.join(env.LR3_RUN, process.pid + '.json'), JSON.stringify(globalThis.__coverage__ || {})
  ));
} else if (!env.LR3_RUN) {
  measure().catch(e => { console.error(e); process.exitCode = 1; });
}
async function measure() {
  const git = (...args) => execFileSync('git', args, {encoding:'utf8'}).trim();
  const names = fs.readdirSync('backend/src', {recursive:true, withFileTypes:true})
    .filter(x => x.isFile()).map(x => posix(path.relative('.', path.join(x.parentPath, x.name)))).sort();
  const tracked = git('ls-files', 'backend/src').split(/\r?\n/).sort();
  if (names.join() !== tracked.join() || names.some(n => !n.endsWith('.ts'))) throw Error('Check scope');
  const map = createCoverageMap({});
  for (const file of names) {
    inst.instrumentSync(read(file), file);
    map.addFileCoverage(inst.lastFileCoverage());
  }
  const run = fs.mkdtempSync(path.join(__dirname, 'raw-'));
  const temp = path.join(run, 'tmp');
  fs.mkdirSync(temp);
  const dbs = new Set();
  const watcher = fs.watch(temp, {recursive:true}, (_, f) => {
    if (f && /^tracker-test-[^/]+\/test\.db$/.test(posix(f))) dbs.add(posix(f));
  });
  const child = spawn(env.ComSpec, ['/d','/s','/c','npm.cmd test'], {
    windowsHide:true, stdio:'inherit',
    env:{ ...env, LR3_ROOT:process.cwd(), LR3_RUN:run, TEMP:temp, TMP:temp,
      NODE_OPTIONS:((env.NODE_OPTIONS || '') + ' --require "' + posix(__filename) + '"').trim() }
  });
  const exit = await new Promise((ok, fail) => { child.on('error', fail); child.on('exit', ok); });
  watcher.close();
  if (exit !== 0) throw Error('npm test exit ' + exit);
  const seen = new Set();
  const workers = fs.readdirSync(run).filter(f => f.endsWith('.json'));
  for (const file of workers) {
    const raw = JSON.parse(read(path.join(run,file)));
    if (!Object.keys(raw).length) throw Error('No counters');
    for (const [name, data] of Object.entries(raw)) {
      if (!names.includes(name)) throw Error(name);
      seen.add(name);
      const original = map.fileCoverageFor(name).data;
      for (const key of ['statementMap','branchMap','fnMap'])
        if (JSON.stringify(original[key]) !== JSON.stringify(data[key])) throw Error(name + ' ' + key);
    }
    map.merge(raw);
  }
  if (!seen.has('backend/src/app.ts')) throw Error('No app coverage');
  const counts = summary => Object.fromEntries(['lines','branches'].map(key => {
    const { covered, total } = summary[key];
    return [key,{ covered, total, pct: total ? +(100 * covered / total).toFixed(2) : null }];
  }));
  const files = {};
  for (const name of names) {
    const c = map.fileCoverageFor(name);
    const branches = Object.entries(c.branchMap).map(([k,b]) =>
      ({type:b.type,line:b.loc.start.line,hits:c.b[k]}));
    files[name] = {loaded:seen.has(name), ...counts(c.toSummary()),
      lineHits:c.getLineCoverage(), missingLines:c.getUncoveredLines().map(Number), branchHits:branches};
  }
  const result = {
    commit:git('rev-parse','HEAD'), tool:'istanbul-lib-instrument@6.0.3 + istanbul-lib-coverage@3.2.2',
    source:'backend/src/**/*.ts', command:'npm.cmd test', workers:workers.length,
    inventory:names.length, loaded:seen.size, total:counts(map.getCoverageSummary()), files
  };
  console.log('workers',workers.length,'files',names.length,'loaded',seen.size,result.total);
  console.log('Observed SQLite paths', dbs.size, [...dbs].sort(), 'remaining',fs.readdirSync(temp).filter(f=>f.startsWith('tracker-test-')));
  console.log('Not loaded',names.filter(n => !seen.has(n)));
  fs.writeFileSync(process.argv[2], JSON.stringify(result,null,2)+'\n');
}