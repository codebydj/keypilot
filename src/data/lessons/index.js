import { HOME_ROW_LESSONS } from './homeRow.js';
import { TOP_ROW_LESSONS } from './topRow.js';
import { BOTTOM_ROW_LESSONS } from './bottomRow.js';
import { NUMBER_ROW_LESSONS } from './numberRow.js';
import { SYMBOLS_LESSONS } from './symbols.js';
import { MIXED_PRACTICE_LESSONS } from './mixedPractice.js';

export const DIFFICULTY_LEVELS = ['ALL', 'BEGINNER', 'INTERMEDIATE', 'ADVANCED'];

export const LESSON_CATEGORIES = [
  {
    id: 'home-row',
    title: 'Home Row',
    keysPreview: 'A S D F G H J K L ;',
    description: 'Master your anchor keys and build eyes-free finger placement.',
    accent: 'from-pink-500/15 to-purple-500/15',
    lessons: HOME_ROW_LESSONS,
  },
  {
    id: 'top-row',
    title: 'Top Row',
    keysPreview: 'Q W E R T Y U I O P',
    description: 'Develop clean upward reaches from your home row anchors.',
    accent: 'from-purple-500/15 to-indigo-500/15',
    lessons: TOP_ROW_LESSONS,
  },
  {
    id: 'bottom-row',
    title: 'Bottom Row',
    keysPreview: 'Z X C V B N M',
    description: 'Refine downward finger curls for crisp lower-row letters.',
    accent: 'from-indigo-500/15 to-blue-500/15',
    lessons: BOTTOM_ROW_LESSONS,
  },
  {
    id: 'number-row',
    title: 'Number Row',
    keysPreview: '1 2 3 4 5 6 7 8 9 0',
    description: 'Type digits, codes, and dates without breaking your rhythm.',
    accent: 'from-blue-500/15 to-cyan-500/15',
    lessons: NUMBER_ROW_LESSONS,
  },
  {
    id: 'symbols',
    title: 'Symbols',
    keysPreview: '! @ # $ % ^ & * ( )',
    description: 'Coordinate opposite-hand Shift timing for shifted symbols.',
    accent: 'from-fuchsia-500/15 to-pink-500/15',
    lessons: SYMBOLS_LESSONS,
  },
  {
    id: 'mixed-practice',
    title: 'Mixed Practice',
    keysPreview: 'All Rows • 0–9 • Symbols',
    description: 'Combine letters, numbers, punctuation, and symbols in real prose.',
    accent: 'from-violet-500/15 to-sky-500/15',
    lessons: MIXED_PRACTICE_LESSONS,
  },
];

export const ALL_LESSONS = LESSON_CATEGORIES.flatMap((cat) => cat.lessons);

export function getCategoryById(categoryId) {
  return LESSON_CATEGORIES.find((cat) => cat.id === categoryId) || null;
}

export function getLessonById(lessonId) {
  return ALL_LESSONS.find((lesson) => lesson.id === lessonId) || null;
}

export function getLessonsByCategory(categoryId) {
  const cat = getCategoryById(categoryId);
  return cat ? cat.lessons : [];
}

export function isLessonUnlocked(lesson, lessonsProgress = {}) {
  if (!lesson) return false;
  // Introductory Level 1 lessons in every category are always unlocked
  if (lesson.level <= 1) return true;
  const categoryLessons = getLessonsByCategory(lesson.categoryId);
  const prevLesson = categoryLessons.find((l) => l.level === lesson.level - 1);
  if (!prevLesson) return true;
  return Boolean(lessonsProgress[prevLesson.id]?.completed);
}

export function getNextLesson(currentLessonId) {
  const index = ALL_LESSONS.findIndex((l) => l.id === currentLessonId);
  if (index === -1 || index + 1 >= ALL_LESSONS.length) return null;
  return ALL_LESSONS[index + 1];
}
