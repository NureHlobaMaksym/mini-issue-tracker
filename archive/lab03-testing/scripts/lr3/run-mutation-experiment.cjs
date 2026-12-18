// Windows / Node 24.12.0. Run in lab03-testing. No checkout or changes to the Git index.
const fs = require("node:fs");
const path = require("node:path");
const os = require("node:os");
const { execFileSync, spawn } = require("node:child_process");
const assert = require("node:assert/strict");
const { createHash } = require("node:crypto");

const root = path.resolve(__dirname, "../..");
const output = path.resolve(process.argv[2] || path.join(root, "reports/lr3"));
const logs = path.join(output, "mutation-runs");
const resultPath = path.join(output, "mutation-results.json");
const csvPath = path.join(output, "mutation-matrix.csv");
const commits = {
  R0: "b72512dc4ce1beafacfa08e7c57a44940c396a8f",
  T1: "6f6007a460f350b74d2c0c37f854fd462266d36a",
  M1: "f454d6af025aafd8ec1be0c0c1dcff5af4975b63",
  M2: "ad2262a293bb752875956540d0b3ccbdbefc2329",
  M3: "bd4c77cf0c49df489782819b48cd8d5a549cad93",
};
const mutants = ["M1", "M2", "M3"];
const suites = ["T0", "T1"];
const phases = ["main", "repeat"];
const extra = [
  "backend/tests/lr3-ai.test.ts",
  "backend/tests/lr3-supplemental.test.ts",
];
const draft = "reports/lr3/t-ai-draft.txt";
const config = [
  ".nvmrc",
  "package.json",
  "package-lock.json",
  "backend/package.json",
  "backend/tsconfig.json",
  "backend/tsconfig.tests.json",
  "frontend/package.json",
  "frontend/tsconfig.json",
];
const command = ["/d", "/s", "/c", "npm.cmd test"];
const at = (m) => path.resolve(root, "..", "lab03-" + m.toLowerCase());
const read = (file) => fs.readFileSync(file);
const bytes = (cwd, ...args) =>
  execFileSync("git", args, { cwd, windowsHide: true });
const git = (cwd, ...args) =>
  bytes(cwd, ...args)
    .toString()
    .trim();
const hash = (data) => createHash("sha256").update(data).digest("hex");
const lf = (buf) => Buffer.from(buf.toString("utf8").replace(/\r\n/g, "\n"));
const objectId = (buf) =>
  createHash("sha1")
    .update("blob " + buf.length + "\0")
    .update(buf)
    .digest("hex");
const fromCommit = (id, file) =>
  bytes(root, "cat-file", "blob", id + ":" + file);
const json = (file) => JSON.parse(read(file));
const lines = (str) => str.split(/\r?\n/).filter(Boolean);
const digest = (map) => hash(JSON.stringify(map));
const iso = () => new Date().toISOString();
const owned = new Map();
const record = {
  commits,
  preflight: {},
  plan: [],
  runs: [],
  transfers: [],
  final: {},
};
const trees = {};
const references = {};
const inputs = {};
const persist = () =>
  fs.writeFileSync(resultPath, JSON.stringify(record, null, 2) + "\n");

function inventory(id, ...folders) {
  const entries = bytes(root, "ls-tree", "-r", "-z", id, "--", ...folders)
    .toString()
    .split("\0")
    .filter(Boolean);
  return Object.fromEntries(
    entries.map((row) => {
      const [, blob, name] = row.match(/^100644 blob (\w{40})\t(.+)$/);
      return [name, blob];
    }),
  );
}

function checkedFiles(dir, entries) {
  const result = {};
  for (const [file, blob] of Object.entries(entries)) {
    const name = path.join(dir, file);
    assert.ok(fs.lstatSync(name).isFile(), name);
    const raw = read(name);
    const normalized = lf(raw);
    assert.equal(objectId(normalized), blob, "Unexpected file: " + name);
    result[file] = { blob, sha256: hash(raw), lfSha256: hash(normalized) };
  }
  return result;
}

