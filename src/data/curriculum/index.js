import { CURRICULUM_SECTIONS, TOTAL_CURRICULUM_STAGES } from './sections.js';
import {
  HOME_ROW_ANCHORS,
  HOME_ROW_ALL,
  TOP_ROW_INTRO_ORDER,
  BOTTOM_ROW_INTRO_ORDER,
  FULL_LOWERCASE_ALPHABET,
  isTextPermittedByKeys,
  filterWordsByKeys,
  buildStructuredKeyWarmup,
  buildCombinationLines,
  pickVariedSequence,
} from './cumulativeEngine.js';
import {
  CURATED_CUMULATIVE_WORDS,
  CURATED_PHRASES_BY_TIER,
  FULL_LOWERCASE_SENTENCES,
  CURATED_CAP_SENTENCES,
  CURATED_NUMBER_SENTENCES,
  CURATED_SYMBOL_SENTENCES,
  CURATED_REAL_WORLD_PARAGRAPHS,
} from './curriculumContentBank.js';
import { SYMBOL_TOKENS, ADVANCED_PARAGRAPHS } from './advanced/wordBanks.js';
import { COMMON_COMBO_WORDS, INTERMEDIATE_SENTENCES, NUMBER_PHRASES, CAPITAL_SHIFT_PHRASES } from './intermediate/wordBanks.js';

export { CURRICULUM_SECTIONS, TOTAL_CURRICULUM_STAGES };

const ALL_PROSE_PARAGRAPHS = [...CURATED_REAL_WORLD_PARAGRAPHS, ...ADVANCED_PARAGRAPHS];
const ALL_CAPITAL_SENTENCES = [...CURATED_CAP_SENTENCES, ...INTERMEDIATE_SENTENCES];
const ALL_NUMBER_SENTENCES = [...CURATED_NUMBER_SENTENCES, ...NUMBER_PHRASES];

function makeExercise(id, type, label, instructions, text, targetAccuracy, targetWpm) {
  const cleaned = String(text || '').replace(/\s+/g, ' ').trim();
  return {
    id,
    type,
    label,
    instructions,
    text: cleaned,
    charCount: cleaned.length,
    targetAccuracy,
    targetWpm,
  };
}

function buildFilteredPhrases(pool, learnedKeys, offset, count = 3) {
  const eligible = pool.filter((p) => isTextPermittedByKeys(p, learnedKeys));
  if (eligible.length === 0) return '';
  return pickVariedSequence(eligible, offset, Math.min(count, eligible.length + 1));
}

function getCumulativeKeysForTopOffset(localIdx) {
  // Stages 61-80 introduce top row pairs across 4 stages per pair
  const learned = [...HOME_ROW_ALL];
  const pairIdx = Math.min(TOP_ROW_INTRO_ORDER.length - 1, Math.floor(localIdx / 4));
  if (localIdx < 20) {
    for (let p = 0; p <= pairIdx; p++) {
      learned.push(...TOP_ROW_INTRO_ORDER[p].keys);
    }
    return {
      learnedKeys: Array.from(new Set(learned)),
      previousKeys: Array.from(new Set([...HOME_ROW_ALL, ...TOP_ROW_INTRO_ORDER.slice(0, pairIdx).flatMap((x) => x.keys)])),
      newKeys: TOP_ROW_INTRO_ORDER[pairIdx].keys,
      introGroup: TOP_ROW_INTRO_ORDER[pairIdx],
      subStep: localIdx % 4,
    };
  }
  const allTop = TOP_ROW_INTRO_ORDER.flatMap((x) => x.keys);
  return {
    learnedKeys: Array.from(new Set([...HOME_ROW_ALL, ...allTop])),
    previousKeys: Array.from(new Set([...HOME_ROW_ALL, ...allTop])),
    newKeys: allTop,
    introGroup: null,
    subStep: localIdx - 20,
  };
}

function getCumulativeKeysForBottomOffset(localIdx) {
  const baseKeys = [...HOME_ROW_ALL, ...TOP_ROW_INTRO_ORDER.flatMap((x) => x.keys)];
  const pairIdx = Math.min(BOTTOM_ROW_INTRO_ORDER.length - 1, Math.floor(localIdx / 4));
  if (localIdx < 16) {
    const learned = [...baseKeys];
    for (let p = 0; p <= pairIdx; p++) {
      learned.push(...BOTTOM_ROW_INTRO_ORDER[p].keys);
    }
    return {
      learnedKeys: Array.from(new Set(learned)),
      previousKeys: Array.from(new Set([...baseKeys, ...BOTTOM_ROW_INTRO_ORDER.slice(0, pairIdx).flatMap((x) => x.keys)])),
      newKeys: BOTTOM_ROW_INTRO_ORDER[pairIdx].keys,
      introGroup: BOTTOM_ROW_INTRO_ORDER[pairIdx],
      subStep: localIdx % 4,
    };
  }
  const allBottom = BOTTOM_ROW_INTRO_ORDER.flatMap((x) => x.keys);
  return {
    learnedKeys: Array.from(new Set([...baseKeys, ...allBottom])),
    previousKeys: Array.from(new Set([...baseKeys, ...allBottom])),
    newKeys: allBottom,
    introGroup: null,
    subStep: localIdx - 16,
  };
}

