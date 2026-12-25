#!/usr/bin/env node
/**
 * Central Europe e-MTB Tour 2027 – Production Asset Builder
 * ---------------------------------------------------------
 * Builds:
 *   1. styles.css  (precompiled, minified Tailwind CSS v3 scanning index.html + src/app.js)
 *   2. app.min.js  (minified production JS from src/app.js via esbuild)
 *
 * Usage:
 *   node scripts/build_assets.mjs
 */

import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const REPO_ROOT = path.resolve(__dirname, '..');

const TOOL_BIN_DIR = process.env.EMTB_BUILD_BIN || '/tmp/emtb-build-tools/node_modules/.bin';
const TW_BIN = path.join(TOOL_BIN_DIR, 'tailwindcss');
const ESBUILD_BIN = path.join(TOOL_BIN_DIR, 'esbuild');

const TMP_DIR = '/tmp/emtb-tw-build';
fs.mkdirSync(TMP_DIR, { recursive: true });

// 1) Write Tailwind v3 config matching the exact theme previously in cdn.tailwindcss.com
const twConfigPath = path.join(TMP_DIR, 'tailwind.config.js');
const twConfig = `module.exports = {
  content: [
    ${JSON.stringify(path.join(REPO_ROOT, 'index.html'))},
    ${JSON.stringify(path.join(REPO_ROOT, 'src', 'app.js'))}
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
        racing: ['"Barlow Condensed"', 'Inter', 'sans-serif']
      },
      colors: {
        carbon: '#090C10',
        surface: '#12161F',
        'surface-elevated': '#171C28',
        'race-yellow': '#FACC15',
        'race-virtual': '#38BDF8',
        'race-green': '#22C55E',
        'race-kom': '#EF4444',
        'race-pink': '#EC4899'
      }
    }
  },
  safelist: [
    'bg-sky-500/[0.06]',
    'bg-amber-400/[0.06]',
    'opacity-65'
  ],
  plugins: []
};
`;
fs.writeFileSync(twConfigPath, twConfig, 'utf8');

const twInputPath = path.join(TMP_DIR, 'input.css');
fs.writeFileSync(twInputPath, '@tailwind base;\n@tailwind components;\n@tailwind utilities;\n', 'utf8');

const cssOutPath = path.join(REPO_ROOT, 'styles.css');
console.log('[Build] Compiling minified styles.css with Tailwind CSS v3...');
execFileSync(TW_BIN, ['-c', twConfigPath, '-i', twInputPath, '-o', cssOutPath, '--minify'], { stdio: 'inherit' });

const srcJsPath = path.join(REPO_ROOT, 'src', 'app.js');
const minJsPath = path.join(REPO_ROOT, 'app.min.js');
console.log('[Build] Minifying src/app.js -> app.min.js with esbuild...');
execFileSync(ESBUILD_BIN, [
  srcJsPath,
  '--minify',
  '--charset=utf8',
  '--target=es2020',
  `--outfile=${minJsPath}`
], { stdio: 'inherit' });

const htmlKb = (fs.statSync(path.join(REPO_ROOT, 'index.html')).size / 1024).toFixed(1);
const cssKb = (fs.statSync(cssOutPath).size / 1024).toFixed(1);
const srcKb = (fs.statSync(srcJsPath).size / 1024).toFixed(1);
const minKb = (fs.statSync(minJsPath).size / 1024).toFixed(1);
console.log(`[Build] Done! index.html=${htmlKb} KB | styles.css=${cssKb} KB | src/app.js=${srcKb} KB -> app.min.js=${minKb} KB`);