function clean(dir, head, branch, allowed = []) {
  assert.equal(git(dir, "rev-parse", "HEAD"), head);
  assert.equal(git(dir, "branch", "--show-current"), branch);
  const state = lines(
    git(dir, "status", "--porcelain=v1", "--untracked-files=all"),
  );
  if (dir === root) {
    // The untracked records from step 4 and this experiment are deliberately outside T1.
    assert.ok(
      state.every((s) => s.startsWith("?? ")),
      "Tracked changes in lab03-testing",
    );
  } else {
    assert.deepEqual(state.sort(), allowed.map((file) => "?? " + file).sort());
  }
  return state;
}

function checkSuite(dir, suite) {
  const files = Object.keys(trees[suite]);
  const actual = fs
    .readdirSync(path.join(dir, "backend/tests"))
    .map((f) => "backend/tests/" + f);
  assert.deepEqual(
    actual.sort(),
    files.slice().sort(),
    "Unexpected test files",
  );
  const tests = checkedFiles(dir, trees[suite]);
  // The committed manifest lists every registered test, including all four iterations of T02.
  const cases = references[suite];
  assert.equal(cases.length, suite === "T0" ? 15 : 31);
  for (const c of cases) assert.equal(tests[c.file].lfSha256, c.sha256);
  return tests;
}

function installed(dir) {
  const lock = json(path.join(dir, "package-lock.json")).packages;
  const local = json(
    path.join(dir, "node_modules/.package-lock.json"),
  ).packages;
  const versions = {};
  for (const key of Object.keys(local).sort()) {
    const pkg = local[key];
    assert.equal(pkg.version, lock[key].version, key);
    assert.equal(pkg.integrity, lock[key].integrity, key);
    if (!key || pkg.link) continue;
    const version = json(path.join(dir, key, "package.json")).version;
    assert.equal(version, pkg.version, key);
    versions[key] = version;
  }
  for (const pkg of ["tsx", "fastify", "zod", "typescript"])
    assert.ok(versions["node_modules/" + pkg], pkg);
  return {
    installedEntries: Object.keys(local).length,
    packages: Object.keys(versions).length,
    versionMapSha256: digest(versions),
    tsx: versions["node_modules/tsx"],
    fastify: versions["node_modules/fastify"],
    zod: versions["node_modules/zod"],
    typescriptBackend: versions["backend/node_modules/typescript"],
    tsxShimSha256: hash(read(path.join(dir, "node_modules/.bin/tsx.cmd"))),
  };
}

function source(dir, id) {
  const entries = trees[id];
  const files = fs
    .readdirSync(path.join(dir, "backend/src"), {
      recursive: true,
      withFileTypes: true,
    })
    .filter((x) => !x.isDirectory())
    .map((x) =>
      path
        .relative(dir, path.join(x.parentPath, x.name))
        .split(path.sep)
        .join("/"),
    )
    .sort();
  assert.deepEqual(files, Object.keys(entries).sort());
  return checkedFiles(dir, entries);
}

function snapshot(m, suite) {
  const dir = at(m);
  const base = record.preflight[m];
  const status = clean(
    dir,
    commits[m],
    "lab03-" + m.toLowerCase(),
    suite === "T1" ? extra : [],
  );
  const src = source(dir, m);
  const conf = checkedFiles(dir, trees.config);
  assert.deepEqual(src, base.source);
  assert.deepEqual(conf, base.config);
  const deps = installed(dir);
  assert.deepEqual(deps, base.dependencies);
  const tests = checkSuite(dir, suite);
  assert.deepEqual(
    tests,
    suite === "T0" ? base.tests : { ...base.tests, ...record.copiedFiles },
  );
  return {
    head: commits[m],
    status,
    sourceSha256: digest(src),
    configSha256: digest(conf),
    versionsSha256: deps.versionMapSha256,
    testsSha256: digest(tests),
    files: Object.keys(tests),
    expectedTests: references[suite].length,
  };
}

