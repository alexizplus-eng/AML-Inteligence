"""Launch, check, and stop an isolated AML Intelligence desktop instance.

This script never uses the analyst's LocalAppData workspace or the shared demo
folder, and it never claims the desktop single-instance lock.
"""
from __future__ import annotations

import argparse
import json
import os
import shutil
import socket
import subprocess
import sys
import threading
import time
import urllib.error
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parents[4]
BACKEND = ROOT / "backend"
PY = ROOT / ".venv" / "Scripts" / "python.exe"
EVIDENCE = Path(__file__).resolve().parents[1] / "evidence"
VERSION = "2.5.1"
DEMO_NAME = "Alexandra Maria Konstantinou"
DEMO_REF = "DEMO-CUST-0001"


def runs_root() -> Path:
    return Path(os.environ.get("TEMP") or os.environ.get("TMP") or ".") / "aml-verify"


def forbidden(path: Path) -> bool:
    local = os.environ.get("LOCALAPPDATA")
    blocked = []
    if local:
        blocked += [Path(local) / "AML_Intelligence", Path(local) / "AML_Intelligence_Demo_2_3"]
    resolved = path.resolve()
    return any(resolved == b.resolve() or b.resolve() in resolved.parents for b in blocked)


def write_state(path: Path, payload: dict) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    tmp = path.with_suffix(".tmp")
    tmp.write_text(json.dumps(payload, indent=2), encoding="utf-8")
    tmp.replace(path)


def read_state(path: Path) -> dict:
    return json.loads(Path(path).read_text(encoding="utf-8"))


def http(method: str, url: str, token: str | None = None, timeout: float = 10):
    headers = {}
    if token:
        headers["X-AML-Token"] = token
    req = urllib.request.Request(url, headers=headers, method=method)
    try:
        with urllib.request.urlopen(req, timeout=timeout) as resp:
            body = resp.read()
            return resp.status, body
    except urllib.error.HTTPError as err:
        return err.code, err.read()


def command_line(pid: int) -> str:
    script = (
        f"(Get-CimInstance Win32_Process -Filter 'ProcessId={int(pid)}').CommandLine"
    )
    out = subprocess.run(
        ["powershell", "-NoProfile", "-Command", script],
        check=False, capture_output=True, text=True,
    )
    return (out.stdout or "") + (out.stderr or "")


def pid_alive(pid: int) -> bool:
    if pid <= 0:
        return False
    out = subprocess.run(
        ["powershell", "-NoProfile", "-Command", f"Get-Process -Id {int(pid)} -ErrorAction SilentlyContinue | Select-Object -ExpandProperty Id"],
        check=False, capture_output=True, text=True,
    )
    return str(pid) in (out.stdout or "")


def serve(state_path: Path, data_dir: Path) -> None:
    if forbidden(data_dir):
        raise SystemExit(f"Refusing to use a real AML data folder: {data_dir}")
    os.environ["AML_DATA_DIR"] = str(data_dir)
    sys.path.insert(0, str(BACKEND))
    import uvicorn
    from aml_intel.api.app import create_app
    from aml_intel.demo import generate

    data_dir.mkdir(parents=True, exist_ok=True)
    sock = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
    sock.bind(("127.0.0.1", 0))
    port = sock.getsockname()[1]
    app = create_app(
        data_dir,
        allowed_hosts={"127.0.0.1", "localhost"},
        start_scheduler=False,
        fetch_logo=False,
        mode="desktop",
    )
    svc = app.state.svc
    settings = svc.db.get_setting("app", {}) or {}
    settings.update(offline_mode=True, auto_official_logo=False, monitoring_on_start=False)
    svc.db.set_setting("app", settings)
    generate.load(svc)
    url = f"http://127.0.0.1:{port}/"
    state = {
        "ready": False,
        "pid": os.getpid(),
        "url": url,
        "data_dir": str(data_dir.resolve()),
        "token": app.state.token,
        "version": VERSION,
        "mode": "desktop",
        "demo_name": DEMO_NAME,
        "demo_customer_ref": DEMO_REF,
    }
    write_state(state_path, state)
    server = uvicorn.Server(uvicorn.Config(
        app, host="127.0.0.1", port=port, log_config=None, log_level="warning", access_log=False,
    ))

    def mark_ready():
        for _ in range(200):
            if server.started:
                state["ready"] = True
                write_state(state_path, state)
                return
            time.sleep(0.05)
        state["ready"] = False
        state["error"] = "server did not start"
        write_state(state_path, state)

    threading.Thread(target=mark_ready, daemon=True).start()
    server.run(sockets=[sock])


