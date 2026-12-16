#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');
const PUBLIC_ART_DIR = path.join(ROOT_DIR, 'public', 'art');
const BACKUP_ART_DIR = path.join(ROOT_DIR, 'art-src');
const MANIFEST_PATH = path.join(ROOT_DIR, 'src', 'data', 'art', 'artManifest.js');

const LEGACY_RENAMES = {
  'hana/file.webp': 'hana/idle.webp',
  'characters/Professor-Mochi-stand.webp': 'characters/mochi-stand.webp',
  'characters/Professor-Mochi-explain.webp': 'characters/mochi-explain.webp',
  'characters/Yuki-the-Archivist-stand.webp': 'characters/yuki-stand.webp',
  'characters/Yuki-the-Archivist-explain.webp': 'characters/yuki-explain.webp',
};

const KB = 1024;

const RASTER_EXT_RE = /\.(webp|png|jpe?g)$/i;

export function normalizeArtFilename(filename) {
  const stem = String(filename || '')
    .replace(RASTER_EXT_RE, '')
    .trim()
    .toLowerCase()
    .replace(/[_\s]+/g, '-')
    .replace(/[^a-z0-9-]/g, '')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
  return stem ? `${stem}.webp` : '';
}

export const ART_BUDGETS = {
  hana: { maxHeight: 800, maxBytes: 150 * KB, thumbHeight: 256, thumbMaxBytes: 30 * KB, hasAlpha: true },
  pip: { maxHeight: 800, maxBytes: 150 * KB, thumbHeight: 256, thumbMaxBytes: 30 * KB, hasAlpha: true },
  characters: { maxHeight: 800, maxBytes: 150 * KB, thumbHeight: 256, thumbMaxBytes: 30 * KB, hasAlpha: true },
  scenes: { width: 1920, height: 1080, maxBytes: 250 * KB, smWidth: 960, smHeight: 540, smMaxBytes: 90 * KB, hasAlpha: false },
  banners: { width: 1600, height: 400, maxBytes: 120 * KB, hasAlpha: false },
  spot: { maxEdge: 512, maxBytes: 60 * KB, hasAlpha: true },
  stickers: { maxEdge: 512, maxBytes: 60 * KB, hasAlpha: true },
  games: { width: 800, height: 450, maxBytes: 120 * KB, smWidth: 400, smHeight: 225, smMaxBytes: 35 * KB, hasAlpha: false },
  rewards: { maxEdge: 512, maxBytes: 60 * KB, thumbHeight: 192, thumbMaxBytes: 25 * KB, hasAlpha: true },
};

const PENDING_CHARACTER_SLOTS = [
  { id: 'codex.kaede.stand', file: 'characters/kaede-stand.webp', label: 'Kaede — Speed Coach (Standing)', placeholder: '#e11d48' },
  { id: 'codex.kaede.explain', file: 'characters/kaede-explain.webp', label: 'Kaede — Speed Coach (Explaining)', placeholder: '#e11d48' },
  { id: 'codex.rin.stand', file: 'characters/rin-stand.webp', label: 'Rin — Rhythm Specialist (Standing)', placeholder: '#0284c7' },
  { id: 'codex.rin.explain', file: 'characters/rin-explain.webp', label: 'Rin — Rhythm Specialist (Explaining)', placeholder: '#0284c7' },
  { id: 'codex.kiri.stand', file: 'characters/kiri-stand.webp', label: 'Kiri — Precision Strategist (Standing)', placeholder: '#0d9488' },
  { id: 'codex.kiri.explain', file: 'characters/kiri-explain.webp', label: 'Kiri — Precision Strategist (Explaining)', placeholder: '#0d9488' },
];

const SCENE_LABELS = {
  'arcade-world': 'Arcade World Parlor',
  'cyber-city': 'Cyber City Alley',
  'dojo-zen': 'Zen Typing Dojo',
  'meadow-hill': 'Spring Meadow Hill',
  'mecha-hangar': 'Mecha Docking Hangar',
  'moonlit-shrine': 'Moonlit Torii Shrine',
  'programmer-room': 'Programmer Training Room',
  'rainy-cafe': 'Rainy Night Café',
  'retro-classroom': 'Retro ’90s Classroom',
  'sakura-day': 'Sakura Academy Courtyard',
  'sakura-night': 'Sakura Blossom Night',
  'space-academy': 'Orbital Space Academy',
  'starlight-bridge': 'Starlight Orbital Bridge',
  'sunset-rooftop': 'Shonen Sunset Rooftop',
  'victory-arena': 'Victory Sky Arena',
};