function integration() {
  const status = clean(root, commits.T1, "lab03-testing");
  const tests = checkSuite(root, "T1");
  const original = checkedFiles(root, inventory(commits.T1, draft))[draft];
  assert.equal(
    original.lfSha256,
    "f5dec016c9bc4c8f45a03cf7261a5e4f45fea140eb71d15a3a3d04671b85d22a",
  );
  return {
    status,
    tests,
    draft: original,
    config: checkedFiles(root, trees.config),
    sourceSha256: digest(source(root, "R0")),
  };
}

// Control evidence is from step 4. No HTTP probes enter either test suite.
function evidence(m) {
  const name = "reports/lr3/mutations/mutant-" + m.toLowerCase() + ".json";
  const data = read(path.join(root, name));
  const result = JSON.parse(data);
  assert.equal(result.head, commits[m]);
  assert.ok(
    result.passed && result.ready && result.cleaned && !result.listening,
  );
  for (const file of result.changed) {
    // The control logs record SHA-256 of a Windows checkout. Accept LF or CRLF
    // only when the normalized bytes also match the frozen Git blob.
    const data = lf(read(path.join(at(m), file)));
    assert.equal(objectId(data), trees[m][file]);
    const crlf = Buffer.from(data.toString().replaceAll("\n", "\r\n"));
    assert.ok([hash(data), hash(crlf)].includes(result.sha256[file]), file);
  }
  return { path: name, sha256: hash(data), observed: result.observed };
}

