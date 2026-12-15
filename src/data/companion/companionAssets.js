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
  'yuki-stand': 'codex.yuki.stand',
  'yuki-explain': 'codex.yuki.explain',
  'kaede-stand': 'codex.kaede.stand',
  'kaede-explain': 'codex.kaede.explain',
  'rin-stand': 'codex.rin.stand',
  'rin-explain': 'codex.rin.explain',
  'kiri-stand': 'codex.kiri.stand',
  'kiri-explain': 'codex.kiri.explain',
};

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
    fallbackId = 'codex.mochi.stand';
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

  // Try safe character idle fallback ONLY when caller requested an alternate pose/expression
  // that doesn't exist or is unavailable, and avoid falling back when the exact slot is known pending (available: false).
  if (!artId && candidateEntry === null) {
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
