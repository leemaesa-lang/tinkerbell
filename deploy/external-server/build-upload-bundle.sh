#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
OUT="$ROOT/deploy/external-server/tinkops-upload-bundle.zip"
WORK="$(mktemp -d "${TMPDIR:-/tmp}/tinkops-upload.XXXXXX")"
PKG="$WORK/tinkops-upload-bundle"
trap 'rm -rf "$WORK"' EXIT

mkdir -p "$PKG/www/consumer" "$PKG/www/business" "$PKG/www/admin" "$PKG/deploy/nginx" "$PKG/deploy/systemd" "$PKG/deploy/mariadb"

printf '\n== TypeScript check ==\n'
pnpm --dir "$ROOT" run check
printf '\n== Admin build ==\n'
TINKERBELL_ADMIN_PRODUCTION_API_ENABLED=1 pnpm --dir "$ROOT" run build
if grep -q 'from "@tinkerbell/region-picker' "$ROOT/dist/index.js"; then
    echo "Refusing to package API bundle with unresolved @tinkerbell/region-picker runtime imports" >&2
    exit 1
fi
cp -a "$ROOT/dist/public/." "$PKG/www/admin/"
printf '\n== Consumer build ==\n'
pnpm --dir "$ROOT/consumer" exec vite build
cp -a "$ROOT/consumer/dist/public/." "$PKG/www/consumer/"
printf '\n== Business build ==\n'
pnpm --dir "$ROOT/merchant" run build:static
cp -a "$ROOT/merchant/dist/public/." "$PKG/www/business/"

python3 - "$PKG" <<'PY'
import json, pathlib, sys
root = pathlib.Path(sys.argv[1])
expected = {
    "consumer": {
        "name": "팅커벨",
        "short_name": "팅커벨",
        "manifest": "manifest.webmanifest",
        "icons": {192: "tinkerbell-consumer-192.png", 512: "tinkerbell-consumer-512.png"},
        "apple_icon": "tinkerbell-consumer-180.png",
    },
    "business": {
        "name": "팅커벨 사장님 - 소상공인 할인 쿠폰 관리",
        "short_name": "팅커벨 사장님",
        "manifest": "manifest.json",
        "icons": {192: "icon-192.png", 512: "icon-512.png"},
        "maskable_icon": "icon-512-maskable.png",
        "apple_icon": "icon-192.png",
    },
    "admin": {
        "name": "팅커벨 관리자 앱",
        "short_name": "팅커벨 관리자",
        "manifest": "manifest.webmanifest",
        "icons": {192: "tinkerbell-admin-192.png", 512: "tinkerbell-admin-512.png"},
        "apple_icon": "tinkerbell-admin-180.png",
    },
}
for app, spec in expected.items():
    folder = root / "www" / app
    manifest_path = folder / spec["manifest"]
    index_path = folder / "index.html"
    assert manifest_path.is_file() and index_path.is_file(), f"{app}: missing manifest or index.html"
    manifest = json.loads(manifest_path.read_text(encoding="utf-8"))
    assert manifest.get("name") == spec["name"], f"{app}: expected manifest name {spec['name']!r}, got {manifest.get('name')!r}"
    assert manifest.get("short_name") == spec["short_name"], f"{app}: unexpected short_name {manifest.get('short_name')!r}"
    for size, filename in spec["icons"].items():
        icon = f"/icons/{filename}"
        assert any(x.get("src") == icon and x.get("sizes") == f"{size}x{size}" for x in manifest.get("icons", [])), f"{app}: manifest missing {icon}"
        assert (folder / icon.lstrip("/")).is_file(), f"{app}: missing file {icon}"
    if "maskable_icon" in spec:
        maskable = f"/icons/{spec['maskable_icon']}"
        assert any(x.get("src") == maskable and "maskable" in x.get("purpose", "") for x in manifest.get("icons", [])), f"{app}: manifest missing maskable icon {maskable}"
        assert (folder / maskable.lstrip("/")).is_file(), f"{app}: missing file {maskable}"
    apple_icon = f"/icons/{spec['apple_icon']}"
    assert (folder / apple_icon.lstrip("/")).is_file(), f"{app}: missing Apple touch icon {apple_icon}"
    html = index_path.read_text(encoding="utf-8")
    assert f'href="/{spec["manifest"]}"' in html, f"{app}: manifest link missing in HTML"
    assert f'href="{apple_icon}"' in html, f"{app}: Apple touch icon link missing in HTML"
    print(f"Verified {app}: {spec['name']}, {spec['manifest']}, 192/512 icons and HTML links")
PY

cp "$ROOT/deploy/external-server/README-single-vps.ko.md" "$PKG/README.ko.md"
cp -a "$ROOT/deploy/external-server/nginx/." "$PKG/deploy/nginx/"
cp -a "$ROOT/deploy/external-server/systemd/." "$PKG/deploy/systemd/"
cp "$ROOT/deploy/external-server/api.env.single-vps.example" "$PKG/deploy/api.env.example"