function preflight() {
  assert.equal(process.platform, "win32");
  assert.equal(
    git(root, "rev-parse", "lab02-implemented^{commit}"),
    commits.R0,
  );
  assert.equal(git(root, "rev-parse", "HEAD^"), commits.R0);
  for (const k of [
    "NODE_OPTIONS",
    "NODE_TEST_CONTEXT",
    "NODE_V8_COVERAGE",
    "LR3_RUN",
    "LR3_ROOT",
  ])
    assert.ok(!process.env[k], k);
  trees.R0 = inventory(commits.R0, "backend/src");
  trees.config = inventory(commits.R0, ...config);
  trees.T0 = inventory(commits.R0, "backend/tests");
  trees.T1 = inventory(commits.T1, "backend/tests");
  assert.deepEqual(trees.T1, {
    ...trees.T0,
    ...inventory(commits.T1, ...extra),
  });
  const manifest = fromCommit(
    commits.T1,
    "reports/lr3/test-manifest.md",
  ).toString();
  const cases = lines(manifest)
    .filter((s) => /^\| \d+ \|/.test(s))
    .map((s) => {
      const cells = s.split("|").map((c) => c.trim());
      const [, file, number] = cells[3].match(
        /\(\.\.\/\.\.\/(backend\/tests\/.+\.ts)#L(\d+)\)/,
      );
      return {
        name: cells[2].slice(1, -1),
        file,
        line: Number(number),
        origin: cells[4],
        requirements: cells[5],
        sha256: cells[6].slice(1, -1).toLowerCase(),
      };
    });
  assert.equal(new Set(cases.map((c) => c.name)).size, 31);
  for (const suite of suites) {
    references[suite] = cases.filter((c) =>
      Object.hasOwn(trees[suite], c.file),
    );
    const prior = fromCommit(
      commits.T1,
      "reports/lr3/" + suite.toLowerCase() + "-test.log",
    ).toString();
    const names = Array.from(
      prior.matchAll(/^✔ (.+) \([\d.]+ms\)/gm),
      (r) => r[1],
    );
    assert.deepEqual(names.sort(), references[suite].map((c) => c.name).sort());
  }
  record.manifest = cases;
  for (const file of extra) inputs[file] = fromCommit(commits.T1, file);
  record.copiedFiles = Object.fromEntries(
    extra.map((f) => {
      const blob = objectId(inputs[f]);
      assert.equal(blob, trees.T1[f]);
      const sha256 = hash(inputs[f]);
      return [f, { blob, sha256, lfSha256: sha256 }];
    }),
  );
  const files = json(path.join(root, "package.json"));
  const backend = json(path.join(root, "backend/package.json"));
  const npm = execFileSync(
    process.env.ComSpec,
    ["/d", "/s", "/c", "npm.cmd --version"],
    { encoding: "utf8" },
  ).trim();
  record.environment = {
    utc: iso(),
    os: os.type(),
    release: os.release(),
    arch: os.arch(),
    node: process.version,
    sqlite: process.versions.sqlite,
    npm,
    git: git(root, "--version"),
    autocrlf: git(
      root,
      "config",
      "--default",
      "false",
      "--get",
      "core.autocrlf",
    ),
    launcher: "cmd.exe",
    args: command,
    scripts: [files.scripts.test, backend.scripts.test],
    transport: "stdout and stderr share an open log descriptor",
    temp: "unique TEMP and TMP per npm invocation",
  };
  record.preflight.T1 = integration();
  record.treeIds = {
    T0: git(root, "rev-parse", commits.R0 + ":backend/tests"),
    T1: git(root, "rev-parse", commits.T1 + ":backend/tests"),
    R0source: git(root, "rev-parse", commits.R0 + ":backend/src"),
  };
  for (const m of mutants) {
    const dir = at(m),
      branch = "lab03-" + m.toLowerCase();
    const status = clean(dir, commits[m], branch);
    assert.equal(git(dir, "show", "-s", "--format=%P", "HEAD"), commits.R0);
    assert.equal(
      git(dir, "rev-parse", "HEAD:backend/tests"),
      record.treeIds.T0,
    );
    assert.equal(git(dir, "merge-base", "HEAD", commits.T1), commits.R0);
    assert.ok(
      !fs.existsSync(path.join(dir, ".npmrc")) &&
        !fs.existsSync(path.join(dir, "backend/.npmrc")),
    );
    const changes = lines(git(dir, "diff", "--name-only", commits.R0, "HEAD"));
    assert.ok(
      changes.length && changes.every((f) => f.startsWith("backend/src/")),
    );
    trees[m] = inventory(commits[m], "backend/src");
    record.preflight[m] = {
      branch,
      head: commits[m],
      parent: commits.R0,
      status,
      changes,
      tree: git(dir, "rev-parse", "HEAD:backend/src"),
      source: source(dir, m),
      tests: checkSuite(dir, "T0"),
      config: checkedFiles(dir, trees.config),
      dependencies: installed(dir),
      control: evidence(m),
    };
    assert.deepEqual(
      record.preflight[m].dependencies,
      record.preflight.M1.dependencies,
    );
  }
  for (const phase of phases)
    for (const m of mutants)
      for (const suite of suites) {
        const id = [phase, suite.toLowerCase(), m.toLowerCase()].join("-");
        record.plan.push({
          id,
          phase,
          mutant: m,
          suite,
          cwd: "../lab03-" + m.toLowerCase(),
          command: "cmd /d /s /c npm.cmd test",
          log: "mutation-runs/" + id + ".log",
        });
      }
}

// Only remove files created by this invocation. Check their location, identity and bytes.
function verifyCopy(item) {
  const stat = fs.lstatSync(item.current, { bigint: true });
  assert.ok(stat.isFile() && stat.dev === item.dev && stat.ino === item.ino);
  const data = read(item.current);
  assert.ok(data.equals(inputs[item.file]));
  assert.equal(objectId(data), trees.T1[item.file]);
}

function transfer(m, action) {
  const dir = at(m);
  const folder = path.join(dir, "backend/tests");
  assert.equal(fs.realpathSync(folder), folder);
  for (const file of extra) {
    const target = path.join(dir, file);
    let item = owned.get(target);
    if (action === "add") {
      assert.ok(!item && !fs.existsSync(target));
      fs.writeFileSync(target, inputs[file], { flag: "wx" });
      const { dev, ino } = fs.lstatSync(target, { bigint: true });
      item = { file, dev, ino, current: target };
      owned.set(target, item);
    } else {
      verifyCopy(item);
      const next =
        action === "park"
          ? path.join(record.scratch, m + "-" + path.basename(file))
          : target;
      assert.ok(!fs.existsSync(next), next);
      fs.renameSync(item.current, next);
      item.current = next;
    }
    verifyCopy(item);
    record.transfers.push({
      action,
      mutant: m,
      file,
      utc: iso(),
      blob: trees.T1[file],
    });
  }
}

function cleanup() {
  for (const item of owned.values()) verifyCopy(item);
  for (const [target, item] of owned) {
    verifyCopy(item);
    fs.unlinkSync(item.current);
    record.transfers.push({
      action: "remove",
      file: item.file,
      worktree: path.basename(path.dirname(path.dirname(path.dirname(target)))),
      utc: iso(),
      blob: trees.T1[item.file],
    });
  }
  owned.clear();
}

async function execute(spec) {
  const { id, mutant: m, suite } = spec;
  const dir = at(m);
  const before = snapshot(m, suite);
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "lr3-" + id + "-"));
  const databases = new Set();
  const watcher = fs.watch(tmp, { recursive: true }, (_, file) => {
    const rel = file?.replaceAll("\\", "/");
    if (/^tracker-test-[^/]+\/test\.db$/.test(rel)) databases.add(rel);
  });
  const logfile = path.join(output, spec.log);
  const fd = fs.openSync(logfile, "wx");
  let exit, signal, wallMs;
  const started = iso();
  try {
    const stamp = process.hrtime.bigint();
    const child = spawn(process.env.ComSpec, command, {
      cwd: dir,
      windowsHide: true,
      stdio: ["ignore", fd, fd],
      env: { ...process.env, TMP: tmp, TEMP: tmp },
    });
    [exit, signal] = await new Promise((ok, fail) => {
      child.once("error", fail);
      child.once("close", (code, sig) => ok([code, sig]));
    });
    wallMs = Number(process.hrtime.bigint() - stamp) / 1e6;
  } finally {
    fs.closeSync(fd);
    watcher.close();
  }
  const finished = iso();
  const after = snapshot(m, suite);
  assert.deepEqual(after, before);
  const leftovers = fs.readdirSync(tmp);
  const sqlite = {
    temp: path.basename(tmp),
    paths: [...databases].sort(),
    count: databases.size,
    remaining: leftovers.filter((f) => f.startsWith("tracker-test-")),
  };
  if (!leftovers.length) fs.rmdirSync(tmp);
  const logSha256 = hash(read(logfile));
  console.log(
    id,
    "exit",
    exit,
    "wall_ms",
    wallMs.toFixed(3),
    "SQLite",
    sqlite.count,
  );
  return {
    ...spec,
    started,
    finished,
    exit,
    signal,
    wallMs,
    logSha256,
    before,
    after,
    sqlite,
  };
}