const BANNER_LABELS = {
  'banner-arcade': 'Arcade Challenge Banner',
  'banner-aurora': 'Aurora Chapter Banner',
  'banner-dawn': 'Dawn Chapter Banner',
  'banner-day': 'Daylight Chapter Banner',
  'banner-night': 'Night Chapter Banner',
  'banner-programmer': 'Programmer Studio Banner',
  'banner-stars': 'Starlight Chapter Banner',
  'banner-sunset': 'Sunset Chapter Banner',
  'banner-victory': 'Victory Celebration Banner',
};

const GAME_LABELS = {
  'space-typing-race': 'Space Typing Race Key Art',
  'falling-word-defense': 'Falling-Word Defense Key Art',
  'typing-boss-battle': 'Typing Boss Battle Key Art',
  'keyboard-dungeon': 'Keyboard Dungeon Key Art',
  'word-survival': 'Word Survival Key Art',
  'digital-treasure-hunt': 'Digital Treasure Hunt Key Art',
};

function ensureDir(dirPath) {
  fs.mkdirSync(dirPath, { recursive: true });
}

function getExactDiskBasename(dirPath, targetName) {
  if (!fs.existsSync(dirPath)) return null;
  const entries = fs.readdirSync(dirPath);
  return entries.find((entry) => entry.toLowerCase() === targetName.toLowerCase()) || null;
}

function normalizeAndBackupOriginals() {
  ensureDir(BACKUP_ART_DIR);

  // 1. Handle legacy renames cleanly inside public/art before backing up originals
  for (const [oldRel, newRel] of Object.entries(LEGACY_RENAMES)) {
    const oldDir = path.join(PUBLIC_ART_DIR, path.dirname(oldRel));
    const oldBase = path.basename(oldRel);
    const actualOldBase = getExactDiskBasename(oldDir, oldBase);
    const newFull = path.join(PUBLIC_ART_DIR, newRel);
    const backupFull = path.join(BACKUP_ART_DIR, newRel);

    if (actualOldBase && actualOldBase !== path.basename(newRel)) {
      const actualOldFull = path.join(oldDir, actualOldBase);
      ensureDir(path.dirname(backupFull));
      if (!fs.existsSync(backupFull)) {
        fs.copyFileSync(actualOldFull, backupFull);
      }
      if (fs.existsSync(newFull)) {
        fs.unlinkSync(actualOldFull);
      } else {
        fs.renameSync(actualOldFull, newFull);
      }
      console.log(`Renamed ${path.dirname(oldRel)}/${actualOldBase} -> ${newRel}`);
    }
  }

  // 2. Back up every master WebP in public/art that is not yet in art-src
  const categories = Object.keys(ART_BUDGETS);
  for (const category of categories) {
    const srcCatDir = path.join(PUBLIC_ART_DIR, category);
    const bakCatDir = path.join(BACKUP_ART_DIR, category);
    if (!fs.existsSync(srcCatDir)) continue;
    ensureDir(bakCatDir);

    const files = fs.readdirSync(srcCatDir).filter(
      (f) => RASTER_EXT_RE.test(f) && !f.endsWith('-thumb.webp') && !f.endsWith('-sm.webp')
    );

    for (const file of files) {
      const normalized = normalizeArtFilename(file);
      const pubFile = path.join(srcCatDir, file);
      const bakFile = path.join(bakCatDir, file);
      const bakNormFile = normalized ? path.join(bakCatDir, normalized) : bakFile;
      if (!fs.existsSync(bakFile) && !fs.existsSync(bakNormFile)) {
        fs.copyFileSync(pubFile, bakFile);
      }
    }
  }
}

async function computePlaceholderHex(inputBufferOrPath) {
  const { data, info } = await sharp(inputBufferOrPath)
    .ensureAlpha()
    .resize(32, 32, { fit: 'inside' })
    .raw()
    .toBuffer({ resolveWithObject: true });

  let rSum = 0;
  let gSum = 0;
  let bSum = 0;
  let count = 0;

  let allR = 0;
  let allG = 0;
  let allB = 0;
  const totalPixels = info.width * info.height;

  for (let i = 0; i < data.length; i += 4) {
    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];
    const a = data[i + 3];
    allR += r;
    allG += g;
    allB += b;
    if (a > 24) {
      rSum += r;
      gSum += g;
      bSum += b;
      count += 1;
    }
  }

  const avgR = count > 0 ? Math.round(rSum / count) : Math.round(allR / Math.max(1, totalPixels));
  const avgG = count > 0 ? Math.round(gSum / count) : Math.round(allG / Math.max(1, totalPixels));
  const avgB = count > 0 ? Math.round(bSum / count) : Math.round(allB / Math.max(1, totalPixels));

  return (
    '#' +
    [avgR, avgG, avgB]
      .map((n) => Math.max(0, Math.min(255, n)).toString(16).padStart(2, '0'))
      .join('')
  );
}

