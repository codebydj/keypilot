import { CURRICULUM_SECTIONS, TOTAL_CURRICULUM_STAGES } from './sections.js';
import {
  HOME_ROW_ALL,
  TOP_ROW_ALL,
  ALL_THREE_ROWS_KEYS,
  FULL_LOWERCASE_ALPHABET,
  isTextPermittedByKeys,
  filterWordsByKeys,
  buildNoSpacePairExercises,
  buildPairLearnExercises,
  buildPairReviewExercises,
  buildPatternTokens,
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
  CURATED_CH6_SENTENCES,
  CURATED_REAL_WORLD_PARAGRAPHS,
} from './curriculumContentBank.js';
import { SYMBOL_TOKENS, ADVANCED_PARAGRAPHS } from './advanced/wordBanks.js';
import { COMMON_COMBO_WORDS, INTERMEDIATE_SENTENCES, NUMBER_PHRASES, CAPITAL_SHIFT_PHRASES } from './intermediate/wordBanks.js';

export { CURRICULUM_SECTIONS, TOTAL_CURRICULUM_STAGES };

const ALL_PROSE_PARAGRAPHS = [...CURATED_REAL_WORLD_PARAGRAPHS, ...ADVANCED_PARAGRAPHS];
const ALL_CAPITAL_SENTENCES = [...CURATED_CAP_SENTENCES, ...INTERMEDIATE_SENTENCES];
const ALL_NUMBER_SENTENCES = [...CURATED_NUMBER_SENTENCES, ...NUMBER_PHRASES];

