#!/usr/bin/env node
/**
 * RONA SDK Type Synchronization & Drift Verification Script
 *
 * Keeps `RONA-SDK/rona-sdk.d.ts` aligned with:
 *   - `RONA-AI/src/sdk/ronaSdkTypes.ts` (host bridge types)
 *   - `rona-mod-{lana,media,encoding,game}/src/rona-sdk.d.ts` (mini-app SDK declarations)
 *
 * Explicitly excludes `RonaVideo*` declarations and `videos?: { ... }` blocks
 * while video mode remains paused.
 *
 * Usage:
 *   node scripts/sync-sdk-types.mjs --check   # Verify zero drift (exit 1 on mismatch)
 *   node scripts/sync-sdk-types.mjs --sync    # Sync non-video SDK declarations to mini-app repos
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SDK_ROOT = path.resolve(__dirname, '..');
const WORKSPACE_ROOT = path.resolve(SDK_ROOT, '..');
const SOURCE_DTS = path.join(SDK_ROOT, 'rona-sdk.d.ts');

const MOD_TARGETS = [
  'rona-mod-lana/src/rona-sdk.d.ts',
  'rona-mod-voice-studio/src/rona-sdk.d.ts',
  'rona-mod-model-hub/src/rona-sdk.d.ts',
  'RONA-SDK/template/src/rona-sdk.d.ts',
];

const HOST_TYPES_PATH = path.join(WORKSPACE_ROOT, 'RONA-AI/src/sdk/ronaSdkTypes.ts');

const REQUIRED_NON_VIDEO_CONTRACTS = [
  { name: 'RONA SDK v1.5.1 marker', pattern: /1\.5\.1/ },
  { name: 'RonaImageGenerateRequest.flowShift', pattern: /\bflowShift\?:\s*number;/ },
  { name: 'RonaImageGenerateRequest.distilledGuidance', pattern: /\bdistilledGuidance\?:\s*number;/ },
  { name: 'RonaOntologyRecommendedPreset', pattern: /\binterface RonaOntologyRecommendedPreset\b/ },
  { name: 'RonaModelOntologyMatch', pattern: /\binterface RonaModelOntologyMatch\b/ },
  { name: 'RonaServerModelItem.ontology', pattern: /\bontology\?:\s*RonaModelOntologyMatch;/ },
  { name: 'RonaLoraMetadataEntry.updatedAt: string', pattern: /\bupdatedAt\?:\s*string;/ },
  { name: 'RonaBridgeImageGenerationSnapshot', pattern: /\binterface RonaBridgeImageGenerationSnapshot\b/ },
  { name: 'images.getGenerationState', pattern: /\bgetGenerationState\??:\s*\(\)\s*=>\s*Promise<RonaBridgeImageGenerationSnapshot\s*\|\s*null>;/ },
  { name: 'RonaNavigationTarget media literal', pattern: /\|\s*'media'/ },
  { name: 'RonaMediaStandaloneSubtitleEntry', pattern: /\binterface RonaMediaStandaloneSubtitleEntry\b/ },
  { name: 'gallery.search', pattern: /\bsearch\?:\s*\(opts:\s*\{\s*query:\s*string;\s*limit\?:\s*number\s*\}\)/ },
  { name: 'gallery.getEmbeddingStatus', pattern: /\bgetEmbeddingStatus\?:\s*\(\)\s*=>\s*Promise<RonaEmbeddingStatus>;/ },
  { name: 'media.searchScenes', pattern: /\bsearchScenes\?:\s*\(opts:\s*\{/ },
  { name: 'models.listServerModels', pattern: /\blistServerModels\?:\s*\(opts\?:\s*\{\s*rescan\?:\s*boolean\s*\}\)/ },
  { name: 'models.getServerStatus', pattern: /\bgetServerStatus\?:\s*\(\)\s*=>\s*Promise<RonaServerStatusSnapshot>;/ },
  { name: 'models.unloadServerEngine', pattern: /\bunloadServerEngine\?:\s*\(\)\s*=>\s*Promise<\{\s*ok:\s*boolean\s*\}>;/ },
  { name: 'navigation.registerBackHandler', pattern: /\bregisterBackHandler:\s*\(/ },
];

/**
 * Strips `RonaVideo*` type/interface declarations and `videos?: { ... }` member blocks
 * so video-mode draft types are excluded from sync and drift comparison.
 */
