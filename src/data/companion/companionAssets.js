import { ART_MANIFEST, getArtEntry } from '../art/artManifest.js';

export const HANA_EXPRESSION_TO_ART_ID = {
  idle: 'hana.idle',
  welcome: 'hana.idle',
  cheer: 'hana.cheer',
  happy: 'hana.cheer',
  celebrate: 'hana.celebrate',
  celebrating: 'hana.celebrate',
  focused: 'hana.focused',
  thinking: 'hana.focused',
  explain: 'hana.focused',
  encouraging: 'hana.focused',
  worried: 'hana.worried',
  retry: 'hana.worried',
  sleepy: 'hana.sleepy',
  surprised: 'hana.surprised',
};

export const PIP_EXPRESSION_TO_ART_ID = {
  idle: 'pip.idle',
  happy: 'pip.happy',
  cheer: 'pip.happy',
  celebrate: 'pip.happy',
  alert: 'pip.alert',
  explain: 'pip.alert',
  tip: 'pip.alert',
  encouraging: 'pip.alert',
  thinking: 'pip.thinking',
  'weak-keys': 'pip.thinking',
  sleepy: 'pip.sleepy',
  wave: 'pip.wave',
  welcome: 'pip.wave',
};

export const SPOT_EXPRESSION_TO_ART_ID = {
  '404': 'spot.404',
  notFound: 'spot.404',
  'empty-passages': 'spot.empty-passages',
  emptyPassages: 'spot.empty-passages',
  'empty-sessions': 'spot.empty-sessions',
  emptySessions: 'spot.empty-sessions',
  loading: 'spot.loading',
  offline: 'spot.offline',
};

export const CODEX_EXPRESSION_TO_ART_ID = {
  'mochi-stand': 'codex.mochi.stand',
  'mochi-explain': 'codex.mochi.explain',
  'mochi-celebrate': 'codex.mochi.celebrate',
  'mochi-happy': 'codex.mochi.happy',
  'mochi-thinking': 'codex.mochi.thinking',
  'yuki-stand': 'codex.yuki.stand',
  'yuki-explain': 'codex.yuki.explain',
  'yuki-happy': 'codex.yuki.happy',
  'yuki-thinking': 'codex.yuki.thinking',
  'yuki-reading': 'codex.yuki.reading',
  'kaede-stand': 'codex.kaede.stand',
  'kaede-explain': 'codex.kaede.explain',
  'kaede-cheer': 'codex.kaede.cheer',
  'kaede-focused': 'codex.kaede.focused',
  'rin-stand': 'codex.rin.stand',
  'rin-explain': 'codex.rin.explain',
  'rin-challenge': 'codex.rin.challenge',
  'rin-victory': 'codex.rin.victory',
  'kiri-stand': 'codex.kiri.stand',
  'kiri-explain': 'codex.kiri.explain',
  'kiri-mysterious': 'codex.kiri.mysterious',
  'kiri-friendly': 'codex.kiri.friendly',
};

function resolveCodexFamilyFallbackId(expression, artId) {
  const token = String(artId || expression || '').toLowerCase();
  if (token.includes('yuki')) return 'codex.yuki.stand';
  if (token.includes('kaede')) return 'codex.kaede.stand';
  if (token.includes('rin')) return 'codex.rin.stand';
  if (token.includes('kiri')) return 'codex.kiri.stand';
  return 'codex.mochi.stand';
}

/**
 * Resolves a character + expression (or explicit manifest id) into a safe
 * manifest entry and fallback expression without inventing unverified paths.
 */
export function resolveCharacterArt({
  character = 'hana',
  expression = 'idle',
  artId = null,
  manifest = ART_MANIFEST,
} = {}) {
  const lookupEntry = (id) => (manifest && id ? manifest[id] || null : getArtEntry(id));

  let map;
  let fallbackId;
  if (character === 'pip') {
    map = PIP_EXPRESSION_TO_ART_ID;
    fallbackId = 'pip.idle';
  } else if (character === 'spot') {
    map = SPOT_EXPRESSION_TO_ART_ID;
    fallbackId = 'spot.loading';
  } else if (character === 'codex') {
    map = CODEX_EXPRESSION_TO_ART_ID;
    fallbackId = resolveCodexFamilyFallbackId(expression, artId);
  } else {
    map = HANA_EXPRESSION_TO_ART_ID;
    fallbackId = 'hana.idle';
  }

  const candidateId = artId || map[expression] || null;
  const candidateEntry = candidateId ? lookupEntry(candidateId) : null;

  if (candidateEntry && candidateEntry.available) {
    return {
      id: candidateEntry.id,
      entry: candidateEntry,
      available: true,
      usedFallback: false,
      fallbackSvgExpression: expression || 'idle',
    };
  }

  // Try safe character-family stand/idle fallback when an expanded expression (e.g., mochi-happy)
  // is not yet in the manifest, while keeping separate characters (kaede/rin/kiri) unavailable
  // until their own stand asset exists (`fallbackId` resolves to their own family, not cross-cast).
  if (!artId && (candidateEntry === null || !candidateEntry.available)) {
    const fbEntry = lookupEntry(fallbackId);
    if (fbEntry && fbEntry.available) {
      return {
        id: fbEntry.id,
        entry: fbEntry,
        available: true,
        usedFallback: true,
        fallbackSvgExpression: expression || 'idle',
      };
    }
  }

  return {
    id: candidateId || fallbackId,
    entry: candidateEntry || null,
    available: false,
    usedFallback: true,
    fallbackSvgExpression: character === 'hana' ? (expression || 'idle') : 'idle',
  };
}

export function buildCharacterAltText({ character = 'hana', expression = 'idle', entry = null }) {
  const cleanExpr = String(expression || 'idle').replace(/[-_]/g, ' ');
  if (character === 'pip') {
    return `Pip companion mascot (${cleanExpr})`;
  }
  if (character === 'spot') {
    const cleanLabel = entry?.label ? entry.label.replace(/^Spot\s+/i, '') : cleanExpr;
    return `Pip illustration: ${cleanLabel}`;
  }
  if (entry?.label && character !== 'hana') {
    return entry.label;
  }
  return `Hana companion (${cleanExpr})`;
}
