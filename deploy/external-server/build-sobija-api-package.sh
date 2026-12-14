#!/usr/bin/env bash
set -Eeuo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
OUT_DIR="${1:-$ROOT/deploy/external-server/releases}"
OUT_DIR="$(mkdir -p "$OUT_DIR" && cd "$OUT_DIR" && pwd)"
WORK="$(mktemp -d "${TMPDIR:-/tmp}/sobija-api-package.XXXXXX")"
STAGE="$WORK/sobija-api"
ZIP_TMP="$OUT_DIR/.sobija-api.zip.tmp"
ZIP="$OUT_DIR/sobija-api.zip"
trap 'rm -rf "$WORK" "$ZIP_TMP" "$ZIP_TMP.sha256"' EXIT

mkdir -p "$STAGE/dist"

echo "== TypeScript checks =="
pnpm --dir "$ROOT" run check
pnpm --dir "$ROOT/consumer" check

echo "== Coupon capacity regression tests =="
pnpm --dir "$ROOT" exec vitest run shared/coupon-inventory.test.ts
pnpm --dir "$ROOT/consumer" exec vitest run server/consumer-coupon-inventory.test.ts server/consumer-api.region.test.ts

if [[ -f "$ROOT/consumer/client/src/lib/dangam-coupons/consumer/sharedConsumerBridge.test.ts" ]]; then
  echo "== Consumer API bridge regression tests =="
  pnpm --dir "$ROOT/consumer" exec vitest run client/src/lib/dangam-coupons/consumer/sharedConsumerBridge.test.ts client/src/lib/coupon-inventory-labels.test.ts
fi

echo "== Production API build =="
TINKERBELL_ADMIN_PRODUCTION_API_ENABLED=1 pnpm --dir "$ROOT" run build
BUNDLE="$ROOT/dist/index.js"
test -s "$BUNDLE"
node --check "$BUNDLE"
grep -q 'totalQuantity' "$BUNDLE" || { echo "Refusing API bundle without totalQuantity" >&2; exit 1; }
grep -q 'total_quantity' "$BUNDLE" || { echo "Refusing API bundle without total_quantity compatibility field" >&2; exit 1; }
if grep -q 'from "@tinkerbell/region-picker' "$BUNDLE"; then
  echo "Refusing API bundle with unresolved @tinkerbell/region-picker runtime imports" >&2
  exit 1
fi

cp "$BUNDLE" "$STAGE/dist/index.js"
cp "$ROOT/deploy/external-server/install-sobija-api.sh" "$STAGE/install-sobija-api.sh"
cp "$ROOT/deploy/external-server/README-sobija-api.ko.md" "$STAGE/README-sobija-api.ko.md"
chmod 0644 "$STAGE/dist/index.js" "$STAGE/install-sobija-api.sh" "$STAGE/README-sobija-api.ko.md"
(
  cd "$STAGE"
  sha256sum dist/index.js install-sobija-api.sh README-sobija-api.ko.md > checksums.sha256
  sha256sum -c checksums.sha256
)

python3 - "$STAGE" "$ZIP_TMP" <<'PY'
import pathlib, sys, zipfile
root = pathlib.Path(sys.argv[1])
out = pathlib.Path(sys.argv[2])
files = sorted(path for path in root.rglob("*") if path.is_file())
expected = {"dist/index.js", "install-sobija-api.sh", "README-sobija-api.ko.md", "checksums.sha256"}
actual = {path.relative_to(root).as_posix() for path in files}
if actual != expected:
    raise SystemExit(f"Unexpected API artifact contents: {sorted(actual)}")
with zipfile.ZipFile(out, "w", compression=zipfile.ZIP_DEFLATED, compresslevel=8) as archive:
    for path in files:
        archive.write(path, pathlib.Path("sobija-api") / path.relative_to(root))
with zipfile.ZipFile(out) as archive:
    bad = archive.testzip()
    if bad:
        raise SystemExit(f"Corrupt archive member: {bad}")
    names = set(archive.namelist())
    if names != {f"sobija-api/{name}" for name in expected}:
        raise SystemExit(f"Unexpected ZIP members: {sorted(names)}")
print(f"API_PACKAGE_MEMBERS=OK ({len(files)} files; no static sites or DB artifacts)")
PY

mv -f "$ZIP_TMP" "$ZIP"
(
  cd "$OUT_DIR"
  sha256sum "$(basename "$ZIP")" > "$(basename "$ZIP").sha256.tmp"
  mv -f "$(basename "$ZIP").sha256.tmp" "$(basename "$ZIP").sha256"
  sha256sum -c "$(basename "$ZIP").sha256"
)
chmod 0644 "$ZIP" "$ZIP.sha256"
echo "API_ARTIFACT=$ZIP"
echo "API_ARTIFACT_SHA256=$(cut -d ' ' -f 1 "$ZIP.sha256")"
echo "API_ARTIFACT_BYTES=$(stat -c '%s' "$ZIP")"
echo "API_ARTIFACT=READY"
