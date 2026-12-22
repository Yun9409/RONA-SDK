#!/usr/bin/env node
/**
 * RONA Studio Types Synchronization & Drift Verification Script
 *
 * Keeps `src/types/studio.ts` aligned across RONA-AI (canonical source) and all
 * 6 satellite packages that consume shared studio domain interfaces:
 *   - RONA-AI/src/types/studio.ts (canonical)
 *   - rona-core-rag-ltm/src/types/studio.ts
 *   - rona-core-ai/src/types/studio.ts
 *   - rona-core-codecs/src/types/studio.ts
 *   - rona-core-i18n/src/types/studio.ts
 *   - rona-core-image-hub/src/types/studio.ts
 *   - rona-engine-rpgmaker-bridge/src/types/studio.ts
 *
 * Usage:
 *   node scripts/sync-studio-types.mjs --check   # Verify zero drift (exit 1 on mismatch)
 *   node scripts/sync-studio-types.mjs --sync    # Copy canonical studio.ts to all target repos
 */
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SDK_ROOT = path.resolve(__dirname, '..');
const WORKSPACE_ROOT = path.resolve(SDK_ROOT, '..');

const CANONICAL_REL = 'RONA-AI/src/types/studio.ts';
const TARGET_RELS = [
  'rona-core-rag-ltm/src/types/studio.ts',
  'rona-core-ai/src/types/studio.ts',
  'rona-core-codecs/src/types/studio.ts',
  'rona-core-i18n/src/types/studio.ts',
  'rona-core-image-hub/src/types/studio.ts',
  'rona-engine-rpgmaker-bridge/src/types/studio.ts',
];

function normalizeLf(text) {
  return text.replace(/\r\n/g, '\n').replace(/\r/g, '\n');
}

function sha256Short(text) {
  return crypto.createHash('sha256').update(text, 'utf8').digest('hex').slice(0, 12);
}

function main() {
  const args = new Set(process.argv.slice(2));
  const doSync = args.has('--sync');

  const canonicalPath = path.join(WORKSPACE_ROOT, CANONICAL_REL);
  if (!fs.existsSync(canonicalPath)) {
    console.error(`[sync-studio-types] Canonical file not found: ${canonicalPath}`);
    process.exit(1);
  }

  const canonicalRaw = fs.readFileSync(canonicalPath, 'utf8');
  const canonicalNorm = normalizeLf(canonicalRaw);
  const canonicalHash = sha256Short(canonicalNorm);

  if (doSync) {
    for (const rel of TARGET_RELS) {
      const targetPath = path.join(WORKSPACE_ROOT, rel);
      if (!fs.existsSync(path.dirname(targetPath))) {
        console.warn(`[skip-sync] directory not found: ${rel}`);
        continue;
      }
      const existing = fs.existsSync(targetPath) ? normalizeLf(fs.readFileSync(targetPath, 'utf8')) : '';
      if (existing === canonicalNorm) {
        console.log(`[up-to-date] ${rel} (${canonicalHash})`);
        continue;
      }
      fs.writeFileSync(targetPath, canonicalNorm, 'utf8');
      console.log(`[synced] ${rel} <- ${CANONICAL_REL} (${canonicalHash})`);
    }
  }

  const errors = [];
  let checked = 1; // canonical counted

  for (const rel of TARGET_RELS) {
    const targetPath = path.join(WORKSPACE_ROOT, rel);
    if (!fs.existsSync(targetPath)) {
      errors.push(`${rel}: file missing`);
      continue;
    }
    checked += 1;
    const targetNorm = normalizeLf(fs.readFileSync(targetPath, 'utf8'));
    if (targetNorm !== canonicalNorm) {
      errors.push(`${rel}: drifted from ${CANONICAL_REL} (expected ${canonicalHash}, got ${sha256Short(targetNorm)})`);
    }
  }

  if (errors.length > 0) {
    console.error('[sync-studio-types] Drift detected:');
    for (const err of errors) {
      console.error(`  - ${err}`);
    }
    process.exit(1);
  }

  console.log(`[sync-studio-types] OK: ${checked}/7 studio.ts files aligned (sha256=${canonicalHash}).`);
}

main();
