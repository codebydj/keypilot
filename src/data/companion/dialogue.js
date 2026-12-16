export const HANA_EXPRESSIONS = [
  'idle',
  'focused',
  'cheer',
  'celebrate',
  'worried',
  'sleepy',
  'surprised',
];

export const MOOD_TO_EXPRESSION = {
  welcome: 'idle',
  happy: 'cheer',
  thinking: 'focused',
  celebrating: 'celebrate',
  encouraging: 'worried',
  idle: 'idle',
  focused: 'focused',
  cheer: 'cheer',
  celebrate: 'celebrate',
  worried: 'worried',
  sleepy: 'sleepy',
  surprised: 'surprised',
};

export const EXPRESSION_LABELS = {
  idle: 'Ready for Takeoff',
  focused: 'Focused',
  cheer: 'Great Rhythm!',
  celebrate: 'Celebrating!',
  worried: 'Keep Going!',
  sleepy: 'Night Shift',
  surprised: 'Whoa!',
};

export const HANA_DIALOGUE = {
  idle: [
    ({ greeting }) => `${greeting} Pilot! Ready to warm up on the home row?`,
    () => 'Keep your wrists floating lightly and let your fingers return to F and J.',
    ({ streakDays }) =>
      streakDays > 0
        ? `You are on a ${streakDays}-day flight streak! Let’s keep the momentum alive.`
        : 'Every pro typist started with one calm, accurate session today.',
    () => 'Consistency beats speed sprints—five mindful minutes builds real muscle memory.',
    () => 'Check your Daily Missions when you want a quick XP boost!',
    ({ avgAccuracy }) =>
      avgAccuracy > 0
        ? `Your overall accuracy is ${avgAccuracy}%. Aim for smooth, unhurried transitions.`
        : 'Try a 30-second Quick Test to calibrate your baseline WPM and accuracy.',
    () => 'Looking one word ahead helps eliminate sudden pauses between words.',
    () => 'Pick a theme in Settings whenever you want a fresh cockpit vibe!',
  ],
  focused: [
    () => 'Locked in! Keep your eyes on the passage, not the keys.',
    () => 'Steady breathing, steady cadence—precision comes before raw speed.',
    () => 'Stay anchored on A S D F and J K L ; between reaches.',
    () => 'Let your opposite pinky handle Shift cleanly without twisting your wrist.',
    () => 'Trust your finger map—hesitation fades with every clean repetition.',
    () => 'Smooth rhythm now! You’ve got full control of the deck.',
    () => 'Focus on clean keystrokes; your WPM rises naturally when errors drop.',
    () => 'One character at a time—keep that calm flow going.',
  ],
  cheer: [
    ({ latestWpm }) =>
      latestWpm > 0
        ? `Nice flying! ${latestWpm} WPM with clean control—keep it up!`
        : 'Awesome rhythm! Your fingers are gliding across the keyboard.',
    ({ avgAccuracy }) =>
      avgAccuracy >= 95
        ? `${avgAccuracy}% accuracy! Laser-guided precision right there!`
        : 'Great run! Your muscle memory is locking in faster every day.',
    ({ streakDays }) =>
      streakDays >= 3
        ? `${streakDays} days in a row! That consistency is paying off big time.`
        : 'Solid progress! One more drill will make those reaches second nature.',
    () => 'You are making tricky transitions look effortless!',
    () => 'Clean spacing, crisp punctuation, and steady pace—love to see it!',
    () => 'Your weak keys don’t stand a chance at this rate!',
    () => 'Flight telemetry looks sharp! Ready for the next stage?',
    () => 'Way to stay calm and accurate under speed!',
  ],
  celebrate: [
    () => 'BOOM! Milestone achieved! Take a bow, Pilot!',
    ({ bestWpm }) =>
      bestWpm > 0
        ? `Starlight victory! Peak speed stands at ${bestWpm} WPM!`
        : 'Incredible work! Another badge earned for the Space Academy logbook!',
    () => 'Five-star energy! Your dedication just leveled up the whole squad!',
    () => 'New personal records feel amazing—you earned every single XP!',
    () => 'Confetti on the bridge! Check Inventory to admire your unlocks!',
    () => 'Unstoppable! That was pure touch-typing mastery.',
    () => 'Every keystroke sparkled on that run—superb performance!',
    () => 'We’re soaring past orbit now! Let’s keep climbing the ranks!',
  ],
  worried: [
    () => 'Don’t worry about a rough run—slow down by 10% and accuracy bounces right back.',
    () => 'Mistakes just highlight which keys deserve a quick Adaptive Drill!',
    () => 'Take a deep breath and relax your shoulders. Speed returns once rhythm settles.',
    () => 'Even ace pilots hit turbulence. Let’s isolate the tricky key and try again!',
    () => 'Watch out for rushed spaces—clean pauses beat frantic backspacing.',
    () => 'A quick visit to Weak Keys will turn those errors into green streaks.',
    () => 'Every mistake captured is data that helps you improve faster!',
    () => 'Reset your fingers on the tactile bumps (F and J) and take another pass.',
  ],
  sleepy: [
    () => 'Late-night flight? Keep your posture comfy and eyes rested, Pilot.',
    () => 'Midnight stars are out—one gentle accuracy warm-up before sleep?',
    () => 'Even when the city sleeps, quiet typing practice builds calm focus.',
    () => 'Don’t push too hard late at night—smooth, relaxed keystrokes are best.',
    () => 'Yawny fingers? Stick to a cozy Home Row review before logging off.',
    () => 'Watch for the Midnight Squadron secret challenge if you’re flying after midnight!',
    () => 'Soft keystrokes under starlight... remember to blink and stretch your hands!',
    () => 'Ready for a calm night cruise whenever you are.',
  ],
  surprised: [
    () => 'Whoa! Did you see that speed jump?! Incredible reflexes!',
    () => 'Wait—was that a secret challenge unlock?! Sharp eyes, Pilot!',
    () => 'My sensors barely kept up with your fingers right there!',
    () => 'That burst of accuracy caught even telemetry by surprise!',
    () => 'Whoa, zero errors on a tough passage?! That’s elite focus!',
    () => 'Jumping up the ranks fast! Your fingers moved like lightning!',
    () => 'Did you just smash your previous record? Amazing!',
    () => 'Surprise turbo boost! Keep riding that wave!',
  ],
};