async function collect() {
  for (const name of [logs, resultPath, csvPath])
    assert.ok(!fs.existsSync(name), "Output exists: " + name);
  preflight();
  fs.mkdirSync(output, { recursive: true });
  fs.mkdirSync(logs);
  fs.writeFileSync(resultPath, "", { flag: "wx" });
  // Store the environment, commits and exact order before the first npm test.
  record.scratch = fs.mkdtempSync(path.join(os.tmpdir(), "lr3-transfers-"));
  persist();
  try {
    for (const spec of record.plan) {
      const m = spec.mutant;
      if (spec.phase === "repeat" && spec.suite === "T0") transfer(m, "park");
      if (spec.suite === "T1")
        transfer(m, spec.phase === "main" ? "add" : "restore");
      const run = await execute(spec);
      record.runs.push(run);
      persist();
    }
  } finally {
    cleanup();
    fs.rmdirSync(record.scratch);
    delete record.scratch;
    persist();
  }
  for (const m of mutants) record.final[m] = snapshot(m, "T0");
  const after = integration();
  const { status, ...current } = after;
  const { status: before, ...frozen } = record.preflight.T1;
  assert.deepEqual(current, frozen);
  record.final.T1 = { status, trackedAndDraftMatch: true, head: commits.T1 };
  record.finished = iso();
  persist();
}

