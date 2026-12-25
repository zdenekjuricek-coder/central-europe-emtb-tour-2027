#!/usr/bin/env node
/**
 * Central Europe e-MTB Tour 2027 – Live Firebase Public Data -> SEO Sync
 * ----------------------------------------------------------------------
 * Fetches ONLY public, non-PII slices (`calendar`, `newsItems`, `emtbModels`
 * including sharded e-MTB docs, plus `seoDomainConfig.googleAnalyticsId`) from
 * the public Firestore REST API, then runs `scripts/generate_seo.mjs` to rebuild
 * all multilingual static SEO landing pages (`seo/cs|sk|pl|de|en/...`) and
 * `sitemap.xml`.
 *
 * Strictly ignores riders, teams, race results, emails, and any personal data.
 *
 * Usage:
 *   node scripts/sync_seo_from_firebase.mjs
 *   node scripts/sync_seo_from_firebase.mjs --domain=https://ceemtbtour.eu
 */

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const REPO_ROOT = path.resolve(__dirname, '..');

const PROJECT_ID = 'central-europe-emtb';
const APP_ID = 'central-europe-emtb-tour-2027';
const FIRESTORE_BASE = `https://firestore.googleapis.com/v1/projects/${PROJECT_ID}/databases/(default)/documents/artifacts`;

let SITE_URL = 'https://ceemtbtour.eu';
for (const arg of process.argv.slice(2)) {
  if (arg.startsWith('--domain=')) {
    SITE_URL = arg.slice('--domain='.length).replace(/\/+$/, '');
  }
}

/**
 * Recursively decodes a Firestore REST API Value object into a plain JS value.
 */
function decodeFirestoreValue(val) {
  if (!val || typeof val !== 'object') return null;
  if ('nullValue' in val) return null;
  if ('booleanValue' in val) return Boolean(val.booleanValue);
  if ('integerValue' in val) return Number(val.integerValue);
  if ('doubleValue' in val) return Number(val.doubleValue);
  if ('stringValue' in val) return String(val.stringValue);
  if ('timestampValue' in val) return String(val.timestampValue);
  if ('referenceValue' in val) return String(val.referenceValue);
  if ('arrayValue' in val) {
    const arr = Array.isArray(val.arrayValue?.values) ? val.arrayValue.values : [];
    return arr.map(decodeFirestoreValue);
  }
  if ('mapValue' in val) {
    const fields = val.mapValue?.fields || {};
    const out = {};
    for (const [k, v] of Object.entries(fields)) {
      out[k] = decodeFirestoreValue(v);
    }
    return out;
  }
  return null;
}

function decodeFirestoreDoc(docJson) {
  const fields = docJson && typeof docJson === 'object' ? docJson.fields : null;
  if (!fields || typeof fields !== 'object') return {};
  const out = {};
  for (const [k, v] of Object.entries(fields)) {
    out[k] = decodeFirestoreValue(v);
  }
  return out;
}

async function fetchFirestoreDoc(docId) {
  const url = `${FIRESTORE_BASE}/${encodeURIComponent(docId)}`;
  const res = await fetch(url, {
    headers: { Accept: 'application/json' },
    signal: AbortSignal.timeout(30000)
  });
  if (!res.ok) {
    const body = await res.text().catch(() => '');
    throw new Error(`Firestore REST GET ${docId} failed: HTTP ${res.status} ${res.statusText} ${body.slice(0, 200)}`);
  }
  const json = await res.json();
  return decodeFirestoreDoc(json);
}

async function main() {
  console.log(`[SEO Sync] Fetching live public Firestore document: artifacts/${APP_ID}...`);
  const mainDoc = await fetchFirestoreDoc(APP_ID);

  const calendar = Array.isArray(mainDoc.calendar) ? mainDoc.calendar : [];
  const newsItems = Array.isArray(mainDoc.newsItems) ? mainDoc.newsItems : [];

  let emtbModels = [];
  const storageMode = String(mainDoc.emtbModelsStorageMode || 'inline');
  const shardCount = Math.max(0, Math.min(200, Math.round(Number(mainDoc.emtbModelsShardCount) || 0)));

  if (storageMode === 'sharded' && shardCount > 0) {
    console.log(`[SEO Sync] Detected sharded e-MTB storage (${shardCount} shards). Fetching all shards...`);
    const shardDocs = await Promise.all(
      Array.from({ length: shardCount }, (_, i) => fetchFirestoreDoc(`${APP_ID}__emtb_${i}`))
    );
    for (const sd of shardDocs) {
      if (sd && Array.isArray(sd.models)) {
        emtbModels.push(...sd.models);
      }
    }
  } else if (Array.isArray(mainDoc.emtbModels)) {
    emtbModels = mainDoc.emtbModels;
  }

  console.log(`[SEO Sync] Live public slices fetched: ${emtbModels.length} e-MTB models, ${calendar.length} calendar races, ${newsItems.length} news items.`);

  // Safety guard: never wipe seo/ if Firebase returned empty or malformed payload
  if (emtbModels.length === 0 || calendar.length === 0) {
    throw new Error(`Aborting SEO generation: unexpected empty dataset (emtbModels=${emtbModels.length}, calendar=${calendar.length}).`);
  }

  const rawGaId = String(mainDoc.seoDomainConfig?.googleAnalyticsId || '').trim();
  const gaId = /^G-[A-Z0-9]{4,}$/i.test(rawGaId) ? rawGaId : 'G-XP3ZZ0KD2J';

  // Write ONLY sanitized public slices to OS temp dir (never inside repo)
  const tmpFile = path.join(os.tmpdir(), `emtb-public-seo-snapshot-${process.pid}-${Date.now()}.json`);
  try {
    fs.writeFileSync(tmpFile, JSON.stringify({ emtbModels, calendar, newsItems }), 'utf8');
    const genScript = path.join(REPO_ROOT, 'scripts', 'generate_seo.mjs');
    execFileSync(
      process.execPath,
      [genScript, `--domain=${SITE_URL}`, `--data=${tmpFile}`, `--ga-id=${gaId}`],
      { cwd: REPO_ROOT, stdio: 'inherit' }
    );
  } finally {
    if (fs.existsSync(tmpFile)) {
      fs.rmSync(tmpFile, { force: true });
    }
  }
}

main().catch(err => {
  console.error('[SEO Sync] ERROR:', err.message || err);
  process.exit(1);
});
