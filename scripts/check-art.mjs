#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import sharp from 'sharp';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');
const PUBLIC_DIR = path.join(ROOT_DIR, 'public');
const PUBLIC_ART_DIR = path.join(PUBLIC_DIR, 'art');

const KB = 1024;
export const CATEGORY_BUDGETS = {
  hana: { main: 150 * KB, thumb: 30 * KB, requireAlpha: true },
  pip: { main: 150 * KB, thumb: 30 * KB, requireAlpha: true },
  characters: { main: 150 * KB, thumb: 30 * KB, requireAlpha: true },
  scenes: { main: 250 * KB, sm: 90 * KB, requireAlpha: false },
  banners: { main: 120 * KB, requireAlpha: false },
  spot: { main: 60 * KB, requireAlpha: true },
  stickers: { main: 60 * KB, requireAlpha: true },
  games: { main: 120 * KB, sm: 35 * KB, requireAlpha: false },
  rewards: { main: 60 * KB, thumb: 25 * KB, requireAlpha: true },
};

const FORBIDDEN_FILENAMES = new Set([
  'file.webp',
  'Professor-Mochi-stand.webp',
  'Professor-Mochi-explain.webp',
  'Yuki-the-Archivist-stand.webp',
  'Yuki-the-Archivist-explain.webp',
]);

