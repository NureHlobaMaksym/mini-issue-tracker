"""Replay P6–P10 using a fresh Git export per phase. Requires the sibling stage 3 and 4 kits."""
import argparse
import hashlib
import io
import os
from pathlib import Path
import re
import runpy
import subprocess as sp
import sys
import tarfile
import tempfile
import urllib.request

KIT = Path(__file__).resolve().parent
S3 = KIT.parent / "concurrent-editing"
S4 = KIT.parent / "acceptance-testing"
BASE = "90910cad0267ac2a63dc4e8c9caf1274a48dd907"
PHASE_PATCHES = ["P8", "P9", "P10", "P6", "P7"]
NPM = "npm.cmd" if os.name == "nt" else "npm"


def read(path):
    return path.read_bytes().replace(b"\r\n", b"\n")


def digest(raw):
    return hashlib.sha256(raw).hexdigest()


def verify_inputs():
    manifest = read(KIT / "inputs.sha256")
    for line in manifest.decode().splitlines():
        expected, name = line.split("  ", 1)
        if digest(read(KIT.parent / name)) != expected:
            raise RuntimeError(f"Changed input {name}")
    print("Verified input manifest SHA-256", digest(manifest))


def execute(*command, cwd=None, env=None, tests=0, failures=0, evidence=()):
    print("$", *command, flush=True)
    res = sp.run(command, cwd=cwd, env=env, stdout=sp.PIPE, stderr=sp.STDOUT, timeout=600)
    text = res.stdout.decode("utf-8", "replace")
    if tests:
        # Keep test names, results and diagnostics. Omit repeated account setup.
        for line in text.splitlines():
            if not re.match(r"ℹ (?:A |B |Read issue |Two distinct |Browser )", line) or "open thread" in line:
                print(line.rstrip())
    else:
        print(text.rstrip())
    print("Exit", res.returncode, flush=True)
    if res.returncode != int(bool(failures)):
        raise RuntimeError("Unexpected exit")
    if tests:
        for label, count in (("tests", tests), ("pass", tests-failures), ("fail", failures),
                             ("skipped", 0), ("cancelled", 0), ("todo", 0)):
            if not re.search(rf"\b{label}\s+{count}\b", text):
                raise RuntimeError(f"Expected {label} {count}")
    for value in evidence:
        if value not in text:
            raise RuntimeError(f"Missing evidence {value}")


def prepare(src, dest):
    for file in sorted(src.iterdir()):
        if file.suffix in [".json", ".ts"]:
            (dest / file.name).write_bytes(read(file))


def copy_batch(cid, entries):
    # No host mounts or user database. Send just the selected files.
    buf = io.BytesIO()
    checks = ""
    with tarfile.open(fileobj=buf, mode="w") as archive:
        for name, data in entries.items():
            checks += f"{digest(data)}  {name}\n"
            info = tarfile.TarInfo(name)
            info.size = len(data)
            archive.addfile(info, io.BytesIO(data))
    sp.run(["docker", "cp", "-", cid + ":/project"], input=buf.getvalue(), check=True)
    sp.run(["docker", "exec", "-i", cid, "sha256sum", "--check", "--quiet", "-"],
           input=checks.encode(), check=True)
    print("Verified in container", len(entries), "files, batch SHA-256", digest(checks.encode()))