export function getTimeGreeting(hour = new Date().getHours()) {
  if (hour >= 5 && hour < 12) return 'Good morning,';
  if (hour >= 12 && hour < 17) return 'Good afternoon,';
  if (hour >= 17 && hour < 22) return 'Good evening,';
  return 'Burning the midnight oil,';
}

export function resolveHanaSituation({ mood, latestWpm = 0, avgAccuracy = 0, hour = new Date().getHours() }) {
  if (mood && MOOD_TO_EXPRESSION[mood]) {
    const mapped = MOOD_TO_EXPRESSION[mood];
    if (mapped === 'idle' && (hour >= 23 || hour < 5)) return 'sleepy';
    return mapped;
  }
  if (hour >= 23 || hour < 5) return 'sleepy';
  if (latestWpm >= 70 && avgAccuracy >= 96) return 'surprised';
  if (avgAccuracy > 0 && avgAccuracy < 82) return 'worried';
  if (latestWpm >= 40) return 'cheer';
  return 'idle';
}

export function pickDialogueLine(situation, context = {}, lastLine = '') {
  const pool = HANA_DIALOGUE[situation] || HANA_DIALOGUE.idle;
  const greeting = getTimeGreeting(context.hour);
  const fullContext = { greeting, ...context };

  const candidates = pool.map((fn) => fn(fullContext));
  const nonRepeating = candidates.filter((line) => line !== lastLine);
  const pickFrom = nonRepeating.length > 0 ? nonRepeating : candidates;
  return pickFrom[Math.floor(Math.random() * pickFrom.length)];
}

