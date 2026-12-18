"""Replay P1 from a Git object using disposable Docker containers and host Chrome."""
import argparse
import hashlib
import os
from pathlib import Path
import re
import subprocess
import sys
import tempfile
import time
import urllib.error
import urllib.request

KIT = Path(__file__).resolve().parent
BASE = "90910cad0267ac2a63dc4e8c9caf1274a48dd907"
IMAGE = "node:24.12.0-bookworm@sha256:929c026d5a4e4a59685b3c1dbc1a8c3eb090aa95373d3a4fd668daa2493c8331"
HOOK = "frontend/src/hooks/use-workspace.ts"
SOURCE = ["backend", "frontend", "package.json", "package-lock.json",
          "eslint.config.mjs", "scripts/ensure-env.mjs", ".env.example"]


def run(*cmd, cwd=None, data=None, capture=False, env=None):
    print("$", *cmd, flush=True)
    res = subprocess.run(cmd, input=data, cwd=cwd, env=env, check=True,
                         stdout=subprocess.PIPE if capture else None)
    if capture:
        return res.stdout


def copy_inputs(dest):
    for line in (KIT / "inputs.sha256").read_text(encoding="utf-8").splitlines():
        digest, name = line.split("  ", 1)
        if name != "fix.patch" and not re.fullmatch(r"automation/[\w.-]+", name):
            raise ValueError("Unexpected input path")
        raw = (KIT / name).read_bytes().replace(b"\r\n", b"\n")
        if hashlib.sha256(raw).hexdigest() != digest:
            raise ValueError(f"Checksum mismatch: {name}")
        (dest / Path(name).name).write_bytes(raw)
    print("Verified test, fixture, configuration, tooling lock and patch.")


def wait_for_auth(origin):
    http = urllib.request.build_opener(urllib.request.ProxyHandler({}))
    for _ in range(60):
        try:
            with http.open(origin + "/", timeout=3) as page:
                if page.status != 200:
                    continue
            with http.open(origin + "/api/auth/me", timeout=3):
                raise RuntimeError("Unexpected anonymous access")
        except urllib.error.HTTPError as error:
            if error.code == 401:
                print("Frontend 200. Anonymous /api/auth/me 401.")
                return
        except OSError:
            pass
        time.sleep(0.5)
    raise RuntimeError("Vite or protected NestJS API unavailable")


def browser_tests(tools, origin, browser, fixed):
    env = {k: v for k, v in os.environ.items()
           if k not in ("DEBUG", "PWDEBUG", "NODE_OPTIONS", "NODE_TEST_CONTEXT",
                        "LR3_BROWSER_PATH", "NODE_DEBUG")}
    env["LR3_ORIGIN"] = origin
    if browser:
        env["LR3_BROWSER_PATH"] = str(browser)
    cmd = ["node", "--test", "--test-concurrency=1", "--test-reporter=spec",
           "concurrent.test.ts"]
    if fixed:
        cmd.append("editing.test.ts")
    print("$", *cmd, flush=True)
    proc = subprocess.run(cmd, cwd=tools, env=env, stdout=subprocess.PIPE,
                          stderr=subprocess.STDOUT, timeout=180)
    output = proc.stdout.decode("utf-8", "replace")
    print(output, "Browser exit", proc.returncode, flush=True)
    if fixed:
        if proc.returncode or not re.search(r"\bpass 3\b", output):
            raise RuntimeError("Expected three passing tests")
    elif not (proc.returncode == 1 and "ERR_ASSERTION" in output
              and "actual:" in output and "expected:" in output
              and re.search(r"actual:.*description: 'Initial description'", output)
              and re.search(r"expected:.*description: 'Description from B'", output)):
        raise RuntimeError("Expected failure on the stored description was not observed")