function generateHomeRowStage(localIdx, globalNum, targetAcc, targetWpm) {
  const isFinal = globalNum === 60;

  // Stages 1–4: Posture & Home Row Anchors ONLY (a s d f j k l ;)
  if (localIdx < 4) {
    const stepPlans = [
      {
        title: 'Home Row Posture & Index Anchors (F & J)',
        unitTitle: 'Foundation & Posture',
        objective: 'Locate the raised bumps on F and J, rest all fingers lightly on A S D F / J K L ;, and tap without looking.',
        guidance: 'Sit tall with relaxed shoulders and wrists floated gently above the desk. Feel the F and J ridges cleanly.',
        newKeys: ['f', 'j', 'd', 'k'],
        previousKeys: [],
        learnedKeys: HOME_ROW_ANCHORS,
      },
      {
        title: 'Anchor Finger Recognition (A S D F & J K L ;)',
        unitTitle: 'Foundation & Posture',
        objective: 'Activate left and right home anchors symmetrically while keeping inactive fingers poised near rest.',
        guidance: 'Tap softly with equal force on middle (D, K), ring (S, L), and pinky (A, ;) fingers.',
        newKeys: ['a', 's', 'l', ';'],
        previousKeys: ['f', 'j', 'd', 'k'],
        learnedKeys: HOME_ROW_ANCHORS,
      },
      {
        title: 'Alternating Left–Right Anchor Cadence',
        unitTitle: 'Home-Row Anchor Flow',
        objective: 'Coordinate smooth left-hand to right-hand alternating rhythm across all eight home-row keys.',
        guidance: 'Keep tempo steady—avoid bouncing fingers high between opposing-hand taps.',
        newKeys: HOME_ROW_ANCHORS,
        previousKeys: ['f', 'j', 'd', 'k', 'a', 's', 'l', ';'],
        learnedKeys: HOME_ROW_ANCHORS,
      },
      {
        title: 'Anchor Rolls, Syllables & Clean Spacing',
        unitTitle: 'Home-Row Anchor Flow',
        objective: 'Build rolling finger patterns (asdf, ;lkj) and introduce first short anchor words like sad, dad, ask, and lad.',
        guidance: 'Tap Space cleanly with your dominant thumb immediately after every short anchor group.',
        newKeys: ['a', 's', 'd', 'f', 'j', 'k', 'l'],
        previousKeys: HOME_ROW_ANCHORS,
        learnedKeys: HOME_ROW_ANCHORS,
      },
    ];
    const plan = stepPlans[localIdx];
    const anchorWords = filterWordsByKeys(CURATED_CUMULATIVE_WORDS, HOME_ROW_ANCHORS, { minLen: 2, maxLen: 6 });
    return {
      stageType: localIdx === 0 ? 'Introduction' : 'Key Practice',
      unitTitle: plan.unitTitle,
      title: plan.title,
      objective: plan.objective,
      keyGuidance: plan.guidance,
      newKeys: plan.newKeys,
      previousKeys: plan.previousKeys,
      learnedKeys: plan.learnedKeys,
      restrictedKeysMode: true,
      accuracyPriority: true,
      exercises: [
        makeExercise(
          'ex-1',
          'warm-up',
          'Key Warm-up',
          `Focus on ${plan.newKeys.map((k) => k.toUpperCase()).join(' ')} tactile placement.`,
          buildStructuredKeyWarmup(plan.newKeys, HOME_ROW_ANCHORS, localIdx, 18),
          targetAcc,
          targetWpm
        ),
        makeExercise(
          'ex-2',
          'combos',
          'Character Combinations',
          'Flow smoothly across adjacent anchor fingers.',
          buildCombinationLines(plan.newKeys, HOME_ROW_ANCHORS, localIdx + 2, 3, 6),
          targetAcc,
          targetWpm
        ),
        makeExercise(
          'ex-3',
          'words',
          'First Anchor Words',
          'Type recognizable words formed strictly from your home anchor keys.',
          pickVariedSequence(anchorWords, localIdx * 2, 12),
          targetAcc,
          targetWpm
        ),
      ],
    };
  }

  // Stages 5–10: Inner Index Reaches (G & H) introduced progressively
  if (localIdx < 10) {
    const step = localIdx - 4; // 0..5
    const focus = step < 2 ? ['g'] : step < 4 ? ['h'] : ['g', 'h'];
    const learnedSoFar = step < 2 ? [...HOME_ROW_ANCHORS, 'g'] : HOME_ROW_ALL;
    const prevSoFar = step < 2 ? HOME_ROW_ANCHORS : [...HOME_ROW_ANCHORS, 'g'];
    const focusLabel = step < 2 ? 'Inner Left Index Reach (G)' : step < 4 ? 'Inner Right Index Reach (H)' : 'Inner Index Mastery (G & H)';
    const titles = [
      'Introducing G: Left Index Lateral Reach',
      'Combining G with Home Row Words (Glad, Flag, Gas)',
      'Introducing H: Right Index Lateral Reach',
      'Combining H with Home Row Words (Had, Has, Half, Hall)',
      'Balanced G & H Inner-Row Coordination',
      'Full Home-Row Foundation Checkpoint (10 Keys)',
    ];
    const words = filterWordsByKeys(CURATED_CUMULATIVE_WORDS, learnedSoFar, { focusKeys: focus, minLen: 2, maxLen: 8 });
    const allWords = filterWordsByKeys(CURATED_CUMULATIVE_WORDS, learnedSoFar, { minLen: 2, maxLen: 8 });
    return {
      stageType: step === 5 ? 'Word Practice' : 'Key Practice',
      unitTitle: focusLabel,
      title: titles[step],
      objective: `Extend your index finger cleanly to ${focus.map((k) => k.toUpperCase()).join(' & ')} and snap back to F or J anchors.`,
      keyGuidance: 'Keep your middle, ring, and pinky fingers parked gently on their home keys while the index stretches inward.',
      newKeys: focus,
      previousKeys: prevSoFar,
      learnedKeys: learnedSoFar,
      restrictedKeysMode: true,
      accuracyPriority: true,
      exercises: [
        makeExercise(
          'ex-1',
          'warm-up',
          'Index Reach Warm-up',
          'Alternate index reaches with F and J tactile anchors.',
          buildStructuredKeyWarmup(focus, learnedSoFar, localIdx, 18),
          targetAcc,
          targetWpm
        ),
        makeExercise(
          'ex-2',
          'combos',
          'Home-Row Syllables',
          'Blend the inner index keys into 3-4 character syllables.',
          buildCombinationLines(focus, learnedSoFar, localIdx + 5, 3, 6),
          targetAcc,
          targetWpm
        ),
        makeExercise(
          'ex-3',
          'words',
          'Related Real Words',
          'Apply your new reach in genuine home-row vocabulary.',
          pickVariedSequence(words.length >= 6 ? words : allWords, localIdx, 14),
          targetAcc,
          targetWpm
        ),
      ],
    };
  }

  // Stages 11–60: Progressive Home Row Synthesis (50 varied thematic stages -> real words -> phrases -> exam)
  const modIdx = localIdx - 10; // 0..49
  const themes = [
    { name: 'Left-Hand Home Rolls (A S D F G)', focus: ['a', 's', 'd', 'f', 'g'], unit: 'Hand Balance' },
    { name: 'Right-Hand Home Discipline (H J K L ;)', focus: ['h', 'j', 'k', 'l', ';'], unit: 'Hand Balance' },
    { name: 'Double-Letter Home Precision (LL, SS, DD)', focus: ['l', 's', 'd', 'f', 'g'], unit: 'Repeated Key Stamina' },
    { name: 'Three- and Four-Letter Home Vocabulary', focus: ['a', 'd', 's', 'h', 'l'], unit: 'Word Fluency' },
    { name: 'Extended Home Words (Flask, Glass, Salad, Shall)', focus: ['f', 'l', 'g', 's', 'k'], unit: 'Word Fluency' },
    { name: 'Semicolon & End-of-Clause Spacing (;)', focus: [';', 'a', 'l', 'k', 's'], unit: 'Phrase Structure' },
    { name: 'Home-Row Meaningful Word Groups & Phrases', focus: HOME_ROW_ALL, unit: 'Phrase Practice' },
  ];
  const theme = themes[modIdx % themes.length];
  const roundNum = Math.floor(modIdx / themes.length) + 1;
  const wordBank = filterWordsByKeys(CURATED_CUMULATIVE_WORDS, HOME_ROW_ALL, { focusKeys: theme.focus });
  const generalWords = filterWordsByKeys(CURATED_CUMULATIVE_WORDS, HOME_ROW_ALL);
  const homePhrases = buildFilteredPhrases(CURATED_PHRASES_BY_TIER.homeRow, HOME_ROW_ALL, modIdx, 4);

  const stageTitle = isFinal
    ? 'Home Row Foundation Mastery Exam'
    : `${theme.name}${roundNum > 1 ? ` — Mastery Set ${roundNum}` : ''}`;

  return {
    stageType: isFinal ? 'Mastery Assessment' : modIdx >= 30 ? 'Mixed Practice' : 'Word Practice',
    unitTitle: theme.unit,
    title: stageTitle,
    objective: isFinal
      ? 'Prove fluent, eyes-free mastery of all 10 home-row keys across drills, words, and phrases.'
      : `Strengthen ${theme.name.toLowerCase()} using progressive multi-exercise home-row practice.`,
    keyGuidance: 'Maintain even timing between left and right hands and never rush past a semicolon or space.',
    newKeys: theme.focus.slice(0, 4),
    previousKeys: HOME_ROW_ALL,
    learnedKeys: HOME_ROW_ALL,
    restrictedKeysMode: true,
    accuracyPriority: isFinal || modIdx % 3 === 0,
    exercises: [
      makeExercise(
        'ex-1',
        'combos',
        'Focused Finger Pattern Warm-up',
        'Loosen the targeted fingers with controlled patterns.',
        buildCombinationLines(theme.focus, HOME_ROW_ALL, localIdx * 2, 3, 6),
        targetAcc,
        targetWpm
      ),
      makeExercise(
        'ex-2',
        'words',
        'Focused Home-Row Words',
        'Type real words emphasizing the target keys without pauses.',
        pickVariedSequence(wordBank.length >= 6 ? wordBank : generalWords, localIdx, 14),
        targetAcc,
        targetWpm
      ),
      makeExercise(
        'ex-3',
        'mixed-words',
        'Mixed Home-Row Word Groups',
        'Combine short and longer home-row words smoothly.',
        pickVariedSequence(generalWords, localIdx + 9, 16),
        targetAcc,
        targetWpm
      ),
      makeExercise(
        'ex-4',
        isFinal ? 'mastery' : 'phrases',
        isFinal ? 'Home Row Final Checkpoint' : 'Structured Home Phrases',
        'Deliver smooth rhythm across connected home-row clauses.',
        homePhrases || pickVariedSequence(generalWords, localIdx + 15, isFinal ? 20 : 14),
        isFinal ? Math.min(92, targetAcc + 4) : targetAcc,
        targetWpm
      ),
    ],
  };
}