export const HANA_CONTEXT_DIALOGUE = {
  dashboard_welcome: [
    ({ hasProgress, latestWpm, avgAccuracy, nextTitle }) =>
      hasProgress && latestWpm > 0
        ? `Welcome back! Last lap logged ${latestWpm} WPM at ${avgAccuracy}% accuracy — ready for ${nextTitle || "today's lesson"}?`
        : 'Welcome to KeyPilot! Start with Stage 1 to build comfortable home-row muscle memory.',
    ({ hasProgress, streakDays, nextTitle }) =>
      hasProgress
        ? streakDays > 1
          ? `Welcome back! ${streakDays}-day streak active — ${nextTitle || 'your next stage'} awaits.`
          : `Ready for today's lesson? ${nextTitle || 'Stage 1'} is queued and waiting.`
        : 'Every pro typist begins with relaxed shoulders and fingers anchored on F and J.',
    ({ greeting, avgAccuracy }) =>
      avgAccuracy >= 95
        ? `${greeting} Pilot! Great accuracy at ${avgAccuracy}% — let's carry that flow forward.`
        : `${greeting} Pilot! Calm, unhurried rhythm builds reliable typing speed faster than rushing.`,
    ({ breakSuggested }) =>
      breakSuggested
        ? 'You have been practicing steadily! Take a short break or stretch your hands if you need one.'
        : 'Consistent 5-minute sessions beat marathon sprints for finger memory.',
  ],
  dashboard_motivation: [
    ({ avgAccuracy }) =>
      avgAccuracy >= 94
        ? 'Great accuracy! Stay smooth between words and your WPM will climb naturally.'
        : 'Focus on clean keystrokes first — accuracy lays the runway for higher speed.',
    ({ latestWpm, bestWpm }) =>
      latestWpm > 0 && bestWpm > 0 && latestWpm >= bestWpm
        ? `Your speed is improving — matching your personal peak of ${bestWpm} WPM!`
        : 'Try aiming your eyes one word ahead of your cursor for smoother transitions.',
    () => 'Daily Missions give bonus XP while keeping quick warm-ups varied and focused.',
    () => 'Take a short break if your wrists feel tense — relaxed fingers move faster.',
  ],
  academy_intro: [
    ({ remainingInChapter, sectionTitle, isNewUser }) => {
      if (isNewUser) {
        return 'Welcome to the Typing Academy! Begin with Stage 1 to master home-row balance.';
      }
      if (remainingInChapter === 1) {
        return `One more stage to complete ${sectionTitle || 'this chapter'}! Stay steady and precise.`;
      }
      if (remainingInChapter === 0) {
        return `${sectionTitle || 'Chapter'} complete! Pick your next challenge or aim for 5 stars.`;
      }
      return `Building steady habits through ${sectionTitle || 'the curriculum'} — ${remainingInChapter} stages left in this chapter.`;
    },
    ({ completedStages, totalStages }) =>
      completedStages > 0
        ? `You have cleared ${completedStages} of ${totalStages} Academy stages. Every stage sharpens a new pattern.`
        : 'Take stages in order — each unlock layers smoothly onto keys you have already practiced.',
    () => 'Hit both the accuracy threshold and steady rhythm to earn more stars on any stage.',
  ],
  chapter_complete: [
    ({ sectionTitle }) =>
      `${sectionTitle || 'Chapter'} mastered! Replay any stage for higher stars or advance onward.`,
    () => 'Chapter badge cleared! Steady accuracy carried you cleanly through every milestone.',
    () => 'Every key in this section is now part of your muscle memory — ready for the next chapter!',
  ],
  locked_stage: [
    () => 'This challenge unlocks right after you clear the previous stage’s accuracy goal.',
    () => 'Warm up one step earlier first — once you pass it, the path opens right away!',
  ],
  practice_reminder: [
    ({ streakDays }) =>
      streakDays > 0
        ? `Keep your ${streakDays}-day streak shining with just a few calm minutes today.`
        : 'Short, relaxed warm-ups teach your fingers the keyboard faster than cramming.',
    () => 'Take a short break if your hands feel tired — precision always beats tense speed.',
  ],
};

