export const PASSAGES = [
  {
    id: 'focus-flow',
    title: 'Focused Flow',
    category: 'General',
    text: 'Consistent daily practice builds effortless muscle memory. Keep your wrists relaxed, look ahead at the next word, and let accuracy guide your speed naturally.',
  },
  {
    id: 'tokyo-rain',
    title: 'Evening Train in Shibuya',
    category: 'Story',
    text: 'Neon reflections shimmered across the wet pavement outside the station. She adjusted her headphones, opened her notebook, and typed out the final lines before the express train arrived.',
  },
  {
    id: 'code-craft',
    title: 'Clean Code Craft',
    category: 'Technical',
    text: 'Small, single-purpose functions make software easier to test and maintain. Clear names, predictable state, and thoughtful error handling turn fragile scripts into reliable systems.',
  },
  {
    id: 'sakura-breeze',
    title: 'Spring Courtyard',
    category: 'Story',
    text: 'Warm afternoon light filtered through pale pink blossoms along the quiet path. Every gentle gust carried petals across the wooden bench where students reviewed their notes.',
  },
  {
    id: 'precision-rhythm',
    title: 'Rhythm Over Rush',
    category: 'Practice',
    text: 'Speed is a natural byproduct of steady rhythm and clean finger placement. When you hesitate less on uncommon letters and punctuation, your words per minute climb smoothly.',
  },
  {
    id: 'punctuation-mix',
    title: 'Mixed Symbols & Capitals',
    category: 'Challenge',
    text: 'Ready? Check the checklist: 1) Relax shoulders; 2) Keep eyes on screen; 3) Aim for 98% accuracy! Even 15 focused minutes a day creates noticeable progress.',
  },
];

export function getRandomPassage(excludeId) {
  const pool = excludeId ? PASSAGES.filter((p) => p.id !== excludeId) : PASSAGES;
  return pool[Math.floor(Math.random() * pool.length)] || PASSAGES[0];
}