async function encodeWithinBudget({
  sourcePath,
  targetPath,
  resizeSteps,
  qualitySteps,
  maxBytes,
  hasAlpha,
}) {
  let chosen = null;

  for (const resizeOpt of resizeSteps) {
    for (const quality of qualitySteps) {
      const pipeline = sharp(sourcePath).resize(resizeOpt);
      const webpOptions = {
        quality,
        effort: 6,
        ...(hasAlpha ? { alphaQuality: 95 } : {}),
      };
      const { data, info } = await pipeline.webp(webpOptions).toBuffer({ resolveWithObject: true });

      chosen = {
        buffer: data,
        width: info.width,
        height: info.height,
        byteSize: data.length,
        quality,
        downscaled: resizeOpt !== resizeSteps[0],
      };

      if (data.length <= maxBytes) {
        fs.writeFileSync(targetPath, data);
        return chosen;
      }
    }
  }

  // Write best attempt even if over budget so art:check flags it loudly
  fs.writeFileSync(targetPath, chosen.buffer);
  return chosen;
}

export function getLogicalId(category, filename) {
  const stem = filename.replace(/\.webp$/i, '');
  if (category === 'hana') return `hana.${stem}`;
  if (category === 'pip') return `pip.${stem.replace(/^pip-/, '')}`;
  if (category === 'characters') {
    const [charName, pose] = stem.split('-');
    return `codex.${charName}.${pose || 'stand'}`;
  }
  if (category === 'scenes') return `scene.${stem}`;
  if (category === 'banners') return `banner.${stem.replace(/^banner-/, '')}`;
  if (category === 'spot') return `spot.${stem.replace(/^spot-/, '')}`;
  if (category === 'stickers') return `sticker.${stem.replace(/^sticker-/, '')}`;
  if (category === 'games') return `game.${stem}`;
  if (category === 'rewards') return `reward.${stem}`;
  return `${category}.${stem}`;
}

export function getHumanLabel(category, filename) {
  const stem = filename.replace(/\.webp$/i, '');
  if (category === 'scenes' && SCENE_LABELS[stem]) return SCENE_LABELS[stem];
  if (category === 'banners' && BANNER_LABELS[stem]) return BANNER_LABELS[stem];
  if (category === 'games' && GAME_LABELS[stem]) return GAME_LABELS[stem];
  return stem
    .split('-')
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ');
}