// Analyze the unedited Node 24 spec reporter logs. Exit status alone is not evidence.
function scalar(token) {
  if (token === undefined) return null;
  if (/^\d+$/.test(token)) return Number(token);
  if (/^'.*'$|^".*"$/.test(token)) return token.slice(1, -1);
  return token;
}

function controlPair(m) {
  const name = "reports/lr3/mutations/r0-" + m.toLowerCase() + ".json";
  const raw = read(path.join(root, name));
  const baseline = JSON.parse(raw);
  assert.equal(baseline.head, commits.R0);
  assert.ok(
    baseline.passed &&
      baseline.ready &&
      baseline.cleaned &&
      !baseline.listening,
  );
  const control = record.preflight[m].control;
  assert.equal(hash(read(path.join(root, control.path))), control.sha256);
  const a = baseline.observed,
    b = control.observed;
  const reopening = (o) =>
    o.matrix.find((p) => p.from === "CLOSED" && p.to === "OPEN");
  const apostrophe = (o) => o.names.find((p) => p.input === "O'Brien");
  if (m === "M1") {
    assert.equal(reopening(a).statusCode, 409);
    assert.equal(reopening(a).stored, "CLOSED");
    assert.equal(reopening(b).statusCode, 200);
    assert.equal(reopening(b).stored, "OPEN");
  } else if (m === "M2") {
    for (const obs of [a, b]) {
      assert.equal(obs.statusCode, 422);
      assert.equal(obs.before.priority, "medium");
      assert.equal(obs.before.assignee_id, 1);
      assert.equal(obs.after.assignee_id, 1);
      assert.deepEqual(obs.after, obs.persisted);
    }
    assert.equal(a.after.priority, "medium");
    assert.equal(b.after.priority, "high");
  } else {
    assert.equal(apostrophe(a).statusCode, 201);
    assert.equal(apostrophe(b).statusCode, 201);
    assert.equal(apostrophe(a).stored, "O'Brien");
    assert.equal(apostrophe(b).stored, "OBrien");
  }
  return {
    baseline: name,
    sha256: hash(raw),
    original: a,
    mutant: control.path,
    valid: true,
  };
}

// These signatures document the reviewed assertion sites in the frozen tests.
// Any unrelated or unknown failure is kept for investigation, never counted by exit code.
const sites = {
  M1: {
    id: "T09–T10",
    file: "backend/tests/issues.test.ts",
    line: 185,
    expected: 409,
    actual: 200,
    fr: ["FR-04"],
    ac: ["AC-04-02"],
    cause:
      "M1 дозволяє CLOSED → OPEN. Тест зупинився на HTTP-коді. Стани CLOSED на R0 і OPEN на M1 підтверджено окремими контрольними GET.",
  },
  M2: {
    id: "AI-07",
    file: "backend/tests/lr3-ai.test.ts",
    line: 208,
    expected: "medium",
    actual: "high",
    fr: ["FR-03", "FR-05"],
    ac: ["AC-03-02", "AC-05-01", "AC-05-02"],
    cause:
      "Після 422 повторний GET показав уже записаний high. Виконавця 1 після відмови підтверджують окремі GET і читання SQLite. Це розширення правила атомарності AC-03-02.",
  },
  M3: {
    id: "AI-06",
    file: "backend/tests/lr3-ai.test.ts",
    line: 184,
    expected: "O'Brien",
    actual: "OBrien",
    fr: ["FR-01", "FR-02"],
    ac: ["AC-01-01", "AC-02-03"],
    cause:
      "Після POST 201 повторний GET повернув назву без апострофа через зміну INSERT у M3. Додаткова перевірка точності тексту за ЛР3.",
  },
};

