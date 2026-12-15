export const TITLES = [
  {
    id: 'title-cadet',
    name: 'Academy Cadet',
    description: 'Default title for all KeyPilot flyers.',
    unlockCondition: 'Available from start',
    isUnlocked: () => true,
  },
  {
    id: 'title-sprinter',
    name: 'Supersonic Flyer',
    description: 'Unlocked by reaching 60+ WPM.',
    unlockCondition: 'Reach 60 WPM',
    isUnlocked: (ctx) => ctx.bestWpm >= 60,
  },
  {
    id: 'title-precision',
    name: 'Laser Precision',
    description: 'Unlocked by achieving 98%+ accuracy.',
    unlockCondition: 'Reach 98% accuracy',
    isUnlocked: (ctx) => ctx.bestAccuracy >= 98,
  },
  {
    id: 'title-streak',
    name: 'Constellation Keeper',
    description: 'Unlocked by maintaining a 7-day streak.',
    unlockCondition: '7-day streak',
    isUnlocked: (ctx) => ctx.longestStreak >= 7,
  },
  {
    id: 'title-scholar',
    name: 'Starlight Scholar',
    description: 'Unlocked by completing 50 Academy stages.',
    unlockCondition: 'Complete 50 stages',
    isUnlocked: (ctx) => ctx.completedStages >= 50,
  },
  {
    id: 'title-legend',
    name: 'Cosmic Legend',
    description: 'Unlocked by reaching Level 20.',
    unlockCondition: 'Reach Level 20',
    isUnlocked: (ctx) => ctx.level >= 20,
  },
];

export const COMPANION_ITEMS = [
  {
    id: 'item-wing-badge',
    name: 'Sakura Wing Emblem',
    type: 'Companion Crest',
    description: 'Standard-issue KeyPilot Space Academy emblem.',
    unlockCondition: 'Available from start',
    isUnlocked: () => true,
  },
  {
    id: 'item-nebula-visor',
    name: 'Nebula Visor',
    type: 'Accessory',
    description: 'Holographic visor unlocked after 10 typing sessions.',
    unlockCondition: 'Complete 10 sessions',
    isUnlocked: (ctx) => ctx.totalSessions >= 10,
  },
  {
    id: 'item-starlight-halo',
    name: 'Starlight Halo',
    type: 'Aura',
    description: 'Radiant lavender aura for mastering 10+ keyboard keys.',
    unlockCondition: 'Master 10 keys',
    isUnlocked: (ctx) => ctx.masteredKeysCount >= 10,
  },
];