async function run() {
  normalizeAndBackupOriginals();

  const entries = {};
  const downscaledNotes = [];
  const budgetWarnings = [];
  let totalSourceBytes = 0;
  let totalOutputBytes = 0;

  for (const [category, cfg] of Object.entries(ART_BUDGETS)) {
    const bakDir = path.join(BACKUP_ART_DIR, category);
    const pubDir = path.join(PUBLIC_ART_DIR, category);
    if (!fs.existsSync(bakDir)) continue;
    ensureDir(pubDir);

    const files = fs
      .readdirSync(bakDir)
      .filter((f) => RASTER_EXT_RE.test(f))
      .sort();

    for (const sourceFile of files) {
      const normalizedFile = normalizeArtFilename(sourceFile);
      if (!normalizedFile) continue;
      const sourcePath = path.join(bakDir, sourceFile);
      const targetPath = path.join(pubDir, normalizedFile);
      const sourceSize = fs.statSync(sourcePath).size;
      totalSourceBytes += sourceSize;

      const meta = await sharp(sourcePath).metadata();
      const placeholder = await computePlaceholderHex(sourcePath);

      let mainResizeSteps;
      let mainQualitySteps;
      if (category === 'scenes') {
        mainResizeSteps = [
          { width: 1920, height: 1080, fit: 'cover', position: 'centre' },
          { width: 1728, height: 972, fit: 'cover', position: 'centre' },
          { width: 1600, height: 900, fit: 'cover', position: 'centre' },
          { width: 1440, height: 810, fit: 'cover', position: 'centre' },
        ];
        mainQualitySteps = [80, 76, 73, 70];
      } else if (category === 'banners') {
        mainResizeSteps = [
          { width: 1600, height: 400, fit: 'cover', position: 'centre' },
          { width: 1440, height: 360, fit: 'cover', position: 'centre' },
          { width: 1280, height: 320, fit: 'cover', position: 'centre' },
          { width: 1120, height: 280, fit: 'cover', position: 'centre' },
        ];
        mainQualitySteps = [80, 76, 73, 70];
      } else if (category === 'games') {
        mainResizeSteps = [
          { width: 800, height: 450, fit: 'cover', position: 'centre' },
          { width: 720, height: 405, fit: 'cover', position: 'centre' },
          { width: 640, height: 360, fit: 'cover', position: 'centre' },
        ];
        mainQualitySteps = [82, 78, 74, 70];
      } else if (category === 'spot' || category === 'stickers' || category === 'rewards') {
        mainResizeSteps = [
          { width: 512, height: 512, fit: 'inside', withoutEnlargement: true },
          { width: 460, height: 460, fit: 'inside', withoutEnlargement: true },
          { width: 416, height: 416, fit: 'inside', withoutEnlargement: true },
          { width: 368, height: 368, fit: 'inside', withoutEnlargement: true },
        ];
        mainQualitySteps = [82, 78, 74, 70];
      } else {
        // hana, pip, characters
        mainResizeSteps = [
          { height: 800, fit: 'inside', withoutEnlargement: true },
          { height: 720, fit: 'inside', withoutEnlargement: true },
          { height: 640, fit: 'inside', withoutEnlargement: true },
          { height: 560, fit: 'inside', withoutEnlargement: true },
        ];
        mainQualitySteps = [82, 78, 74, 70];
      }

      const mainOut = await encodeWithinBudget({
        sourcePath,
        targetPath,
        resizeSteps: mainResizeSteps,
        qualitySteps: mainQualitySteps,
        maxBytes: cfg.maxBytes,
        hasAlpha: cfg.hasAlpha,
      });
      totalOutputBytes += mainOut.byteSize;

      if (mainOut.downscaled) {
        downscaledNotes.push(
          `${category}/${normalizedFile}: ${meta.width}x${meta.height} -> ${mainOut.width}x${mainOut.height} at q=${mainOut.quality} (${(mainOut.byteSize / KB).toFixed(1)} KB)`
        );
      }
      if (mainOut.byteSize > cfg.maxBytes) {
        budgetWarnings.push(`${category}/${normalizedFile}: ${(mainOut.byteSize / KB).toFixed(1)} KB > ${(cfg.maxBytes / KB).toFixed(0)} KB`);
      }

      let thumbSrc = null;
      let thumbWidth = null;
      let thumbHeight = null;
      let thumbByteSize = null;

      if (cfg.thumbHeight) {
        const thumbName = normalizedFile.replace(/\.webp$/, '-thumb.webp');
        const thumbTarget = path.join(pubDir, thumbName);
        const thumbOut = await encodeWithinBudget({
          sourcePath,
          targetPath: thumbTarget,
          resizeSteps: [
            { height: cfg.thumbHeight, fit: 'inside', withoutEnlargement: true },
            { height: 224, fit: 'inside', withoutEnlargement: true },
            { height: 192, fit: 'inside', withoutEnlargement: true },
          ],
          qualitySteps: [80, 75, 70],
          maxBytes: cfg.thumbMaxBytes,
          hasAlpha: cfg.hasAlpha,
        });
        thumbSrc = `/art/${category}/${thumbName}`;
        thumbWidth = thumbOut.width;
        thumbHeight = thumbOut.height;
        thumbByteSize = thumbOut.byteSize;
        if (thumbOut.downscaled) {
          downscaledNotes.push(`${category}/${thumbName}: -> ${thumbOut.width}x${thumbOut.height} at q=${thumbOut.quality}`);
        }
        if (thumbOut.byteSize > cfg.thumbMaxBytes) {
          budgetWarnings.push(`${category}/${thumbName}: ${(thumbOut.byteSize / KB).toFixed(1)} KB > ${(cfg.thumbMaxBytes / KB).toFixed(0)} KB`);
        }
      }

      let smSrc = null;
      let smWidth = null;
      let smHeight = null;
      let smByteSize = null;

      if (cfg.smWidth) {
        const smName = normalizedFile.replace(/\.webp$/, '-sm.webp');
        const smTarget = path.join(pubDir, smName);
        const smOut = await encodeWithinBudget({
          sourcePath,
          targetPath: smTarget,
          resizeSteps: [
            { width: cfg.smWidth, height: cfg.smHeight, fit: 'cover', position: 'centre' },
            { width: Math.round(cfg.smWidth * 0.8), height: Math.round(cfg.smHeight * 0.8), fit: 'cover', position: 'centre' },
          ],
          qualitySteps: [80, 75, 70],
          maxBytes: cfg.smMaxBytes,
          hasAlpha: cfg.hasAlpha,
        });
        smSrc = `/art/${category}/${smName}`;
        smWidth = smOut.width;
        smHeight = smOut.height;
        smByteSize = smOut.byteSize;
        if (smOut.downscaled) {
          downscaledNotes.push(`${category}/${smName}: -> ${smOut.width}x${smOut.height} at q=${smOut.quality}`);
        }
        if (smOut.byteSize > cfg.smMaxBytes) {
          budgetWarnings.push(`${category}/${smName}: ${(smOut.byteSize / KB).toFixed(1)} KB > ${(cfg.smMaxBytes / KB).toFixed(0)} KB`);
        }
      }

      const id = getLogicalId(category, normalizedFile);
      entries[id] = {
        id,
        category,
        src: `/art/${category}/${normalizedFile}`,
        width: mainOut.width,
        height: mainOut.height,
        byteSize: mainOut.byteSize,
        placeholder,
        available: true,
        label: getHumanLabel(category, normalizedFile),
        ...(thumbSrc ? { thumbSrc, thumbWidth, thumbHeight, thumbByteSize } : {}),
        ...(smSrc ? { smSrc, smWidth, smHeight, smByteSize } : {}),
      };
    }
  }

  // Add pending character slots unless already present on disk
  for (const slot of PENDING_CHARACTER_SLOTS) {
    if (!entries[slot.id]) {
      entries[slot.id] = {
        id: slot.id,
        category: 'characters',
        src: `/art/${slot.file}`,
        width: 400,
        height: 800,
        byteSize: 0,
        placeholder: slot.placeholder,
        available: false,
        label: slot.label,
        thumbSrc: null,
      };
    }
  }

  // Write generated manifest
  ensureDir(path.dirname(MANIFEST_PATH));
  const sortedEntries = Object.fromEntries(
    Object.entries(entries).sort(([a], [b]) => a.localeCompare(b))
  );

  const manifestSource = `// Auto-generated by scripts/optimize-art.mjs — edit generator or re-run \`npm run art:optimize\` after adding art.

export const ART_MANIFEST = ${JSON.stringify(sortedEntries, null, 2)};

export const THEME_SCENE_MAP = {
  anime: 'scene.sakura-day',
  light: 'scene.sakura-day',
  dark: 'scene.rainy-cafe',
  sakura: 'scene.sakura-night',
  'midnight-neon': 'scene.cyber-city',
  'cyber-tokyo': 'scene.cyber-city',
  'space-academy': 'scene.space-academy',
  'shonen-sunrise': 'scene.sunset-rooftop',
  'magical-star': 'scene.sakura-night',
  'mecha-neon': 'scene.mecha-hangar',
  'moonlit-shrine': 'scene.moonlit-shrine',
  'meadow-breeze': 'scene.meadow-hill',
  'retro-cel': 'scene.retro-classroom',
};

export const CHAPTER_BANNER_MAP = {
  1: 'banner.dawn',
  2: 'banner.dawn',
  3: 'banner.day',
  4: 'banner.day',
  5: 'banner.sunset',
  6: 'banner.sunset',
  7: 'banner.night',
  8: 'banner.night',
  9: 'banner.stars',
  10: 'banner.stars',
  11: 'banner.aurora',
  12: 'banner.aurora',
};

export function getArtEntry(id) {
  return ART_MANIFEST[id] || null;
}

export function getSceneIdForTheme(theme, resolvedScheme = 'light') {
  if (theme === 'system' || !theme) {
    return resolvedScheme === 'dark' ? 'scene.rainy-cafe' : 'scene.sakura-day';
  }
  return THEME_SCENE_MAP[theme] || 'scene.sakura-day';
}

export function getBannerIdForChapter(chapterNumber) {
  const num = Number(chapterNumber) || 1;
  return CHAPTER_BANNER_MAP[num] || 'banner.dawn';
}
`;

  fs.writeFileSync(MANIFEST_PATH, manifestSource, 'utf8');

  console.log(`\nArt optimization complete: ${Object.keys(sortedEntries).length} manifest entries`);
  console.log(`Master originals (art-src): ${(totalSourceBytes / (1024 * 1024)).toFixed(2)} MB`);
  console.log(`Optimized masters (public/art): ${(totalOutputBytes / (1024 * 1024)).toFixed(2)} MB`);
  if (downscaledNotes.length > 0) {
    console.log('\nDimension downscales applied to meet byte budgets without quality < 70:');
    downscaledNotes.forEach((n) => console.log('  -', n));
  }
  if (budgetWarnings.length > 0) {
    console.warn('\nWarnings (still above budget):');
    budgetWarnings.forEach((w) => console.warn('  !', w));
    process.exitCode = 1;
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === __filename) {
  run().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}
