#!/usr/bin/env node
/**
 * Central Europe e-MTB Tour 2027 – IndexNow Instant Indexing Submitter
 * --------------------------------------------------------------------
 * Reads all <loc> URLs from sitemap.xml and submits them via IndexNow
 * to Bing, Seznam.cz, Yandex, Naver & Yep simultaneously.
 *
 * Usage:
 *   node scripts/ping_indexnow.mjs
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const REPO_ROOT = path.resolve(__dirname, '..');

const HOST = 'ceemtbtour.eu';
const KEY = 'ce7f4a92b8e14c6da35f90e27c1b84d6';
const KEY_LOCATION = `https://${HOST}/${KEY}.txt`;
const SITEMAP_PATH = path.join(REPO_ROOT, 'sitemap.xml');

const ENDPOINTS = [
  'https://api.indexnow.org/indexnow',
  'https://search.seznam.cz/indexnow'
];

async function main() {
  const xml = fs.readFileSync(SITEMAP_PATH, 'utf8');
  const urlList = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map(m => m[1].trim());
  if (!urlList.length) {
    console.error('[IndexNow] No URLs found in sitemap.xml');
    process.exit(1);
  }
  console.log(`[IndexNow] Submitting ${urlList.length} URLs for ${HOST} (keyLocation: ${KEY_LOCATION})...`);

  const payload = JSON.stringify({
    host: HOST,
    key: KEY,
    keyLocation: KEY_LOCATION,
    urlList
  });

  for (const endpoint of ENDPOINTS) {
    try {
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json; charset=utf-8' },
        body: payload
      });
      const text = await res.text();
      console.log(`[IndexNow] ${endpoint} -> HTTP ${res.status} ${res.statusText}${text ? ` | ${text.slice(0, 140)}` : ''}`);
    } catch (err) {
      console.error(`[IndexNow] ${endpoint} failed:`, err.message);
    }
  }
}

main();