function stripVideoBlocks(content) {
  const lines = content.split(/\r?\n/);
  const out = [];
  let skipDepth = 0;
  let skippingBlock = false;
  let skippingSingleType = false;

  for (const line of lines) {
    if (skippingSingleType) {
      if (line.includes(';')) skippingSingleType = false;
      continue;
    }
    if (skippingBlock) {
      for (const ch of line) {
        if (ch === '{') skipDepth += 1;
        else if (ch === '}') skipDepth -= 1;
      }
      if (skipDepth <= 0) {
        skippingBlock = false;
        skipDepth = 0;
      }
      continue;
    }

    if (/^\s*(?:export\s+)?type\s+RonaVideo\w+\b/.test(line)) {
      if (!line.includes(';')) skippingSingleType = true;
      continue;
    }
    if (/^\s*(?:export\s+)?interface\s+RonaVideo\w+\b/.test(line) || /^\s*videos\?:\s*\{/.test(line)) {
      skippingBlock = true;
      skipDepth = 0;
      for (const ch of line) {
        if (ch === '{') skipDepth += 1;
        else if (ch === '}') skipDepth -= 1;
      }
      if (skipDepth <= 0) skippingBlock = false;
      continue;
    }
    out.push(line);
  }
  return out.join('\n').replace(/\n{3,}/g, '\n\n').trim() + '\n';
}

function checkFileContracts(label, content) {
  const stripped = stripVideoBlocks(content);
  const failures = [];
  for (const rule of REQUIRED_NON_VIDEO_CONTRACTS) {
    if (!rule.pattern.test(stripped)) {
      failures.push(`${label}: missing ${rule.name}`);
    }
  }
  return failures;
}

function main() {
  const args = new Set(process.argv.slice(2));
  const doSync = args.has('--sync');

  const sourceText = fs.readFileSync(SOURCE_DTS, 'utf8');
  const sourceNonVideo = stripVideoBlocks(sourceText);

  if (doSync) {
    for (const rel of MOD_TARGETS) {
      const targetPath = path.join(WORKSPACE_ROOT, rel);
      if (!fs.existsSync(targetPath)) continue;
      if (rel.startsWith('rona-mod-lana/')) {
        // Keep rona-mod-lana's video type block intact while syncing non-video SDK types cleanly.
        const curText = fs.readFileSync(targetPath, 'utf8');
        const videoExtraMatch = curText.match(/export interface RonaVideoModelInstallState[\s\S]*?export interface RonaVideoInstallBundleResult[\s\S]*?\n\}/);
        const videoApiMatch = curText.match(/installModelBundle\?:[\s\S]*?;/);
        let merged = sourceText;
        if (videoExtraMatch && !merged.includes('interface RonaVideoModelInstallState')) {
          merged = merged.replace(
            'export interface RonaVideoCapabilitiesSnapshot {',
            `${videoExtraMatch[0]}\n\nexport interface RonaVideoCapabilitiesSnapshot {`
          );
        }
        if (videoApiMatch && !merged.includes('installModelBundle?:')) {
          merged = merged.replace(
            '    cancel: () => Promise<void>;\n  };',
            `    cancel: () => Promise<void>;\n    ${videoApiMatch[0]}\n  };`
          );
        }
        fs.writeFileSync(targetPath, merged, 'utf8');
        console.log(`[synced] ${rel} (SDK v1.5.1 declarations synced with video extensions preserved)`);
        continue;
      }
      fs.writeFileSync(targetPath, sourceNonVideo, 'utf8');
      console.log(`[synced] ${rel} (non-video SDK declarations from RONA-SDK/rona-sdk.d.ts)`);
    }
  }

  const errors = [];
  errors.push(...checkFileContracts('RONA-SDK/rona-sdk.d.ts', sourceText));

  if (fs.existsSync(HOST_TYPES_PATH)) {
    const hostText = fs.readFileSync(HOST_TYPES_PATH, 'utf8');
    errors.push(...checkFileContracts('RONA-AI/src/sdk/ronaSdkTypes.ts', hostText));
    if (!/\bbuffer\?:\s*ArrayBuffer;/.test(hostText)) {
      errors.push('RONA-AI/src/sdk/ronaSdkTypes.ts: missing RonaWireAssetRes.buffer?: ArrayBuffer');
    }
  }

  for (const rel of MOD_TARGETS) {
    const targetPath = path.join(WORKSPACE_ROOT, rel);
    if (!fs.existsSync(targetPath)) {
      console.warn(`[warn] target not found: ${rel}`);
      continue;
    }
    const targetText = fs.readFileSync(targetPath, 'utf8');
    errors.push(...checkFileContracts(rel, targetText));

    const targetNonVideo = stripVideoBlocks(targetText);
    if (targetNonVideo !== sourceNonVideo) {
      errors.push(`${rel}: non-video declarations drifted from RONA-SDK/rona-sdk.d.ts`);
    }
  }

  if (errors.length > 0) {
    console.error('[sync-sdk-types] Drift detected:');
    for (const err of errors) {
      console.error(`  - ${err}`);
    }
    process.exit(1);
  }
  console.log('[sync-sdk-types] OK: All SDK declarations aligned (video types excluded).');
}

main();
