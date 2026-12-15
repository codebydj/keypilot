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