function analyzeRun(run) {
  const data = read(path.join(output, run.log));
  assert.equal(hash(data), run.logSha256);
  const text = data.toString("utf8").replace(/\r\n/g, "\n");
  const summary = Object.fromEntries(
    Array.from(
      text.matchAll(
        /^ℹ (tests|pass|fail|skipped|cancelled|todo|duration_ms) ([\d.]+)$/gm,
      ),
      (x) => [x[1], Number(x[2])],
    ),
  );
  run.counts = {
    collected: summary.tests,
    passed: summary.pass,
    failed: summary.fail,
    skipped: summary.skipped,
    cancelled: summary.cancelled,
    todo: summary.todo,
  };
  run.runnerMs = summary.duration_ms;
  const [results, details = ""] = text.split("✖ failing tests:");
  run.tests = Array.from(
    results.matchAll(/^([✔✖]) (.+) \(([\d.]+)ms\)$/gm),
    (r) => ({
      name: r[2],
      status: r[1] === "✔" ? "pass" : "fail",
      ms: Number(r[3]),
    }),
  );
  const cases = record.manifest.filter((c) =>
    run.before.files.includes(c.file),
  );
  const expectedNames = cases.map((c) => c.name).sort();
  run.inventoryMatches =
    JSON.stringify(run.tests.map((t) => t.name).sort()) ===
    JSON.stringify(expectedNames);
  const blocks = details.split(/^test at /m).slice(1);
  const site = sites[run.mutant];
  run.failures = run.tests
    .filter((t) => t.status === "fail")
    .map((t) => {
      const test = cases.find((c) => c.name === t.name);
      const block = blocks.find((b) => b.includes("✖ " + t.name + " (")) || "";
      const trace = block
        .replaceAll("\\", "/")
        .match(/(backend\/tests\/[\w.-]+\.ts):(\d+):(\d+)/);
      const file = trace?.[1] || test?.file;
      const line = Number(trace?.[2]) || null;
      const id = t.name.split(":")[0];
      const actual = scalar(block.match(/^ +actual: (.+),$/m)?.[1]);
      const expected = scalar(block.match(/^ +expected: (.+),$/m)?.[1]);
      const operator = block.match(/^ +operator: '(.+)',?$/m)?.[1];
      const matched =
        block.includes("AssertionError [ERR_ASSERTION]") &&
        operator === "strictEqual" &&
        test?.file === file &&
        file === site.file &&
        line === site.line &&
        id === site.id &&
        actual === site.actual &&
        expected === site.expected;
      const logLine =
        text
          .split("\n")
          .findIndex((l) => l.includes(trace?.[0]?.split("/").at(-1) || "\0")) +
        1;
      return {
        name: t.name,
        id,
        file,
        definitionLine: test?.line,
        line,
        column: Number(trace?.[3]) || null,
        assertion:
          line && file === test?.file
            ? fromCommit(commits.T1, file)
                .toString()
                .split("\n")
                [line - 1].trim()
            : null,
        logLine,
        operator,
        expected,
        actual,
        attributed: matched,
        fr: matched ? site.fr : [],
        ac: matched ? site.ac : [],
        cause: matched ? site.cause : "Потрібен окремий розбір журналу.",
      };
    });
  const consistent =
    run.inventoryMatches &&
    run.after.expectedTests === summary.tests &&
    run.tests.length === summary.tests &&
    summary.pass + summary.fail === summary.tests &&
    run.failures.length === summary.fail &&
    blocks.length === summary.fail &&
    summary.skipped === 0 &&
    summary.cancelled === 0 &&
    summary.todo === 0 &&
    !run.signal &&
    run.sqlite.count === summary.tests &&
    !run.sqlite.remaining.length;
  run.classification = "INCONCLUSIVE";
  if (consistent && run.exit === 0 && summary.pass === summary.tests)
    run.classification = "SURVIVED";
  if (consistent && run.exit === 1 && run.failures.some((f) => f.attributed))
    run.classification = "KILLED";
}

