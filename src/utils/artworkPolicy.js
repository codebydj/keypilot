import { ART_MANIFEST } from '../data/art/artManifest.js';

export const ARTWORK_LEVELS = [
  { id: 'full', label: 'Full', description: 'Scenes, chapter banners, stickers, and characters' },
  { id: 'minimal', label: 'Minimal', description: 'Hero portrait, companions, and spot illustrations only' },
  { id: 'off', label: 'Off', description: 'Hides scenes and banners; keeps small character hints' },
];

export const STICKER_BY_TOAST_TYPE = {
  achievement: 'sticker.trophy',
  badge: 'sticker.trophy',
  'monthly-badge': 'sticker.trophy',
  level: 'sticker.sparkle',
  'level-up': 'sticker.sparkle',
  streak: 'sticker.flame',
  mission: 'sticker.thumbsup',
  animal: 'sticker.stars',
  'animal-rank': 'sticker.stars',
  backup: 'sticker.heart',
  heart: 'sticker.heart',
  inactivity: 'sticker.sleepy',
  sleepy: 'sticker.sleepy',
  'error-streak': 'sticker.sweat',
  coaching: 'sticker.sweat',
  sweat: 'sticker.sweat',
};

export const GAME_STICKER_IDS = {
  'space-typing-race': 'sticker.flame',
  'falling-word-defense': 'sticker.sparkle',
  'typing-boss-battle': 'sticker.trophy',
  'keyboard-dungeon': 'sticker.thumbsup',
  'speed-burst': 'sticker.flame',
  'combo-mode': 'sticker.stars',
  'daily-challenge': 'sticker.sparkle',
  'survival-mode': 'sticker.trophy',
};

export const COMPANION_ITEM_STICKER_IDS = {
  'item-wing-badge': 'sticker.heart',
  'item-nebula-visor': 'sticker.sparkle',
  'item-starlight-halo': 'sticker.stars',
};

export function resolveAvailableArt(preferredId, fallbackId = null, manifest = ART_MANIFEST) {
  if (preferredId && manifest[preferredId]?.available) {
    return preferredId;
  }
  if (fallbackId && manifest[fallbackId]?.available) {
    return fallbackId;
  }
  return null;
}

export function resolveAvailableBanner(preferredBannerId, fallbackBannerId = 'banner.dawn', manifest = ART_MANIFEST) {
  return resolveAvailableArt(preferredBannerId, fallbackBannerId, manifest);
}

export function resolveAvailableScene(preferredSceneId, fallbackSceneId = 'scene.sakura-day', manifest = ART_MANIFEST) {
  return resolveAvailableArt(preferredSceneId, fallbackSceneId, manifest);
}

export function isReducedDataPreferred() {
  if (typeof navigator !== 'undefined' && navigator.connection?.saveData === true) {
    return true;
  }
  if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
    try {
      return window.matchMedia('(prefers-reduced-data: reduce)').matches;
    } catch {
      return false;
    }
  }
  return false;
}

export function resolveArtworkLevel(settingValue, reducedData = isReducedDataPreferred()) {
  if (settingValue === 'full' || settingValue === 'minimal' || settingValue === 'off') {
    return settingValue;
  }
  return reducedData ? 'minimal' : 'full';
}

export function canShowScene(artworkLevel = 'full') {
  return artworkLevel === 'full';
}

export function canShowBanner(artworkLevel = 'full') {
  return artworkLevel === 'full';
}

export function canShowSticker(artworkLevel = 'full') {
  return artworkLevel === 'full';
}

export function canShowCharacter() {
  return true;
}

export function resolveCharacterMaxSize(requestedSize, artworkLevel = 'full') {
  if (artworkLevel === 'off' && typeof requestedSize === 'number') {
    return Math.min(requestedSize, 56);
  }
  return requestedSize;
}

export function getStickerIdForToast(toastType) {
  return STICKER_BY_TOAST_TYPE[toastType] || 'sticker.sparkle';
}