export const PIP_CONTEXT_DIALOGUE = {
  keyboard_guidance: [
    'Keep index fingers resting lightly on the F and J bumps — let them anchor your hands without looking down!',
    'When typing capital letters or symbols, hold Shift with the opposite pinky so both hands stay balanced.',
    'Follow the finger highlight dots under each key: steady reach patterns prevent awkward finger hops.',
    'Use your thumb lightly on Spacebar and return drifting fingers back to home row between words.',
  ],
  weak_keys: [
    ({ weakestKey, weakestAcc }) =>
      weakestKey
        ? `Telemetry spotted "${weakestKey.toUpperCase()}" at ${weakestAcc}% accuracy — slow down slightly on that reach in a quick drill!`
        : 'Once a key hits 10 attempts across Quick Tests or Lessons, I will flag it automatically with real numbers.',
    ({ slowBigram }) =>
      slowBigram
        ? `Transition "${slowBigram}" took a beat longer than average — rhythmic drill pairs will smooth it right out!`
        : 'Click any tinted key on the heatmap to inspect your exact attempt count, accuracy, and launch a targeted drill.',
    () => 'No guessing here: I only mark keys as weak after at least 10 recorded keystrokes so single slips never skew your stats.',
  ],
  empty_sessions: [
    'Take your first Quick Test or Academy Stage to start logging real WPM, accuracy, and key latency!',
    'Just 30 seconds gives us baseline speed and keystroke data — nothing here is ever faked.',
  ],
  empty_passages: [
    'Paste lecture notes, favorite quotes, or code snippets — or copy prose and CS starters from Starter Packs!',
    'Custom passages track WPM separately and support auto-indent when practicing JavaScript, C++, or Python.',
  ],
  locked_stage: [
    ({ previousLabel }) =>
      `Finish ${previousLabel || 'the preceding lesson'} smoothly to unlock this stage!`,
    () => 'Passing the accuracy check on the previous lesson unlocks this path immediately.',
  ],
  missions_tip: [
    () => 'Complete Quick Tests, Lessons, or Games to charge today’s Daily Missions and claim bonus XP.',
  ],
};

function computeSeedIndex(poolLength, seedKey = '', rotationStep = 0) {
  if (poolLength <= 0) return 0;
  let hash = 0;
  const str = String(seedKey || 'default');
  for (let i = 0; i < str.length; i += 1) {
    hash = (hash * 31 + str.charCodeAt(i)) >>> 0;
  }
  return (hash + Math.max(0, Number(rotationStep) || 0)) % poolLength;
}

/**
 * Deterministic contextual line picker (never calls Math.random() during render).
 */
export function pickContextualDialogue(contextKey, context = {}, rotationStep = 0) {
  const pool = HANA_CONTEXT_DIALOGUE[contextKey];
  if (!pool || pool.length === 0) {
    return HANA_CONTEXT_DIALOGUE.dashboard_welcome[0](context);
  }
  const greeting = getTimeGreeting(context.hour);
  const fullCtx = { greeting, ...context };
  const idx = computeSeedIndex(
    pool.length,
    `${contextKey}:${context.seed || context.dateKey || context.stageNumber || context.totalSessions || 0}`,
    rotationStep
  );
  const entry = pool[idx];
  return typeof entry === 'function' ? entry(fullCtx) : entry;
}

export function pickPipDialogue(contextKey, context = {}, rotationStep = 0) {
  const pool = PIP_CONTEXT_DIALOGUE[contextKey];
  if (!pool || pool.length === 0) {
    return PIP_CONTEXT_DIALOGUE.keyboard_guidance[0];
  }
  const idx = computeSeedIndex(
    pool.length,
    `${contextKey}:${context.seed || context.weakestKey || context.totalSessions || 0}`,
    rotationStep
  );
  const entry = pool[idx];
  return typeof entry === 'function' ? entry(context) : entry;
}

/**
 * Resolves Dashboard hero Hana expression from live activity, time of day, and idle state.
 */
export function resolveDashboardHanaExpression({
  mood = null,
  sessions = [],
  todayKey = '',
  isMidPlan = false,
  hour = new Date().getHours(),
  isIdle60s = false,
  avgAccuracy = 0,
} = {}) {
  const normalizedMood = MOOD_TO_EXPRESSION[mood] || mood;
  if (normalizedMood === 'surprised') return 'surprised';
  if (normalizedMood === 'celebrate') return 'celebrate';
  if (hour >= 22 || hour < 5 || isIdle60s) return 'sleepy';

  if (Array.isArray(sessions) && sessions.length > 0) {
    const sorted = [...sessions].sort(
      (a, b) => new Date(b?.completedAt || b?.createdAt || 0) - new Date(a?.completedAt || a?.createdAt || 0)
    );
    const latest = sorted[0];
    const latestDate = latest?.completedAt || latest?.createdAt || null;
    if (latestDate) {
      const latestMs = new Date(latestDate).getTime();
      if (Number.isFinite(latestMs)) {
        const diffDays = Math.floor((Date.now() - latestMs) / (1000 * 60 * 60 * 24));
        if (diffDays >= 2) return 'worried';
      }
      const latestDay = new Date(latestDate).toLocaleDateString('en-CA');
      const latestAcc = Number(latest?.accuracy || 0);
      if ((latestAcc > 0 && latestAcc < 82) || (avgAccuracy > 0 && latestAcc > 0 && latestAcc <= avgAccuracy - 8)) {
        return 'worried';
      }
      if (isMidPlan) return 'focused';
      if (todayKey && latestDay === todayKey) return 'cheer';
    }
  }

  if (isMidPlan) return 'focused';
  if (normalizedMood && HANA_EXPRESSIONS.includes(normalizedMood)) return normalizedMood;
  return 'idle';
}

