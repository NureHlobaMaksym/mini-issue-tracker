// Run from the project root. For T0 the scripts may be in a separate T1 checkout.
const assert = require("node:assert/strict");
const { execFileSync } = require("node:child_process");
const { createHash } = require("node:crypto");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");

const suite = process.argv[2];
assert.ok(["t0", "t1"].includes(suite), "Usage: node scripts/lr3/reproduce.cjs t0|t1");
assert.equal(process.platform, "win32", "The original measurement runs npm.cmd on Windows");
assert.equal(process.versions.node, "24.12.0");
for (const key of ["LR3_RUN", "LR3_ROOT", "NODE_OPTIONS", "NODE_TEST_CONTEXT"]) {
  assert.ok(!process.env[key], "Unexpected environment variable " + key);
}
const read = (file) => fs.readFileSync(file, "utf8");
const json = (file) => JSON.parse(read(file));
const source = (name) => path.join(__dirname, name);
const reference = (name) => path.resolve(__dirname, "../../reports/lr3", name);
const run = (exe, args, cwd = process.cwd()) =>
  execFileSync(exe, args, { cwd, windowsHide: true, stdio: "inherit" });
const git = (...args) => execFileSync("git", args, { encoding: "utf8" }).trim();
const npm = (cmd) => ["/d", "/s", "/c", "npm.cmd " + cmd];
const npmVersion = execFileSync(process.env.ComSpec, npm("--version"), { encoding: "utf8" });
assert.equal(npmVersion.trim(), "11.6.2");

const original = json(reference("coverage-" + suite + ".json"));
const r0 = "b72512dc4ce1beafacfa08e7c57a44940c396a8f";
assert.equal(original.commit, r0);
git("diff", "--exit-code", r0, "--", "backend/src", "backend/package.json",
    "frontend/package.json", "package.json", "package-lock.json");
const tests = ["comments.test.ts", "context.ts", "issues.test.ts"];
if (suite === "t1") tests.push("lr3-ai.test.ts", "lr3-supplemental.test.ts");
assert.deepEqual(fs.readdirSync("backend/tests").sort(), tests);
const summary = read(reference("t1-summary.md"));
for (const name of tests) {
  const file = "backend/tests/" + name;
  const text = read(file).replace(/\r\n/g, "\n");
  if (name.startsWith("lr3-")) {
    const hash = createHash("sha256").update(text).digest("hex").toUpperCase();
    assert.ok(summary.includes(hash), "Unexpected T1 content in " + name);
  } else {
    assert.equal(text, execFileSync("git", ["show", r0 + ":" + file], { encoding: "utf8" }));
  }
}
for (const [name, version] of Object.entries({
  eslint: "9.39.5", "typescript-eslint": "8.75.0", "@typescript-eslint/parser": "8.75.0", tsx: "4.23.15",
})) assert.equal(json("node_modules/" + name + "/package.json").version, version);

// Use the recorded dependency tree only in a fresh directory outside the checkout.
const dir = fs.mkdtempSync(path.join(os.tmpdir(), "lr3-replay-"));
const out = (name) => path.join(dir, name);
console.log("Results:", dir);
const lock = json(source("tools-lock.json"));
fs.writeFileSync(out("package.json"), JSON.stringify({ private: true, ...lock.packages[""] }));
fs.copyFileSync(source("tools-lock.json"), out("package-lock.json"));
run(process.env.ComSpec, npm("ci --ignore-scripts --no-audit --no-fund"), dir);
const installed = json(out("node_modules/.package-lock.json")).packages;
const packages = Object.keys(lock.packages).filter(Boolean);
assert.deepEqual(Object.keys(installed).sort(), packages.sort());
for (const key of packages) {
  assert.equal(installed[key].version, lock.packages[key].version, key);
  assert.equal(installed[key].integrity, lock.packages[key].integrity, key);
}
console.log("Verified tool packages:", packages.length);
const environment = read(reference("baseline-environment.txt"));
for (const name of ["measure.cjs", "security.cjs", "validate.cjs", "repeat.cjs"]) {
  const code = read(source(name)).replace(/\r\n/g, "\n");
  if (name === "measure.cjs" || name === "security.cjs") {
    const hash = createHash("sha256").update(code).digest("hex");
    assert.ok(environment.includes(hash + "  " + name), "Changed baseline script: " + name);
  }
  fs.writeFileSync(out(name), code);
}

// Keep the original loader, filenames and counter validator together in a fresh directory.
run(process.execPath, [out("measure.cjs"), out("coverage.json")]);
run(process.execPath, [
  "node_modules/eslint/bin/eslint.js", "--no-config-lookup", "--no-inline-config",
  "--config", out("security.cjs"), "backend/src/**/*.ts",
  "--format", "json", "--output-file", out("security-r0.json"),
]);
run(process.execPath, [out("validate.cjs")]);

// The archived reports were measured on R0 before the T1 commit existed.
const coverage = json(out("coverage.json"));
assert.equal(coverage.commit, git("rev-parse", "HEAD"));
assert.deepEqual(coverage, { ...original, commit: coverage.commit });
function portableFindings(rows) {
  return rows.map(({ filePath, source, ...rest }) => {
    const file = filePath.replaceAll("\\", "/");
    const start = file.lastIndexOf("/backend/src/");
    assert.ok(start >= 0);
    return { ...rest, filePath: file.slice(start + 1), source: source?.replace(/\r\n/g, "\n") };
  });
}
assert.deepEqual(portableFindings(json(out("security-r0.json"))),
                 portableFindings(json(reference("security-r0.json"))));

fs.mkdirSync(out("repeat"));
fs.copyFileSync(out("measure.cjs"), out("repeat/measure.cjs"));
run(process.execPath, [out("repeat.cjs")]);
assert.deepEqual(fs.readFileSync(out("repeat/coverage.json")), fs.readFileSync(out("coverage.json")));
console.log("Verified", suite, "on", coverage.commit, "including all hit counts, repeat and SAST.");
console.log("Results:", dir);