def phase(archive, fixed, tools, stage3, browser, validation, export):
    print("AFTER" if fixed else "BEFORE", BASE, stage3["IMAGE"], flush=True)
    cid = sp.check_output(["docker", "run", "--rm", "-d", "--log-driver", "none",
                           "-e", "SCARF_ANALYTICS=false", "-w", "/project",
                           "-p", "127.0.0.1::5173", "-p", "127.0.0.1::5174",
                           stage3["IMAGE"], "sleep", "infinity"]).decode().strip()
    if not re.fullmatch("[a-f0-9]{64}", cid):
        raise RuntimeError("Invalid container ID")

    def docker(*cmd, **kw):
        execute("docker", "exec", cid, *cmd, **kw)

    def apply(name):
        docker("git", "apply", "--no-index", "--check", name)
        docker("git", "apply", "--no-index", name)

    def start(ui_port, api_port):
        mapping = sp.check_output(["docker", "port", cid, str(ui_port)+"/tcp"]).decode().strip()
        if not re.fullmatch(r"127\.0\.0\.1:\d+", mapping):
            raise RuntimeError("Expected loopback")
        origin = "http://" + mapping
        execute("docker", "exec", "-d", "-e", "API_HOST=127.0.0.1", "-e", f"API_PORT={api_port}",
                "-e", f"DATABASE_PATH=/tmp/browser-{ui_port}.db", "-e", "ALLOWED_ORIGINS="+origin,
                cid, "node", "backend/dist/server.js")
        execute("docker", "exec", "-d", "-e", f"API_TARGET=http://127.0.0.1:{api_port}", cid,
                "node", "node_modules/vite/bin/vite.js", "preview", "frontend", "--host",
                "0.0.0.0", "--port", str(ui_port), "--strictPort")
        stage3["wait_for_auth"](origin)
        return origin

    try:
        sp.run(["docker", "cp", "-", cid+":/project"], input=archive, check=True)
        copy_batch(cid, {"fix.patch": read(tools/"fix.patch")})
        apply("fix.patch")
        hook = sp.check_output(["docker","exec",cid,"sha256sum",stage3["HOOK"]]).decode().split()[0]
        if hook != "d612ce77971ccaf44606afba35f7a75902690892f14cc6ce3582317b8afdb801":
            raise RuntimeError("Stage 3 hook mismatch")
        print("Stage 3 hook", hook)
        copy_batch(cid, {"backend/tests-acceptance/"+f.name:read(f)
                         for f in sorted((S4/"tests-acceptance").glob("*.*"))})
        if fixed:
            changes = {name+".patch":read(KIT/"patches"/(name+".patch")) for name in PHASE_PATCHES}
            changes["docs/lr3-current.md"] = read(KIT/"docs/lr3-current.md")
            copy_batch(cid, changes)
            for name in PHASE_PATCHES:
                apply(name+".patch")
        docker("node", "--version")
        docker("npm", "--version")
        docker("npm", "ci", "--no-audit", "--no-fund", "--fetch-retries=2")
        if fixed:
            docker("npm", "test", tests=21)
        else:
            docker("npm", "run", "setup:env")
        tests = {"backend/tests-remaining/"+f.name:read(f) for f in sorted((KIT/"tests").glob("*.*"))}
        tests.update({"frontend/lr3-tests/"+f.name:read(f) for f in sorted(tools.glob("*.ts"))})
        copy_batch(cid, tests)
        api = ["docker", "exec", "-w", "/project/backend", cid, "node", "--import", "tsx",
               "--test", "--test-concurrency=1", "--test-reporter=spec"]
        if fixed:
            execute(*api, "tests-acceptance/functional.test.ts", tests=5)
            execute(*api, "tests-acceptance/access.test.ts", tests=4)
        execute(*api, "tests-remaining/numbering.test.ts", "tests-remaining/unicode.test.ts",
                tests=3, failures=0 if fixed else 1,
                evidence=["after DELETE #2 expected id=2, actual ids="+("2" if fixed else "3"),
                          "Batch 5: 82 unique IDs", "Full GET and restart preserved"])
        execute(*api, "tests-remaining/contract.test.ts", tests=3, failures=0 if fixed else 3,
                evidence=(["34 live operations", "guide rows=34"] if fixed else
                          ["guide rows=0", "/docs -> 404", "/docs/ -> 404", "/docs/json -> 404"]))
        if fixed:
            docker("npm","run","check")
            for suite in ("tests-acceptance","tests-remaining"):
                docker("node","backend/node_modules/typescript/bin/tsc","-p",f"backend/{suite}/tsconfig.json")
            docker("npm","run","lint")
        docker("npm","run","build")
        # Each group has a fresh server and database, with the original login limit.
        flags = ["node","--test","--test-concurrency=1","--test-reporter=spec"]
        env = {k:v for k,v in os.environ.items() if k not in
               ("DEBUG","PWDEBUG","NODE_OPTIONS","NODE_TEST_CONTEXT","NODE_DEBUG","LR3_BROWSER_PATH")}
        if browser:
            env["LR3_BROWSER_PATH"] = str(browser)
        if fixed:
            env["LR3_ORIGIN"] = start(5173,3000)
            execute(*flags,"concurrent.test.ts","editing.test.ts",cwd=tools,env=env,tests=3)
        origin = start(5174,3001)
        env["LR3_ORIGIN"] = origin
        execute(*flags,"comments.test.ts","unicode-ui.test.ts","extensions.test.ts","swagger.test.ts",
                cwd=tools,env=env,tests=4,failures=0 if fixed else 4,
                evidence=(["22 distinct comments","retained 120","retained 80/80","GET /api/health 200"]
                          if fixed else ["A open thread expected=1 actual=0","retained 60","retained 40/80","404 !== 200"]))
        if fixed:
            copy_batch(cid, {"storage.cjs":read(KIT/"validation/storage.cjs")})
            docker("node", "storage.cjs", "/tmp/browser-5174.db")
            http = urllib.request.build_opener(urllib.request.ProxyHandler({}))
            with http.open(origin+"/api/docs/json",timeout=10) as res:
                raw = res.read()
            (validation/"openapi.json").write_bytes(raw)
            execute("node", "-e", "require('@apidevtools/swagger-parser').validate('openapi.json')"
                    ".then(s=>console.log('Validated OpenAPI', s.openapi, 'paths', Object.keys(s.paths).length))"
                    ".catch(e=>{console.error(e.message);process.exit(1)})", cwd=validation)
            print("GET /api/docs/json SHA-256",digest(raw))
            if export:
                with export.open("xb") as file:
                    file.write(raw)
    finally:
        sp.run(["docker","rm","-f",cid],check=True,stdout=sp.DEVNULL)
        print("Removed disposable container", flush=True)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--repo",type=Path,default=Path.cwd())
    parser.add_argument("--browser",type=Path)
    parser.add_argument("--phase",choices=["both","before","after"],default="both")
    parser.add_argument("--export",type=Path,help="Write the actual OpenAPI JSON to a new file")
    args = parser.parse_args()
    if args.export and args.export.exists():
        parser.error("Choose an unused path for --export")
    verify_inputs()
    stage3 = runpy.run_path(str(S3/"replay.py"))
    if stage3["BASE"]!=BASE:
        raise RuntimeError("Unexpected base")
    archive = sp.check_output(["git","-c","core.autocrlf=false","archive","--format=tar",
                               BASE,*stage3["SOURCE"],"README.md","docs/architecture.md",
                               "docs/api-contract.md","docs/requirements.md"],cwd=args.repo)
    with tempfile.TemporaryDirectory(prefix="lr3-remaining-") as directory:
        tmp=Path(directory)
        tools,validation=tmp/"automation",tmp/"validation"
        tools.mkdir()
        validation.mkdir()
        stage3["copy_inputs"](tools)
        prepare(KIT/"browser",tools)
        prepare(KIT/"validation",validation)
        for folder in (tools,validation):
            execute(NPM,"ci","--ignore-scripts","--no-audit","--no-fund",cwd=folder)
        execute("node","node_modules/typescript/bin/tsc","-p","tsconfig.json",cwd=tools)
        for fixed in (False,True):
            if args.phase in ("both","after" if fixed else "before"):
                phase(archive,fixed,tools,stage3,args.browser.resolve(strict=True) if args.browser else None,
                      validation,args.export)
    print("Verified",args.phase,"on",BASE)


if __name__=="__main__":
    sys.stdout.reconfigure(encoding="utf-8")
    main()