function makeExercise(id, type, label, instructions, text, targetAccuracy, targetWpm, { preserveTab = false } = {}) {
  const cleaned = preserveTab
    ? String(text || '').replace(/ +/g, ' ').trim()
    : String(text || '').replace(/\s+/g, ' ').trim();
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

function clampTextLength(text, minLen = 40, maxLen = 78, { preserveTab = false } = {}) {
  let out = preserveTab ? String(text || '').replace(/ +/g, ' ').trim() : String(text || '').replace(/\s+/g, ' ').trim();
  if (out.length > maxLen) {
    const cut = out.slice(0, maxLen);
    const lastSep = Math.max(cut.lastIndexOf(' '), cut.lastIndexOf('\t'));
    out = lastSep >= minLen ? cut.slice(0, lastSep).trim() : cut.trim();
  }
  return out;
}

function makeLearnExercises(drill, mix, targetAccuracy, targetWpm, { preserveTab = false } = {}) {
  return [
    makeExercise('ex-1', 'warm-up', 'Single Keys', 'Focus on one clean keystroke at a time.', drill, targetAccuracy, targetWpm, { preserveTab }),
    makeExercise('ex-2', 'combos', 'Mixed', 'Alternate smoothly between the two new keys.', mix, targetAccuracy, targetWpm, { preserveTab }),
  ];
}

function makeWordsOrPatternsExercise(learnedKeys, focusKeys, variant, targetAcc, targetWpm, fallbackPool = null) {
  const realWords = filterWordsByKeys(CURATED_CUMULATIVE_WORDS, learnedKeys, {
    focusKeys,
    minLen: 2,
    maxLen: 9,
  });
  if (realWords.length >= 6) {
    const selected = [];
    let len = 0;
    const stride = realWords.length > 5 ? 3 : 1;
    for (let i = 0; i < 18 && len < 130; i++) {
      const w = realWords[(variant * 5 + i * stride) % realWords.length];
      if (selected.length > 0 && selected[selected.length - 1] === w) continue;
      if (len + w.length + 1 > 145) break;
      selected.push(w);
      len += w.length + 1;
    }
    const text = selected.join(' ');
    if (text.length >= 40) {
      return makeExercise(
        'ex-3',
        'words',
        'Real Words',
        'Type real dictionary words using only your learned keys.',
        clampTextLength(text, 40, 78),
        targetAcc,
        targetWpm
      );
    }
  }

  const patternPool = fallbackPool || learnedKeys;
  const patternText = clampTextLength(buildPatternTokens(patternPool, variant + 5, 14), 40, 78);
  return makeExercise(
    'ex-3',
    'combos',
    'Patterns',
    'Build clean muscle memory across short alternating key patterns.',
    patternText,
    targetAcc,
    targetWpm
  );
}

function makeThreeExercises({ drill, mix, third, thirdType = 'combos', thirdLabel = 'Patterns', thirdDesc = 'Short alternating patterns using learned keys.', targetAcc, targetWpm, preserveTab = false, maxLen = 78 }) {
  return [
    makeExercise('ex-1', 'warm-up', 'Drill', 'Focus on steady finger placement and clean key releases.', clampTextLength(drill, 40, maxLen, { preserveTab }), targetAcc, targetWpm, { preserveTab }),
    makeExercise('ex-2', 'combos', 'Mix', 'Blend combinations smoothly without looking down.', clampTextLength(mix, 40, maxLen, { preserveTab }), targetAcc, targetWpm, { preserveTab }),
    makeExercise('ex-3', thirdType, thirdLabel, thirdDesc, clampTextLength(third, 40, maxLen, { preserveTab }), targetAcc, targetWpm, { preserveTab }),
  ];
}

// ---------------------------------------------------------------------------
// CHAPTER 1: HOME ROW (Stages 1–23)
// ---------------------------------------------------------------------------
function generateHomeRowStage(localIdx, globalNum, targetAcc) {
  const targetWpm = 0;
  const acc = globalNum === 23 ? 85 : Math.min(84, targetAcc);

  if (globalNum === 1) {
    return {
      isInfoStage: true,
      stageType: 'Guide',
      unitTitle: 'Posture & Anchors',
      title: 'Posture and F and J Bumps',
      objective: 'Sit upright with relaxed shoulders, rest your index fingers on the raised F and J bumps, and curl A S D F / J K L ; lightly.',
      keyGuidance: 'Feel the tactile ridges on F and J without looking down. Keep wrists floating naturally rather than resting hard on the desk.',
      newKeys: ['f', 'j'],
      previousKeys: [],
      learnedKeys: ['f', 'j'],
      restrictedKeysMode: true,
      accuracyPriority: true,
      exercises: [],
    };
  }

  if (globalNum === 2) {
    const sets = buildNoSpacePairExercises('f', 'j');
    return {
      stageType: 'Learn',
      unitTitle: 'Index Anchors',
      title: 'Keys F and J',
      objective: 'Use your index fingers for F and J without Space.',
      keyGuidance: 'Keep both index fingers resting lightly on F and J.',
      newKeys: ['f', 'j'],
      previousKeys: [],
      learnedKeys: ['f', 'j'],
      restrictedKeysMode: true,
      accuracyPriority: true,
      exercises: makeLearnExercises(sets.drill, sets.mix, acc, targetWpm),
    };
  }

  if (globalNum === 3) {
    return {
      stageType: 'Learn',
      unitTitle: 'Space Bar',
      title: 'The Space Bar (with F and J)',
      objective: 'Use your thumb to press Space cleanly between F and J.',
      keyGuidance: 'Tap Space lightly without lifting fingers off F and J.',
      newKeys: [' '],
      previousKeys: ['f', 'j'],
      learnedKeys: ['f', 'j', ' '],
      restrictedKeysMode: true,
      accuracyPriority: true,
      exercises: makeLearnExercises(
        'ff jj fff jjj ff jj fff',
        'fj jf fjf jfj ffj jjf',
        acc,
        targetWpm
      ),
    };
  }

  if (globalNum === 4) {
    return {
      stageType: 'Review',
      unitTitle: 'Index Anchors',
      title: 'Review Keys F and J',
      objective: 'Reinforce smooth alternating F and J strokes with crisp Space timing.',
      keyGuidance: 'Keep both index taps balanced and unhurried.',
      newKeys: ['f', 'j'],
      previousKeys: [' '],
      learnedKeys: ['f', 'j', ' '],
      restrictedKeysMode: true,
      accuracyPriority: true,
      exercises: makeThreeExercises({
        drill: 'fff jjj ffj jjf fjf jfj fjj jff ff jj fj jf',
        mix: 'fj ffj jf jjf fjf jfj ffjj jjff fj jf fjj jff',
        third: 'jj ff jfj fjf jjf ffj jff fjj jf fj ffjj jjff',
        thirdLabel: 'Patterns',
        targetAcc: acc,
        targetWpm,
      }),
    };
  }

  if (globalNum >= 5 && globalNum <= 7) {
    const learned = ['f', 'j', 'd', 'k', ' '];
    if (globalNum === 5) {
      const sets = buildPairLearnExercises('d', 'k');
      return {
        stageType: 'Learn',
        unitTitle: 'Middle Fingers',
        title: 'Keys D and K',
        objective: 'Use your middle fingers for D and K.',
        keyGuidance: 'Keep index fingers anchored on F and J while tapping.',
        newKeys: ['d', 'k'],
        previousKeys: ['f', 'j', ' '],
        learnedKeys: learned,
        restrictedKeysMode: true,
        accuracyPriority: true,
        exercises: makeLearnExercises(sets.drill, sets.mix, acc, targetWpm),
      };
    }
    if (globalNum === 6) {
      const rev = buildPairReviewExercises('d', 'k', ['f', 'j'], 1);
      return {
        stageType: 'Review',
        unitTitle: 'Middle Fingers',
        title: 'Review Keys D and K',
        objective: 'Blend new keys D and K (~60%) with F and J (~40%) smoothly.',
        keyGuidance: 'Return smoothly between middle and index fingers without looking down.',
        newKeys: ['d', 'k'],
        previousKeys: ['f', 'j', ' '],
        learnedKeys: learned,
        restrictedKeysMode: true,
        accuracyPriority: true,
        exercises: makeThreeExercises({
          drill: rev.drill,
          mix: rev.mix,
          third: rev.patterns,
          thirdLabel: 'Patterns',
          targetAcc: acc,
          targetWpm,
        }),
      };
    }
    return {
      stageType: 'Practice',
      unitTitle: 'Four-Key Anchors',
      title: 'Practice F, J, D, and K',
      objective: 'Practice coordinated four-key combinations across F, J, D, and K.',
      keyGuidance: 'Maintain even rhythm across both hands.',
      newKeys: ['f', 'j', 'd', 'k'],
      previousKeys: ['f', 'j', 'd', 'k', ' '],
      learnedKeys: learned,
      restrictedKeysMode: true,
      accuracyPriority: true,
      exercises: makeThreeExercises({
        drill: buildPatternTokens(['f', 'j', 'd', 'k'], 1, 13),
        mix: buildPatternTokens(['d', 'k', 'f', 'j'], 4, 14),
        third: buildPatternTokens(['f', 'd', 'k', 'j'], 7, 14),
        thirdLabel: 'Patterns',
        targetAcc: acc,
        targetWpm,
      }),
    };
  }

  if (globalNum === 8) {
    const learned = ['f', 'j', 'd', 'k', ' '];
    return {
      stageType: 'Timed Drill',
      unitTitle: 'Anchor Speed Check',
      title: 'Timed Drill: Keys F, J, D, and K',
      objective: 'Type clean F, J, D, and K patterns steadily without losing finger home position.',
      keyGuidance: 'Focus on crisp keystrokes rather than rushing.',
      newKeys: ['f', 'j', 'd', 'k'],
      previousKeys: learned,
      learnedKeys: learned,
      restrictedKeysMode: true,
      accuracyPriority: true,
      exercises: [
        makeExercise('ex-1', 'timed-sprint', 'Drill', 'Steady four-key cadence.', clampTextLength(buildPatternTokens(['f', 'j', 'd', 'k'], 2, 14), 40, 78), acc, targetWpm),
        makeExercise('ex-2', 'timed-sprint', 'Mix', 'Alternating left-right groups.', clampTextLength(buildPatternTokens(['d', 'f', 'j', 'k'], 5, 14), 40, 78), acc, targetWpm),
        makeExercise('ex-3', 'timed-sprint', 'Patterns', 'Final timed accuracy run.', clampTextLength(buildPatternTokens(['k', 'j', 'd', 'f'], 8, 15), 40, 78), acc, targetWpm),
      ],
    };
  }

  if (globalNum >= 9 && globalNum <= 11) {
    const older = ['f', 'j', 'd', 'k'];
    const learned = [...older, 's', 'l', ' '];
    if (globalNum === 9) {
      const sets = buildPairLearnExercises('s', 'l');
      return {
        stageType: 'Learn',
        unitTitle: 'Ring Fingers',
        title: 'Keys S and L',
        objective: 'Use your ring fingers for S and L.',
        keyGuidance: 'Tap S and L softly without tensing other fingers.',
        newKeys: ['s', 'l'],
        previousKeys: [...older, ' '],
        learnedKeys: learned,
        restrictedKeysMode: true,
        accuracyPriority: true,
        exercises: makeLearnExercises(sets.drill, sets.mix, acc, targetWpm),
      };
    }
    if (globalNum === 10) {
      const rev = buildPairReviewExercises('s', 'l', older, 2);
      return {
        stageType: 'Review',
        unitTitle: 'Ring Fingers',
        title: 'Review Keys S and L',
        objective: 'Combine new keys S and L (~60%) with F, J, D, and K (~40%).',
        keyGuidance: 'Keep pinky and index fingers calm while ring fingers tap.',
        newKeys: ['s', 'l'],
        previousKeys: [...older, ' '],
        learnedKeys: learned,
        restrictedKeysMode: true,
        accuracyPriority: true,
        exercises: makeThreeExercises({
          drill: rev.drill,
          mix: rev.mix,
          third: rev.patterns,
          thirdLabel: 'Patterns',
          targetAcc: acc,
          targetWpm,
        }),
      };
    }
    return {
      stageType: 'Practice',
      unitTitle: 'Six-Key Home Row',
      title: 'Practice S, L, D, K, F, and J',
      objective: 'Build balanced coordination across all six learned home keys.',
      keyGuidance: 'Keep tempo even across middle, ring, and index fingers.',
      newKeys: ['s', 'l', 'd', 'k', 'f', 'j'],
      previousKeys: learned,
      learnedKeys: learned,
      restrictedKeysMode: true,
      accuracyPriority: true,
      exercises: makeThreeExercises({
        drill: buildPatternTokens(['s', 'l', 'd', 'k', 'f', 'j'], 1, 14),
        mix: buildPatternTokens(['f', 'd', 's', 'j', 'k', 'l'], 4, 14),
        third: buildPatternTokens(['l', 'k', 'j', 's', 'd', 'f'], 7, 14),
        thirdLabel: 'Patterns',
        targetAcc: acc,
        targetWpm,
      }),
    };
  }

  if (globalNum >= 12 && globalNum <= 14) {
    const older = ['f', 'j', 'd', 'k', 's', 'l'];
    const learned = [...older, 'a', ';', ' '];
    if (globalNum === 12) {
      const sets = buildPairLearnExercises('a', ';');
      return {
        stageType: 'Learn',
        unitTitle: 'Pinky Anchors',
        title: 'Keys A and Semicolon (;)',
        objective: 'Use your pinky fingers for A and Semicolon (;).',
        keyGuidance: 'Tap lightly with pinkies without turning wrists outward.',
        newKeys: ['a', ';'],
        previousKeys: [...older, ' '],
        learnedKeys: learned,
        restrictedKeysMode: true,
        accuracyPriority: true,
        exercises: makeLearnExercises(sets.drill, sets.mix, acc, targetWpm),
      };
    }
    if (globalNum === 13) {
      const rev = buildPairReviewExercises('a', ';', older, 3);
      return {
        stageType: 'Review',
        unitTitle: 'Pinky Anchors',
        title: 'Review Keys A and Semicolon (;)',
        objective: 'Combine new keys A and ; (~60%) with S, L, D, K, F, and J (~40%).',
        keyGuidance: 'Pause cleanly after semicolons and maintain soft pinky taps.',
        newKeys: ['a', ';'],
        previousKeys: [...older, ' '],
        learnedKeys: learned,
        restrictedKeysMode: true,
        accuracyPriority: true,
        exercises: makeThreeExercises({
          drill: rev.drill,
          mix: rev.mix,
          third: rev.patterns,
          thirdLabel: 'Patterns',
          targetAcc: acc,
          targetWpm,
        }),
      };
    }
    const eightWords = filterWordsByKeys(CURATED_CUMULATIVE_WORDS, learned, { minLen: 2, maxLen: 7 });
    return {
      stageType: 'Practice',
      unitTitle: 'Eight Home Anchors',
      title: 'Practice A, S, D, F, J, K, L, and ;',
      objective: 'Type your first real dictionary words using the 8 home-row anchor keys.',
      keyGuidance: 'Read ahead word by word while keeping all fingers lightly poised on home row.',
      newKeys: ['a', 's', 'd', 'f', 'j', 'k', 'l', ';'],
      previousKeys: learned,
      learnedKeys: learned,
      restrictedKeysMode: true,
      accuracyPriority: true,
      exercises: [
        makeExercise('ex-1', 'warm-up', 'Drill', 'Anchor rolls across all eight keys.', 'asdf ;lkj fdsa jkl; a;sl dkjf asdf ;lkj fdsa jkl;', acc, targetWpm),
        makeExercise('ex-2', 'combos', 'Mix', 'Word and semicolon cadence.', 'sad; lad; fad; dad; ask; fall; flask; salad; all;', acc, targetWpm),
        makeExercise('ex-3', 'words', 'Real Words', 'Dictionary words built from your 8 home anchors.', pickVariedSequence(eightWords, 1, 14), acc, targetWpm),
      ],
    };
  }

  if (globalNum === 15) {
    const learned = ['a', 's', 'd', 'f', 'j', 'k', 'l', ';', ' '];
    const eightWords = filterWordsByKeys(CURATED_CUMULATIVE_WORDS, learned, { minLen: 2, maxLen: 7 });
    return {
      stageType: 'Timed Drill',
      unitTitle: 'Eight-Key Speed Check',
      title: 'Timed Drill: A, S, D, F, J, K, L, and ;',
      objective: 'Complete a brisk, accurate timed run using only your first 8 home keys.',
      keyGuidance: 'Keep shoulders relaxed and breathe steadily between words.',
      newKeys: ['a', 's', 'd', 'f', 'j', 'k', 'l', ';'],
      previousKeys: learned,
      learnedKeys: learned,
      restrictedKeysMode: true,
      accuracyPriority: true,
      exercises: [
        makeExercise('ex-1', 'timed-sprint', 'Drill', 'Even anchor rolls.', 'asdf ;lkj asdf ;lkj fdsa jkl; fdsa jkl; a;sl dkjf', acc, targetWpm),
        makeExercise('ex-2', 'timed-sprint', 'Mix', 'Fast short anchor words.', clampTextLength(pickVariedSequence(eightWords, 3, 14), 40, 78), acc, targetWpm),
        makeExercise('ex-3', 'timed-sprint', 'Words', 'Clean semicolon rhythm.', 'ask dad; a sad lad; all fall; add a salad; a flask;', acc, targetWpm),
      ],
    };
  }

  if (globalNum === 16) {
    return {
      isInfoStage: true,
      stageType: 'Guide',
      unitTitle: 'Home Position Tip',
      title: 'Home Position Anchor Tip',
      objective: 'Before reaching inward or upward, verify all eight fingers rest lightly on A S D F and J K L ; as your home base.',
      keyGuidance: 'Every reach starts from and returns to home row. Hover calmly—never press keys down while resting.',
      newKeys: ['a', 's', 'd', 'f', 'j', 'k', 'l', ';'],
      previousKeys: ['a', 's', 'd', 'f', 'j', 'k', 'l', ';', ' '],
      learnedKeys: ['a', 's', 'd', 'f', 'j', 'k', 'l', ';', ' '],
      restrictedKeysMode: true,
      accuracyPriority: true,
      exercises: [],
    };
  }

  if (globalNum === 17) {
    const leftKeys = ['a', 's', 'd', 'f', ' '];
    const leftWords = filterWordsByKeys(CURATED_CUMULATIVE_WORDS, leftKeys, { minLen: 2, maxLen: 6 });
    return {
      stageType: 'Practice',
      unitTitle: 'Left Hand Focus',
      title: 'Left Hand Home Row (A S D F)',
      objective: 'Strengthen left-hand finger independence across A, S, D, and F.',
      keyGuidance: 'Keep your right hand resting quietly on J K L ; while your left hand types.',
      newKeys: ['a', 's', 'd', 'f'],
      previousKeys: ['a', 's', 'd', 'f', 'j', 'k', 'l', ';', ' '],
      learnedKeys: leftKeys,
      restrictedKeysMode: true,
      accuracyPriority: true,
      exercises: [
        makeExercise('ex-1', 'warm-up', 'Drill', 'Left-hand home rolls.', 'asdf fdsa asdf fdsa af sd fd sa aa ss dd ff', acc, targetWpm),
        makeExercise('ex-2', 'combos', 'Mix', 'Left-hand syllables and combinations.', clampTextLength(buildPatternTokens(['a', 's', 'd', 'f'], 2, 13), 40, 78), acc, targetWpm),
        makeExercise('ex-3', 'words', 'Real Words', 'Left-hand home-row words.', clampTextLength(pickVariedSequence(leftWords, 0, 14), 40, 78), acc, targetWpm),
      ],
    };
  }

  if (globalNum === 18) {
    const rightKeys = ['j', 'k', 'l', ';', ' '];
    return {
      stageType: 'Practice',
      unitTitle: 'Right Hand Focus',
      title: 'Right Hand Home Row (J K L ;)',
      objective: 'Strengthen right-hand finger independence using only J, K, L, and Semicolon (;).',
      keyGuidance: 'Keep your left hand relaxed on A S D F while your right fingers articulate J K L ; cleanly.',
      newKeys: ['j', 'k', 'l', ';'],
      previousKeys: ['a', 's', 'd', 'f', 'j', 'k', 'l', ';', ' '],
      learnedKeys: rightKeys,
      restrictedKeysMode: true,
      accuracyPriority: true,
      exercises: [
        makeExercise('ex-1', 'warm-up', 'Drill', 'Right-hand home rolls.', 'jkl; ;lkj jkl; ;lkj jj kk ll ;; jl k; lj ;k', acc, targetWpm),
        makeExercise('ex-2', 'combos', 'Mix', 'Right-hand alternating combinations.', clampTextLength(buildPatternTokens(['j', 'k', 'l', ';'], 1, 13), 40, 78), acc, targetWpm),
        makeExercise('ex-3', 'combos', 'Patterns', 'Right-hand semicolon rhythm patterns.', clampTextLength(buildPatternTokens([';', 'l', 'k', 'j'], 4, 14), 40, 78), acc, targetWpm),
      ],
    };
  }

  if (globalNum >= 19 && globalNum <= 21) {
    const older = ['a', 's', 'd', 'f', 'j', 'k', 'l', ';'];
    const learned = [...HOME_ROW_ALL, ' '];
    if (globalNum === 19) {
      const sets = buildPairLearnExercises('g', 'h');
      return {
        stageType: 'Learn',
        unitTitle: 'Inner Index Reaches',
        title: 'Keys G and H',
        objective: 'Reach inward with your index fingers for G and H.',
        keyGuidance: 'Return index fingers straight back to F and J.',
        newKeys: ['g', 'h'],
        previousKeys: [...older, ' '],
        learnedKeys: learned,
        restrictedKeysMode: true,
        accuracyPriority: true,
        exercises: makeLearnExercises(sets.drill, sets.mix, acc, targetWpm),
      };
    }
    if (globalNum === 20) {
      const rev = buildPairReviewExercises('g', 'h', older, 4);
      return {
        stageType: 'Review',
        unitTitle: 'Inner Index Reaches',
        title: 'Review Keys G and H',
        objective: 'Combine new keys G and H (~60%) with your 8 home-row anchors (~40%).',
        keyGuidance: 'Return index fingers straight back to F and J after every G or H tap.',
        newKeys: ['g', 'h'],
        previousKeys: [...older, ' '],
        learnedKeys: learned,
        restrictedKeysMode: true,
        accuracyPriority: true,
        exercises: makeThreeExercises({
          drill: rev.drill,
          mix: rev.mix,
          third: rev.patterns,
          thirdLabel: 'Patterns',
          targetAcc: acc,
          targetWpm,
        }),
      };
    }
    const ghWords = filterWordsByKeys(CURATED_CUMULATIVE_WORDS, learned, { focusKeys: ['g', 'h'], minLen: 2, maxLen: 8 });
    return {
      stageType: 'Practice',
      unitTitle: 'All 10 Home Keys',
      title: 'Practice All Home Row Keys (with G and H)',
      objective: 'Type real dictionary words combining G and H with all home-row keys.',
      keyGuidance: 'Keep wrist movement minimal as your index fingers glide between F/G and J/H.',
      newKeys: ['g', 'h', 'a', 's', 'd', 'f', 'j', 'k', 'l', ';'],
      previousKeys: learned,
      learnedKeys: learned,
      restrictedKeysMode: true,
      accuracyPriority: true,
      exercises: [
        makeExercise('ex-1', 'warm-up', 'Drill', 'Ten-key home rolls.', 'asdfg ;lkjh asdfg ;lkjh gfdsa hjkl; gfdsa hjkl;', acc, targetWpm),
        makeExercise('ex-2', 'combos', 'Mix', 'G and H home-row words.', 'glad half hall flag dash gash hash lash sag lag', acc, targetWpm),
        makeExercise('ex-3', 'words', 'Real Words', 'Natural home-row words featuring G and H.', clampTextLength(pickVariedSequence(ghWords, 2, 13), 40, 78), acc, targetWpm),
      ],
    };
  }

  if (globalNum === 22) {
    const learned = [...HOME_ROW_ALL, ' '];
    const allHomeWords = filterWordsByKeys(CURATED_CUMULATIVE_WORDS, learned, { minLen: 2, maxLen: 8 });
    return {
      stageType: 'Review',
      unitTitle: 'Home Row Synthesis',
      title: 'Full Home Row Review (A S D F G H J K L ;)',
      objective: 'Review all ten home-row keys evenly before moving up to the top row.',
      keyGuidance: 'Check that your wrists stay level and your pace stays calm.',
      newKeys: HOME_ROW_ALL,
      previousKeys: learned,
      learnedKeys: learned,
      restrictedKeysMode: true,
      accuracyPriority: true,
      exercises: [
        makeExercise('ex-1', 'warm-up', 'Drill', 'Alternating home-row sequences.', 'fj dk sl a; gh gf hj asdfg ;lkjh gfdsa hjkl;', acc, targetWpm),
        makeExercise('ex-2', 'combos', 'Mix', 'Balanced home-row vocabulary.', clampTextLength(pickVariedSequence(allHomeWords, 5, 13), 40, 78), acc, targetWpm),
        makeExercise('ex-3', 'words', 'Real Words', 'Clean home-row word phrases.', 'a glad lad asks dad; half a glass salad; flags flash;', acc, targetWpm),
      ],
    };
  }

  const learned = [...HOME_ROW_ALL, ' '];
  const examWords = filterWordsByKeys(CURATED_CUMULATIVE_WORDS, learned, { minLen: 3, maxLen: 8 });
  return {
    stageType: 'Mastery Assessment',
    unitTitle: 'Chapter 1 Exam',
    title: 'Home Row Mastery Exam (A–L, ;)',
    objective: 'Achieve 85%+ accuracy across all 10 home-row keys to graduate to the Top Row.',
    keyGuidance: 'Prioritize accuracy over burst speed on every key.',
    newKeys: HOME_ROW_ALL,
    previousKeys: learned,
    learnedKeys: learned,
    restrictedKeysMode: true,
    accuracyPriority: true,
    exercises: [
      makeExercise('ex-1', 'warm-up', 'Drill', 'Ten-key home-row precision.', 'asdfg hjkl; gfdsa ;lkjh fjgh dksl a;gh fjgh dksl', 85, targetWpm),
      makeExercise('ex-2', 'words', 'Mix', 'Home-row vocabulary check.', clampTextLength(pickVariedSequence(examWords, 9, 13), 40, 78), 85, targetWpm),
      makeExercise('ex-3', 'mastery', 'Words', 'Final home-row accuracy test.', 'glad lads had half a glass salad; all flags shall fall;', 85, targetWpm),
    ],
  };
}

// ---------------------------------------------------------------------------
// CHAPTER 2: TOP ROW (Stages 24–46)
// ---------------------------------------------------------------------------
function generateTopRowStage(localIdx, globalNum, targetAcc) {
  const targetWpm = 0;
  const acc = globalNum === 46 ? 85 : Math.min(84, targetAcc);

  const pairBlocks = [
    { start: 24, a: 'r', b: 'u', prev: [...HOME_ROW_ALL], unit: 'Index Upper Reaches' },
    { start: 27, a: 'e', b: 'i', prev: [...HOME_ROW_ALL, 'r', 'u'], unit: 'Middle Upper Reaches' },
    { start: 34, a: 'w', b: 'o', prev: [...HOME_ROW_ALL, 'r', 'u', 'e', 'i'], unit: 'Ring Upper Reaches' },
    { start: 37, a: 'q', b: 'y', prev: [...HOME_ROW_ALL, 'r', 'u', 'e', 'i', 'w', 'o'], unit: 'Outer & Inner Upper Reaches' },
    { start: 40, a: 'p', b: 't', prev: [...HOME_ROW_ALL, 'r', 'u', 'e', 'i', 'w', 'o', 'q', 'y'], unit: 'Pinky & Index Upper Reaches' },
  ];

  for (const blk of pairBlocks) {
    if (globalNum >= blk.start && globalNum <= blk.start + 2) {
      const step = globalNum - blk.start;
      const learned = [...blk.prev, blk.a, blk.b, ' '];
      const A = blk.a.toUpperCase();
      const B = blk.b.toUpperCase();

      if (step === 0) {
        const sets = buildPairLearnExercises(blk.a, blk.b);
        return {
          stageType: 'Learn',
          unitTitle: blk.unit,
          title: `Keys ${A} and ${B}`,
          objective: `Reach up cleanly from home row for ${A} and ${B}.`,
          keyGuidance: `Keep other fingers anchored while reaching for ${A} and ${B}.`,
          newKeys: [blk.a, blk.b],
          previousKeys: [...blk.prev, ' '],
          learnedKeys: learned,
          restrictedKeysMode: true,
          accuracyPriority: true,
          exercises: makeLearnExercises(sets.drill, sets.mix, acc, targetWpm),
        };
      }

      if (step === 1) {
        const rev = buildPairReviewExercises(blk.a, blk.b, blk.prev, globalNum);
        return {
          stageType: 'Review',
          unitTitle: blk.unit,
          title: `Review Keys ${A} and ${B}`,
          objective: `Practice new keys ${A} and ${B} (~60%) mixed with previously learned keys (~40%).`,
          keyGuidance: `Snap back cleanly to home row after every ${A} or ${B} stroke.`,
          newKeys: [blk.a, blk.b],
          previousKeys: [...blk.prev, ' '],
          learnedKeys: learned,
          restrictedKeysMode: true,
          accuracyPriority: true,
          exercises: makeThreeExercises({
            drill: rev.drill,
            mix: rev.mix,
            third: rev.patterns,
            thirdLabel: 'Patterns',
            targetAcc: acc,
            targetWpm,
          }),
        };
      }

      const ex3 = makeWordsOrPatternsExercise(learned, [blk.a, blk.b], globalNum, acc, targetWpm, [blk.a, blk.b, ...blk.prev.slice(0, 4)]);
      const mixWords = filterWordsByKeys(CURATED_CUMULATIVE_WORDS, learned, { focusKeys: [blk.a, blk.b], minLen: 2, maxLen: 7 });
      return {
        stageType: 'Practice',
        unitTitle: blk.unit,
        title: `Practice with ${A} and ${B}`,
        objective: `Combine ${A} and ${B} with all learned home and top keys in real words.`,
        keyGuidance: 'Maintain calm rhythm across upward and home-row transitions.',
        newKeys: [blk.a, blk.b],
        previousKeys: learned,
        learnedKeys: learned,
        restrictedKeysMode: true,
        accuracyPriority: true,
        exercises: [
          makeExercise('ex-1', 'warm-up', 'Drill', `Vertical ${A} and ${B} anchor reaches.`, clampTextLength(buildPatternTokens([blk.a, blk.b, 'f', 'j', 'd', 'k'], globalNum, 13), 40, 78), acc, targetWpm),
          makeExercise(
            'ex-2',
            'combos',
            'Mix',
            `Short combinations and words with ${A} and ${B}.`,
            clampTextLength(mixWords.length >= 6 ? pickVariedSequence(mixWords, globalNum + 2, 12) : buildPatternTokens([blk.a, blk.b, ...blk.prev.slice(0, 5)], globalNum + 3, 13), 40, 78),
            acc,
            targetWpm
          ),
          ex3,
        ],
      };
    }
  }

  if (globalNum === 30) {
    const learned = [...HOME_ROW_ALL, 'r', 'u', 'e', 'i', ' '];
    const ex3 = makeWordsOrPatternsExercise(learned, ['r', 'u', 'e', 'i'], 30, acc, targetWpm);
    return {
      stageType: 'Review',
      unitTitle: 'R U E I Consolidation',
      title: 'Review Top Row R, U, E, and I',
      objective: 'Review R, U, E, and I alongside all 10 home-row keys.',
      keyGuidance: 'Keep index and middle reaches clean without lifting your pinkies off A and ;.',
      newKeys: ['r', 'u', 'e', 'i'],
      previousKeys: [...HOME_ROW_ALL, ' '],
      learnedKeys: learned,
      restrictedKeysMode: true,
      accuracyPriority: true,
      exercises: [
        makeExercise('ex-1', 'warm-up', 'Drill', 'Four-key upper-reach cadence.', clampTextLength(buildPatternTokens(['r', 'u', 'e', 'i', 'f', 'j'], 30, 14), 40, 78), acc, targetWpm),
        makeExercise('ex-2', 'combos', 'Mix', 'Upper-to-home combinations.', clampTextLength(buildPatternTokens(['e', 'r', 'u', 'i', 'd', 'k'], 33, 14), 40, 78), acc, targetWpm),
        ex3,
      ],
    };
  }

  if (globalNum === 31) {
    const leftPool = ['e', 'r', 'a', 's', 'd', 'f', 'g', ' '];
    const leftWords = filterWordsByKeys(CURATED_CUMULATIVE_WORDS, leftPool, { focusKeys: ['e', 'r'], minLen: 2, maxLen: 7 });
    return {
      stageType: 'Practice',
      unitTitle: 'Left Hand Upper & Home',
      title: 'Left Hand Practice (E, R, A, S, D, F, G)',
      objective: 'Build left-hand vertical coordination across E, R, A, S, D, F, and G.',
      keyGuidance: 'Keep your right hand relaxed on home row while your left hand practices.',
      newKeys: ['e', 'r', 'a', 's', 'd', 'f', 'g'],
      previousKeys: leftPool,
      learnedKeys: leftPool,
      restrictedKeysMode: true,
      accuracyPriority: true,
      exercises: [
        makeExercise('ex-1', 'warm-up', 'Drill', 'Left-hand upper reaches.', clampTextLength(buildPatternTokens(['e', 'r', 'd', 'f', 'a', 's', 'g'], 1, 14), 40, 78), acc, targetWpm),
        makeExercise('ex-2', 'combos', 'Mix', 'Left-hand syllables.', clampTextLength(buildPatternTokens(['r', 'e', 'a', 'd', 's', 'f'], 4, 14), 40, 78), acc, targetWpm),
        makeExercise('ex-3', 'words', 'Real Words', 'Left-hand words.', clampTextLength(pickVariedSequence(leftWords, 2, 14), 40, 78), acc, targetWpm),
      ],
    };
  }

  if (globalNum === 32) {
    const rightPool = ['u', 'i', 'h', 'j', 'k', 'l', ';', ' '];
    return {
      stageType: 'Practice',
      unitTitle: 'Right Hand Upper & Home',
      title: 'Right Hand Practice (U, I, H, J, K, L, ;)',
      objective: 'Build right-hand vertical coordination across U, I, H, J, K, L, and ;.',
      keyGuidance: 'Keep your left hand still while your right fingers travel between U/I and J/K.',
      newKeys: ['u', 'i', 'h', 'j', 'k', 'l', ';'],
      previousKeys: rightPool,
      learnedKeys: rightPool,
      restrictedKeysMode: true,
      accuracyPriority: true,
      exercises: makeThreeExercises({
        drill: buildPatternTokens(['u', 'i', 'j', 'k', 'h', 'l', ';'], 2, 14),
        mix: buildPatternTokens(['i', 'u', 'k', 'j', ';', 'l', 'h'], 5, 14),
        third: buildPatternTokens(['h', 'u', 'i', 'k', 'l', 'j'], 9, 14),
        thirdLabel: 'Patterns',
        targetAcc: acc,
        targetWpm,
      }),
    };
  }

  if (globalNum === 33) {
    const learned = [...HOME_ROW_ALL, 'r', 'u', 'e', 'i', ' '];
    const ex3 = makeWordsOrPatternsExercise(learned, ['r', 'u', 'e', 'i'], 33, acc, targetWpm);
    return {
      stageType: 'Timed Drill',
      unitTitle: 'Two-Row Speed Check',
      title: 'Timed Drill: R, U, E, I and Home Row',
      objective: 'Type clean R, U, E, I words and combinations at steady pace.',
      keyGuidance: 'Stay relaxed and keep eyes ahead of the active character.',
      newKeys: ['r', 'u', 'e', 'i'],
      previousKeys: learned,
      learnedKeys: learned,
      restrictedKeysMode: true,
      accuracyPriority: true,
      exercises: [
        makeExercise('ex-1', 'timed-sprint', 'Drill', 'Upper-home bursts.', clampTextLength(buildPatternTokens(['r', 'u', 'e', 'i', 'f', 'j'], 3, 14), 40, 78), acc, targetWpm),
        makeExercise('ex-2', 'timed-sprint', 'Mix', 'Mixed two-row syllables.', clampTextLength(buildPatternTokens(['r', 'e', 'd', 'u', 's', 'k'], 6, 14), 40, 78), acc, targetWpm),
        makeExercise('ex-3', 'timed-sprint', 'Real Words', 'Timed real-word sprint.', clampTextLength(ex3.text, 40, 78), acc, targetWpm),
      ],
    };
  }

  const fullTopLearned = [...HOME_ROW_ALL, ...TOP_ROW_ALL, ' '];
  if (globalNum === 43) {
    const revWords = filterWordsByKeys(CURATED_CUMULATIVE_WORDS, fullTopLearned, { focusKeys: ['p', 't', 'q', 'y', 'w', 'o'], minLen: 3, maxLen: 8 });
    return {
      stageType: 'Review',
      unitTitle: 'Full Top Row Review',
      title: 'Review All Top Row Keys (Q–P)',
      objective: 'Consolidate all 10 top-row keys paired evenly with home row.',
      keyGuidance: 'Keep pinkies light on Q and P reaches.',
      newKeys: TOP_ROW_ALL,
      previousKeys: [...HOME_ROW_ALL, ' '],
      learnedKeys: fullTopLearned,
      restrictedKeysMode: true,
      accuracyPriority: true,
      exercises: [
        makeExercise('ex-1', 'warm-up', 'Drill', 'Full top-row reach pattern.', clampTextLength(buildPatternTokens(TOP_ROW_ALL, 43, 14), 40, 78), acc, targetWpm),
        makeExercise('ex-2', 'combos', 'Mix', 'Top and home row combinations.', clampTextLength(buildPatternTokens(['q', 'w', 'e', 'r', 't', 'y', 'u', 'i', 'o', 'p'], 46, 14), 40, 78), acc, targetWpm),
        makeExercise('ex-3', 'words', 'Real Words', 'Two-row vocabulary review.', clampTextLength(pickVariedSequence(revWords, 4, 14), 40, 78), acc, targetWpm),
      ],
    };
  }

  if (globalNum === 44) {
    const leftAll = ['q', 'w', 'e', 'r', 't', 'a', 's', 'd', 'f', 'g', ' '];
    const leftWords = filterWordsByKeys(CURATED_CUMULATIVE_WORDS, leftAll, { minLen: 3, maxLen: 8 });
    return {
      stageType: 'Practice',
      unitTitle: 'Left Hand Two-Row',
      title: 'Left Hand Top & Home (Q W E R T A S D F G)',
      objective: 'Practice left-hand vertical reaches across Q W E R T and A S D F G.',
      keyGuidance: 'Return to A S D F smoothly without twisting your left wrist.',
      newKeys: ['q', 'w', 'e', 'r', 't', 'a', 's', 'd', 'f', 'g'],
      previousKeys: leftAll,
      learnedKeys: leftAll,
      restrictedKeysMode: true,
      accuracyPriority: true,
      exercises: [
        makeExercise('ex-1', 'warm-up', 'Drill', 'Left-hand two-row rolls.', 'qwert asdfg trewq gfdsa qwe asd rtf gfd qwert asdfg', acc, targetWpm),
        makeExercise('ex-2', 'combos', 'Mix', 'Left-hand combinations.', clampTextLength(buildPatternTokens(['q', 'w', 'e', 'r', 't', 'a', 's', 'd', 'f', 'g'], 44, 14), 40, 78), acc, targetWpm),
        makeExercise('ex-3', 'words', 'Real Words', 'Left-hand two-row words.', clampTextLength(pickVariedSequence(leftWords, 3, 14), 40, 78), acc, targetWpm),
      ],
    };
  }

  if (globalNum === 45) {
    const rightAll = ['y', 'u', 'i', 'o', 'p', 'h', 'j', 'k', 'l', ';', ' '];
    return {
      stageType: 'Practice',
      unitTitle: 'Right Hand Two-Row',
      title: 'Right Hand Top & Home (Y U I O P H J K L ;)',
      objective: 'Practice right-hand vertical reaches across Y U I O P and H J K L ;.',
      keyGuidance: 'Keep right pinky steady between P and Semicolon (;).',
      newKeys: ['y', 'u', 'i', 'o', 'p', 'h', 'j', 'k', 'l', ';'],
      previousKeys: rightAll,
      learnedKeys: rightAll,
      restrictedKeysMode: true,
      accuracyPriority: true,
      exercises: [
        makeExercise('ex-1', 'warm-up', 'Drill', 'Right-hand two-row rolls.', 'yuiop hjkl; poiuy ;lkjh yuiop hjkl; yu hj io kl p;', acc, targetWpm),
        makeExercise('ex-2', 'combos', 'Mix', 'Right-hand combinations.', clampTextLength(buildPatternTokens(['y', 'u', 'i', 'o', 'p', 'h', 'j', 'k', 'l', ';'], 45, 14), 40, 78), acc, targetWpm),
        makeWordsOrPatternsExercise(rightAll, ['y', 'u', 'i', 'o', 'p'], 45, acc, targetWpm, ['y', 'u', 'i', 'o', 'p', 'h', 'j', 'k', 'l', ';']),
      ],
    };
  }

  const examWords = filterWordsByKeys(CURATED_CUMULATIVE_WORDS, fullTopLearned, { minLen: 3, maxLen: 8 });
  return {
    stageType: 'Mastery Assessment',
    unitTitle: 'Chapter 2 Exam',
    title: 'Top Row & Home Row Mastery Exam',
    objective: 'Reach 85%+ accuracy across all 20 top-row and home-row keys.',
    keyGuidance: 'Maintain smooth breathing and keep fingers centered over home row.',
    newKeys: TOP_ROW_ALL,
    previousKeys: fullTopLearned,
    learnedKeys: fullTopLearned,
    restrictedKeysMode: true,
    accuracyPriority: true,
    exercises: [
      makeExercise('ex-1', 'warm-up', 'Drill', 'Two-row full reach drill.', 'qwert yuiop asdfg hjkl; poiuyt rewq ;lkjh gfdsa', 85, targetWpm),
      makeExercise('ex-2', 'combos', 'Mix', 'Two-row real words.', clampTextLength(pickVariedSequence(examWords, 7, 13), 40, 78), 85, targetWpm),
      makeExercise('ex-3', 'mastery', 'Real Words', 'Final two-row exam words.', clampTextLength(pickVariedSequence(examWords, 14, 14), 40, 78), 85, targetWpm),
    ],
  };
}

// ---------------------------------------------------------------------------
// CHAPTER 3: BOTTOM ROW (Stages 47–67)
// ---------------------------------------------------------------------------
function generateBottomRowStage(localIdx, globalNum, targetAcc) {
  const targetWpm = 0;
  const acc = globalNum === 67 ? 85 : Math.min(84, targetAcc);
  const twoRowBase = [...HOME_ROW_ALL, ...TOP_ROW_ALL];

  const pairBlocks = [
    { start: 47, a: 'v', b: 'm', prev: twoRowBase, unit: 'Lower Index Reaches' },
    { start: 50, a: 'c', b: ',', prev: [...twoRowBase, 'v', 'm'], unit: 'Middle Lower Reaches' },
    { start: 53, a: 'x', b: '.', prev: [...twoRowBase, 'v', 'm', 'c', ','], unit: 'Ring Lower Reaches' },
    { start: 56, a: 'z', b: '/', prev: [...twoRowBase, 'v', 'm', 'c', ',', 'x', '.'], unit: 'Pinky Lower Reaches' },
    { start: 59, a: 'b', b: 'n', prev: [...twoRowBase, 'v', 'm', 'c', ',', 'x', '.', 'z', '/'], unit: 'Inner Lower Stretches' },
  ];

  const labelKey = (k) => (k === ',' ? 'Comma (,)' : k === '.' ? 'Period (.)' : k === '/' ? 'Slash (/)' : k.toUpperCase());

  for (const blk of pairBlocks) {
    if (globalNum >= blk.start && globalNum <= blk.start + 2) {
      const step = globalNum - blk.start;
      const learned = [...blk.prev, blk.a, blk.b, ' '];
      const A = labelKey(blk.a);
      const B = labelKey(blk.b);

      if (step === 0) {
        const sets = buildPairLearnExercises(blk.a, blk.b);
        return {
          stageType: 'Learn',
          unitTitle: blk.unit,
          title: `Keys ${A} and ${B}`,
          objective: `Reach down cleanly from home row for ${A} and ${B}.`,
          keyGuidance: `Curl fingers lightly down for ${A} and ${B}, then return.`,
          newKeys: [blk.a, blk.b],
          previousKeys: [...blk.prev, ' '],
          learnedKeys: learned,
          restrictedKeysMode: true,
          accuracyPriority: true,
          exercises: makeLearnExercises(sets.drill, sets.mix, acc, targetWpm),
        };
      }

      if (step === 1) {
        const rev = buildPairReviewExercises(blk.a, blk.b, blk.prev, globalNum);
        return {
          stageType: 'Review',
          unitTitle: blk.unit,
          title: `Review Keys ${A} and ${B}`,
          objective: `Blend new keys ${A} and ${B} (~60%) with learned keys (~40%).`,
          keyGuidance: 'Keep idle fingers poised over home row.',
          newKeys: [blk.a, blk.b],
          previousKeys: [...blk.prev, ' '],
          learnedKeys: learned,
          restrictedKeysMode: true,
          accuracyPriority: true,
          exercises: makeThreeExercises({
            drill: rev.drill,
            mix: rev.mix,
            third: rev.patterns,
            thirdLabel: 'Patterns',
            targetAcc: acc,
            targetWpm,
          }),
        };
      }

      const alphaFocus = [blk.a, blk.b].filter((k) => /^[a-z]$/.test(k));
      const ex3 = makeWordsOrPatternsExercise(learned, alphaFocus, globalNum, acc, targetWpm, [blk.a, blk.b, ...blk.prev.slice(0, 4)]);
      const mixWords = filterWordsByKeys(CURATED_CUMULATIVE_WORDS, learned, { focusKeys: alphaFocus, minLen: 2, maxLen: 8 });
      const punctuatedMix =
        blk.b === ',' || blk.b === '.' || blk.b === '/'
          ? mixWords.slice(0, 9).map((w, i) => (i % 3 === 2 ? `${w}${blk.b}` : w)).join(' ')
          : pickVariedSequence(mixWords, globalNum + 2, 12);

      return {
        stageType: 'Practice',
        unitTitle: blk.unit,
        title: `Practice with ${A} and ${B}`,
        objective: `Use ${A} and ${B} naturally with all previously learned keys.`,
        keyGuidance: 'Move cleanly between lower, home, and top rows.',
        newKeys: [blk.a, blk.b],
        previousKeys: learned,
        learnedKeys: learned,
        restrictedKeysMode: true,
        accuracyPriority: true,
        exercises: [
          makeExercise('ex-1', 'warm-up', 'Drill', `Vertical ${A} and ${B} travel.`, clampTextLength(buildPatternTokens([blk.a, blk.b, 'f', 'j', 'd', 'k'], globalNum, 13), 40, 78), acc, targetWpm),
          makeExercise('ex-2', 'combos', 'Mix', `Vocabulary and punctuation with ${A} and ${B}.`, clampTextLength(punctuatedMix || buildPatternTokens([blk.a, blk.b, ...blk.prev.slice(0, 5)], globalNum, 13), 40, 78), acc, targetWpm),
          ex3,
        ],
      };
    }
  }

  const allThreeRows = [...ALL_THREE_ROWS_KEYS, ' '];

  if (globalNum === 62) {
    const left3 = ['q', 'w', 'e', 'r', 't', 'a', 's', 'd', 'f', 'g', 'z', 'x', 'c', 'v', 'b', ' '];
    const leftWords = filterWordsByKeys(CURATED_CUMULATIVE_WORDS, left3, { focusKeys: ['z', 'x', 'c', 'v', 'b'], minLen: 3, maxLen: 8 });
    return {
      stageType: 'Practice',
      unitTitle: 'Left Hand Three-Row',
      title: 'Left Hand Three-Row Practice (Q–T, A–G, Z–B)',
      objective: 'Master left-hand transitions across top, home, and bottom rows.',
      keyGuidance: 'Keep your right hand resting lightly on J K L ;.',
      newKeys: ['z', 'x', 'c', 'v', 'b'],
      previousKeys: left3,
      learnedKeys: left3,
      restrictedKeysMode: true,
      accuracyPriority: true,
      exercises: [
        makeExercise('ex-1', 'warm-up', 'Drill', 'Left-hand three-row rolls.', 'zxcvb asdfg qwert bvcxz gfdsa trewq qaz wsx edc rfv', acc, targetWpm),
        makeExercise('ex-2', 'combos', 'Mix', 'Left-hand cross-row patterns.', clampTextLength(buildPatternTokens(['z', 'x', 'c', 'v', 'b', 'a', 's', 'd', 'f', 'e', 'r'], 62, 14), 40, 78), acc, targetWpm),
        makeExercise('ex-3', 'words', 'Real Words', 'Left-hand real words.', clampTextLength(pickVariedSequence(leftWords, 3, 13), 40, 78), acc, targetWpm),
      ],
    };
  }

  if (globalNum === 63) {
    const right3 = ['y', 'u', 'i', 'o', 'p', 'h', 'j', 'k', 'l', ';', 'n', 'm', ',', '.', '/', ' '];
    return {
      stageType: 'Practice',
      unitTitle: 'Right Hand Three-Row',
      title: 'Right Hand Three-Row Practice (Y–P, H–;, N–/)',
      objective: 'Master right-hand transitions across Y–P, H–;, and N M , . /.',
      keyGuidance: 'Keep your left hand still on home row while your right hand moves cleanly.',
      newKeys: ['n', 'm', ',', '.', '/'],
      previousKeys: right3,
      learnedKeys: right3,
      restrictedKeysMode: true,
      accuracyPriority: true,
      exercises: makeThreeExercises({
        drill: 'nm,./ hjkl; yuiop /.,mn ;lkjh poiuy yhn ujm ik, ol. p;/',
        mix: buildPatternTokens(['n', 'm', ',', '.', '/', 'h', 'j', 'k', 'l', ';'], 63, 14),
        third: buildPatternTokens(['y', 'u', 'i', 'o', 'p', 'n', 'm', ',', '.'], 65, 14),
        thirdLabel: 'Patterns',
        targetAcc: acc,
        targetWpm,
      }),
    };
  }

  if (globalNum === 64) {
    const allWords = filterWordsByKeys(CURATED_CUMULATIVE_WORDS, FULL_LOWERCASE_ALPHABET, { minLen: 3, maxLen: 9 });
    return {
      stageType: 'Practice',
      unitTitle: 'Three-Row Integration',
      title: 'All Three Rows Mixed Fluency',
      objective: 'Connect home, top, and bottom rows smoothly across full-alphabet words and punctuation.',
      keyGuidance: 'Read ahead word by word and avoid looking at the keys.',
      newKeys: ALL_THREE_ROWS_KEYS,
      previousKeys: allThreeRows,
      learnedKeys: allThreeRows,
      restrictedKeysMode: true,
      accuracyPriority: true,
      exercises: [
        makeExercise('ex-1', 'warm-up', 'Drill', 'Full-alphabet vertical jumps.', clampTextLength(buildPatternTokens(['q', 'a', 'z', 'w', 's', 'x', 'e', 'd', 'c', 'r', 'f', 'v'], 64, 14), 40, 78), acc, targetWpm),
        makeExercise('ex-2', 'combos', 'Mix', 'Full lowercase dictionary words.', clampTextLength(pickVariedSequence(allWords, 8, 14), 40, 78), acc, targetWpm),
        makeExercise('ex-3', 'words', 'Real Words', 'Lowercase sentence flow.', clampTextLength(pickVariedSequence(FULL_LOWERCASE_SENTENCES, 1, 2), 40, 78), acc, targetWpm),
      ],
    };
  }

  if (globalNum === 65) {
    const allWords = filterWordsByKeys(CURATED_CUMULATIVE_WORDS, FULL_LOWERCASE_ALPHABET, { minLen: 3, maxLen: 8 });
    return {
      stageType: 'Timed Drill',
      unitTitle: 'Three-Row Speed Check',
      title: 'Timed Drill: All Three Letter Rows',
      objective: 'Hold steady rhythm across full-alphabet words, commas, and periods.',
      keyGuidance: 'Keep breathing steady and maintain crisp spacing.',
      newKeys: FULL_LOWERCASE_ALPHABET,
      previousKeys: allThreeRows,
      learnedKeys: allThreeRows,
      restrictedKeysMode: true,
      accuracyPriority: true,
      exercises: [
        makeExercise('ex-1', 'timed-sprint', 'Drill', 'Fast cross-row clusters.', clampTextLength(buildPatternTokens(['b', 'n', 'v', 'm', 'c', 'x', 'z', 'r', 't', 'u'], 65, 14), 40, 78), acc, targetWpm),
        makeExercise('ex-2', 'timed-sprint', 'Mix', 'Rapid full-alphabet words.', clampTextLength(pickVariedSequence(allWords, 12, 14), 40, 78), acc, targetWpm),
        makeExercise('ex-3', 'timed-sprint', 'Words', 'Timed lowercase sentences.', clampTextLength(pickVariedSequence(FULL_LOWERCASE_SENTENCES, 4, 2), 40, 78), acc, targetWpm),
      ],
    };
  }

  if (globalNum === 66) {
    const tabLearned = [...allThreeRows, '\t'];
    return {
      usesTab: true,
      stageType: 'Learn',
      unitTitle: 'Tab Key Navigation',
      title: 'The Tab Key',
      objective: 'Tap Tab with your left pinky between short words.',
      keyGuidance: 'Reach Tab lightly without lifting your hand off home row.',
      newKeys: ['Tab'],
      previousKeys: allThreeRows,
      learnedKeys: tabLearned,
      restrictedKeysMode: true,
      accuracyPriority: true,
      exercises: makeLearnExercises(
        'sad\tlad\tfad\task\tfall\tglad',
        'red\tblue\tgold\tstar\tmoon',
        acc,
        targetWpm,
        { preserveTab: true }
      ),
    };
  }

  const examWords = filterWordsByKeys(CURATED_CUMULATIVE_WORDS, FULL_LOWERCASE_ALPHABET, { minLen: 3, maxLen: 9 });
  return {
    stageType: 'Mastery Assessment',
    unitTitle: 'Chapter 3 Exam',
    title: 'Bottom Row & Full Alphabet Exam',
    objective: 'Achieve 85%+ accuracy across all 26 lowercase letters and lower punctuation.',
    keyGuidance: 'Trust your muscle memory and focus on clean accuracy.',
    newKeys: ['z', 'x', 'c', 'v', 'b', 'n', 'm', ',', '.', '/'],
    previousKeys: allThreeRows,
    learnedKeys: allThreeRows,
    restrictedKeysMode: true,
    accuracyPriority: true,
    exercises: [
      makeExercise('ex-1', 'warm-up', 'Drill', 'Three-row precision check.', 'zxcv bnm,./ asdf ghjkl; qwert yuiop qaz wsx edc rfv', 85, targetWpm),
      makeExercise('ex-2', 'words', 'Mix', 'Full-alphabet dictionary words.', clampTextLength(pickVariedSequence(examWords, 18, 14), 40, 78), 85, targetWpm),
      makeExercise('ex-3', 'mastery', 'Words', 'Lowercase sentence exam.', clampTextLength(pickVariedSequence(FULL_LOWERCASE_SENTENCES, 7, 2), 40, 78), 85, targetWpm),
    ],
  };
}

function filterSentencesByKeys(bank = [], learnedKeys = []) {
  return bank.filter((s) => isTextPermittedByKeys(s, learnedKeys));
}

function buildStageParagraphMix(paraPool, _sentencePool, idx, minParts = 2) {
  const parts = [];
  const usedIndices = new Set();
  for (let i = 0; i < minParts && paraPool.length > 0; i++) {
    let pIdx = (idx + i * 5) % paraPool.length;
    let guard = 0;
    while (usedIndices.has(pIdx) && guard < paraPool.length) {
      pIdx = (pIdx + 1) % paraPool.length;
      guard += 1;
    }
    usedIndices.add(pIdx);
    parts.push(paraPool[pIdx]);
  }
  return parts.join(' ').trim();
}

// ---------------------------------------------------------------------------
// CHAPTER 4: WORDS AND COMMON PATTERNS (Stages 68–120)
// ---------------------------------------------------------------------------
const CH4_CLUSTER_LINES = [
  ['th he in er the her thin there then here other enter rather further weather', 'in er th he then other either feather leather brother winter mother river'],
  ['an on ar or and for star more nor born land song warm order harbor anchor', 'ar or an on forward morning orbit factor narrow carbon orchard garden anchor'],
  ['ing ed tion action motion section option nation station timed liked created', 'trying reading coding learning building option mention reaction fixed stayed'],
  ['ask all lads also work goal with form turn land panel signal factor balance', 'half also work goal with form turn blend calm clean focus steady rhythm'],
  ['quick quiet equal calm pack play zoom zero mix next exact pixel matrix puzzle', 'pack play calm quick quartz quiz zebra zenith exact index complex prism'],
];

function generateWordsAndPatternsStage(localIdx, globalNum, targetAcc, targetWpm) {
  const learnedFullAlpha = [...FULL_LOWERCASE_ALPHABET, ';', ',', '.', '/', ' '];
  const isFinal = globalNum === 120;
  const tracks = [
    { name: 'Common Digraphs (th, he, in, er)', focus: ['t', 'h', 'e', 'i', 'n', 'r'] },
    { name: 'Vowel-Consonant Flow (an, on, ar, or)', focus: ['a', 'n', 'o', 'r', 'e', 's'] },
    { name: 'Prefix & Suffix Endings (-ing, -tion, -ed)', focus: ['i', 'n', 'g', 't', 'o', 'd'] },
    { name: 'Opposite-Hand Word Alternation', focus: ['a', 'l', 's', 'k', 'w', 'o'] },
    { name: 'Outer & Vertical Reach Clarity (q, p, z, x)', focus: ['q', 'p', 'z', 'x', 'c', 'm'] },
  ];
  const trackIdx = localIdx % tracks.length;
  const track = tracks[trackIdx];
  const cycle = Math.floor(localIdx / tracks.length) + 1;
  const suffixFiltered =
    trackIdx === 2
      ? Array.from(
          new Set([
            ...CURATED_CUMULATIVE_WORDS,
            ...(COMMON_COMBO_WORDS.ing || []),
            ...(COMMON_COMBO_WORDS.tion || []),
          ])
        ).filter(
          (w) =>
            isTextPermittedByKeys(w, FULL_LOWERCASE_ALPHABET) &&
            /(ing|tion|ment)$/.test(w) ||
            /^(liked|used|equipped|mixed)$/.test(w)
        )
      : [];
  const focusWords =
    suffixFiltered.length >= 10
      ? suffixFiltered
      : filterWordsByKeys(CURATED_CUMULATIVE_WORDS, FULL_LOWERCASE_ALPHABET, {
          focusKeys: track.focus,
          minLen: 3,
          maxLen: 10,
        });
  const clusterPool = CH4_CLUSTER_LINES[trackIdx];
  const clusterText = clusterPool[cycle % clusterPool.length];
  const lowerSentences = filterSentencesByKeys(FULL_LOWERCASE_SENTENCES, learnedFullAlpha);
  const lowerPhrases = filterSentencesByKeys(CURATED_PHRASES_BY_TIER.fullLowercase, learnedFullAlpha);
  const p1 = lowerPhrases[localIdx % lowerPhrases.length];
  const p2 = lowerPhrases[(localIdx + 3) % lowerPhrases.length];

  return {
    stageType: isFinal ? 'Mastery Assessment' : localIdx % 2 === 0 ? 'Word Practice' : 'Pattern Practice',
    unitTitle: 'Words & Common Patterns',
    title: isFinal ? 'Words and Common Patterns Exam' : `${track.name.split('(')[0].trim()} — Stage ${cycle}`,
    objective: isFinal
      ? 'Demonstrate smooth word-level rhythm and 85%+ accuracy across lowercase words, phrases, and sentences.'
      : `Type high-frequency English words and ${track.name.toLowerCase()} cleanly as whole units.`,
    keyGuidance: 'Read whole words at a glance instead of hunting letter by letter.',
    newKeys: track.focus,
    previousKeys: learnedFullAlpha,
    learnedKeys: learnedFullAlpha,
    restrictedKeysMode: true,
    accuracyPriority: isFinal,
    exercises: [
      makeExercise('ex-1', 'combos', 'Cluster Drill', 'Build clean muscle memory on real English clusters.', clusterText, targetAcc, targetWpm),
      makeExercise('ex-2', 'words', 'Real Word Flow', 'Type real dictionary words at steady pace.', pickVariedSequence(focusWords, localIdx * 3 + 1, 14), targetAcc, targetWpm),
      makeExercise('ex-3', 'phrases', 'Natural Lowercase Phrases', 'Link phrases smoothly using clean semicolons.', `${p1}; ${p2}.`, targetAcc, targetWpm),
      makeExercise('ex-4', isFinal ? 'mastery' : 'sentences', isFinal ? 'Chapter 4 Exam Passage' : 'Lowercase Sentence Check', 'Finish cleanly with periods and commas.', pickVariedSequence(lowerSentences, localIdx * 2, isFinal ? 3 : 2), isFinal ? Math.max(88, targetAcc) : targetAcc, targetWpm),
    ],
  };
}

// ---------------------------------------------------------------------------
// CHAPTER 5: SHIFT AND CAPITALS (Stages 121–167)
// ---------------------------------------------------------------------------
const SHIFT_PAIR_ORDER = [
  { a: 'F', b: 'J', handHint: 'Opposite Shift: Right Shift + F, Left Shift + J.' },
  { a: 'D', b: 'K', handHint: 'Opposite Shift: Right Shift + D, Left Shift + K.' },
  { a: 'S', b: 'L', handHint: 'Opposite Shift: Right Shift + S, Left Shift + L.' },
  { a: 'A', b: ':', handHint: 'Opposite Shift: Right Shift + A, Left Shift + Colon (:).' },
  { a: 'G', b: 'H', handHint: 'Opposite Shift: Right Shift + G, Left Shift + H.' },
  { a: 'T', b: 'Y', handHint: 'Opposite Shift: Right Shift + T, Left Shift + Y.' },
  { a: 'R', b: 'U', handHint: 'Opposite Shift: Right Shift + R, Left Shift + U.' },
  { a: 'E', b: 'I', handHint: 'Opposite Shift: Right Shift + E, Left Shift + I.' },
  { a: 'W', b: 'O', handHint: 'Opposite Shift: Right Shift + W, Left Shift + O.' },
  { a: 'Q', b: 'P', handHint: 'Opposite Shift: Right Shift + Q, Left Shift + P.' },
  { a: 'V', b: 'M', handHint: 'Opposite Shift: Right Shift + V, Left Shift + M.' },
  { a: 'C', b: '?', handHint: 'Opposite Shift: Right Shift + C, Left Shift + Question Mark (?).' },
  { a: 'Z', b: 'N', handHint: 'Opposite Shift: Right Shift + Z, Left Shift + N.' },
  { a: 'X', b: 'B', handHint: 'Opposite Shift: Right Shift + X, Left Shift + B.' },
];

function buildLearnedCapsUpToPair(pairIndexInclusive) {
  const keys = [];
  for (let i = 0; i <= pairIndexInclusive && i < SHIFT_PAIR_ORDER.length; i++) {
    keys.push(SHIFT_PAIR_ORDER[i].a, SHIFT_PAIR_ORDER[i].b);
  }
  return keys;
}

function buildCapitalizedWordsForLearned(learnedAllKeys, focusCaps, variant) {
  const capLetters = focusCaps.filter((c) => /^[A-Z]$/.test(c));
  const targetCaps = capLetters.length > 0 ? capLetters : ['F', 'J'];
  const baseWords = filterWordsByKeys(CURATED_CUMULATIVE_WORDS, FULL_LOWERCASE_ALPHABET, {
    minLen: 3,
    maxLen: 8,
  });
  const capWords = [];
  for (const ch of targetCaps) {
    const low = ch.toLowerCase();
    const matching = baseWords.filter((w) => w.startsWith(low));
    for (let i = 0; i < 6 && i < matching.length; i++) {
      const word = matching[(variant + i * 3) % matching.length];
      const capWord = ch + word.slice(1);
      if (isTextPermittedByKeys(capWord, learnedAllKeys)) {
        capWords.push(capWord);
      }
    }
  }
  // Mix capitalized words with lowercase words and learned : / ? if available
  const hasColon = learnedAllKeys.includes(':');
  const hasQuestion = learnedAllKeys.includes('?');
  const fillerWords = pickVariedSequence(baseWords, variant + 2, 10).split(' ');
  const out = [];
  for (let i = 0; i < 12; i++) {
    const cw = capWords[i % Math.max(1, capWords.length)] || `${targetCaps[0]}at`;
    const fw = fillerWords[i % fillerWords.length] || 'and';
    if (hasColon && i % 5 === 2) out.push(`${cw}: ${fw}`);
    else if (hasQuestion && i % 5 === 4) out.push(`${cw} ${fw}?`);
    else out.push(i % 2 === 0 ? `${cw} ${fw}` : `${fw} ${cw}`);
  }
  return out.join(' ');
}

function generateShiftCapitalsStage(localIdx, globalNum, targetAcc, targetWpm) {
  const baseLearned = [...FULL_LOWERCASE_ALPHABET, ';', ',', '.', '/', ' '];

  if (globalNum <= 162) {
    const offset = globalNum - 121;
    const pairIdx = Math.floor(offset / 3);
    const step = offset % 3; // 0 = Learn, 1 = Review, 2 = Practice
    const pair = SHIFT_PAIR_ORDER[pairIdx];
    const pairLabel = `${pair.a} and ${pair.b === ':' ? 'Colon (:)' : pair.b === '?' ? 'Question (?)' : pair.b}`;
    const prevCaps = buildLearnedCapsUpToPair(pairIdx - 1);
    const allCapsUpToHere = buildLearnedCapsUpToPair(pairIdx);
    const learnedUpToHere = [...baseLearned, ...allCapsUpToHere];

    if (step === 0) {
      const sets = buildPairLearnExercises(pair.a, pair.b);
      return {
        stageType: 'Learn',
        unitTitle: `Shift Pair: ${pair.a} & ${pair.b}`,
        title: `Shift Keys ${pairLabel}`,
        objective: `Use opposite Shift cleanly for ${pairLabel}.`,
        keyGuidance: pair.handHint,
        newKeys: [pair.a, pair.b],
        previousKeys: [...baseLearned, ...prevCaps],
        learnedKeys: [pair.a, pair.b, ' '],
        restrictedKeysMode: true,
        accuracyPriority: true,
        exercises: makeLearnExercises(sets.drill, sets.mix, targetAcc, targetWpm),
      };
    }

    if (step === 1) {
      const olderPool = [...prevCaps, 'f', 'j', 'd', 'k', 'a', ';'];
      const rev = buildPairReviewExercises(pair.a, pair.b, olderPool, pairIdx + 3);
      return {
        stageType: 'Review',
        unitTitle: `Shift Pair: ${pair.a} & ${pair.b}`,
        title: `Review Shift Keys ${pairLabel}`,
        objective: `Blend ${pairLabel} (~60%) with earlier capitals and lowercase anchors (~40%).`,
        keyGuidance: pair.handHint,
        newKeys: [pair.a, pair.b],
        previousKeys: [...baseLearned, ...prevCaps],
        learnedKeys: learnedUpToHere,
        restrictedKeysMode: true,
        accuracyPriority: true,
        exercises: makeThreeExercises({
          drill: rev.drill,
          mix: rev.mix,
          third: rev.patterns,
          thirdLabel: 'Patterns',
          targetAcc,
          targetWpm,
          maxLen: 148,
        }),
      };
    }

    const capSampleLine = buildCapitalizedWordsForLearned(learnedUpToHere, [pair.a, pair.b], pairIdx);
    const capSentencePool = filterSentencesByKeys(CURATED_CH6_SENTENCES, learnedUpToHere);
    const thirdEx = capSentencePool.length >= 2
      ? pickVariedSequence(capSentencePool, pairIdx, 2)
      : buildCapitalizedWordsForLearned(learnedUpToHere, allCapsUpToHere, pairIdx + 5);

    return {
      stageType: 'Practice',
      unitTitle: `Shift Practice: ${pair.a} & ${pair.b}`,
      title: `Practice Shift Keys ${pairLabel}`,
      objective: `Type real capitalized words and mixed phrases using ${pairLabel} plus all learned keys.`,
      keyGuidance: 'Release Shift smoothly immediately after striking the target key.',
      newKeys: [pair.a, pair.b],
      previousKeys: learnedUpToHere,
      learnedKeys: learnedUpToHere,
      restrictedKeysMode: true,
      accuracyPriority: false,
      exercises: [
        makeExercise('ex-1', 'combos', 'Shift Alternation', 'Alternate between capitals and lowercase smoothly.', buildPatternTokens([pair.a, pair.b, pair.a.toLowerCase(), pair.b.toLowerCase(), 'a', 's'], pairIdx, 14), targetAcc, targetWpm),
        makeExercise('ex-2', 'words', 'Capitalized Words', 'Type capitalized words in realistic context.', capSampleLine, targetAcc, targetWpm),
        makeExercise('ex-3', 'phrases', 'Mixed Capital Fluency', 'Blend capitals seamlessly with lowercase prose.', thirdEx, targetAcc, targetWpm),
      ],
    };
  }

  // Stages 163–167: Shift reviews & Chapter Exam
  const allCaps = buildLearnedCapsUpToPair(SHIFT_PAIR_ORDER.length - 1);
  const fullShiftLearned = [...baseLearned, ...allCaps];
  const ch6Pool = filterSentencesByKeys(CURATED_CH6_SENTENCES, fullShiftLearned);

  if (globalNum === 163) {
    const leftCaps = ['Q', 'W', 'E', 'R', 'T', 'A', 'S', 'D', 'F', 'G', 'Z', 'X', 'C', 'V', 'B'];
    return {
      stageType: 'Review',
      unitTitle: 'Left-Hand Capitals',
      title: 'Right Shift for Left-Hand Capitals',
      objective: 'Hold Right Shift with your right pinky while tapping left-hand capital letters cleanly.',
      keyGuidance: 'Keep your left wrist steady during Right Shift combinations.',
      newKeys: leftCaps,
      previousKeys: fullShiftLearned,
      learnedKeys: fullShiftLearned,
      restrictedKeysMode: true,
      accuracyPriority: false,
      exercises: [
        makeExercise('ex-1', 'combos', 'Left-Cap Patterns', 'Drill left-hand Shift reaches.', buildPatternTokens(leftCaps.slice(0, 8), 2, 14), targetAcc, targetWpm),
        makeExercise('ex-2', 'words', 'Left-Start Words', 'Capitalize left-hand starter words cleanly.', buildCapitalizedWordsForLearned(fullShiftLearned, leftCaps, 3), targetAcc, targetWpm),
        makeExercise('ex-3', 'sentences', 'Capitalized Sentences', 'Keep Shift transitions crisp in sentences.', pickVariedSequence(ch6Pool, 1, 2), targetAcc, targetWpm),
      ],
    };
  }

  if (globalNum === 164) {
    const rightCaps = ['Y', 'U', 'I', 'O', 'P', 'H', 'J', 'K', 'L', ':', 'N', 'M', '?'];
    return {
      stageType: 'Review',
      unitTitle: 'Right-Hand Capitals',
      title: 'Left Shift for Right-Hand Capitals',
      objective: 'Hold Left Shift with your left pinky while tapping right-hand capitals, colon, and question mark.',
      keyGuidance: 'Let your right fingers tap smoothly while Left Shift holds steady.',
      newKeys: rightCaps,
      previousKeys: fullShiftLearned,
      learnedKeys: fullShiftLearned,
      restrictedKeysMode: true,
      accuracyPriority: false,
      exercises: [
        makeExercise('ex-1', 'combos', 'Right-Cap Patterns', 'Drill right-hand Shift reaches.', buildPatternTokens(rightCaps.slice(0, 8), 4, 14), targetAcc, targetWpm),
        makeExercise('ex-2', 'words', 'Right-Start Words', 'Capitalize right-hand starter words cleanly.', buildCapitalizedWordsForLearned(fullShiftLearned, rightCaps.filter((c) => /^[A-Z]$/.test(c)), 6), targetAcc, targetWpm),
        makeExercise('ex-3', 'sentences', 'Question & Colon Sentences', 'Practice colons and question marks inside sentences.', pickVariedSequence(ch6Pool, 4, 2), targetAcc, targetWpm),
      ],
    };
  }

  if (globalNum === 165) {
    const cleanProper = filterSentencesByKeys(CAPITAL_SHIFT_PHRASES, fullShiftLearned);
    return {
      stageType: 'Practice',
      unitTitle: 'Proper Nouns',
      title: 'Names, Cities, and Calendar Titles',
      objective: 'Switch effortlessly between lowercase connectors and capitalized names, days, and cities.',
      keyGuidance: 'Avoid holding Shift too long so the second letter stays lowercase.',
      newKeys: ['Shift', 'A–Z'],
      previousKeys: fullShiftLearned,
      learnedKeys: fullShiftLearned,
      restrictedKeysMode: true,
      accuracyPriority: false,
      exercises: [
        makeExercise('ex-1', 'words', 'Cities & Names', 'Type capitalized proper nouns evenly.', pickVariedSequence(cleanProper, 0, 3), targetAcc, targetWpm),
        makeExercise('ex-2', 'words', 'Months & Days', 'Alternate calendar words smoothly.', pickVariedSequence(cleanProper, 2, 3), targetAcc, targetWpm),
        makeExercise('ex-3', 'sentences', 'Geographic Prose', 'Apply proper nouns inside full sentences.', pickVariedSequence(ch6Pool, 0, 3), targetAcc, targetWpm),
      ],
    };
  }

  if (globalNum === 166) {
    const colQSentences = ch6Pool.filter((s) => s.includes(':') || s.includes('?'));
    return {
      stageType: 'Review',
      unitTitle: 'Colons & Questions',
      title: 'Shift Punctuation (: and ?) Review',
      objective: 'Coordinate Shift smoothly on colons, question marks, and sentence starters.',
      keyGuidance: 'Return immediately to home row after typing : or ?.',
      newKeys: [':', '?'],
      previousKeys: fullShiftLearned,
      learnedKeys: fullShiftLearned,
      restrictedKeysMode: true,
      accuracyPriority: true,
      exercises: [
        makeExercise('ex-1', 'combos', 'Colon & Question Drill', 'Mix colon and question endings with words.', buildCapitalizedWordsForLearned(fullShiftLearned, ['A', 'C', 'W', 'H'], 9), targetAcc, targetWpm),
        makeExercise('ex-2', 'sentences', 'Questions & Clauses', 'Type clear questions and colon clauses.', pickVariedSequence(colQSentences, 1, 3), targetAcc, targetWpm),
        makeExercise('ex-3', 'sentences', 'Full Dialogue Check', 'Balance punctuation precision with steady flow.', pickVariedSequence(colQSentences, 5, 3), targetAcc, targetWpm),
      ],
    };
  }

  return {
    stageType: 'Mastery Assessment',
    unitTitle: 'Chapter 5 Exam',
    title: 'Shift and Capitals Mastery Exam',
    objective: 'Clear Chapter 5 with accurate Left/Right Shift timing across all 26 capitals, colon, and question mark.',
    keyGuidance: 'Keep both hands poised and release Shift crisply after every capital.',
    newKeys: ['A–Z', ':', '?'],
    previousKeys: fullShiftLearned,
    learnedKeys: fullShiftLearned,
    restrictedKeysMode: true,
    accuracyPriority: true,
    exercises: [
      makeExercise('ex-1', 'combos', 'Alphabet Shift Check', 'All-letter capitalization check.', buildCapitalizedWordsForLearned(fullShiftLearned, ['F', 'J', 'D', 'K', 'A', 'S', 'T', 'Y'], 11), Math.max(88, targetAcc), targetWpm),
      makeExercise('ex-2', 'sentences', 'Dialogue & Lists', 'Capitalized sentences with punctuation.', pickVariedSequence(ch6Pool, 7, 3), Math.max(88, targetAcc), targetWpm),
      makeExercise('ex-3', 'mastery', 'Capitals Capstone', 'Complete final Shift verification run.', pickVariedSequence(ch6Pool, 13, 3), Math.max(90, targetAcc), targetWpm),
    ],
  };
}

// ---------------------------------------------------------------------------
// CHAPTER 6: SENTENCES (Stages 168–250)
// ---------------------------------------------------------------------------
function generateSentencesStage(localIdx, globalNum, targetAcc, targetWpm) {
  const ch6Keys = [
    ...FULL_LOWERCASE_ALPHABET,
    ...FULL_LOWERCASE_ALPHABET.map((c) => c.toUpperCase()),
    ';', ',', '.', '/', ':', '?', ' ',
  ];
  const isFinal = globalNum === 250;
  const allCleanSentences = [
    ...filterSentencesByKeys(CURATED_CH6_SENTENCES, ch6Keys),
    ...filterSentencesByKeys(INTERMEDIATE_SENTENCES, ch6Keys),
  ];
  const cleanLower = filterSentencesByKeys(FULL_LOWERCASE_SENTENCES, ch6Keys);
  const modes = [
    'Sentence Cadence & Pacing',
    'Questions & Dialogue Clauses',
    'Proper Nouns in Connected Sentences',
    'Multi-Sentence Flow & Eyes-Ahead Reading',
  ];
  const modeName = modes[localIdx % modes.length];
  const part = Math.floor(localIdx / modes.length) + 1;

  return {
    stageType: isFinal ? 'Mastery Assessment' : 'Sentence Practice',
    unitTitle: 'Sentence Fluency',
    title: isFinal ? 'Sentences Chapter Mastery Exam' : `${modeName} — Part ${part}`,
    objective: isFinal
      ? 'Complete connected multi-sentence passages at 88%+ accuracy without digits or extra symbols.'
      : 'Build smooth sight-reading and steady rhythm across complete capitalized sentences.',
    keyGuidance: 'Look ahead to the next word before finishing the current sentence.',
    newKeys: ['A–Z', 'a–z', ',', '.', ':', '?', '/'],
    previousKeys: ch6Keys,
    learnedKeys: ch6Keys,
    restrictedKeysMode: true,
    accuracyPriority: isFinal,
    exercises: [
      makeExercise('ex-1', 'sentences', 'Warm-up Sentences', 'Establish even tempo across crisp sentences.', pickVariedSequence(allCleanSentences, localIdx * 2, 2), targetAcc, targetWpm),
      makeExercise('ex-2', 'sentences', 'Connected Flow', 'Transition cleanly across commas, colons, and periods.', pickVariedSequence(allCleanSentences, localIdx * 2 + 5, 3), targetAcc, targetWpm),
      makeExercise('ex-3', isFinal ? 'mastery' : 'sentences', isFinal ? 'Chapter 6 Exam Passage' : 'Endurance Sentence Run', 'Sustain steady rhythm from capital opener to final period.', pickVariedSequence([...allCleanSentences, ...cleanLower], localIdx * 3 + 1, isFinal ? 4 : 3), isFinal ? Math.max(90, targetAcc) : targetAcc, targetWpm),
    ],
  };
}

// ---------------------------------------------------------------------------
// CHAPTER 7: NUMBERS (Stages 251–290)
// ---------------------------------------------------------------------------
const NUMBER_PAIR_ORDER = [
  { a: '4', b: '7', fingerHint: 'Left index reaches up to 4; right index reaches up to 7.' },
  { a: '3', b: '8', fingerHint: 'Left middle finger reaches to 3; right middle finger reaches to 8.' },
  { a: '2', b: '9', fingerHint: 'Left ring finger reaches to 2; right ring finger reaches to 9.' },
  { a: '1', b: '0', fingerHint: 'Left pinky reaches to 1; right pinky reaches to 0.' },
  { a: '5', b: '6', fingerHint: 'Left index stretches up-right to 5; right index reaches up-left to 6.' },
];

function buildNumericContextTokens(digitsPool, variant, learnedKeys) {
  const d = (i) => digitsPool[(variant + i * 3 + Math.floor(variant / 10) * (i + 1)) % digitsPool.length];
  const validClocks = ['08:30', '09:15', '10:45', '12:00', '14:20', '16:40', '19:05', '21:30'].filter((c) =>
    isTextPermittedByKeys(c, learnedKeys)
  );
  const validDates = ['04/07', '08/19', '10/25', '12/16', '05/06'].filter((dt) =>
    isTextPermittedByKeys(dt, learnedKeys)
  );
  const clockA = validClocks[variant % Math.max(1, validClocks.length)] || `${d(0)}${d(1)}.${d(2)}`;
  const dateA = validDates[variant % Math.max(1, validDates.length)] || `${d(0)}${d(1)}/${d(1)}${d(0)}`;
  const rawTokens = [
    `Batch ${d(0)}${d(1)}`,
    `Code ${d(1)}${d(0)}${d(0)}`,
    `${d(1)}.${d(2)}${d(0)}`,
    dateA,
    `Room ${d(0)}${d(1)}${d(2)} logged ${d(0)}${d(1)} items at ${clockA}.`,
    `Page ${d(1)}${d(0)} lists ${d(0)}${d(2)} scores totaling ${d(2)}${d(1)},${d(0)}${d(1)}${d(0)}.`,
  ];
  return rawTokens.filter((t) => isTextPermittedByKeys(t, learnedKeys)).join(' ');
}

function generateNumbersStage(localIdx, globalNum, targetAcc, targetWpm) {
  const ch6Keys = [
    ...FULL_LOWERCASE_ALPHABET,
    ...FULL_LOWERCASE_ALPHABET.map((c) => c.toUpperCase()),
    ';', ',', '.', '/', ':', '?', ' ',
  ];

  if (globalNum <= 265) {
    const offset = globalNum - 251;
    const pairIdx = Math.floor(offset / 3);
    const step = offset % 3; // 0 = Learn, 1 = Review, 2 = Practice
    const pair = NUMBER_PAIR_ORDER[pairIdx];
    const prevDigits = NUMBER_PAIR_ORDER.slice(0, pairIdx).flatMap((p) => [p.a, p.b]);
    const allDigitsUpToHere = [...prevDigits, pair.a, pair.b];
    const learnedUpToHere = [...ch6Keys, ...allDigitsUpToHere];

    if (step === 0) {
      const sets = buildPairLearnExercises(pair.a, pair.b);
      return {
        stageType: 'Learn',
        unitTitle: `Digits: ${pair.a} & ${pair.b}`,
        title: `Number Keys ${pair.a} and ${pair.b}`,
        objective: `Reach up from home row for digits ${pair.a} and ${pair.b}.`,
        keyGuidance: pair.fingerHint,
        newKeys: [pair.a, pair.b],
        previousKeys: [...ch6Keys, ...prevDigits],
        learnedKeys: [pair.a, pair.b, ' '],
        restrictedKeysMode: true,
        accuracyPriority: true,
        exercises: makeLearnExercises(sets.drill, sets.mix, targetAcc, targetWpm),
      };
    }

    if (step === 1) {
      const olderPool = prevDigits.length > 0 ? [...prevDigits, 'f', 'j', 'r', 'u'] : ['f', 'j', 'r', 'u', 'd', 'k'];
      const rev = buildPairReviewExercises(pair.a, pair.b, olderPool, pairIdx + 2);
      return {
        stageType: 'Review',
        unitTitle: `Digits: ${pair.a} & ${pair.b}`,
        title: `Review Digits ${pair.a} and ${pair.b}`,
        objective: `Mix new digits ${pair.a} and ${pair.b} (~60%) with earlier keys (~40%).`,
        keyGuidance: pair.fingerHint,
        newKeys: [pair.a, pair.b],
        previousKeys: [...ch6Keys, ...prevDigits],
        learnedKeys: learnedUpToHere,
        restrictedKeysMode: true,
        accuracyPriority: true,
        exercises: makeThreeExercises({
          drill: rev.drill,
          mix: rev.mix,
          third: rev.patterns,
          thirdLabel: 'Patterns',
          targetAcc,
          targetWpm,
          maxLen: 148,
        }),
      };
    }

    const numContext1 = buildNumericContextTokens(allDigitsUpToHere, pairIdx + 1, learnedUpToHere);
    const numContext2 = buildNumericContextTokens(allDigitsUpToHere, pairIdx + 5, learnedUpToHere);
    return {
      stageType: 'Practice',
      unitTitle: `Number Context: ${pair.a} & ${pair.b}`,
      title: `Practice Digits ${pair.a} and ${pair.b} in Context`,
      objective: `Combine digits ${allDigitsUpToHere.join(', ')} with times, decimals, and real prose.`,
      keyGuidance: 'Return lightly to the home row after every upward number reach.',
      newKeys: [pair.a, pair.b],
      previousKeys: learnedUpToHere,
      learnedKeys: learnedUpToHere,
      restrictedKeysMode: true,
      accuracyPriority: true,
      exercises: [
        makeExercise('ex-1', 'combos', 'Digit Combinations', 'Alternate digits smoothly.', buildPatternTokens(allDigitsUpToHere, pairIdx, 14), targetAcc, targetWpm),
        makeExercise('ex-2', 'sentences', 'Clocks & Decimals', 'Type realistic numeric readings.', numContext1, targetAcc, targetWpm),
        makeExercise('ex-3', 'sentences', 'Numeric Sentences', 'Integrate figures smoothly into sentences.', numContext2, targetAcc, targetWpm),
      ],
    };
  }

  // Stages 266–290: Mixed Number Practice (all digits 0–9 + ch6 keys only)
  const allDigits = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9'];
  const fullNumLearned = [...ch6Keys, ...allDigits];
  const isFinal = globalNum === 290;
  const subIdx = globalNum - 266;
  const focusNames = [
    'Timestamps & Schedules',
    'Decimals & Measurements',
    'Slash Dates & Codes',
    'Large Counts & Tables',
    'Mixed Numeric Prose',
  ];
  const theme = focusNames[subIdx % focusNames.length];
  const round = Math.floor(subIdx / focusNames.length) + 1;

  return {
    stageType: isFinal ? 'Mastery Assessment' : 'Number Practice',
    unitTitle: 'Mixed Number Fluency',
    title: isFinal ? 'Number Row Mastery Exam' : `${theme} — Drill ${round}`,
    objective: isFinal
      ? 'Pass the full 0–9 number row exam across times, dates, measurements, and sentences.'
      : `Type ${theme.toLowerCase()} with confident vertical reaches and high accuracy.`,
    keyGuidance: 'Keep fingers hovering above F and J so vertical number reaches stay compact.',
    newKeys: allDigits,
    previousKeys: fullNumLearned,
    learnedKeys: fullNumLearned,
    restrictedKeysMode: true,
    accuracyPriority: true,
    exercises: [
      makeExercise('ex-1', 'combos', 'Full Row Digits', 'Step across all ten top-row digits.', buildPatternTokens(allDigits, subIdx + 3, 16), targetAcc, targetWpm),
      makeExercise('ex-2', 'sentences', 'Numeric Data Lines', 'Type clean timestamps, decimals, and counts.', buildNumericContextTokens(allDigits, subIdx * 3 + 1, fullNumLearned), targetAcc, targetWpm),
      makeExercise('ex-3', isFinal ? 'mastery' : 'sentences', isFinal ? 'Numbers Exam Passage' : 'Contextual Numbers', 'Finish smoothly with zero digit hesitations.', buildNumericContextTokens(allDigits, subIdx * 7 + 5, fullNumLearned), isFinal ? Math.max(91, targetAcc) : targetAcc, targetWpm),
    ],
  };
}

// ---------------------------------------------------------------------------
// CHAPTER 8: SYMBOLS (Stages 291–340)
// ---------------------------------------------------------------------------
const SYMBOL_PAIR_ORDER = [
  { a: '$', b: '&', hint: 'Left index Shift+4 ($), right index Shift+7 (&).' },
  { a: '#', b: '*', hint: 'Left middle Shift+3 (#), right middle Shift+8 (*).' },
  { a: '@', b: '(', hint: 'Left ring Shift+2 (@), right ring Shift+9 (().' },
  { a: '!', b: ')', hint: 'Left pinky Shift+1 (!), right pinky Shift+0 ()).' },
  { a: '%', b: '^', hint: 'Left index Shift+5 (%), right index Shift+6 (^).' },
  { a: '~', b: '`', hint: 'Left pinky reaches upper-left for tilde (~) and backtick (`).' },
  { a: "'", b: '"', hint: 'Right pinky reaches right of semicolon for apostrophe (\') and quote (").' },
  { a: '-', b: '=', hint: 'Right pinky reaches top-right for hyphen (-) and equals (=).' },
  { a: '_', b: '+', hint: 'Left Shift + right pinky for underscore (_) and plus (+).' },
  { a: '[', b: ']', hint: 'Right pinky reaches upper-right bracket keys [ and ].' },
  { a: '{', b: '}', hint: 'Left Shift + right pinky brackets for { and }.' },
  { a: '\\', b: '|', hint: 'Right pinky outer reach for backslash (\\) and Shift pipe (|).' },
  { a: '<', b: '>', hint: 'Left Shift + right middle/ring for < and >.' },
];

function buildSymbolPracticeText(pair, learnedUpToHere, variant) {
  const syms = learnedUpToHere.filter((k) => k.length === 1 && !/[a-zA-Z0-9\s]/.test(k));
  const has = (ch) => learnedUpToHere.includes(ch);
  const snippets = [];

  if (pair.a === '$' || (has('$') && has('&'))) snippets.push('$40 & $75 cost $115 & save $25.');
  if (pair.a === '#' || (has('#') && has('*'))) snippets.push('Tag #42* note #108* count 3*8*2.');
  if (pair.a === '@' || (has('@') && has('(') && has(')'))) snippets.push('Email pilot@academy.dev (open) & team@app.org (ready).');
  else if (pair.a === '@' || (has('@') && has('('))) snippets.push('Mail pilot@keypilot.dev (stage 297 @ 08:30 (note.');
  if (pair.a === '!' || (has('!') && has(')'))) snippets.push('Ready! Check item 1) and item 2)! Great! (ok)');
  if (pair.a === '%' || (has('%') && has('^'))) snippets.push('Score 98% ^2 gain 5^3 at 100% accuracy!');
  if (pair.a === '~' || (has('~') && has('`'))) snippets.push('Open ~/docs and run `check` in `home/~notes`.');
  if (pair.a === "'" || (has("'") && has('"'))) snippets.push('She said, "It\'s clean!" Don\'t rush "exact" quotes.');
  if (pair.a === '-' || (has('-') && has('='))) snippets.push('Set x = 42 - 18; item-1 = clear, date 2026-12-16.');
  if (pair.a === '_' || (has('_') && has('+'))) snippets.push('user_score + bonus_xp = total_xp + 150.');
  if (pair.a === '[' || (has('[') && has(']'))) snippets.push('List [1, 2, 3] and keys [a, s, d, f] match [0].');
  if (pair.a === '{' || (has('{') && has('}'))) snippets.push('Config { mode: "focus", speed: 95 } -> { ok }.');
  if (pair.a === '\\' || (has('\\') && has('|'))) snippets.push('Path C:\\Users\\docs or a | b | c\\d flags.');
  if (pair.a === '<' || (has('<') && has('>'))) snippets.push('Check x < 10 and y > 2; tag <note>ok</note>.');

  const safeMatches = snippets.filter((s) => isTextPermittedByKeys(s, learnedUpToHere));
  if (safeMatches.length >= 2) {
    return `${safeMatches[variant % safeMatches.length]} ${safeMatches[(variant + 1) % safeMatches.length]}`;
  }
  const active = [pair.a, pair.b, syms[variant % Math.max(1, syms.length)] || pair.a];
  const tokens = [];
  for (let i = 0; i < 12; i++) {
    const s1 = active[i % active.length];
    const s2 = active[(i + 1) % active.length];
    tokens.push(`${s1}a${s2}1`, `data${s1}${i + 10}${s2}`);
  }
  return tokens.join(' ');
}

function generateSymbolsStage(localIdx, globalNum, targetAcc, targetWpm) {
  const preSymbolKeys = [
    ...FULL_LOWERCASE_ALPHABET,
    ...FULL_LOWERCASE_ALPHABET.map((c) => c.toUpperCase()),
    '0', '1', '2', '3', '4', '5', '6', '7', '8', '9',
    ';', ',', '.', '/', ':', '?', ' ',
  ];

  if (globalNum <= 329) {
    const offset = globalNum - 291;
    const pairIdx = Math.floor(offset / 3);
    const step = offset % 3;
    const pair = SYMBOL_PAIR_ORDER[pairIdx];
    const prevSyms = SYMBOL_PAIR_ORDER.slice(0, pairIdx).flatMap((p) => [p.a, p.b]);
    const allSymsUpToHere = [...prevSyms, pair.a, pair.b];
    const learnedUpToHere = [...preSymbolKeys, ...allSymsUpToHere];

    if (step === 0) {
      const sets = buildPairLearnExercises(pair.a, pair.b);
      return {
        stageType: 'Learn',
        unitTitle: `Symbols: ${pair.a} & ${pair.b}`,
        title: `Symbol Keys ${pair.a} and ${pair.b}`,
        objective: `Locate and press symbols ${pair.a} and ${pair.b} accurately.`,
        keyGuidance: pair.hint,
        newKeys: [pair.a, pair.b],
        previousKeys: [...preSymbolKeys, ...prevSyms],
        learnedKeys: [pair.a, pair.b, ' '],
        restrictedKeysMode: true,
        accuracyPriority: true,
        exercises: makeLearnExercises(sets.drill, sets.mix, targetAcc, targetWpm),
      };
    }

    if (step === 1) {
      const olderPool = prevSyms.length > 0 ? [...prevSyms, '4', '7', 'a', ';'] : ['4', '7', 'a', ';', 'f', 'j'];
      const rev = buildPairReviewExercises(pair.a, pair.b, olderPool, pairIdx + 1);
      return {
        stageType: 'Review',
        unitTitle: `Symbols: ${pair.a} & ${pair.b}`,
        title: `Review Symbols ${pair.a} and ${pair.b}`,
        objective: `Blend ${pair.a} and ${pair.b} (~60%) with previously learned keys (~40%).`,
        keyGuidance: pair.hint,
        newKeys: [pair.a, pair.b],
        previousKeys: [...preSymbolKeys, ...prevSyms],
        learnedKeys: learnedUpToHere,
        restrictedKeysMode: true,
        accuracyPriority: true,
        exercises: makeThreeExercises({
          drill: rev.drill,
          mix: rev.mix,
          third: rev.patterns,
          thirdLabel: 'Patterns',
          targetAcc,
          targetWpm,
          maxLen: 148,
        }),
      };
    }

    const symText1 = buildSymbolPracticeText(pair, learnedUpToHere, pairIdx);
    const symText2 = buildSymbolPracticeText(pair, learnedUpToHere, pairIdx + 3);
    return {
      stageType: 'Practice',
      unitTitle: `Symbol Context: ${pair.a} & ${pair.b}`,
      title: `Practice Symbols ${pair.a} and ${pair.b}`,
      objective: `Type realistic expressions, labels, and lines featuring ${pair.a} and ${pair.b}.`,
      keyGuidance: 'Use opposite-hand Shift cleanly on shifted symbols.',
      newKeys: [pair.a, pair.b],
      previousKeys: learnedUpToHere,
      learnedKeys: learnedUpToHere,
      restrictedKeysMode: true,
      accuracyPriority: true,
      exercises: [
        makeExercise('ex-1', 'combos', 'Symbol Clusters', 'Transition between symbols and anchors.', buildPatternTokens([pair.a, pair.b, 'a', '1', ';'], pairIdx, 14), targetAcc, targetWpm),
        makeExercise('ex-2', 'combos', 'Technical Tokens', 'Apply symbols alongside digits and words.', symText1, targetAcc, targetWpm),
        makeExercise('ex-3', 'sentences', 'Mixed Context', 'Keep smooth rhythm through symbol prose.', symText2, targetAcc, targetWpm),
      ],
    };
  }

  // Stages 330–340: Full Symbol Integration & Chapter 8 Exam
  const isFinal = globalNum === 340;
  const subIdx = globalNum - 330;
  const allSymbolList = SYMBOL_PAIR_ORDER.flatMap((p) => [p.a, p.b]);
  const fullKeyboardKeys = [...preSymbolKeys, ...allSymbolList];
  const themes = [
    'Paired Delimiters & Nesting',
    'Code Operators & Variables',
    'Paths, Pipes & Markup Tags',
    'Quotes, Currency & Percentages',
  ];
  const titleText = isFinal
    ? 'Symbols Mastery Chapter Exam'
    : `${themes[subIdx % themes.length]} — Practice ${Math.floor(subIdx / themes.length) + 1}`;

  return {
    stageType: isFinal ? 'Mastery Assessment' : 'Symbol Practice',
    unitTitle: 'Full Symbol Fluency',
    title: titleText,
    objective: isFinal
      ? 'Prove full mastery of all 26 symbols alongside numbers and prose.'
      : 'Combine brackets, quotes, operators, and punctuation smoothly in realistic syntax.',
    keyGuidance: 'Keep wrists centered while reaching to upper and outer symbol keys.',
    newKeys: allSymbolList,
    previousKeys: fullKeyboardKeys,
    learnedKeys: ['Full Keyboard'],
    restrictedKeysMode: true,
    accuracyPriority: true,
    exercises: [
      makeExercise('ex-1', 'combos', 'Token Precision', 'Warm up mixed symbol tokens cleanly.', pickVariedSequence(SYMBOL_TOKENS, subIdx * 2, 10), targetAcc, targetWpm),
      makeExercise('ex-2', 'sentences', 'Punctuated Sentences', 'Type dense symbols inside full sentences.', pickVariedSequence(CURATED_SYMBOL_SENTENCES, subIdx, 2), targetAcc, targetWpm),
      makeExercise('ex-3', isFinal ? 'mastery' : 'sentences', isFinal ? 'Chapter 8 Exam Run' : 'Full Syntax Check', 'Maintain 90%+ accuracy through the final character.', pickVariedSequence(CURATED_SYMBOL_SENTENCES, subIdx + 4, isFinal ? 3 : 2), isFinal ? Math.max(92, targetAcc) : targetAcc, targetWpm),
    ],
  };
}

// ---------------------------------------------------------------------------
// CHAPTER 9: TRICKY WORDS AND PATTERNS (Stages 341–400)
// ---------------------------------------------------------------------------
function generateTrickyPatternsStage(localIdx, globalNum, targetAcc, targetWpm) {
  const isFinal = globalNum === 400;
  const keys = Object.keys(COMMON_COMBO_WORDS);
  const combo = keys[localIdx % keys.length];
  const tracks = [
    'Double Letters & Same-Finger Jumps',
    'Opposite-Hand High-Speed Alternation',
    'Outer-Finger & Rare-Letter Vocabulary',
    'Apostrophes, Hyphens & Tricky Endings',
  ];
  const trackName = tracks[localIdx % tracks.length];
  const cycle = Math.floor(localIdx / tracks.length) + 1;
  const comboWords = COMMON_COMBO_WORDS[combo] || CURATED_CUMULATIVE_WORDS;
  const sentences = [...ALL_CAPITAL_SENTENCES, ...CURATED_SYMBOL_SENTENCES];

  return {
    stageType: isFinal ? 'Mastery Assessment' : 'Pattern Practice',
    unitTitle: 'Tricky Words & Fluency Patterns',
    title: isFinal ? 'Tricky Words and Patterns Exam' : `${trackName} — Set ${cycle}`,
    objective: isFinal
      ? 'Navigate tricky letter pairs, rare words, and mixed punctuation smoothly at 91%+ accuracy.'
      : 'Turn awkward multi-letter jumps and complex words into automatic smooth motion.',
    keyGuidance: `Preview the "${combo}" cluster ahead of your active finger stroke.`,
    newKeys: ['Full Keyboard'],
    previousKeys: ['Full Keyboard'],
    learnedKeys: ['Full Keyboard'],
    restrictedKeysMode: false,
    accuracyPriority: isFinal,
    exercises: [
      makeExercise('ex-1', 'combos', `"${combo}" Cluster Warm-up`, 'Practice real words featuring this cluster.', pickVariedSequence(comboWords, localIdx + Math.floor(localIdx / 6), 10), targetAcc, targetWpm),
      makeExercise('ex-2', 'words', 'Challenging Vocabulary', 'Type tricky multi-syllable and double-letter words.', pickVariedSequence([...comboWords, ...CURATED_CUMULATIVE_WORDS.slice(180, 260)], localIdx * 3 + Math.floor(localIdx / 12), 16), targetAcc, targetWpm),
      makeExercise('ex-3', isFinal ? 'mastery' : 'sentences', isFinal ? 'Chapter 9 Exam Passage' : 'Tricky Pattern Sentences', 'Apply challenging words smoothly in full sentences.', pickVariedSequence(sentences, localIdx * 2 + Math.floor(localIdx / 9), isFinal ? 4 : 3), isFinal ? Math.max(92, targetAcc) : targetAcc, targetWpm),
    ],
  };
}

// ---------------------------------------------------------------------------
// CHAPTERS 10–12 (Stages 401–684)
// ---------------------------------------------------------------------------
function generateParagraphsStage(localIdx, globalNum, targetAcc, targetWpm) {
  const isFinal = globalNum === 500;
  const p1 = ALL_PROSE_PARAGRAPHS[localIdx % ALL_PROSE_PARAGRAPHS.length];
  const p2 = ALL_PROSE_PARAGRAPHS[(localIdx + 5) % ALL_PROSE_PARAGRAPHS.length];
  const s1 = pickVariedSequence([...ALL_CAPITAL_SENTENCES, ...ALL_NUMBER_SENTENCES], localIdx * 2, 3);
  const themes = ['Everyday Prose', 'Workspace Stories', 'Structured Reporting', 'Rhythm & Continuity'];
  const title = isFinal
    ? 'Paragraphs Mastery Chapter Exam'
    : `${themes[localIdx % themes.length]} — Paragraph #${localIdx + 1}`;

  return {
    stageType: isFinal ? 'Mastery Assessment' : 'Paragraph Practice',
    unitTitle: 'Connected Paragraphs',
    title,
    objective: 'Sustain relaxed breathing and clean rhythm across connected multi-sentence paragraphs.',
    keyGuidance: 'Let sentences connect naturally without rushing periods or commas.',
    newKeys: ['Full Keyboard'],
    previousKeys: ['Full Keyboard'],
    learnedKeys: ['Full Keyboard'],
    restrictedKeysMode: false,
    accuracyPriority: isFinal,
    exercises: [
      makeExercise('ex-1', 'sentences', 'Opening Rhythm Check', 'Set calm pacing across three sentences.', s1, targetAcc, targetWpm),
      makeExercise('ex-2', 'paragraphs', 'Core Paragraph', 'Type a full connected paragraph smoothly.', p1, targetAcc, targetWpm),
      makeExercise('ex-3', isFinal ? 'mastery' : 'paragraphs', isFinal ? 'Chapter 10 Exam Passage' : 'Extended Paragraph', 'Hold 92%+ accuracy through closing sentences.', isFinal ? `${p1} ${p2}` : p2, isFinal ? Math.max(93, targetAcc) : targetAcc, targetWpm),
    ],
  };
}

function generateAdvancedParagraphsStage(localIdx, globalNum, targetAcc, targetWpm) {
  const isFinal = globalNum === 600;
  const focusAreas = ['Technical Documentation', 'Editorial Precision', 'Narrative Endurance', 'Ergonomic Marathon'];
  const p1 = ALL_PROSE_PARAGRAPHS[(localIdx + Math.floor(localIdx / 15)) % ALL_PROSE_PARAGRAPHS.length];
  const p2 = ALL_PROSE_PARAGRAPHS[(localIdx + 7 + Math.floor(localIdx / 15) * 2) % ALL_PROSE_PARAGRAPHS.length];
  const sym = pickVariedSequence(CURATED_SYMBOL_SENTENCES, localIdx, 2);

  return {
    stageType: isFinal ? 'Mastery Assessment' : 'Paragraph Practice',
    unitTitle: 'Advanced Paragraphs',
    title: isFinal ? 'Advanced Paragraphs Mastery Exam' : `${focusAreas[localIdx % focusAreas.length]} — Passage #${localIdx + 1}`,
    objective: 'Maintain crisp posture, high accuracy, and steady speed across multi-paragraph technical and editorial prose.',
    keyGuidance: 'Keep your eyes two to three words ahead and avoid rushing symbols.',
    newKeys: ['Full Keyboard'],
    previousKeys: ['Full Keyboard'],
    learnedKeys: ['Full Keyboard'],
    restrictedKeysMode: false,
    accuracyPriority: isFinal || localIdx % 2 === 1,
    exercises: [
      makeExercise('ex-1', 'sentences', 'Technical Context Primer', 'Prime complex punctuation and proper nouns.', sym, targetAcc, targetWpm),
      makeExercise('ex-2', 'paragraphs', 'Primary Long Passage', 'Sustain smooth flow through multi-clause writing.', p1, targetAcc, targetWpm),
      makeExercise('ex-3', isFinal ? 'mastery' : 'paragraphs', isFinal ? 'Chapter 11 Exam Passage' : 'Two-Paragraph Endurance', 'Complete extended prose with steady accuracy.', buildStageParagraphMix(ALL_PROSE_PARAGRAPHS, ALL_CAPITAL_SENTENCES, localIdx + 10, isFinal ? 3 : 2), isFinal ? Math.max(94, targetAcc) : targetAcc, targetWpm),
    ],
  };
}

function generateMasteryStage(localIdx, globalNum, targetAcc, targetWpm) {
  const isFinalCapstone = globalNum === 684;
  const milestoneExam = globalNum === 620 || globalNum === 645 || globalNum === 670 || isFinalCapstone;
  const trackUnit =
    localIdx < 21
      ? 'Speed Development Sprints'
      : localIdx < 42
      ? 'Accuracy Gauntlet Mastery'
      : localIdx < 63
      ? 'Technical & Prose Synthesis'
      : 'Apex Endurance Trials';
  const isSpeedFocus = localIdx % 2 === 0 && !milestoneExam;

  const p1 = ALL_PROSE_PARAGRAPHS[localIdx % ALL_PROSE_PARAGRAPHS.length];
  const p2 = ALL_PROSE_PARAGRAPHS[(localIdx + 6) % ALL_PROSE_PARAGRAPHS.length];
  const numLine = pickVariedSequence(ALL_NUMBER_SENTENCES, localIdx, 2);
  const symLine = pickVariedSequence(CURATED_SYMBOL_SENTENCES, localIdx, 2);

  const title = isFinalCapstone
    ? 'Grand KeyPilot 684 Academy Capstone Exam'
    : milestoneExam
    ? `Stage ${globalNum} Academy Mastery Checkpoint`
    : `${trackUnit.split(' ')[0]} ${isSpeedFocus ? 'Flow' : 'Precision'} Trial #${localIdx + 1}`;

  return {
    stageType: milestoneExam ? 'Mastery Assessment' : isSpeedFocus ? 'Speed Challenge' : 'Accuracy Challenge',
    unitTitle: trackUnit,
    title,
    objective: isFinalCapstone
      ? 'Demonstrate complete command of speed, 96%+ accuracy, numbers, symbols, and long-form prose across the final capstone.'
      : 'Balance high sustained WPM with crisp accuracy across technical, numeric, and narrative passages.',
    keyGuidance: 'Maintain calm breathing and eyes-ahead phrasing through every line of this mastery run.',
    newKeys: ['Full Keyboard', 'Mastery'],
    previousKeys: ['Full Keyboard'],
    learnedKeys: ['Full Keyboard'],
    restrictedKeysMode: false,
    accuracyPriority: !isSpeedFocus || milestoneExam,
    exercises: [
      makeExercise('ex-1', 'timed-sprint', 'Mixed Precision Primer', 'Activate fast balanced cadence across numbers and symbols.', `${numLine} ${symLine}`, targetAcc, targetWpm),
      makeExercise('ex-2', 'paragraphs', 'Endurance Passage I', 'Sustain target WPM with minimal corrections.', p1, targetAcc, targetWpm),
      makeExercise('ex-3', milestoneExam ? 'mastery' : 'paragraphs', milestoneExam ? 'Mastery Capstone Run' : 'Endurance Passage II', 'Deliver top-tier consistency to clear this trial.', buildStageParagraphMix(ALL_PROSE_PARAGRAPHS, ALL_CAPITAL_SENTENCES, localIdx + 3, milestoneExam ? 3 : 2), milestoneExam ? Math.min(96, targetAcc + 1) : targetAcc, targetWpm),
    ],
  };
}

function generateStageContent(section, localIdx, globalNum, targetAcc, targetWpm) {
  if (globalNum <= 23) return generateHomeRowStage(localIdx, globalNum, targetAcc, targetWpm);
  if (globalNum <= 46) return generateTopRowStage(localIdx, globalNum, targetAcc, targetWpm);
  if (globalNum <= 67) return generateBottomRowStage(localIdx, globalNum, targetAcc, targetWpm);
  if (globalNum <= 120) return generateWordsAndPatternsStage(localIdx, globalNum, targetAcc, targetWpm);
  if (globalNum <= 167) return generateShiftCapitalsStage(localIdx, globalNum, targetAcc, targetWpm);
  if (globalNum <= 250) return generateSentencesStage(localIdx, globalNum, targetAcc, targetWpm);
  if (globalNum <= 290) return generateNumbersStage(localIdx, globalNum, targetAcc, targetWpm);
  if (globalNum <= 340) return generateSymbolsStage(localIdx, globalNum, targetAcc, targetWpm);
  if (globalNum <= 400) return generateTrickyPatternsStage(localIdx, globalNum, targetAcc, targetWpm);
  if (globalNum <= 500) return generateParagraphsStage(localIdx, globalNum, targetAcc, targetWpm);
  if (globalNum <= 600) return generateAdvancedParagraphsStage(localIdx, globalNum, targetAcc, targetWpm);
  return generateMasteryStage(localIdx, globalNum, targetAcc, targetWpm);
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
      const recommendedWpm = stageNumber <= 67 ? 0 : Math.round(section.baseWpm + wpmBoost);
      const preliminaryMastery = stageNumber === section.endStage || stageNumber === 620 || stageNumber === 645 || stageNumber === 670;
      const requiredAccuracy =
        stageNumber <= 67
          ? preliminaryMastery
            ? 85
            : section.baseAccuracy
          : preliminaryMastery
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
        isInfoStage: Boolean(content.isInfoStage),
        usesTab: Boolean(content.usesTab),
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
          minWpm: stageNumber <= 67 || content.accuracyPriority ? 0 : Math.max(5, Math.floor(recommendedWpm * 0.7)),
          requireAllExercises: !content.isInfoStage,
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