export const MANGA_BUBBLE_LINES = {
  thinking: [
    () => "Hmm... let's master this key first!",
    () => 'Keep your anchor fingers light on F and J.',
    () => 'Picture the key position before reaching for it.',
    () => 'One clean reach at a time builds real confidence.',
  ],
  encouragement: [
    ({ latestWpm }) =>
      latestWpm > 0 ? `You're getting faster! (${latestWpm} WPM)` : "You're getting faster!",
    () => 'Smooth rhythm! Keep that steady flow going.',
    () => 'Clean spacing and calm hands—looking sharp!',
    () => 'Your muscle memory levels up with every run!',
  ],
  mistake: [
    () => 'Careful! Try that key again.',
    () => 'Ease the pace by 10% and accuracy bounces right back!',
    () => 'No sweat—every slip teaches Telemetry what to drill.',
    () => 'Re-center on the home row before the next sprint.',
  ],
  lesson_complete: [
    () => 'Sugoi! Another lesson cleared!',
    () => 'Nice finish! That finger pattern is clicking now.',
    () => 'Stage cleared! Ready to chase even higher stars?',
    () => 'Another checkpoint logged cleanly in your Academy flight book!',
  ],
  weak_key: [
    ({ weakestKey }) =>
      weakestKey
        ? `Let's give "${weakestKey.toUpperCase()}" some focused attention!`
        : "Let's give this key some attention.",
    () => 'Ten minutes on tricky keys unlocks smoother flow everywhere.',
    () => 'Targeted drills turn orange keys bright green!',
    () => 'Slow precision first—your fingers will speed up on their own.',
  ],
  achievement: [
    () => 'You did it! Shiny new badge unlocked!',
    () => 'Milestone captured—check out your growing trophy case!',
    () => 'Awesome dedication! Every badge tells your progress story.',
    () => 'Another rare medal added to your KeyPilot logbook!',
  ],
  daily_mission: [
    ({ remainingMissions }) =>
      remainingMissions === 1
        ? 'One more mission to go!'
        : remainingMissions > 1
        ? `${remainingMissions} missions left for bonus XP today!`
        : 'All daily missions cleared—great consistency!',
    () => 'Daily missions award easy bonus XP while warming up!',
    () => 'Clear today’s challenges to keep your streak glowing!',
  ],
  idle: [
    () => 'Ready for another challenge?',
    () => 'Stretch your wrists lightly and pick a warm-up!',
    () => 'Five mindful minutes beat a rushed marathon.',
    () => 'Which flight shall we launch next?',
  ],
  focus: [
    () => "Concentrate. You've got this!",
    () => 'Eyes forward on the next word—let muscle memory work.',
    () => 'Deep breath. Steady cadence from start to finish!',
  ],
  rank_progress: [
    ({ qualifyingWpm }) =>
      qualifyingWpm > 0
        ? `Your skills are evolving! (${qualifyingWpm} WPM verified)`
        : 'Your skills are evolving!',
    () => 'Smooth accuracy unlocks the next speed rank fast!',
    () => 'Climb toward the next animal speed tier one test at a time!',
  ],
  games: [
    () => 'Arcade time! Chase a clean combo streak!',
    () => 'Build speed while keeping errors near zero!',
    () => 'Ready for a quick typing arcade sprint?',
  ],
  game_victory: [
    ({ wpm, accuracy }) =>
      wpm > 0
        ? `Victory! Clocked ${wpm} WPM at ${accuracy}% accuracy in the arcade!`
        : 'Arcade victory! Crisp reflexes and smooth rhythm!',
    () => 'High-combo clear! Your fingers handled that sprint effortlessly.',
    () => 'Boss-level focus! Check your Recent Game History for that score.',
  ],
  game_failure: [
    () => 'Close run! Catch your breath, reset on F and J, and strike back!',
    () => 'Tricky streak broke—ease off 10% speed on tricky keys and try again!',
    () => 'Good practice pressure! Every arcade run builds faster recovery.',
  ],
};

