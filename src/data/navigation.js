export const PRIMARY_NAV_ITEMS = [
  { id: 'dashboard', label: 'Dashboard', path: '/' },
  { id: 'lessons', label: 'Lessons', path: '/lessons' },
  { id: 'games', label: 'Games', path: '/games' },
];

export const SIDEBAR_SECONDARY_ITEMS = [
  { id: 'analytics', label: 'Analytics', path: '/analytics' },
  { id: 'achievements', label: 'Achievements', path: '/achievements' },
  { id: 'settings', label: 'Settings', path: '/settings' },
];

export const SECONDARY_NAV_GROUPS = [
  {
    id: 'progress',
    label: 'Rewards & Practice',
    items: [
      { id: 'inventory', label: 'Rewards', path: '/inventory' },
      { id: 'quick-test', label: 'Quick Test', path: '/quick-test' },
      { id: 'weak-keys', label: 'Weak Keys', path: '/weak-keys' },
      { id: 'passages', label: 'Custom Passages', path: '/passages' },
    ],
  },
];

export const TOP_NAV_ITEMS = [
  { id: 'daily-missions', label: 'Missions', path: '/daily-missions' },
];

export const ALL_ROUTE_META = [
  ...PRIMARY_NAV_ITEMS,
  ...SIDEBAR_SECONDARY_ITEMS,
  ...SECONDARY_NAV_GROUPS.flatMap((g) => g.items),
  ...TOP_NAV_ITEMS,
  { id: 'programmer', label: 'Programmer Mode', path: '/programmer' },
  { id: 'keyboard', label: 'Keyboard Studio', path: '/keyboard' },
];