def launch(run_id: str) -> None:
    if not PY.exists():
        raise SystemExit(f"Missing {PY}. Run INSTALL_WINDOWS.bat from the source root first.")
    run_dir = runs_root() / run_id
    data_dir = run_dir / "data"
    state_path = run_dir / "state.json"
    if forbidden(data_dir):
        raise SystemExit(f"Refusing to use a real AML data folder: {data_dir}")
    if state_path.exists():
        raise SystemExit(f"Run id already exists: {state_path}")
    run_dir.mkdir(parents=True)
    env = os.environ.copy()
    env["AML_DATA_DIR"] = str(data_dir)
    env["PYTHONPATH"] = str(BACKEND)
    proc = subprocess.Popen(
        [str(PY), str(Path(__file__).resolve()), "serve", "--state", str(state_path), "--data", str(data_dir)],
        cwd=str(BACKEND),
        env=env,
        creationflags=subprocess.CREATE_NEW_PROCESS_GROUP,
    )
    deadline = time.time() + 90
    last = ""
    while time.time() < deadline:
        if proc.poll() is not None:
            raise SystemExit(f"Verification server exited early with code {proc.returncode}. Last state: {last}")
        if state_path.exists():
            last = state_path.read_text(encoding="utf-8")
            try:
                payload = json.loads(last)
            except json.JSONDecodeError:
                payload = {}
            if payload.get("ready"):
                print(f"READY url={payload['url']} data={payload['data_dir']} pid={payload['pid']} state={state_path}")
                return
            if payload.get("error"):
                raise SystemExit(payload["error"])
        time.sleep(0.2)
    raise SystemExit(f"Timed out waiting for {state_path}. Last state: {last}")


def doctor(state_path: Path) -> None:
    state = read_state(state_path)
    problems = []
    if not state.get("ready"):
        problems.append("state is not ready")
    if forbidden(Path(state["data_dir"])):
        problems.append("data dir is a real analyst workspace")
    if state.get("mode") != "desktop" or state.get("version") != VERSION:
        problems.append("unexpected mode or version in state")
    if not pid_alive(int(state["pid"])):
        problems.append(f"pid {state['pid']} is not running")
    else:
        line = command_line(int(state["pid"]))
        if "aml_verify.py" not in line or "serve" not in line:
            problems.append("pid is not the verification server")
    url = state["url"]
    status, body = http("GET", url + "api/health")
    if status != 200:
        problems.append(f"health status {status}")
    else:
        health = json.loads(body)
        if health.get("version") != VERSION or health.get("ok") is not True:
            problems.append(f"health payload {health}")
    status, index = http("GET", url)
    text = index.decode("utf-8", "replace")
    if f'name="aml-mode" content="{state["mode"]}"' not in text:
        problems.append("index mode meta does not match this run")
    if state["token"] not in text:
        problems.append("index is not this run's session")
    status, raw = http("GET", url + "api/meta", state["token"])
    if status != 200:
        problems.append(f"meta status {status}")
    else:
        meta = json.loads(raw)
        if Path(meta.get("data_dir", "")).resolve() != Path(state["data_dir"]).resolve():
            problems.append("meta data_dir is not this run")
        if meta.get("mode") != "desktop" or meta.get("version") != VERSION:
            problems.append("meta mode or version mismatch")
        if not meta.get("demo_loaded"):
            problems.append("fictional demo case is not loaded")
        if meta.get("settings", {}).get("offline_mode") is not True:
            problems.append("offline mode is off; this run could reach external services")
    status, raw = http("GET", url + "api/cases", state["token"])
    if status != 200:
        problems.append(f"cases status {status}")
    else:
        cases = json.loads(raw)
        demo = [c for c in cases if c.get("is_demo") and (c.get("profile") or {}).get("customer_ref") == DEMO_REF]
        if not demo or demo[0]["profile"].get("full_name") != DEMO_NAME:
            problems.append("demo case Alexandra Maria Konstantinou is missing")
    if problems:
        print("DOCTOR FAIL")
        for item in problems:
            print(f"- {item}")
        raise SystemExit(1)
    print(f"DOCTOR OK url={url} data={state['data_dir']} pid={state['pid']} version={VERSION}")


