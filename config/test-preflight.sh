#!/usr/bin/env bash
set -euo pipefail
root=/home/staging/tkb-staging
cfg="$root/config/staging.env"
[ "$(id -un)" = staging ] || { echo 'refusing: not staging user'; exit 60; }
[ ! -e "$cfg" ] || { echo 'refusing: live staging.env exists'; exit 61; }
cleanup(){ rm -f "$cfg"; }
trap cleanup EXIT
run_case(){
  name="$1"; expected="$2"; shift 2
  umask 077
  printf '%s\n' "$@" > "$cfg"
  set +e
  out=$(node "$root/config/preflight.js" 2>&1)
  rc=$?
  set -e
  if [ "$rc" -ne 2 ]; then echo "$name: expected blocked exit, got $rc"; exit 62; fi
  if ! printf '%s' "$out" | grep -Fq "$expected"; then echo "$name: expected rejection missing"; exit 63; fi
  if printf '%s' "$out" | grep -Eq 'test_user|dummy_value|fake_user|fake_value|mysql://'; then echo "$name: secret-redaction failed"; exit 64; fi
  echo "$name: PASS (blocked; no DB/API connection; secret values withheld)"
  cleanup
}
common_a='NODE_ENV=staging'
common_b='API_HOST=127.0.0.1'
common_c='API_PORT=4001'
common_d='CONSUMER_PORT=3011'
common_e='MERCHANT_PORT=3017'
common_f='CONSUMER_API_BASE_URL=http://127.0.0.1:4001'
common_g='MERCHANT_TRPC_PROXY_TARGET=http://127.0.0.1:4001'
run_case production_db_rejected 'DATABASE_URL database must be exactly tkb_staging' \
  "$common_a" 'DATABASE_URL=mysql://test_user:dummy_value@127.0.0.1/tkb_prod' "$common_b" "$common_c" "$common_d" "$common_e" "$common_f" "$common_g"
run_case production_api_rejected 'CONSUMER_API_BASE_URL must target local staging API only' \
  "$common_a" 'DATABASE_URL=mysql://fake_user:fake_value@127.0.0.1/tkb_staging' "$common_b" "$common_c" "$common_d" "$common_e" 'CONSUMER_API_BASE_URL=https://tkb.ai.kr/api' 'MERCHANT_TRPC_PROXY_TARGET=https://biz.tkb.ai.kr/api/trpc'
run_case missing_artifacts_blocked 'staging artifact missing: api/index.js' \
  "$common_a" 'DATABASE_URL=mysql://fake_user:fake_value@127.0.0.1/tkb_staging' "$common_b" "$common_c" "$common_d" "$common_e" "$common_f" "$common_g"
echo 'All offline preflight guard cases passed.'
