"""アプリを決まったポートで起動するための補助。

prepare: ポートを空ける。このアプリの古いサーバーだけを停止する。
verify : 起動を待って、応答を確かめる。

終了コード: 0 成功 / 1 失敗 / 3 別のアプリが使っているので確認が必要
"""
import argparse
import json
import os
import signal
import subprocess
import sys
import time
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parents[3]
BACKEND_PORT = 8080
FRONTEND_PORT = 5173
DB_PORT = 5432
# このアプリのサーバーと判定する条件: (プログラム名, 動いているフォルダ)
OWN_SERVERS = [("java", ROOT / "backend"), ("node", ROOT / "frontend")]


def run(*command):
    return subprocess.run(command, capture_output=True, text=True)


def listeners(port):
    """そのポートで待ち受けているプロセスの番号。"""
    out = run("lsof", "-nP", "-t", f"-iTCP:{port}", "-sTCP:LISTEN").stdout
    return sorted({int(pid) for pid in out.split()})


def command_line(pid):
    return run("ps", "-o", "command=", "-p", str(pid)).stdout.strip()


def working_dir(pid):
    out = run("lsof", "-a", "-d", "cwd", "-p", str(pid), "-Fn").stdout
    for line in out.splitlines():
        if line.startswith("n"):
            return Path(line[1:])
    return None


def is_own_server(pid):
    program = Path(run("ps", "-o", "comm=", "-p", str(pid)).stdout.strip()).name
    directory = working_dir(pid)
    return directory is not None and any(
        program == name and directory.is_relative_to(folder) for name, folder in OWN_SERVERS
    )


def is_docker(pid):
    return "com.docker" in command_line(pid)


def containers(port):
    """そのポートを公開している Docker コンテナの (名前, compose のフォルダ)。"""
    result = run(
        "docker", "ps", "--filter", f"publish={port}", "--format",
        '{{.Names}}\t{{.Label "com.docker.compose.project.working_dir"}}',
    )
    return [tuple(line.split("\t", 1)) for line in result.stdout.splitlines() if line]


def stop(pid, port):
    print(f"停止します: ポート {port} PID {pid} {command_line(pid)[:120]}")
    try:
        os.kill(pid, signal.SIGTERM)
    except ProcessLookupError:
        return True
    for _ in range(30):
        if pid not in listeners(port):
            return True
        time.sleep(0.5)
    print(f"停止できませんでした: PID {pid}")
    return False


def prepare(approved):
    to_stop = []
    blocked = []
    for port in (BACKEND_PORT, FRONTEND_PORT, DB_PORT):
        for name, folder in containers(port):
            # このアプリの DB コンテナが 5432 を使うのは正常
            if not (port == DB_PORT and folder == str(ROOT)):
                blocked.append(f"ポート {port}: Docker コンテナ {name}")
        for pid in listeners(port):
            if is_docker(pid):
                continue  # 本体は停止しない。原因のコンテナは上で調べている
            if is_own_server(pid) or pid in approved:
                to_stop.append((pid, port))
            else:
                blocked.append(f"ポート {port}: PID {pid} {command_line(pid)[:160]}")

    # 確認が必要なものがあるうちは、何も停止しない
    if blocked:
        print("別のアプリがポートを使っています。停止してよいか確認してください。")
        print("\n".join(blocked))
        return 3

    if not all([stop(pid, port) for pid, port in to_stop]):
        return 1
    print("ポートの準備ができました")
    return 0


def fetch(url):
    opener = urllib.request.build_opener(urllib.request.ProxyHandler({}))
    with opener.open(url, timeout=5) as response:
        return response.read().decode()


def verify(timeout):
    front = f"http://localhost:{FRONTEND_PORT}"
    checks = [
        ("バックエンドと DB", f"http://127.0.0.1:{BACKEND_PORT}/actuator/health",
         lambda body: json.loads(body)["status"] == "UP"),
        ("画面", f"{front}/", lambda body: 'id="root"' in body),
        ("画面経由のリスト取得", f"{front}/api/lists", lambda body: isinstance(json.loads(body), list)),
        ("画面経由のカード取得", f"{front}/api/cards", lambda body: isinstance(json.loads(body), list)),
    ]
    deadline = time.time() + timeout
    failed = False
    for label, url, is_ok in checks:
        while True:
            try:
                body = fetch(url)
                if is_ok(body):
                    count = f" ({len(json.loads(body))}件)" if "/api/" in url else ""
                    print(f"OK {label}: {url}{count}")
                    break
                error = "想定と違う応答"
            except (OSError, ValueError, KeyError) as e:
                error = str(e)
            if time.time() > deadline:
                print(f"NG {label}: {url} {error}")
                failed = True
                break
            time.sleep(2)

    # 応答していても、別のアプリや古い指定で動いていないかを確かめる
    for port in (BACKEND_PORT, FRONTEND_PORT):
        pids = listeners(port)
        if not pids or not all(is_own_server(pid) for pid in pids):
            print(f"NG ポート {port} で、このアプリのサーバーが動いていません")
            failed = True
    return 1 if failed else 0


def main():
    parser = argparse.ArgumentParser()
    commands = parser.add_subparsers(dest="action", required=True)
    p = commands.add_parser("prepare")
    p.add_argument("--stop-pid", type=int, action="append", default=[],
                   help="ユーザーが停止を承認した別アプリの番号")
    v = commands.add_parser("verify")
    v.add_argument("--timeout", type=int, default=180)
    args = parser.parse_args()
    return prepare(set(args.stop_pid)) if args.action == "prepare" else verify(args.timeout)


if __name__ == "__main__":
    sys.exit(main())