function checkExactCaseFileExists(publicRelUrl) {
  const rel = publicRelUrl.replace(/^\//, '');
  const fullPath = path.join(PUBLIC_DIR, rel);
  if (!fs.existsSync(fullPath)) {
    return { ok: false, reason: `missing file on disk: ${publicRelUrl}` };
  }
  const parts = rel.split('/');
  let cur = PUBLIC_DIR;
  for (const seg of parts) {
    const entries = fs.readdirSync(cur);
    if (!entries.includes(seg)) {
      return {
        ok: false,
        reason: `case mismatch on disk for "${publicRelUrl}" (segment "${seg}" not matched cleanly)`,
      };
    }
    cur = path.join(cur, seg);
  }
  return { ok: true, fullPath, size: fs.statSync(fullPath).size };
}

function getThemeOptionIdsFromSource() {
  const themeCtxPath = path.join(ROOT_DIR, 'src', 'context', 'ThemeContext.jsx');
  const src = fs.readFileSync(themeCtxPath, 'utf8');
  const blockMatch = src.match(/export const THEME_OPTIONS = \[([\s\S]*?)\];/);
  if (!blockMatch) return [];
  const ids = [];
  for (const m of blockMatch[1].matchAll(/id:\s*['"]([a-z0-9-]+)['"]/g)) {
    ids.push(m[1]);
  }
  return ids;
}

async function validateRasterMetadata(fullPath, { id, label, expectedWidth, expectedHeight, requireAlpha }) {
  try {
    const meta = await sharp(fullPath).metadata();
    if (meta.format !== 'webp') {
      return `Manifest entry "${id}" (${label}) must be webp, got "${meta.format || 'unknown'}"`;
    }
    if (!meta.width || !meta.height) {
      return `Manifest entry "${id}" (${label}) has invalid dimensions (${meta.width}x${meta.height})`;
    }
    if (expectedWidth && meta.width !== expectedWidth) {
      return `Manifest entry "${id}" (${label}) width ${meta.width} != manifest width ${expectedWidth}`;
    }
    if (expectedHeight && meta.height !== expectedHeight) {
      return `Manifest entry "${id}" (${label}) height ${meta.height} != manifest height ${expectedHeight}`;
    }
    if (requireAlpha && !meta.hasAlpha) {
      return `Manifest entry "${id}" (${label}) requires transparency (alpha channel missing)`;
    }
    return null;
  } catch (err) {
    return `Manifest entry "${id}" (${label}) unreadable by sharp: ${err.message}`;
  }
}

export async function verifyArtPipeline() {
  const manifestUrl = pathToFileURL(path.join(ROOT_DIR, 'src', 'data', 'art', 'artManifest.js')).href;
  const manifestMod = await import(manifestUrl);
  const { ART_MANIFEST, getSceneIdForTheme, getBannerIdForChapter } = manifestMod;

  const errors = [];
  let checkedManifestCount = 0;
  let checkedFilesCount = 0;
  let alphaVerifiedCount = 0;
  let totalAssetBytes = 0;

  // 1. Validate every manifest entry
  for (const [id, entry] of Object.entries(ART_MANIFEST)) {
    checkedManifestCount += 1;
    if (!/^#[0-9a-f]{6}$/i.test(entry.placeholder || '')) {
      errors.push(`Manifest entry "${id}" has invalid placeholder "${entry.placeholder}"`);
    }

    if (!entry.available) continue;

    const budget = CATEGORY_BUDGETS[entry.category];
    if (!budget) {
      errors.push(`Manifest entry "${id}" has unknown category "${entry.category}"`);
      continue;
    }

    const mainCheck = checkExactCaseFileExists(entry.src);
    if (!mainCheck.ok) {
      errors.push(`Manifest entry "${id}": ${mainCheck.reason}`);
    } else {
      if (mainCheck.size > budget.main) {
        errors.push(
          `Manifest entry "${id}" (${entry.src}) is ${(mainCheck.size / KB).toFixed(1)} KB > ${(budget.main / KB).toFixed(0)} KB budget`
        );
      }
      const metaErr = await validateRasterMetadata(mainCheck.fullPath, {
        id,
        label: 'main',
        expectedWidth: entry.width,
        expectedHeight: entry.height,
        requireAlpha: budget.requireAlpha,
      });
      if (metaErr) errors.push(metaErr);
      else if (budget.requireAlpha) alphaVerifiedCount += 1;
    }

    if (entry.thumbSrc) {
      const thumbCheck = checkExactCaseFileExists(entry.thumbSrc);
      if (!thumbCheck.ok) {
        errors.push(`Manifest entry "${id}" thumb: ${thumbCheck.reason}`);
      } else {
        if (budget.thumb && thumbCheck.size > budget.thumb) {
          errors.push(
            `Manifest entry "${id}" thumb (${entry.thumbSrc}) is ${(thumbCheck.size / KB).toFixed(1)} KB > ${(budget.thumb / KB).toFixed(0)} KB budget`
          );
        }
        const metaErr = await validateRasterMetadata(thumbCheck.fullPath, {
          id,
          label: 'thumb',
          expectedWidth: entry.thumbWidth,
          expectedHeight: entry.thumbHeight,
          requireAlpha: budget.requireAlpha,
        });
        if (metaErr) errors.push(metaErr);
      }
    }

    if (entry.smSrc) {
      const smCheck = checkExactCaseFileExists(entry.smSrc);
      if (!smCheck.ok) {
        errors.push(`Manifest entry "${id}" -sm: ${smCheck.reason}`);
      } else {
        if (budget.sm && smCheck.size > budget.sm) {
          errors.push(
            `Manifest entry "${id}" -sm (${entry.smSrc}) is ${(smCheck.size / KB).toFixed(1)} KB > ${(budget.sm / KB).toFixed(0)} KB budget`
          );
        }
        const metaErr = await validateRasterMetadata(smCheck.fullPath, {
          id,
          label: 'sm',
          expectedWidth: entry.smWidth,
          expectedHeight: entry.smHeight,
          requireAlpha: false,
        });
        if (metaErr) errors.push(metaErr);
      }
    }
  }

  // 2. Scan every file under public/art/ for budget & naming compliance
  if (!fs.existsSync(PUBLIC_ART_DIR)) {
    errors.push('public/art directory is missing');
  } else {
    const categories = fs.readdirSync(PUBLIC_ART_DIR);
    for (const category of categories) {
      const catDir = path.join(PUBLIC_ART_DIR, category);
      if (!fs.statSync(catDir).isDirectory()) continue;
      const budget = CATEGORY_BUDGETS[category];
      if (!budget) {
        errors.push(`Unexpected category folder in public/art: "${category}"`);
        continue;
      }

      const files = fs.readdirSync(catDir);
      for (const file of files) {
        checkedFilesCount += 1;
        if (FORBIDDEN_FILENAMES.has(file)) {
          errors.push(`Forbidden legacy filename still present: ${category}/${file}`);
        }
        if (!/^[a-z0-9-]+\.webp$/.test(file)) {
          errors.push(`Filename must be lowercase alphanumeric/hyphen .webp: ${category}/${file}`);
        }
        const size = fs.statSync(path.join(catDir, file)).size;
        totalAssetBytes += size;
        let maxAllowed = budget.main;
        if (file.endsWith('-thumb.webp') && budget.thumb) maxAllowed = budget.thumb;
        if (file.endsWith('-sm.webp') && budget.sm) maxAllowed = budget.sm;

        if (size > maxAllowed) {
          errors.push(
            `Disk file ${category}/${file} exceeds budget: ${(size / KB).toFixed(1)} KB > ${(maxAllowed / KB).toFixed(0)} KB`
          );
        }
      }
    }
  }

  // 3. Validate all theme IDs resolve to an available scene
  const themeIds = getThemeOptionIdsFromSource();
  for (const themeId of themeIds) {
    const schemes = themeId === 'system' ? ['light', 'dark'] : ['light'];
    for (const scheme of schemes) {
      const sceneId = getSceneIdForTheme(themeId, scheme);
      const entry = ART_MANIFEST[sceneId];
      if (!entry || !entry.available || entry.category !== 'scenes') {
        errors.push(`Theme "${themeId}" (${scheme}) resolves to invalid/unavailable scene "${sceneId}"`);
      }
    }
  }

  // 4. Validate chapters 1..12 resolve to an available banner
  for (let ch = 1; ch <= 12; ch += 1) {
    const bannerId = getBannerIdForChapter(ch);
    const entry = ART_MANIFEST[bannerId];
    if (!entry || !entry.available || entry.category !== 'banners') {
      errors.push(`Chapter ${ch} resolves to invalid/unavailable banner "${bannerId}"`);
    }
  }

  return {
    ok: errors.length === 0,
    errors,
    checkedManifestCount,
    checkedFilesCount,
    alphaVerifiedCount,
    totalAssetBytes,
    themeCount: themeIds.length,
  };
}

if (process.argv[1] && path.resolve(process.argv[1]) === __filename) {
  verifyArtPipeline()
    .then((result) => {
      if (!result.ok) {
        console.error('Art check FAILED:');
        for (const err of result.errors) {
          console.error('  -', err);
        }
        process.exit(1);
      }
      console.log(
        `Art check PASSED: ${result.checkedFilesCount} disk files, ${result.checkedManifestCount} manifest entries, ${result.alphaVerifiedCount} transparent masters verified, ${result.themeCount} themes verified, total ${(result.totalAssetBytes / (1024 * 1024)).toFixed(2)} MB across public/art.`
      );
    })
    .catch((err) => {
      console.error('Art check crashed:', err);
      process.exit(1);
    });
}