def show_case(state_path: Path) -> None:
    state = read_state(state_path)
    status, raw = http("GET", state["url"] + "api/cases", state["token"])
    if status != 200:
        raise SystemExit(f"cases status {status}")
    cases = json.loads(raw)
    brief = [
        {
            "id": c["id"],
            "ref": c["ref"],
            "full_name": c["profile"].get("full_name"),
            "customer_ref": c["profile"].get("customer_ref"),
            "is_demo": c["is_demo"],
            "status": c["status"],
            "candidate_count": c.get("candidate_count"),
        }
        for c in cases
    ]
    print(json.dumps(brief, indent=2))


def cleanup(state_path: Path) -> None:
    state = read_state(state_path)
    pid = int(state["pid"])
    data_dir = Path(state["data_dir"])
    if forbidden(data_dir):
        raise SystemExit(f"Refusing to delete a real AML data folder: {data_dir}")
    if pid_alive(pid):
        line = command_line(pid)
        owns = "aml_verify.py" in line and "serve" in line and (
            str(data_dir) in line or str(data_dir.resolve()) in line
        )
        if not owns:
            raise SystemExit(f"Refusing to kill pid {pid}; it is not this verification server.")
        subprocess.run(["taskkill", "/PID", str(pid), "/T", "/F"], check=False, capture_output=True, text=True)
        for _ in range(50):
            if not pid_alive(pid):
                break
            time.sleep(0.1)
        if pid_alive(pid):
            raise SystemExit(f"pid {pid} is still running")
    run_dir = data_dir.parent
    if run_dir.name != Path(state_path).parent.name:
        raise SystemExit("state file is not inside its run directory")
    shutil.rmtree(run_dir, ignore_errors=False)
    print(f"CLEANED pid={pid} removed={run_dir}")
    print(f"EVIDENCE kept at {EVIDENCE}")


def main() -> None:
    parser = argparse.ArgumentParser()
    sub = parser.add_subparsers(dest="cmd", required=True)
    launch_p = sub.add_parser("launch")
    launch_p.add_argument("--run-id", required=True)
    serve_p = sub.add_parser("serve")
    serve_p.add_argument("--state", required=True)
    serve_p.add_argument("--data", required=True)
    doctor_p = sub.add_parser("doctor")
    doctor_p.add_argument("--state", required=True)
    case_p = sub.add_parser("cases")
    case_p.add_argument("--state", required=True)
    clean_p = sub.add_parser("cleanup")
    clean_p.add_argument("--state", required=True)
    args = parser.parse_args()
    if args.cmd == "launch":
        launch(args.run_id)
    elif args.cmd == "serve":
        serve(Path(args.state), Path(args.data))
    elif args.cmd == "doctor":
        doctor(Path(args.state))
    elif args.cmd == "cases":
        show_case(Path(args.state))
    elif args.cmd == "cleanup":
        cleanup(Path(args.state))


if __name__ == "__main__":
    main()