export const MOCHI_ANALYTICS_DIALOGUE = {
  no_data: [
    () => 'Once you log your first test or lesson, I will chart real WPM, accuracy, and consistency trends right here.',
    () => 'No fabricated metrics here—complete one quick practice run to unlock telemetry charts.',
  ],
  with_data: [
    ({ avgWpm, avgAccuracy, sessionsCount }) =>
      `Across ${sessionsCount} recorded sessions, your baseline averages ${avgWpm} WPM at ${avgAccuracy}% accuracy.`,
    ({ avgAccuracy }) =>
      avgAccuracy >= 95
        ? 'Your 95%+ accuracy curve is an ideal launchpad—speed climbs naturally from clean consistency.'
        : 'Targeting a gentle +2% accuracy lift over your next few sessions will cut Backspace delays sharply.',
    ({ weakestKey }) =>
      weakestKey
        ? `Cross-check "${weakestKey.toUpperCase()}" in Weak Keys—isolating slow reaches improves overall WPM fastest.`
        : 'Keep alternating short warm-ups and longer paragraphs to smooth your 30-day trendline.',
  ],
};

export const YUKI_LESSONS_DIALOGUE = {
  classic_intro: [
    ({ completedLessons, totalLessons }) =>
      `Classic Track (${completedLessons}/${totalLessons}): master one keyboard row at a time from Home anchors to full symbols.`,
    () => 'Notice how each category progresses systematically: single keys, repeated patterns, real words, sentences, and mastery tests.',
    () => 'Replaying earlier Classic rows sharpens muscle memory without changing your Academy chapter unlocks.',
  ],
  starter_passages: [
    () => 'Curated prose and computer-science code packs wait in Custom Passages whenever you want real-world variety.',
  ],
};

export function pickMochiDialogue(context = {}, rotationStep = 0) {
  const hasData = (context.sessionsCount || 0) > 0;
  const pool = hasData ? MOCHI_ANALYTICS_DIALOGUE.with_data : MOCHI_ANALYTICS_DIALOGUE.no_data;
  const idx = computeSeedIndex(
    pool.length,
    `mochi:${context.sessionsCount || 0}:${context.avgWpm || 0}`,
    rotationStep
  );
  return pool[idx](context);
}

export function pickYukiDialogue(context = {}, rotationStep = 0) {
  const pool = YUKI_LESSONS_DIALOGUE.classic_intro;
  const idx = computeSeedIndex(
    pool.length,
    `yuki:${context.completedLessons || 0}`,
    rotationStep
  );
  return pool[idx](context);
}

export function resolveMangaBubbleVariant(situation, expression = '') {
  if (situation === 'thinking' || situation === 'weak_key') return 'thought';
  if (situation === 'mistake' || situation === 'game_failure') return 'warning';
  if (situation === 'achievement' || situation === 'lesson_complete' || situation === 'game_victory') {
    return 'celebration';
  }
  if (situation === 'daily_mission' || situation === 'motivation' || situation === 'rank_progress') {
    return 'motivation';
  }
  if (situation === 'teaching' || situation === 'analytics') return 'teaching';
  if (expression === 'surprised') return 'surprise';
  if (situation === 'idle' && (expression === 'sleepy' || expression === 'worried')) {
    return 'thought';
  }
  return 'speech';
}

export function pickMangaBubble({
  situation = 'idle',
  context = {},
  lastMessage = '',
  rotationStep = 0,
} = {}) {
  const pool = MANGA_BUBBLE_LINES[situation] || MANGA_BUBBLE_LINES.idle;
  const rendered = pool.map((entry) => (typeof entry === 'function' ? entry(context) : entry));
  const filtered = lastMessage ? rendered.filter((line) => line !== lastMessage) : rendered;
  const candidates = filtered.length > 0 ? filtered : rendered;
  const seed = `${situation}:${context.seed || context.stageNumber || context.weakestKey || context.dateKey || 0}`;
  const idx = computeSeedIndex(candidates.length, seed, rotationStep);
  return candidates[idx];
}