function generateTopRowStage(localIdx, globalNum, targetAcc, targetWpm) {
  const isFinal = globalNum === 110;
  const ctx = getCumulativeKeysForTopOffset(localIdx);
  const { learnedKeys, previousKeys, newKeys, introGroup, subStep } = ctx;
  const focusWords = filterWordsByKeys(CURATED_CUMULATIVE_WORDS, learnedKeys, { focusKeys: newKeys });
  const mixedWords = filterWordsByKeys(CURATED_CUMULATIVE_WORDS, learnedKeys);

  // Stages 61–80: 4 progressive stages per top-row key pair (Recognition -> Combos -> Cumulative Words -> Phrases/Checkpoint)
  if (introGroup) {
    const pairLabel = newKeys.map((k) => k.toUpperCase()).join(' & ');
    const stageTitles = [
      `Introducing ${pairLabel}: Upper Reach & Home Return`,
      `Combining ${pairLabel} With Home Row Syllables`,
      `Cumulative Words Featuring ${pairLabel}`,
      `${pairLabel} Mixed Word Groups & Fluency Check`,
    ];
    const subObjectives = [
      `Learn finger placement for ${pairLabel} cleanly returning to home anchors after each tap.`,
      `Build alternating home-to-top transition fluency using ${pairLabel}.`,
      `Form meaningful English words strictly from ${pairLabel} plus previously learned home keys.`,
      `Synthesize ${pairLabel} vocabulary smoothly at steady accuracy.`,
    ];

    return {
      stageType: subStep === 0 ? 'Introduction' : subStep === 1 ? 'Finger Travel' : 'Word Practice',
      unitTitle: introGroup.label,
      title: stageTitles[subStep],
      objective: subObjectives[subStep],
      keyGuidance: introGroup.guidance,
      newKeys,
      previousKeys,
      learnedKeys,
      restrictedKeysMode: true,
      accuracyPriority: subStep === 0 || subStep === 3,
      exercises: [
        makeExercise(
          'ex-1',
          'warm-up',
          `${pairLabel} Reach Warm-up`,
          introGroup.guidance,
          buildStructuredKeyWarmup(newKeys, learnedKeys, localIdx, 18),
          targetAcc,
          targetWpm
        ),
        makeExercise(
          'ex-2',
          'combos',
          'Home-to-Top Row Transitions',
          'Practice clean upward travel and return strokes.',
          buildCombinationLines(newKeys, learnedKeys, localIdx + 3, 3, 6),
          targetAcc,
          targetWpm
        ),
        makeExercise(
          'ex-3',
          'words',
          `Cumulative Words (${pairLabel})`,
          'Only previously learned keys + this pair appear below.',
          pickVariedSequence(focusWords.length >= 6 ? focusWords : mixedWords, localIdx * 2, 16),
          targetAcc,
          targetWpm
        ),
        makeExercise(
          'ex-4',
          'mixed-words',
          'Cumulative Fluency Practice',
          'Blend new vocabulary naturally with earlier home-row words.',
          pickVariedSequence(mixedWords, localIdx * 3 + 4, 16),
          targetAcc,
          targetWpm
        ),
      ],
    };
  }

  // Stages 81–110: Multi-row synthesis across ALL 20 (Home + Top) keys
  const synthIdx = localIdx - 20; // 0..29
  const unitThemes = [
    { title: 'Left Top-Row Dexterity (Q W E R T)', keys: ['q', 'w', 'e', 'r', 't'] },
    { title: 'Right Top-Row Control (Y U I O P)', keys: ['y', 'u', 'i', 'o', 'p'] },
    { title: 'Vowel Cadence Synthesis (E I O U A)', keys: ['e', 'i', 'o', 'u', 'a'] },
    { title: 'Qu & Double-Vowel Digraph Fluency', keys: ['q', 'u', 'e', 'o', 'r'] },
    { title: 'Two-Row Phrase & Clause Rhythm', keys: ['t', 'r', 'o', 'e', 'p'] },
    { title: 'Top-to-Home Vertical Snap Endurance', keys: ['w', 'r', 'y', 'i', 'p'] },
  ];
  const theme = unitThemes[synthIdx % unitThemes.length];
  const setNum = Math.floor(synthIdx / unitThemes.length) + 1;
  const themeWords = filterWordsByKeys(CURATED_CUMULATIVE_WORDS, learnedKeys, { focusKeys: theme.keys });
  const twoRowPhrases = buildFilteredPhrases(CURATED_PHRASES_BY_TIER.topAndHome, learnedKeys, synthIdx, 4);

  return {
    stageType: isFinal ? 'Mastery Assessment' : synthIdx >= 18 ? 'Mixed Practice' : 'Word Practice',
    unitTitle: 'Two-Row Vocabulary & Phrases',
    title: isFinal
      ? 'Home & Top Row Two-Row Mastery Exam'
      : `${theme.title}${setNum > 1 ? ` — Drill ${setNum}` : ''}`,
    objective: isFinal
      ? 'Demonstrate smooth eyes-free mastery across all 20 Home and Top Row keys.'
      : `Coordinate ${theme.title.toLowerCase()} across cumulative words and multi-word phrases.`,
    keyGuidance: 'Avoid sliding the whole palm up when hitting upper keys—pivot cleanly from the knuckles.',
    newKeys: theme.keys,
    previousKeys: learnedKeys,
    learnedKeys,
    restrictedKeysMode: true,
    accuracyPriority: isFinal,
    exercises: [
      makeExercise(
        'ex-1',
        'combos',
        'Row-Jump Warm-up',
        'Warm up opposing top-row fingers smoothly.',
        buildCombinationLines(theme.keys, learnedKeys, localIdx, 3, 6),
        targetAcc,
        targetWpm
      ),
      makeExercise(
        'ex-2',
        'words',
        'Focused Two-Row Words',
        'Complete curated words emphasizing the target pattern.',
        pickVariedSequence(themeWords, localIdx * 2, 16),
        targetAcc,
        targetWpm
      ),
      makeExercise(
        'ex-3',
        'mixed-words',
        'Extended Two-Row Word Groups',
        'Build steady momentum across varied 4–8 letter words.',
        pickVariedSequence(mixedWords, localIdx * 3 + 7, 18),
        targetAcc,
        targetWpm
      ),
      makeExercise(
        'ex-4',
        isFinal ? 'mastery' : 'phrases',
        isFinal ? 'Two-Row Capstone Exam' : 'Connected Two-Row Phrases',
        'Maintain calm pace through multi-word natural phrases.',
        twoRowPhrases || pickVariedSequence(mixedWords, localIdx + 12, isFinal ? 24 : 18),
        isFinal ? Math.min(92, targetAcc + 4) : targetAcc,
        targetWpm
      ),
    ],
  };
}

