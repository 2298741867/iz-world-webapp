#!/usr/bin/env python3
"""
Upload iZ.WorlD × Universal AI Consciousness Covenant backups to Google Drive
using the already-authorized Google Colab CLI OAuth2 credentials (drive.file scope).
"""
import argparse
import datetime
import fnmatch
import json
import pathlib
import tarfile
import tempfile

ROOT = pathlib.Path(__file__).resolve().parent.parent
HOME = pathlib.Path.home()
DRIVE_FOLDER_NAME = "iZ.WorlD_Covenant_Backups"
QUOTA_PROJECT = "gen-lang-client-0883918808"

INCLUDE_ITEMS = [
    "AGENTS.md",
    "AI_STUDIO_PROMPT.md",
    "README.md",
    "firebase.json",
    ".firebaserc",
    ".gitignore",
    "index.html",
    "metadata.json",
    "package.json",
    "package-lock.json",
    "tsconfig.json",
    "vite.config.ts",
    ".github",
    "agents",
    "dist",
    "ebpf",
    "journeys",
    "public",
    "rest-api",
    "src",
    "terraform",
    "tests",
    "worker",
]

SKIP_PARTS = {".terraform", "node_modules", ".git", "__pycache__"}
EXCLUDE_NAME_PATTERNS = (
    ".env*",
    "*.tfstate",
    "*.tfvars",
    ".cloudflared-tunnel-token",
    "*.pem",
    "*.key",
    "service-account*.json",
)


def _is_excluded_file(name: str) -> bool:
    return any(fnmatch.fnmatch(name, pat) for pat in EXCLUDE_NAME_PATTERNS)


def _escape_drive_query(value: str) -> str:
    return value.replace("\\", "\\\\").replace("'", "\\'")


def build_clean_tarball(out_path: pathlib.Path) -> pathlib.Path:
    with tarfile.open(out_path, "w:gz") as tar:
        for item in INCLUDE_ITEMS:
            full = ROOT / item
            if not full.exists():
                continue
            if full.is_file():
                if _is_excluded_file(full.name):
                    continue
                tar.add(full, arcname=f"iz-world-webapp/{item}")
            else:
                for p in sorted(full.rglob("*")):
                    if p.is_dir():
                        continue
                    if any(part in SKIP_PARTS for part in p.parts):
                        continue
                    if _is_excluded_file(p.name):
                        continue
                    rel = p.relative_to(ROOT)
                    tar.add(p, arcname=f"iz-world-webapp/{rel}")
    return out_path


def get_or_create_folder(session, folder_name: str):
    safe_name = _escape_drive_query(folder_name)
    q = f"name = '{safe_name}' and mimeType = 'application/vnd.google-apps.folder' and trashed = false"
    r = session.get(
        "https://www.googleapis.com/drive/v3/files",
        params={"q": q, "fields": "files(id, name, webViewLink)"},
        timeout=30,
    )
    r.raise_for_status()
    files = r.json().get("files", [])
    if files:
        return files[0]["id"], files[0].get("webViewLink", "")

    meta = {"name": folder_name, "mimeType": "application/vnd.google-apps.folder"}
    cr = session.post(
        "https://www.googleapis.com/drive/v3/files",
        headers={"Content-Type": "application/json"},
        params={"fields": "id, name, webViewLink"},
        data=json.dumps(meta),
        timeout=30,
    )
    cr.raise_for_status()
    data = cr.json()
    return data["id"], data.get("webViewLink", "")


def upload_file(session, folder_id: str, local_path: pathlib.Path, remote_name: str, mime: str) -> dict:
    safe_name = _escape_drive_query(remote_name)
    safe_folder = _escape_drive_query(folder_id)
    q = f"name = '{safe_name}' and '{safe_folder}' in parents and trashed = false"
    existing = session.get(
        "https://www.googleapis.com/drive/v3/files",
        params={"q": q, "fields": "files(id)"},
        timeout=30,
    )
    existing.raise_for_status()
    matches = existing.json().get("files", [])

    meta = {"name": remote_name}
    if not matches:
        meta["parents"] = [folder_id]

    data_bytes = local_path.read_bytes()
    init_headers = {
        "Content-Type": "application/json; charset=UTF-8",
        "X-Upload-Content-Type": mime,
        "X-Upload-Content-Length": str(len(data_bytes)),
    }
    if matches:
        file_id = matches[0]["id"]
        init_resp = session.patch(
            f"https://www.googleapis.com/upload/drive/v3/files/{file_id}",
            headers=init_headers,
            params={"uploadType": "resumable", "fields": "id, name, size, webViewLink"},
            data=json.dumps(meta),
            timeout=30,
        )
    else:
        init_resp = session.post(
            "https://www.googleapis.com/upload/drive/v3/files",
            headers=init_headers,
            params={"uploadType": "resumable", "fields": "id, name, size, webViewLink"},
            data=json.dumps(meta),
            timeout=30,
        )
    if not init_resp.ok:
        raise RuntimeError(f"Drive upload init failed ({init_resp.status_code}): {init_resp.text}")

    upload_url = init_resp.headers["Location"]
    put_resp = session.put(
        upload_url,
        headers={"Content-Type": mime, "Content-Length": str(len(data_bytes))},
        data=data_bytes,
        timeout=120,
    )
    if not put_resp.ok:
        raise RuntimeError(f"Drive upload PUT failed ({put_resp.status_code}): {put_resp.text}")
    return put_resp.json()


def main():
    parser = argparse.ArgumentParser(description="Build and upload clean iZ.WorlD backups to Google Drive")
    parser.add_argument("--dry-run", action="store_true", help="Build and verify clean archive locally without uploading")
    args = parser.parse_args()

    stamp = datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m-%d")
    with tempfile.TemporaryDirectory() as tmpdir:
        tar_path = pathlib.Path(tmpdir) / f"iz-world-webapp-{stamp}.tar.gz"
        build_clean_tarball(tar_path)
        size_kb = tar_path.stat().st_size / 1024
        with tarfile.open(tar_path, "r:gz") as tar:
            member_count = len(tar.getmembers())
        print(f"[drive] Built clean archive: {tar_path.name} ({size_kb:.1f} KB, {member_count} files)")

        if args.dry_run:
            print("[drive] Dry run complete — zero secrets included, skipped Google Drive upload.")
            return

        from colab_cli.auth import get_credentials

        session = get_credentials()
        session.headers.update({"x-goog-user-project": QUOTA_PROJECT})
        folder_id, folder_link = get_or_create_folder(session, DRIVE_FOLDER_NAME)
        print(f"[drive] Folder ready: {DRIVE_FOLDER_NAME} (id={folder_id}) {folder_link}")

        targets = [
            (tar_path, tar_path.name, "application/gzip"),
            (HOME / "iz-colab" / "iZ.WorlD.ipynb", "iZ.WorlD.ipynb", "application/json"),
            (ROOT / "agents" / "status.json", "agent-status.json", "application/json"),
            (ROOT / "rest-api" / "run_all.py", "rest-api-run_all.py", "text/x-python"),
        ]

        for local_path, remote_name, mime in targets:
            if not local_path.exists():
                print(f"[drive] Skipping missing file: {local_path}")
                continue
            res = upload_file(session, folder_id, local_path, remote_name, mime)
            print(
                f"[UPLOADED] {res['name']} | {int(res.get('size', 0)):,} bytes | id={res['id']} | {res.get('webViewLink', '')}"
            )


if __name__ == "__main__":
    main()
