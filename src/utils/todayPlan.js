import { ALL_STAGES, isStageUnlocked } from '../data/curriculum/index.js';
import { ALL_LESSONS, isLessonUnlocked } from '../data/lessons/index.js';
import { PASSAGES } from '../data/passages.js';
import { MIN_KEY_SAMPLE_SIZE } from '../data/adaptive/difficultyRules.js';
import { getLocalDateKey } from '../data/missions/dailyMissions.js';
import { analyzeKeyboardStats, formatBigramDisplay } from './adaptiveEngine.js';
import { getLearnedKeysSet } from './masteryRecommendations.js';

function hashDateKey(dateKey = '') {
  let h = 2166136261;
  for (let i = 0; i < dateKey.length; i++) {
    h ^= dateKey.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/**
 * Picks the exact next unlocked stage or last unfinished stage/lesson from real progress.
 */
export function computeContinueTarget({
  stageProgress = {},
  stageAttempts = {},
  stageUnlocks = {},
  lessonsProgress = {},
  sessions = [],
} = {}) {
  // 1. Resume the most recently attempted unlocked stage that has not yet been passed
  let latestAttemptStage = null;
  let latestAttemptTs = -1;
  for (const stage of ALL_STAGES) {
    if (!isStageUnlocked(stage, stageProgress, stageUnlocks)) continue;
    if (stageProgress[stage.id]?.completed) continue;
    const attempts = Array.isArray(stageAttempts[stage.id]) ? stageAttempts[stage.id] : [];
    if (attempts.length === 0) continue;
    const ts = attempts.reduce(
      (max, a) => Math.max(max, Date.parse(a?.timestamp || 0) || 0),
      0
    );
    if (ts >= latestAttemptTs) {
      latestAttemptTs = ts;
      latestAttemptStage = stage;
    }
  }

  if (latestAttemptStage) {
    return {
      kind: 'stage',
      id: latestAttemptStage.id,
      number: latestAttemptStage.stageNumber,
      title: `Stage ${latestAttemptStage.stageNumber}: ${latestAttemptStage.title}`,
      subtitle: `${latestAttemptStage.sectionTitle} • Resume`,
      to: `/academy/${latestAttemptStage.id}`,
      ctaLabel: `Continue Stage ${latestAttemptStage.stageNumber}`,
    };
  }

  // 2. If latest session was a Classic Lesson and an unlocked uncompleted lesson exists, continue Classic track
  const latestSession = Array.isArray(sessions) && sessions.length ? sessions[0] : null;
  const completedStagesCount = Object.values(stageProgress).filter((s) => s?.completed).length;
  if (latestSession?.type === 'lesson' && completedStagesCount === 0) {
    const nextLesson = ALL_LESSONS.find(
      (l) => !lessonsProgress[l.id]?.completed && isLessonUnlocked(l, lessonsProgress)
    );
    if (nextLesson) {
      return {
        kind: 'lesson',
        id: nextLesson.id,
        number: nextLesson.level,
        title: nextLesson.title,
        subtitle: `Classic Lesson • Level ${nextLesson.level}`,
        to: `/lessons/${nextLesson.id}`,
        ctaLabel: 'Continue Lesson',
      };
    }
  }

  // 3. Otherwise advance to first unlocked, uncompleted Academy stage
  const nextStage = ALL_STAGES.find(
    (s) => !stageProgress[s.id]?.completed && isStageUnlocked(s, stageProgress, stageUnlocks)
  );
  if (nextStage) {
    const startedAny = completedStagesCount > 0 || Object.keys(stageProgress).length > 0;
    return {
      kind: 'stage',
      id: nextStage.id,
      number: nextStage.stageNumber,
      title: `Stage ${nextStage.stageNumber}: ${nextStage.title}`,
      subtitle: `${nextStage.sectionTitle} • Goal ${nextStage.requiredAccuracy}%`,
      to: `/academy/${nextStage.id}`,
      ctaLabel: startedAny
        ? `Continue Stage ${nextStage.stageNumber}`
        : `Start Stage ${nextStage.stageNumber}`,
    };
  }

  // 4. All 684 stages finished -> check Classic Lessons fallback
  const fallbackLesson = ALL_LESSONS.find(
    (l) => !lessonsProgress[l.id]?.completed && isLessonUnlocked(l, lessonsProgress)
  );
  if (fallbackLesson) {
    return {
      kind: 'lesson',
      id: fallbackLesson.id,
      number: fallbackLesson.level,
      title: fallbackLesson.title,
      subtitle: `Classic Lesson • Level ${fallbackLesson.level}`,
      to: `/lessons/${fallbackLesson.id}`,
      ctaLabel: 'Continue Lesson',
    };
  }

  // 5. Mastery replay fallback
  const lastStage = ALL_STAGES[ALL_STAGES.length - 1];
  return {
    kind: 'stage',
    id: lastStage.id,
    number: lastStage.stageNumber,
    title: `Stage ${lastStage.stageNumber}: ${lastStage.title}`,
    subtitle: 'Curriculum complete • Practice mastery replay',
    to: `/academy/${lastStage.id}`,
    ctaLabel: 'Replay Finale',
  };
}

const DAILY_WARMUP_MODES = [30, 30, 60, 15];
const STARTER_DRILL_SETS = [
  { keys: ['f', 'j', 'd', 'k'], title: 'Anchor Balance Warmup' },
  { keys: ['a', 's', 'l', ';'], title: 'Pinky & Ring Control' },
  { keys: ['e', 'r', 'u', 'i'], title: 'Top-Row Smooth Reaches' },
  { keys: ['c', 'v', 'n', 'm'], title: 'Bottom-Row Precision' },
];

/**
 * Generates a deterministic 3-step daily plan derived strictly from local sessions and stats:
 * 1) Deterministic Warm-Up (Quick Test focus)
 * 2) Weak-Key or Slow-Bigram Adaptive Drill
 * 3) Next Stage / Lesson Progression
 */
export function buildTodaysPlan({
  dateKey = getLocalDateKey(),
  sessions = [],
  stageProgress = {},
  stageAttempts = {},
  stageUnlocks = {},
  lessonsProgress = {},
  keyboardStats = {},
  adaptiveProgress = {},
  timingStats = {},
} = {}) {
  const seed = hashDateKey(dateKey);
  const safeSessions = Array.isArray(sessions) ? sessions : [];

  const todaySessions = safeSessions.filter((s) => {
    if (!s?.timestamp) return false;
    const d = new Date(s.timestamp);
    if (Number.isNaN(d.getTime())) return false;
    return getLocalDateKey(d) === dateKey;
  });

  // Step 1: Deterministic Quick Test Warm-up
  const passage = PASSAGES[seed % PASSAGES.length];
  const warmupSecs = DAILY_WARMUP_MODES[seed % DAILY_WARMUP_MODES.length];
  const step1Done = todaySessions.some(
    (s) => !s.type || s.type === 'quick-test' || s.type === 'keyboard'
  );

  const step1 = {
    id: 'warmup',
    stepNumber: 1,
    tag: 'Warm-Up',
    title: `${warmupSecs}s Warm-Up: ${passage.title}`,
    subtitle: 'Set an easy rhythm before speed work',
    completed: step1Done,
    to: '/quick-test',
    state: {
      autoStart: true,
      passageId: passage.id,
      selectedMode: warmupSecs,
    },
  };

  // Step 2: Adaptive Weak-Key / Slow-Bigram Drill (strictly restricted to learned keys)
  const learnedKeysSet = getLearnedKeysSet({
    stages: ALL_STAGES,
    stageProgress,
    stageUnlocks,
  });
  const analysis = analyzeKeyboardStats(
    keyboardStats,
    adaptiveProgress,
    MIN_KEY_SAMPLE_SIZE,
    timingStats,
    { allowedKeys: learnedKeysSet }
  );

  let drillPayload;
  let step2Title;
  let step2Subtitle;

  if (analysis.slowBigrams.length > 0) {
    const bigrams = analysis.slowBigrams.slice(0, 3).map((b) => b.bigram);
    const keys = Array.from(new Set(bigrams.flatMap((bg) => bg.split(''))));
    step2Title = `Bigram Drill: ${bigrams.map(formatBigramDisplay).join('  ')}`;
    step2Subtitle = 'Smooth out your slowest letter transitions';
    drillPayload = {
      targetKeys: keys,
      targetBigrams: bigrams,
      title: step2Title,
      initialAccuracy: 78,
    };
  } else if (analysis.weakKeys.length > 0) {
    const keys = analysis.weakKeys.slice(0, 3).map((k) => k.key);
    step2Title = `Weak-Key Drill: ${keys.map((k) => k.toUpperCase()).join(' ')}`;
    step2Subtitle = `Target keys below 85% accuracy`;
    drillPayload = {
      targetKeys: keys,
      title: step2Title,
      initialAccuracy: analysis.weakKeys[0].accuracy,
    };
  } else if (analysis.lowestAccuracyKeys.length > 0) {
    const keys = analysis.lowestAccuracyKeys.slice(0, 3).map((k) => k.key);
    step2Title = `Precision Drill: ${keys.map((k) => k.toUpperCase()).join(' ')}`;
    step2Subtitle = 'Sharpen your lowest-accuracy keys';
    drillPayload = {
      targetKeys: keys,
      title: step2Title,
      initialAccuracy: analysis.lowestAccuracyKeys[0].accuracy,
    };
  } else {
    const eligibleStarters = STARTER_DRILL_SETS.filter(
      (set) => !learnedKeysSet || set.keys.every((k) => learnedKeysSet.has(k))
    );
    const learnedFallbackKeys = learnedKeysSet
      ? Array.from(learnedKeysSet).filter((k) => k !== ' ').slice(0, 4)
      : ['f', 'j', 'd', 'k'];
    const starter =
      eligibleStarters.length > 0
        ? eligibleStarters[seed % eligibleStarters.length]
        : {
            keys: learnedFallbackKeys.length >= 2 ? learnedFallbackKeys : ['f', 'j'],
            title: 'Learned Keys Calibration',
          };
    step2Title = `Finger Calibration: ${starter.keys.map((k) => k.toUpperCase()).join(' ')}`;
    step2Subtitle = `${starter.title} • Focus accuracy`;
    drillPayload = {
      targetKeys: starter.keys,
      title: starter.title,
      initialAccuracy: 82,
    };
  }

  const step2Done = todaySessions.some((s) => s.type === 'adaptive');
  const step2 = {
    id: 'adaptive',
    stepNumber: 2,
    tag: 'Precision',
    title: step2Title,
    subtitle: step2Subtitle,
    completed: step2Done,
    to: '/weak-keys',
    state: {
      autoDrill: { ...drillPayload, nonce: `plan_${dateKey}` },
    },
  };

  // Step 3: Next Stage or Lesson Progression
  const continueTarget = computeContinueTarget({
    stageProgress,
    stageAttempts,
    stageUnlocks,
    lessonsProgress,
    sessions: safeSessions,
  });
  const step3Done = todaySessions.some(
    (s) => s.type === 'stage' || s.type === 'lesson'
  );

  const step3 = {
    id: 'progression',
    stepNumber: 3,
    tag: continueTarget.kind === 'lesson' ? 'Lesson' : 'Academy',
    title: continueTarget.title,
    subtitle: continueTarget.subtitle,
    completed: step3Done,
    to: continueTarget.to,
    state: null,
  };

  const steps = [step1, step2, step3];
  const completedCount = steps.filter((s) => s.completed).length;

  return {
    dateKey,
    steps,
    completedCount,
    totalCount: steps.length,
    allComplete: completedCount === steps.length,
    continueTarget,
  };
}