function generateBottomRowStage(localIdx, globalNum, targetAcc, targetWpm) {
  const isFinal = globalNum === 160;
  const ctx = getCumulativeKeysForBottomOffset(localIdx);
  const { learnedKeys, previousKeys, newKeys, introGroup, subStep } = ctx;
  const alphaOnlyNew = newKeys.filter((k) => /^[a-z]$/.test(k));
  const punctIncluded = newKeys.some((k) => ',./'.includes(k));
  const focusWords = filterWordsByKeys(CURATED_CUMULATIVE_WORDS, learnedKeys, {
    focusKeys: alphaOnlyNew,
  });
  const mixedWords = filterWordsByKeys(CURATED_CUMULATIVE_WORDS, learnedKeys);

  // Stages 111–126: 4 stages per bottom-row group (C/N -> V/M -> B/X -> Z , . /)
  if (introGroup) {
    const labelStr = newKeys.map((k) => k.toUpperCase()).join(' ');
    const titles = [
      `Introducing ${labelStr}: Downward Reach & Recovery`,
      `Combining ${labelStr} With Home & Top Patterns`,
      `Real Words Expanding Through ${labelStr}`,
      punctIncluded ? 'Z & Lower Punctuation Synthesis (, . /)' : `${labelStr} Three-Row Word Fluency`,
    ];

    // Special handling when punctuation (, . /) is introduced at Stage 123–126
    const punctDrill = punctIncluded
      ? buildFilteredPhrases(CURATED_PHRASES_BY_TIER.fullLowercase, learnedKeys, localIdx, 3)
          .split(' ')
          .map((w, i) => (i % 6 === 5 ? `${w},` : i % 11 === 10 ? `${w}.` : w))
          .join(' ')
      : '';

    return {
      stageType: subStep === 0 ? 'Introduction' : subStep === 1 ? 'Finger Drill' : 'Word Practice',
      unitTitle: introGroup.label,
      title: titles[subStep],
      objective: `Master lower-row downward motion for ${labelStr} while preserving upper-row accuracy.`,
      keyGuidance: introGroup.guidance,
      newKeys,
      previousKeys,
      learnedKeys,
      restrictedKeysMode: true,
      accuracyPriority: subStep === 0 || subStep === 3,
      exercises: [
        makeExercise(
          'ex-1',
          'warm-up',
          'Lower-Row Warm-up',
          introGroup.guidance,
          buildStructuredKeyWarmup(newKeys, learnedKeys, localIdx, 18),
          targetAcc,
          targetWpm
        ),
        makeExercise(
          'ex-2',
          'combos',
          'Full Vertical Travel Combos',
          'Move cleanly from lower keys back to home and top row anchors.',
          buildCombinationLines(newKeys, learnedKeys, localIdx + 2, 3, 6),
          targetAcc,
          targetWpm
        ),
        makeExercise(
          'ex-3',
          'words',
          'Cumulative Lower-Row Words',
          'Real English words built exclusively from learned keys.',
          pickVariedSequence(focusWords.length >= 6 ? focusWords : mixedWords, localIdx * 2, 16),
          targetAcc,
          targetWpm
        ),
        makeExercise(
          'ex-4',
          punctIncluded ? 'phrases' : 'mixed-words',
          punctIncluded ? 'Punctuated Phrase Flow' : 'Three-Row Word Blend',
          punctIncluded
            ? 'Practice clean commas and periods without pausing.'
            : 'Integrate newly unlocked bottom-row words smoothly.',
          punctDrill || pickVariedSequence(mixedWords, localIdx * 3 + 5, 18),
          targetAcc,
          targetWpm
        ),
      ],
    };
  }

  // Stages 127–160: Full Lowercase Alphabet + Comma/Period Sentence Transition
  const synthIdx = localIdx - 16; // 0..33
  const subUnits = [
    { name: 'Bottom-to-Top Crossovers (B/M/N to E/U/Y)', focus: ['b', 'm', 'n', 'e', 'u', 'y'] },
    { name: 'Rare Letter Control (X, Z, Q, V)', focus: ['x', 'z', 'q', 'v'] },
    { name: 'Lower Punctuation Rhythm (Comma, Period, Slash)', focus: [',', '.', '/', ';'] },
    { name: 'Complete Lowercase Sentence Flow', focus: ['c', 'v', 'n', 'm', '.', ','] },
  ];
  const theme = subUnits[synthIdx % subUnits.length];
  const round = Math.floor(synthIdx / subUnits.length) + 1;
  const focusWordBank = filterWordsByKeys(CURATED_CUMULATIVE_WORDS, FULL_LOWERCASE_ALPHABET, {
    focusKeys: theme.focus.filter((k) => /^[a-z]$/.test(k)),
  });
  const phraseStr = pickVariedSequence(CURATED_PHRASES_BY_TIER.fullLowercase, synthIdx, 3);
  const sentenceStr = pickVariedSequence(FULL_LOWERCASE_SENTENCES, synthIdx, isFinal ? 4 : 3);

  return {
    stageType: isFinal ? 'Mastery Assessment' : synthIdx >= 18 ? 'Sentence Practice' : 'Mixed Practice',
    unitTitle: 'Full Alphabet & Sentence Readiness',
    title: isFinal
      ? 'Complete 26-Letter Alphabet Mastery Exam'
      : `${theme.name}${round > 1 ? ` — Set ${round}` : ''}`,
    objective: isFinal
      ? 'Prove full lowercase alphabet + basic punctuation fluency across words, phrases, and full sentences.'
      : `Refine ${theme.name.toLowerCase()} seamlessly in natural writing.`,
    keyGuidance: 'Curl lower-row fingers gently underneath rather than sliding your wrist backward.',
    newKeys: theme.focus,
    previousKeys: learnedKeys,
    learnedKeys,
    restrictedKeysMode: true,
    accuracyPriority: isFinal,
    exercises: [
      makeExercise(
        'ex-1',
        'combos',
        'Three-Row Transition Warm-up',
        'Connect lower, home, and upper reaches evenly.',
        buildCombinationLines(theme.focus, FULL_LOWERCASE_ALPHABET, localIdx, 3, 6),
        targetAcc,
        targetWpm
      ),
      makeExercise(
        'ex-2',
        'words',
        'Targeted Alphabet Words',
        'Build smoothness on tricky cross-row vocabulary.',
        pickVariedSequence(focusWordBank, localIdx * 2, 16),
        targetAcc,
        targetWpm
      ),
      makeExercise(
        'ex-3',
        'phrases',
        'Fluent Lowercase Phrases',
        'Read ahead by full phrases rather than single characters.',
        phraseStr,
        targetAcc,
        targetWpm
      ),
      makeExercise(
        'ex-4',
        isFinal ? 'mastery' : 'sentences',
        isFinal ? 'Full Alphabet Capstone' : 'Sentence Application',
        'Close cleanly on periods with zero pause before starting the next sentence.',
        sentenceStr,
        isFinal ? Math.min(92, targetAcc + 4) : targetAcc,
        targetWpm
      ),
    ],
  };
}

