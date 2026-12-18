"""Run the NestJS acceptance suite from lab02-final and the verified stage 3 kit."""
import argparse
import hashlib
import importlib.util
import os
from pathlib import Path
import re
import subprocess
import sys
import tempfile

KIT = Path(__file__).resolve().parent
STAGE3 = KIT.parent / "concurrent-editing"
BASE = "90910cad0267ac2a63dc4e8c9caf1274a48dd907"
TESTS = KIT / "tests-acceptance"
FILES = ("fixture.ts", "functional.test.ts", "access.test.ts", "tsconfig.json")
sys.dont_write_bytecode = True
spec = importlib.util.spec_from_file_location("stage3", STAGE3 / "replay.py")
stage3 = importlib.util.module_from_spec(spec)
spec.loader.exec_module(stage3)
run = stage3.run


def check(cmd, *, cwd=None, count=None):
    """Report the actual exit and reject missing/skipped cases."""
    print("$", *cmd, flush=True)
    proc = subprocess.run(cmd, cwd=cwd, stdout=subprocess.PIPE, stderr=subprocess.STDOUT, timeout=600)
    output = proc.stdout.decode("utf-8", "replace")
    print(output.rstrip(), "\nExit", proc.returncode, flush=True)
    proc.check_returncode()
    if count is not None:
        for key, n in [("tests", count), ("pass", count), ("skipped", 0), ("todo", 0)]:
            if not re.search(rf"\b{key}\s+{n}\b", output):
                raise RuntimeError(f"Expected {key} {n}")


def verify(archive, tools, browser):
    cid = run("docker", "run", "--rm", "-d", "--log-driver", "none",
              "-p", "127.0.0.1::5173", "-w", "/project", stage3.IMAGE, "sleep", "infinity",
              capture=True).decode().strip()
    if not re.fullmatch("[a-f0-9]{64}", cid):
        raise RuntimeError("Unexpected container ID")

    def execute(*args, count=None):
        check(["docker", "exec", cid, *args], count=count)

    def verify_hash(name, digest):
        actual = run("docker", "exec", cid, "sha256sum", name, capture=True).decode().split()[0]
        if actual != digest:
            raise RuntimeError(f"Unexpected SHA-256 for {name}")
        print(actual, name, flush=True)

    def copy(file, target):
        run("docker", "cp", str(file), cid + ":/project/" + target)
        verify_hash(target, hashlib.sha256(file.read_bytes()).hexdigest())

    try:
        run("docker", "cp", "-", cid + ":/project", data=archive)
        copy(tools / "fix.patch", "fix.patch")
        execute("git", "apply", "--no-index", "--check", "fix.patch")
        execute("git", "apply", "--no-index", "fix.patch")
        verify_hash(stage3.HOOK, "d612ce77971ccaf44606afba35f7a75902690892f14cc6ce3582317b8afdb801")
        execute("node", "--version")
        execute("npm", "--version")
        execute("npm", "ci", "--no-audit", "--no-fund", "--fetch-retries=2")
        execute("npm", "test", count=21)  # historical pretest also creates the disposable .env
        execute("mkdir", "backend/tests-acceptance", "frontend/lr3-tests")
        for name in FILES:
            copy(TESTS / name, "backend/tests-acceptance/" + name)
        for file in sorted(tools.glob("*.ts")):
            copy(file, "frontend/lr3-tests/" + file.name)

        for name, count in [("functional", 5), ("access", 4)]:
            check(["docker", "exec", "-w", "/project/backend", cid, "node", "--import", "tsx",
                   "--test", "--test-concurrency=1", "--test-reporter=spec",
                   f"tests-acceptance/{name}.test.ts"], count=count)
        execute("npm", "run", "check")
        execute("node", "backend/node_modules/typescript/bin/tsc", "-p", "backend/tests-acceptance/tsconfig.json")
        execute("npm", "run", "lint")  # eslint backend frontend, including both additional directories
        execute("npm", "run", "build")

        port = run("docker", "port", cid, "5173/tcp", capture=True).decode().strip()
        if not re.fullmatch(r"127\.0\.0\.1:\d+", port):
            raise RuntimeError("Expected one loopback port")
        origin = "http://" + port
        execute("test", "!", "-e", "/tmp/lr3-synthetic.db")
        run("docker", "exec", "-d", "-e", "API_HOST=127.0.0.1", "-e", "API_PORT=3000",
            "-e", "DATABASE_PATH=/tmp/lr3-synthetic.db", "-e", "ALLOWED_ORIGINS=" + origin,
            cid, "node", "backend/dist/server.js")
        run("docker", "exec", "-d", "-e", "API_TARGET=http://127.0.0.1:3000", cid,
            "node", "node_modules/vite/bin/vite.js", "preview", "frontend", "--host",
            "0.0.0.0", "--port", "5173", "--strictPort")
        stage3.wait_for_auth(origin)
        stage3.browser_tests(tools, origin, browser, fixed=True)
    finally:
        run("docker", "rm", "-f", cid)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--repo", type=Path, default=Path.cwd())
    parser.add_argument("--browser", type=Path)
    args = parser.parse_args()
    browser = args.browser.resolve(strict=True) if args.browser else None
    if stage3.BASE != BASE:
        raise RuntimeError("Unexpected stage 3 revision")
    archive = run("git", "-c", "core.autocrlf=false", "archive", "--format=tar",
                  BASE, *stage3.SOURCE, cwd=args.repo, capture=True)
    with tempfile.TemporaryDirectory(prefix="lr3-accept-browser-") as directory:
        tools = Path(directory)
        stage3.copy_inputs(tools)
        npm = "npm.cmd" if os.name == "nt" else "npm"
        check([npm, "ci", "--ignore-scripts", "--no-audit", "--no-fund"], cwd=tools)
        check(["node", "node_modules/typescript/bin/tsc", "-p", "tsconfig.json"], cwd=tools)
        verify(archive, tools, browser)
    print("Verified", BASE, "+ stage 3 + acceptance tests")


if __name__ == "__main__":
    sys.stdout.reconfigure(encoding="utf-8")
    main()
