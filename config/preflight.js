#!/usr/bin/env node
// Read-only, offline gate. It never sources shell files, connects to DB/API,
// reads production paths, or prints DATABASE_URL/credentials.
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { spawnSync } from 'node:child_process';

const root = '/home/staging/tkb-staging';
const cfg = path.join(root, 'config', 'staging.env');
const errors = [];
const note = (s) => console.log(s);
if (os.userInfo().username !== 'staging') errors.push('must run as staging user');
try { if (fs.realpathSync(root) !== root) errors.push('stage root is not canonical'); }
catch { errors.push('stage root missing'); }
function parseEnv(file) {
  const out = Object.create(null);
  for (const raw of fs.readFileSync(file, 'utf8').split(/\r?\n/)) {
    const line = raw.trim();
    if (!line || line.startsWith('#')) continue;
    const i = line.indexOf('=');
    if (i < 1) continue;
    out[line.slice(0, i).trim()] = line.slice(i + 1).trim().replace(/^(['"])(.*)\1$/, '$2');
  }
  return out;
}
let env = {};
if (!fs.existsSync(cfg)) errors.push('config/staging.env is absent; example is not active config');
else {
  try { env = parseEnv(cfg); } catch { errors.push('staging env cannot be parsed'); }
}
if (env.NODE_ENV !== 'staging') errors.push('NODE_ENV must equal staging');
for (const [key, expected] of [['API_HOST','127.0.0.1'],['API_PORT','4001'],['CONSUMER_PORT','3011'],['MERCHANT_PORT','3017'],['HOST','127.0.0.1'],['PORT','4001'],['TINKERBELL_STAGING_DATABASE_NAME','tkb_staging'],['TINKERBELL_STAGING_AUTH_ENABLED','1']]) {
  if (env[key] !== expected) errors.push(`${key} must equal ${expected}`);
}
for (const [key, expected] of [['CONSUMER_API_BASE_URL','http://127.0.0.1:4001'],['MERCHANT_TRPC_PROXY_TARGET','http://127.0.0.1:4001']]) {
  if (env[key] !== expected) errors.push(`${key} must target local staging API only`);
}
const dsn = env.DATABASE_URL || '';
if (!dsn || /(?:replace|placeholder|changeme|example)/i.test(dsn)) errors.push('DATABASE_URL is missing or still a placeholder');
else {
  try {
    const u = new URL(dsn);
    const db = decodeURIComponent(u.pathname.replace(/^\//, ''));
    if (!['mysql:','mariadb:'].includes(u.protocol)) errors.push('DATABASE_URL must use MySQL/MariaDB protocol');
    if (db !== 'tkb_staging') errors.push('DATABASE_URL database must be exactly tkb_staging');
    if (u.port !== '4306') errors.push('DATABASE_URL must use isolated staging port 4306');
    if (/prod|production/i.test(u.hostname) || /prod|production/i.test(db)) errors.push('production target is forbidden');
    if (!['127.0.0.1','localhost','tkb_stage_db'].includes(u.hostname)) errors.push('database host is not an approved local staging target');
  } catch { errors.push('DATABASE_URL is invalid'); }
}
for (const rel of ['dist/index.js','consumer/dist/public/index.html','merchant/dist/public/index.html']) {
  if (!fs.existsSync(path.join(root, rel))) errors.push(`staging artifact missing: ${rel}`);
}
const ss = spawnSync('ss', ['-H','-ltn'], { encoding:'utf8' });
const listeners = ss.status === 0 ? ss.stdout : '';
for (const p of ['3011','3017','4001']) {
  if (new RegExp(`:${p}(?:\\s|$)`).test(listeners)) errors.push(`port ${p} is already occupied; inspect before start`);
}
const stageHosts = [env.TINKERBELL_STAGING_CONSUMER_HOST, env.TINKERBELL_STAGING_BUSINESS_HOST, env.TINKERBELL_STAGING_ADMIN_HOST];
if (stageHosts.some((h) => typeof h !== 'string' || !/^[a-z0-9-]+\.staging\.invalid$/.test(h))) errors.push('staging Host aliases must use the isolated .staging.invalid namespace');
for (const [key, expected] of [['TINKERBELL_STAGING_CONSUMER_ORIGIN','https://localhost:3011'],['TINKERBELL_STAGING_BUSINESS_ORIGIN','https://localhost:3017']]) {
  if (env[key] !== expected) errors.push(`${key} must match the loopback HTTPS staging app`);
}
for (const [key, privateKey] of [['TINKERBELL_STAGING_TLS_KEY',true],['TINKERBELL_STAGING_TLS_CERT',false]]) {
  const value = env[key] || '';
  const resolved = path.resolve(value);
  if (!value || !resolved.startsWith(root + path.sep) || !fs.existsSync(resolved)) errors.push(`${key} must be an existing file inside the staging root`);
  else if (privateKey && (fs.statSync(resolved).mode & 0o077) !== 0) errors.push('staging TLS private key permissions must exclude group/other access');
}
if (errors.length) {
  note('STAGING PREFLIGHT: BLOCKED (no network or database connection was made)');
  for (const e of errors) note(`- ${e}`);
  process.exitCode = 2;
} else {
  note('STAGING PREFLIGHT: CONFIGURATION SHAPE PASSED');
  note('This is not a DB grant, API health, authentication, or cross-app flow proof.');
}