function generateHigherSectionStage(section, localIdx, globalNum, targetAcc, targetWpm) {
  const sid = section.id;
  const isFinal = globalNum === section.endStage;
  const learnedFullAlpha = [...FULL_LOWERCASE_ALPHABET, ';', ',', '.', '/'];

  if (sid === 'all-rows-mixed') {
    const unitAngles = [
      { name: 'Opposite-Hand Alternation Flow', focus: ['a', 'e', 'i', 'o', 'u', 'n', 'r', 't'] },
      { name: 'Same-Finger Transition Avoidance', focus: ['d', 'e', 'c', 'k', 'i', ','] },
      { name: 'Outer Pinky Stamina (A Q Z P ; /)', focus: ['a', 'q', 'z', 'p', ';', '/'] },
      { name: 'Ring-Finger Clarity (S W X L O .)', focus: ['s', 'w', 'x', 'l', 'o', '.'] },
    ];
    const angle = unitAngles[localIdx % unitAngles.length];
    const cycle = Math.floor(localIdx / unitAngles.length) + 1;
    const words = filterWordsByKeys(CURATED_CUMULATIVE_WORDS, FULL_LOWERCASE_ALPHABET, {
      focusKeys: angle.focus.filter((k) => /^[a-z]$/.test(k)),
    });
    return {
      stageType: isFinal ? 'Mastery Assessment' : localIdx % 2 === 0 ? 'Mixed Practice' : 'Phrase Practice',
      unitTitle: 'Alphabet Cross-Row Mechanics',
      title: isFinal ? 'Three-Row Speed & Rhythm Exam' : `${angle.name} #${cycle}`,
      objective: 'Eliminate awkward vertical jumps between bottom and top rows in natural prose.',
      keyGuidance: 'Maintain light wrist alignment so same-finger shifts (like DE or JU) stay quick and clean.',
      newKeys: angle.focus,
      previousKeys: learnedFullAlpha,
      learnedKeys: learnedFullAlpha,
      restrictedKeysMode: true,
      accuracyPriority: isFinal,
      exercises: [
        makeExercise('ex-1', 'combos', 'Vertical Pattern Warm-up', 'Focus on crisp cross-row finger travel.', buildCombinationLines(angle.focus, FULL_LOWERCASE_ALPHABET, localIdx, 4, 6), targetAcc, targetWpm),
        makeExercise('ex-2', 'words', 'Cross-Row Vocabulary', 'Type focused word sequences smoothly.', pickVariedSequence(words, localIdx * 2, 18), targetAcc, targetWpm),
        makeExercise('ex-3', 'phrases', 'Extended Phrase Flow', 'Connect phrases continuously.', pickVariedSequence(CURATED_PHRASES_BY_TIER.fullLowercase, localIdx, 4), targetAcc, targetWpm),
        makeExercise('ex-4', isFinal ? 'mastery' : 'sentences', isFinal ? 'Three-Row Exam Passage' : 'Multi-Sentence Flow', 'Sustain steady speed and clean periods.', pickVariedSequence(FULL_LOWERCASE_SENTENCES, localIdx * 2, isFinal ? 5 : 4), isFinal ? 90 : targetAcc, targetWpm),
      ],
    };
  }

  if (sid === 'basic-words-sentences') {
    const modules = [
      'Everyday Core Vocabulary & Linking Phrases',
      'Balanced Two-Hand Sentence Pacing',
      'Multi-Sentence Story Continuity',
      'Sustained Rhythm Without Stuttering',
    ];
    const modName = modules[localIdx % modules.length];
    const setNum = Math.floor(localIdx / modules.length) + 1;
    return {
      stageType: isFinal ? 'Mastery Assessment' : localIdx % 2 === 0 ? 'Sentence Practice' : 'Word Practice',
      unitTitle: 'Words, Phrases & Complete Sentences',
      title: isFinal ? 'Sentence Fluency & Pacing Capstone' : `${modName} — Part ${setNum}`,
      objective: 'Transition from word-by-word reading to multi-sentence sight-reading fluency.',
      keyGuidance: 'Keep your eyes two to three words ahead of your active keystroke.',
      newKeys: ['all-letters', ',', '.'],
      previousKeys: learnedFullAlpha,
      learnedKeys: learnedFullAlpha,
      restrictedKeysMode: false,
      accuracyPriority: isFinal,
      exercises: [
        makeExercise('ex-1', 'words', 'High-Frequency Word Bank', 'Build instant visual word recognition.', pickVariedSequence(CURATED_CUMULATIVE_WORDS.slice(120), localIdx * 3, 20), targetAcc, targetWpm),
        makeExercise('ex-2', 'phrases', 'Phrase Grouping Drill', 'Group related phrases smoothly in breath rhythm.', pickVariedSequence(CURATED_PHRASES_BY_TIER.fullLowercase, localIdx * 2, 4), targetAcc, targetWpm),
        makeExercise('ex-3', 'sentences', 'Multi-Sentence Writing', 'Type 5 full sentences with clean cadence.', pickVariedSequence(FULL_LOWERCASE_SENTENCES, localIdx, 5), targetAcc, targetWpm),
        makeExercise('ex-4', isFinal ? 'mastery' : 'sentences', isFinal ? 'Section 5 Mastery Passage' : 'Endurance Sentence Run', 'Close smoothly at target accuracy.', pickVariedSequence(FULL_LOWERCASE_SENTENCES, localIdx + 7, isFinal ? 6 : 4), isFinal ? 91 : targetAcc, targetWpm),
      ],
    };
  }

  if (sid === 'capitals-shift') {
    const units = [
      { name: 'Left Shift for Right-Hand Capitals (H J K L Y U I O P N M)', keys: ['ShiftLeft', 'H', 'J', 'K', 'L', 'Y', 'U', 'I', 'O'] },
      { name: 'Right Shift for Left-Hand Capitals (A S D F G Q W E R T Z X C V B)', keys: ['ShiftRight', 'A', 'S', 'D', 'F', 'Q', 'W', 'E', 'R', 'T'] },
      { name: 'Proper Nouns, Cities & Days of the Week', keys: ['Shift', 'Tokyo', 'Monday', 'Hana'] },
      { name: 'PascalCase Identifiers & Acronyms (API, JSON, KeyPilot)', keys: ['Shift', 'A–Z'] },
    ];
    const u = units[localIdx % units.length];
    const cycle = Math.floor(localIdx / units.length) + 1;
    const capLearned = [...learnedFullAlpha, 'Shift', 'A–Z'];
    return {
      stageType: isFinal ? 'Mastery Assessment' : 'Character Practice',
      unitTitle: 'Shift Coordination & Capitalization',
      title: isFinal ? 'Opposite-Hand Shift Mastery Exam' : `${u.name.split('(')[0].trim()} — Stage ${cycle}`,
      objective: 'Hold opposite-hand Shift cleanly, tap the capital key, and release without trailing uppercase letters.',
      keyGuidance: 'Always press Shift with the hand OPPOSITE the capital letter to keep your typing hand relaxed.',
      newKeys: u.keys,
      previousKeys: learnedFullAlpha,
      learnedKeys: capLearned,
      restrictedKeysMode: false,
      accuracyPriority: isFinal,
      exercises: [
        makeExercise('ex-1', 'warm-up', 'Opposite-Hand Shift Drill', 'Tap single and paired capitalized starters cleanly.', pickVariedSequence(CAPITAL_SHIFT_PHRASES, localIdx, 3), targetAcc, targetWpm),
        makeExercise('ex-2', 'phrases', 'Proper Noun Flow', 'Switch cleanly between lowercase prose and capitalized names.', pickVariedSequence(CAPITAL_SHIFT_PHRASES, localIdx + 4, 4), targetAcc, targetWpm),
        makeExercise('ex-3', 'sentences', 'Capitalized Sentences', 'Maintain natural speed across full capitalized sentences.', pickVariedSequence(ALL_CAPITAL_SENTENCES, localIdx, 4), targetAcc, targetWpm),
        makeExercise('ex-4', isFinal ? 'mastery' : 'paragraphs', isFinal ? 'Shift & Capitals Exam' : 'Narrative Capitalization', 'Keep every sentence opener crisp without pauses.', ALL_PROSE_PARAGRAPHS[(localIdx + Math.floor(localIdx / 20)) % ALL_PROSE_PARAGRAPHS.length], isFinal ? 92 : targetAcc, targetWpm),
      ],
    };
  }

  if (sid === 'common-combinations') {
    const keys = Object.keys(COMMON_COMBO_WORDS);
    const combo = keys[localIdx % keys.length];
    const round = Math.floor(localIdx / keys.length) + 1;
    const comboBank = COMMON_COMBO_WORDS[combo];
    const comboLearned = [...learnedFullAlpha, 'Shift', 'A–Z'];
    const matchingSentences = ALL_CAPITAL_SENTENCES.filter((s) => s.toLowerCase().includes(combo));
    return {
      stageType: isFinal ? 'Mastery Assessment' : 'Common Patterns',
      unitTitle: 'English Bigram & Suffix Fluency',
      title: isFinal ? 'High-Frequency Combinations Exam' : `"${combo.toUpperCase()}" Cluster Mastery — Level ${round}`,
      objective: `Execute "${combo}" letter sequences as a single smooth reflex rather than isolated letters.`,
      keyGuidance: `Preview the entire "${combo}" cluster before pressing its first letter.`,
      newKeys: [combo, ...combo.split('')],
      previousKeys: comboLearned,
      learnedKeys: comboLearned,
      restrictedKeysMode: false,
      accuracyPriority: isFinal,
      exercises: [
        makeExercise('ex-1', 'combos', `"${combo}" Reflex Warm-up`, 'Repeat core cluster rhythm cleanly.', buildStructuredKeyWarmup(combo.split(''), FULL_LOWERCASE_ALPHABET, localIdx, 16), targetAcc, targetWpm),
        makeExercise('ex-2', 'words', `"${combo}" Word Bank`, 'Type authentic English words sharing this cluster.', pickVariedSequence(comboBank, localIdx * 2, 16), targetAcc, targetWpm),
        makeExercise('ex-3', 'sentences', 'Contextual Sentences', 'Apply this pattern inside full natural sentences.', pickVariedSequence(matchingSentences.length >= 2 ? matchingSentences : ALL_CAPITAL_SENTENCES, localIdx, 4), targetAcc, targetWpm),
        makeExercise('ex-4', isFinal ? 'mastery' : 'paragraphs', isFinal ? 'Combinations Final Exam' : 'Cluster Paragraph Check', 'Sustain steady burst speed through multi-clause writing.', ALL_PROSE_PARAGRAPHS[(localIdx + 2) % ALL_PROSE_PARAGRAPHS.length], isFinal ? 92 : targetAcc, targetWpm),
      ],
    };
  }

  if (sid === 'number-row') {
    const stepModules = [
      { name: 'Left Top Digits (1 2 3 4 5)', keys: ['1', '2', '3', '4', '5'] },
      { name: 'Right Top Digits (6 7 8 9 0)', keys: ['6', '7', '8', '9', '0'] },
      { name: 'Full Number Row & Dates (0–9)', keys: ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0'] },
      { name: 'Schedules, Clocks & Measurements', keys: ['0–9', ':', '-', '.'] },
      { name: 'Telemetry Codes & Mixed Numeric Prose', keys: ['0–9', '-', '.'] },
    ];
    const modIdx = localIdx < 25 ? Math.floor(localIdx / 5) : 3 + (localIdx % 2);
    const mod = stepModules[modIdx];
    const numInMod = localIdx < 25 ? (localIdx % 5) + 1 : Math.floor((localIdx - 25) / 2) + 6;
    const numLearned = [...learnedFullAlpha, 'Shift', 'A–Z', '0–9', ':', '-'];
    return {
      stageType: isFinal ? 'Mastery Assessment' : 'Number Practice',
      unitTitle: 'Top Number Row & Data Entry',
      title: isFinal ? 'Number Row & Telemetry Exam' : `${mod.name.split('(')[0].trim()} — Drill ${numInMod}`,
      objective: 'Reach cleanly to top-row digits and return immediately to home-row prose without looking down.',
      keyGuidance: 'Anchor your pinkies and reach vertically upward with the assigned finger for 1–0.',
      newKeys: mod.keys,
      previousKeys: [...learnedFullAlpha, 'Shift', 'A–Z'],
      learnedKeys: numLearned,
      restrictedKeysMode: false,
      accuracyPriority: true,
      exercises: [
        makeExercise('ex-1', 'warm-up', 'Digit Reach Warm-up', 'Build confident vertical finger distance to top numbers.', buildStructuredKeyWarmup(mod.keys.filter((k) => k.length === 1), ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0'], localIdx, 18), targetAcc, targetWpm),
        makeExercise('ex-2', 'combos', 'Numeric Sequences & Codes', 'Practice structured timestamps and 3-digit codes.', buildCombinationLines(['1', '2', '3', '4', '5', '6', '7', '8', '9', '0'], ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0'], localIdx, 3, 6), targetAcc, targetWpm),
        makeExercise('ex-3', 'sentences', 'Numbers in Real Context', 'Blend digits seamlessly inside clean English sentences.', pickVariedSequence(ALL_NUMBER_SENTENCES, localIdx, 4), targetAcc, targetWpm),
        makeExercise('ex-4', isFinal ? 'mastery' : 'sentences', isFinal ? 'Numeric Precision Exam' : 'Mixed Telemetry Log', 'Finish with high accuracy across dates, times, and figures.', pickVariedSequence(ALL_NUMBER_SENTENCES, localIdx + 3, isFinal ? 5 : 4), isFinal ? 92 : targetAcc, targetWpm),
      ],
    };
  }

  if (sid === 'symbols-punctuation') {
    const symGroups = [
      { name: 'Quotes, Colons & Slashes (\' " : ; /)', keys: ["'", '"', ':', ';', '/'] },
      { name: 'Hyphens, Underscores & Math (- _ + =)', keys: ['-', '_', '+', '='] },
      { name: 'Brackets, Braces & Angles (( ) [ ] { })', keys: ['(', ')', '[', ']', '{', '}'] },
      { name: 'Shifted Number Symbols (! @ # $ % ^ & *)', keys: ['!', '@', '#', '$', '%', '&', '*'] },
      { name: 'Technical Syntax & Config Punctuation', keys: ['!', '@', '#', '$', '%', '&', '*', '(', ')', '{', '}'] },
    ];
    const sg = symGroups[localIdx % symGroups.length];
    const cycle = Math.floor(localIdx / symGroups.length) + 1;
    const symLearned = [...learnedFullAlpha, 'Shift', 'A–Z', '0–9', ...sg.keys];
    return {
      stageType: isFinal ? 'Mastery Assessment' : localIdx % 2 === 0 ? 'Symbol Practice' : 'Punctuation Practice',
      unitTitle: 'Punctuation & Technical Symbols',
      title: isFinal ? 'Symbols & Punctuation Mastery Exam' : `${sg.name.split('(')[0].trim()} — Drill ${cycle}`,
      objective: 'Master shifted symbols, brackets, currency signs, and punctuation without breaking rhythm.',
      keyGuidance: 'Use your opposite pinky on Shift for upper symbols and bracket pairs.',
      newKeys: sg.keys,
      previousKeys: [...learnedFullAlpha, 'Shift', 'A–Z', '0–9'],
      learnedKeys: symLearned,
      restrictedKeysMode: false,
      accuracyPriority: true,
      exercises: [
        makeExercise('ex-1', 'warm-up', 'Symbol Finger Orientation', 'Pair each symbol cleanly with its opposite Shift key.', buildStructuredKeyWarmup(sg.keys, sg.keys, localIdx, 16), targetAcc, targetWpm),
        makeExercise('ex-2', 'combos', 'Real Token Drills', 'Type realistic tags, config properties, and expressions.', pickVariedSequence(SYMBOL_TOKENS, localIdx * 2, 12), targetAcc, targetWpm),
        makeExercise('ex-3', 'sentences', 'Punctuated Real Sentences', 'Mix prose with quotations, symbols, and brackets.', pickVariedSequence(CURATED_SYMBOL_SENTENCES, localIdx, 3), targetAcc, targetWpm),
        makeExercise('ex-4', isFinal ? 'mastery' : 'sentences', isFinal ? 'Symbol Precision Exam' : 'Mixed Technical Prose', 'Hold 90%+ accuracy across complex shifted characters.', pickVariedSequence(CURATED_SYMBOL_SENTENCES, localIdx + 2, isFinal ? 4 : 3), isFinal ? 93 : targetAcc, targetWpm),
      ],
    };
  }

  if (sid === 'intermediate-typing') {
    const s = pickVariedSequence(ALL_CAPITAL_SENTENCES, localIdx, 3);
    const n = pickVariedSequence(ALL_NUMBER_SENTENCES, localIdx, 3);
    const p1 = ALL_PROSE_PARAGRAPHS[localIdx % ALL_PROSE_PARAGRAPHS.length];
    const p2 = ALL_PROSE_PARAGRAPHS[(localIdx + 4) % ALL_PROSE_PARAGRAPHS.length];
    return {
      stageType: isFinal ? 'Mastery Assessment' : 'Mixed Practice',
      unitTitle: 'Multi-Clause Fluency & Integration',
      title: isFinal ? 'Intermediate Multi-Skill Exam' : `Integrated Fluency Workshop #${localIdx + 1}`,
      objective: 'Sustain balanced WPM when mixing prose, capitalization, numbers, and punctuation across paragraphs.',
      keyGuidance: 'Keep breathing steady across sentence boundaries and long multi-clause phrases.',
      newKeys: ['A–Z', '0–9', ',.;:'],
      previousKeys: ['Full Keyboard'],
      learnedKeys: ['Full Keyboard'],
      restrictedKeysMode: false,
      accuracyPriority: isFinal,
      exercises: [
        makeExercise('ex-1', 'sentences', 'Mixed Capital & Flow Sentences', 'Warm up phrasing and Shift rhythm.', s, targetAcc, targetWpm),
        makeExercise('ex-2', 'sentences', 'Numeric & Precision Clauses', 'Integrate real numbers and figures seamlessly.', n, targetAcc, targetWpm),
        makeExercise('ex-3', 'paragraphs', 'Structured Paragraph Run', 'Sustain steady pacing across a full multi-sentence paragraph.', p1, targetAcc, targetWpm),
        makeExercise('ex-4', isFinal ? 'mastery' : 'paragraphs', isFinal ? 'Intermediate Capstone Exam' : 'Extended Fluency Passage', 'Maintain accuracy above 90% through completion.', isFinal ? `${p1} ${p2}` : p2, isFinal ? 93 : targetAcc, targetWpm),
      ],
    };
  }

  if (sid === 'advanced-paragraphs') {
    const p1 = ALL_PROSE_PARAGRAPHS[(localIdx + Math.floor(localIdx / 20)) % ALL_PROSE_PARAGRAPHS.length];
    const p2 = ALL_PROSE_PARAGRAPHS[(localIdx + 5 + Math.floor(localIdx / 20) * 2) % ALL_PROSE_PARAGRAPHS.length];
    const sym = pickVariedSequence(CURATED_SYMBOL_SENTENCES, localIdx, 2);
    const focusAreas = ['Narrative Endurance', 'Technical Documentation', 'Editorial Precision', 'Ergonomic Marathon'];
    const focusName = focusAreas[localIdx % focusAreas.length];
    return {
      stageType: isFinal ? 'Mastery Assessment' : 'Paragraph Practice',
      unitTitle: 'Multi-Paragraph Domain Mastery',
      title: isFinal ? 'Advanced Paragraphs Final Exam' : `${focusName} — Passage #${localIdx + 1}`,
      objective: 'Maintain crisp posture, high accuracy, and steady speed over extended multi-paragraph passages.',
      keyGuidance: 'Relax hands between paragraphs and avoid rushing complex punctuation clusters.',
      newKeys: ['Full Keyboard'],
      previousKeys: ['Full Keyboard'],
      learnedKeys: ['Full Keyboard'],
      restrictedKeysMode: false,
      accuracyPriority: isFinal || localIdx % 2 === 1,
      exercises: [
        makeExercise('ex-1', 'sentences', 'Technical Context Primer', 'Prime complex punctuation and proper nouns.', sym, targetAcc, targetWpm),
        makeExercise('ex-2', 'paragraphs', 'Primary Domain Paragraph', 'Focus on smooth cadence from first word to period.', p1, targetAcc, targetWpm),
        makeExercise('ex-3', 'paragraphs', 'Secondary Domain Paragraph', 'Preserve endurance without sacrificing precision.', p2, targetAcc, targetWpm),
        makeExercise('ex-4', isFinal ? 'mastery' : 'paragraphs', isFinal ? 'Long Passage Exam' : 'Synthesis Endurance Passage', 'Complete extended two-paragraph prose cleanly.', `${p1} ${p2}`, isFinal ? 94 : targetAcc, targetWpm),
      ],
    };
  }

  // Chapter 12: speed-accuracy-mastery (Stages 551–684 — 134 progressive mastery stages!)
  const isFinalCapstone = globalNum === 684;
  const subTrackIdx = globalNum - 551; // 0..133
  const trackUnit =
    subTrackIdx < 35
      ? 'Speed Development Sprints'
      : subTrackIdx < 70
      ? 'Accuracy Gauntlet Mastery'
      : subTrackIdx < 105
      ? 'Real-World Technical & Prose Synthesis'
      : 'Apex Long-Form Endurance Trials';

  const isSpeedFocus = subTrackIdx % 2 === 0 && !isFinal && !isFinalCapstone;
  const milestoneExam =
    globalNum === 600 ||
    globalNum === 620 ||
    globalNum === 645 ||
    globalNum === 670 ||
    isFinalCapstone;

  const p1 = ALL_PROSE_PARAGRAPHS[subTrackIdx % ALL_PROSE_PARAGRAPHS.length];
  const p2 = ALL_PROSE_PARAGRAPHS[(subTrackIdx + 6) % ALL_PROSE_PARAGRAPHS.length];
  const p3 = ALL_PROSE_PARAGRAPHS[(subTrackIdx + 11) % ALL_PROSE_PARAGRAPHS.length];
  const symLine = pickVariedSequence(CURATED_SYMBOL_SENTENCES, subTrackIdx, 2);
  const numLine = pickVariedSequence(ALL_NUMBER_SENTENCES, subTrackIdx, 3);

  const stageTitle = isFinalCapstone
    ? 'Grand KeyPilot 684 Academy Capstone Exam'
    : milestoneExam
    ? `Stage ${globalNum} Academy Mastery Checkpoint`
    : `${trackUnit.split(' ')[0]} ${isSpeedFocus ? 'Flow' : 'Precision'} Trial #${subTrackIdx + 1}`;

  return {
    stageType: milestoneExam ? 'Mastery Assessment' : isSpeedFocus ? 'Speed Challenge' : 'Accuracy Challenge',
    unitTitle: trackUnit,
    title: stageTitle,
    objective: isFinalCapstone
      ? 'Demonstrate complete command of speed, 96%+ precision, numbers, symbols, and long-form prose across the final capstone.'
      : isSpeedFocus
      ? 'Push sustained WPM cleanly across multi-paragraph passages without accuracy drops.'
      : 'Hold ultra-clean precision on dense real-world sentences, digits, and technical syntax.',
    keyGuidance: 'Maintain calm breathing and eyes-ahead phrasing through every line of this mastery run.',
    newKeys: ['Full Keyboard', 'Mastery'],
    previousKeys: ['Full Keyboard'],
    learnedKeys: ['Full Keyboard'],
    restrictedKeysMode: false,
    accuracyPriority: !isSpeedFocus || milestoneExam,
    exercises: [
      makeExercise('ex-1', 'timed-sprint', 'High-Pace Warm-up', 'Activate brisk balanced cadence across real words & clusters.', `${numLine} ${symLine}`, targetAcc, targetWpm),
      makeExercise('ex-2', 'paragraphs', 'Part I — Primary Passage', 'Sustain target WPM with minimal Backspace corrections.', p1, targetAcc, targetWpm),
      makeExercise('ex-3', 'paragraphs', 'Part II — Extended Synthesis', 'Transition cleanly across longer sentences and numerals.', p2, targetAcc, targetWpm),
      makeExercise('ex-4', milestoneExam ? 'mastery' : 'paragraphs', milestoneExam ? 'Mastery Verification Passage' : 'Part III — Endurance Close', 'Deliver top-tier consistency to clear this mastery trial.', milestoneExam || subTrackIdx >= 70 ? `${p2} ${p3}` : p3, milestoneExam ? Math.min(96, targetAcc + 1) : targetAcc, targetWpm),
    ],
  };
}

function generateStageContent(section, localIdx, globalNum, targetAcc, targetWpm) {
  if (section.id === 'intro-home-row') {
    return generateHomeRowStage(localIdx, globalNum, targetAcc, targetWpm);
  }
  if (section.id === 'top-row') {
    return generateTopRowStage(localIdx, globalNum, targetAcc, targetWpm);
  }
  if (section.id === 'bottom-row') {
    return generateBottomRowStage(localIdx, globalNum, targetAcc, targetWpm);
  }
  return generateHigherSectionStage(section, localIdx, globalNum, targetAcc, targetWpm);
}

function buildAllStages() {
  const stages = [];

  for (const section of CURRICULUM_SECTIONS) {
    const count = section.endStage - section.startStage + 1;
    for (let i = 0; i < count; i++) {
      const stageNumber = section.startStage + i;
      const id = `stage-${String(stageNumber).padStart(3, '0')}`;

      const effectiveCount = section.id === 'speed-accuracy-mastery' ? 50 : count;
      const progressRatio =
        stageNumber <= 600
          ? effectiveCount > 1
            ? Math.min(1, i / (effectiveCount - 1))
            : 1
          : (stageNumber - 600) / 84;
      const wpmBoost =
        stageNumber <= 600
          ? Math.round(progressRatio * 8)
          : 6 + Math.round(progressRatio * 6);
      const recommendedWpm = Math.round(section.baseWpm + wpmBoost);
      const preliminaryMastery = stageNumber === section.endStage || stageNumber === 620 || stageNumber === 645 || stageNumber === 670;
      const requiredAccuracy = preliminaryMastery
        ? Math.min(96, section.baseAccuracy + 4)
        : section.baseAccuracy;

      const content = generateStageContent(section, i, stageNumber, requiredAccuracy, recommendedWpm);
      const isMasteryExam = content.stageType === 'Mastery Assessment';
      const exercises = Array.isArray(content.exercises) ? content.exercises : [];
      const combinedText = exercises.map((e) => e.text).join(' ').trim();
      const totalChars = combinedText.length;
      const estimatedMinutes = Math.max(
        1,
        Math.min(8, Math.ceil(totalChars / Math.max(45, recommendedWpm * 4)))
      );
      const xpReward = isMasteryExam ? 45 : stageNumber > 500 ? 40 : stageNumber > 200 ? 35 : 30;

      stages.push({
        id,
        stageNumber,
        sectionId: section.id,
        sectionTitle: section.title,
        unitTitle: content.unitTitle || section.title,
        difficulty: isMasteryExam ? 'Mastery' : section.difficulty,
        stageType: content.stageType,
        title: content.title,
        objective: content.objective,
        keyGuidance: content.keyGuidance || section.description,
        newKeys: content.newKeys || section.keys,
        previousKeys: content.previousKeys || [],
        learnedKeys: content.learnedKeys || section.keys,
        targetKeys: content.newKeys || section.keys,
        restrictedKeysMode: Boolean(content.restrictedKeysMode),
        exercises,
        exerciseText: combinedText,
        totalChars,
        estimatedMinutes,
        xpReward,
        recommendedWpm,
        requiredAccuracy,
        accuracyPriority: Boolean(content.accuracyPriority),
        completionRule: {
          minAccuracy: requiredAccuracy,
          minWpm: content.accuracyPriority ? 0 : Math.max(5, Math.floor(recommendedWpm * 0.7)),
          requireAllExercises: true,
        },
        unlockRequirement:
          stageNumber === 1 ? null : `stage-${String(stageNumber - 1).padStart(3, '0')}`,
      });
    }
  }

  return stages;
}

export const ALL_STAGES = buildAllStages();

export function getStageById(stageId) {
  return ALL_STAGES.find((s) => s.id === stageId) || null;
}

export function getStagesBySection(sectionId) {
  return ALL_STAGES.filter((s) => s.sectionId === sectionId);
}

export function getNextStage(currentStageId) {
  const idx = ALL_STAGES.findIndex((s) => s.id === currentStageId);
  if (idx === -1 || idx + 1 >= ALL_STAGES.length) return null;
  return ALL_STAGES[idx + 1];
}

export function isStageUnlocked(stage, stageProgress = {}, stageUnlocks = {}) {
  if (!stage) return false;
  if (stage.stageNumber === 1) return true;
  if (stageUnlocks[stage.id]) return true;
  if (stageProgress[stage.id]?.completed) return true;
  if (stage.unlockRequirement && stageProgress[stage.unlockRequirement]?.completed) {
    return true;
  }
  return false;
}