python3 - "$ROOT" "$PKG/source" <<'PY'
import json, os, pathlib, shutil, stat, subprocess, sys
root = pathlib.Path(sys.argv[1]).resolve()
out = pathlib.Path(sys.argv[2])
out.mkdir(parents=True, exist_ok=True)
raw = subprocess.check_output(["git", "-C", str(root), "ls-files", "--cached", "--others", "--exclude-standard", "-z"])
paths = [x.decode("utf-8", "surrogateescape") for x in raw.split(b"\0") if x]
allowed_env = {".env.example", "api.env.example", "migration.env.example"}
blocked_source_files = {
    "scripts/seed-staging-fixtures.ts",
    "scripts/staging-fixture-actors.ts",
    "scripts/staging-fixture-catalog.ts",
    "scripts/staging-fixture-catalog.test.ts",
    "scripts/seed-staging-preview-content.ts",
    "scripts/staging-preview-content-catalog.ts",
    "scripts/staging-preview-content-catalog.test.ts",
    "scripts/provision-staging-accounts.ts",
    "deploy/external-server/README.ko.md",
    "deploy/external-server/api.env.example",
}
required_excluded_source_files = {
    "scripts/seed-staging-fixtures.ts",
    "scripts/staging-fixture-actors.ts",
    "scripts/staging-fixture-catalog.ts",
    "scripts/provision-staging-accounts.ts",
}
blocked_parts = {".git", "node_modules", "dist", ".manus-logs", "coverage", ".cache", "__pycache__"}
blocked_suffixes = {".xlsx", ".xls", ".xlsm", ".xlsb", ".ods", ".fods", ".numbers", ".csv", ".tsv", ".sqlite", ".db", ".db3", ".pem", ".key", ".p12", ".pfx", ".zip", ".tar", ".gz", ".log"}
blocked_docs = {".manus-starter-init.json", "TODO.md", "plan.md", "HANDOFF-2026-10-17.md", "START-NEXT-TASK.md", "SECURITY-BLOCKERS-2026-10-21.md", "GITHUB-VERCEL-START-HERE.md"}
count = 0
for rel in paths:
    p = pathlib.PurePosixPath(rel)
    if rel in blocked_source_files:
        continue
    if rel.startswith("docs/vercel-"):
        continue
    if rel.startswith("deploy/mariadb/"):
        continue
    if any(part in blocked_parts for part in p.parts):
        continue
    if p.name in blocked_docs or p.suffix.lower() in blocked_suffixes:
        continue
    if p.name == ".env" or (p.name.startswith(".env.") and p.name not in allowed_env):
        continue
    if p.name.endswith(".env") and p.name not in allowed_env:
        continue
    if rel.startswith("deploy/external-server/tinkops-upload-bundle"):
        continue
    if rel.startswith("deploy/external-staging/"):
        continue
    src = root / rel
    if not src.is_file() or src.is_symlink():
        continue
    mode = stat.S_IMODE(src.stat().st_mode)
    if mode & 0o077 == 0:
        raise SystemExit(f"Refusing to bundle a private-permission file: {rel}")
    lowered_name = p.name.lower()
    if p.suffix.lower() in {".json", ".json5", ".txt", ".csv", ".yaml", ".yml"}:
        if "credential" in lowered_name or lowered_name in {"staging-accounts.json", "staging-test-accounts.json", "tinkerbell-staging-accounts.json"}:
            raise SystemExit(f"Refusing to bundle a credential-like file: {rel}")
        try:
            payload = json.loads(src.read_text(encoding="utf-8")) if p.suffix.lower() in {".json", ".json5"} else None
        except (UnicodeDecodeError, json.JSONDecodeError):
            payload = None
        if isinstance(payload, list) and payload and all(isinstance(item, dict) for item in payload):
            if all({"alias", "password", "host", "persona"}.issubset(item) for item in payload):
                raise SystemExit(f"Refusing to bundle generated staging login credentials: {rel}")
    target = out / rel
    target.parent.mkdir(parents=True, exist_ok=True)
    shutil.copy2(src, target)
    count += 1
if count == 0:
    raise SystemExit("No source files were included")
for rel in blocked_source_files:
    if (out / rel).exists():
        raise SystemExit(f"Refusing to package staging seed/provision source: {rel}")
missing_exclusions = required_excluded_source_files - blocked_source_files
if missing_exclusions:
    raise SystemExit(f"Staging seed/provision exclusion policy is incomplete: {sorted(missing_exclusions)}")
print(f"Included {count} source files; excluded local secrets, build/dependency folders, staging seed/provision scripts, staging mock, personal table exports, and local database files.")
PY

python3 - "$PKG" "$OUT" <<'PY'
import hashlib, pathlib, sys, zipfile
root = pathlib.Path(sys.argv[1])
out = pathlib.Path(sys.argv[2])
files = sorted(p for p in root.rglob("*") if p.is_file())
for p in files:
    name = p.name.lower()
    if name in {".env", "api.env", "migration.env"} or name.endswith((".pem", ".key", ".p12", ".pfx", ".xlsx", ".xls", ".xlsm", ".xlsb", ".ods", ".fods", ".numbers", ".csv", ".tsv", ".sqlite", ".db", ".db3")):
        raise SystemExit(f"Refusing to package sensitive/local file: {p.relative_to(root)}")
    if p.stat().st_mode & 0o077 == 0:
        raise SystemExit(f"Refusing to package a private-permission file: {p.relative_to(root)}")
with zipfile.ZipFile(out, "w", compression=zipfile.ZIP_DEFLATED, compresslevel=8) as zf:
    for p in files:
        zf.write(p, p.relative_to(root.parent))
    sums = []
    for p in files:
        digest = hashlib.sha256(p.read_bytes()).hexdigest()
        sums.append(f"{digest}  {p.relative_to(root.parent)}")
    zf.writestr("tinkops-upload-bundle/checksums.sha256", "\n".join(sums) + "\n")
print(f"Created {out} ({out.stat().st_size:,} bytes; {len(files)} files plus checksums)")
PY