function analyze() {
  assert.deepEqual(record.commits, commits);
  assert.equal(record.runs.length, 12);
  assert.deepEqual(
    record.runs.map((r) => r.id),
    record.plan.map((r) => r.id),
  );
  record.controls = Object.fromEntries(mutants.map((m) => [m, controlPair(m)]));
  for (const run of record.runs) analyzeRun(run);
  const signature = (run) => ({
    classification: run.classification,
    counts: run.counts,
    exit: run.exit,
    tests: run.tests.map((t) => t.status + " " + t.name).sort(),
    failures: run.failures.map(({ logLine, ...f }) => f),
    snapshot: run.before,
  });
  const comparisons = record.runs.slice(0, 6).map((first, i) => {
    const second = record.runs[i + 6];
    const a = signature(first),
      b = signature(second);
    return {
      main: first.id,
      repeat: second.id,
      match: JSON.stringify(a) === JSON.stringify(b),
    };
  });
  record.reproducibility = {
    comparisons,
    allMatch: comparisons.every((c) => c.match),
  };
  const round = (n) => Number(n.toFixed(2));
  function matrix(phase) {
    return suites.map((suite) => {
      const row = { suite };
      const runs = record.runs.filter(
        (run) => run.suite === suite && run.phase === phase,
      );
      for (const m of mutants)
        row[m] = runs.find((r) => r.mutant === m).classification;
      row.killed = runs.filter((r) => r.classification === "KILLED").length;
      row.validMutants = mutants.filter((m) => record.controls[m].valid).length;
      row.mutationScorePct = runs.some(
        (r) => r.classification === "INCONCLUSIVE",
      )
        ? null
        : round((100 * row.killed) / row.validMutants);
      return row;
    });
  }
  record.matrix = matrix("main");
  record.repeatMatrix = matrix("repeat");
  const [a, b] = record.matrix;
  record.deltaPercentagePoints = record.matrix.some(
    (r) => r.mutationScorePct === null,
  )
    ? null
    : round(100 * (b.killed / b.validMutants - a.killed / a.validMutants));
  record.sqliteTotal = record.runs.reduce((n, r) => n + r.sqlite.count, 0);
  const csv =
    [
      "Suite,M1,M2,M3,Killed,Valid mutants,Mutation Score (%)",
      ...record.matrix.map((r) =>
        [
          r.suite,
          r.M1,
          r.M2,
          r.M3,
          r.killed,
          r.validMutants,
          r.mutationScorePct?.toFixed(2) ?? "",
        ].join(","),
      ),
    ].join("\r\n") + "\r\n";
  if (fs.existsSync(csvPath)) assert.equal(read(csvPath).toString(), csv);
  else fs.writeFileSync(csvPath, csv, { flag: "wx" });
  persist();
  console.log(
    csv,
    "Delta (pp):",
    record.deltaPercentagePoints,
    "repeat:",
    record.reproducibility.allMatch,
  );
  if (
    !record.reproducibility.allMatch ||
    record.runs.some(
      (r) =>
        r.classification === "INCONCLUSIVE" ||
        r.failures.some((f) => !f.attributed),
    )
  )
    process.exitCode = 2;
}

async function main() {
  const mode = process.argv[3] || "--run";
  assert.ok(["--run", "--preflight", "--collect", "--analyze"].includes(mode));
  if (mode === "--preflight") {
    preflight();
    console.log(
      "Preflight OK",
      record.environment,
      record.preflight.M1.dependencies,
      record.plan.map((r) => r.id),
    );
    return;
  }
  if (mode === "--analyze") Object.assign(record, json(resultPath));
  else await collect();
  if (mode !== "--collect") analyze();
}
main().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