def verify_phase(archive, tools, browser, fixed):
    phase = "FIXED" if fixed else "ORIGINAL"
    print("Phase", phase, flush=True)
    cid = run("docker", "run", "--rm", "-d", "--log-driver", "none",
              "-p", "127.0.0.1::5173", "-w", "/project", IMAGE, "sleep", "infinity",
              capture=True).decode().strip()
    if not re.fullmatch("[a-f0-9]{64}", cid):
        raise RuntimeError("Unexpected container ID")

    def execute(*args, capture=False):
        return run("docker", "exec", cid, *args, capture=capture)

    try:
        run("docker", "cp", "-", cid + ":/project", data=archive)
        mapping = run("docker", "port", cid, "5173/tcp", capture=True).decode().strip()
        if not re.fullmatch(r"127\.0\.0\.1:\d+", mapping):
            raise RuntimeError("Expected one loopback port")
        origin = "http://" + mapping
        execute("npm", "ci", "--no-audit", "--no-fund", "--fetch-retries=2")
        if fixed:
            run("docker", "cp", str(tools / "fix.patch"), cid + ":/tmp/fix.patch")
            execute("git", "apply", "--no-index", "--check", "/tmp/fix.patch")
            execute("git", "apply", "--no-index", "/tmp/fix.patch")
            digest = execute("sha256sum", HOOK, capture=True).decode().split()[0]
            if digest != "d612ce77971ccaf44606afba35f7a75902690892f14cc6ce3582317b8afdb801":
                raise RuntimeError("Unexpected patched source")
        execute("npm", "test")
        for task in ("check", "lint", "build"):
            execute("npm", "run", task)
        execute("mkdir", "frontend/lr3-tests")
        for file in sorted(tools.glob("*.ts")):
            run("docker", "cp", str(file), cid + ":/project/frontend/lr3-tests/" + file.name)
        execute("node", "node_modules/eslint/bin/eslint.js", "frontend/lr3-tests",
                "--max-warnings", "0")
        # npm test ran the historical pretest that generates a fresh local key.
        execute("test", "!", "-e", "/tmp/lr3-synthetic.db")
        run("docker", "exec", "-d", "-e", "API_HOST=127.0.0.1", "-e", "API_PORT=3000",
            "-e", "DATABASE_PATH=/tmp/lr3-synthetic.db", "-e", "ALLOWED_ORIGINS=" + origin,
            cid, "node", "backend/dist/server.js")
        run("docker", "exec", "-d", "-e", "API_TARGET=http://127.0.0.1:3000", cid,
            "node", "node_modules/vite/bin/vite.js", "preview", "frontend", "--host",
            "0.0.0.0", "--port", "5173", "--strictPort")
        wait_for_auth(origin)
        browser_tests(tools, origin, browser, fixed)
    finally:
        run("docker", "rm", "-f", cid)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--repo", type=Path, default=Path.cwd(), help="Git repo containing lab02-final")
    parser.add_argument("--browser", type=Path, help="Chromium-compatible executable (default: Chrome channel)")
    parser.add_argument("--phase", choices=("both", "before", "after"), default="both")
    args = parser.parse_args()
    if args.browser:
        args.browser = args.browser.resolve(strict=True)
    archive = run("git", "-c", "core.autocrlf=false", "archive", "--format=tar",
                  BASE, *SOURCE, cwd=args.repo, capture=True)
    with tempfile.TemporaryDirectory(prefix="lr3-browser-") as directory:
        tools = Path(directory)
        copy_inputs(tools)
        npm = "npm.cmd" if os.name == "nt" else "npm"
        run(npm, "ci", "--ignore-scripts", "--no-audit", "--no-fund", cwd=tools)
        run("node", "node_modules/typescript/bin/tsc", "-p", "tsconfig.json", cwd=tools)
        if args.phase != "after":
            verify_phase(archive, tools, args.browser, False)
        if args.phase != "before":
            verify_phase(archive, tools, args.browser, True)
    print("Verified", args.phase, BASE)


if __name__ == "__main__":
    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(encoding="utf-8")
    main()
