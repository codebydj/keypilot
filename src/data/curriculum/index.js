import { CURRICULUM_SECTIONS } from './sections.js';
import {
  HOME_ROW_WORDS,
  TOP_ROW_WORDS,
  BOTTOM_ROW_WORDS,
  MIXED_ALPHA_WORDS,
} from './beginner/wordBanks.js';
import {
  INTERMEDIATE_SENTENCES,
  CAPITAL_SHIFT_PHRASES,
  COMMON_COMBO_WORDS,
  NUMBER_PHRASES,
} from './intermediate/wordBanks.js';
import { SYMBOL_TOKENS, ADVANCED_PARAGRAPHS } from './advanced/wordBanks.js';

export { CURRICULUM_SECTIONS };

const STAGE_TYPES = [
  'Introduction',
  'Key Practice',
  'Key Review',
  'Character Practice',
  'Repeated Combos',
  'Finger Travel',
  'Left Hand',
  'Right Hand',
  'Finger Drill',
  'Word Practice',
  'Common Patterns',
  'Sentence Practice',
  'Number Practice',
  'Symbol Practice',
  'Punctuation Practice',
  'Speed Challenge',
  'Accuracy Challenge',
  'Mixed Practice',
  'Paragraph Practice',
  'Mastery Assessment',
];

function pickWords(bank, startIdx, count) {
  const out = [];
  for (let i = 0; i < count; i++) {
    out.push(bank[(startIdx + i) % bank.length]);
  }
  return out.join(' ');
}

function buildKeyDrill(keys, offset, length = 10) {
  const clean = keys.filter((k) => k.length === 1);
  if (!clean.length) return 'asdf jkl; asdf jkl;';
  const tokens = [];
  for (let i = 0; i < length; i++) {
    const a = clean[(offset + i) % clean.length];
    const b = clean[(offset + i + 1) % clean.length];
    if (i % 3 === 0) tokens.push(`${a}${a}${a}`);
    else if (i % 3 === 1) tokens.push(`${a}${b}${a}`);
    else tokens.push(`${b}${a}${b}${a}`);
  }
  return tokens.join(' ');
}

function generateStageContent(section, localIdx, globalNum) {
  const sid = section.id;
  const isFinal = globalNum === section.endStage;

  if (sid === 'intro-home-row') {
    const keys = ['a', 's', 'd', 'f', 'g', 'h', 'j', 'k', 'l', ';'];
    const targetKey = keys[localIdx % keys.length];
    if (localIdx === 0) {
      return {
        stageType: 'Introduction',
        title: 'Home Row Posture & Anchors',
        objective: 'Rest fingers on A S D F and J K L ; and tap gently.',
        targetKeys: ['a', 's', 'd', 'f', 'j', 'k', 'l', ';'],
        exerciseText: 'a s d f j k l ; a s d f j k l ; f j f j a ; s l d k',
        accuracyPriority: true,
      };
    }
    if (localIdx < 20) {
      return {
        stageType: localIdx % 2 === 0 ? 'Key Practice' : 'Repeated Combos',
        title: `Home Key Focus: "${targetKey.toUpperCase()}" (#${localIdx + 1})`,
        objective: `Build clean muscle memory for "${targetKey.toUpperCase()}" with anchor returns.`,
        targetKeys: [targetKey, 'f', 'j'],
        exerciseText: buildKeyDrill([targetKey, 'f', 'j', 'a', 's', 'd', 'k', 'l'], localIdx, 10),
        accuracyPriority: true,
      };
    }
    if (localIdx < 40) {
      const leftOnly = localIdx % 3 === 0;
      const subKeys = leftOnly ? ['a', 's', 'd', 'f', 'g'] : ['h', 'j', 'k', 'l', ';'];
      return {
        stageType: leftOnly ? 'Left Hand' : localIdx % 3 === 1 ? 'Right Hand' : 'Finger Travel',
        title: leftOnly ? `Left Home Hand #${localIdx + 1}` : `Home Row Flow #${localIdx + 1}`,
        objective: 'Develop smooth finger rolls without lifting your wrists.',
        targetKeys: subKeys,
        exerciseText: buildKeyDrill(subKeys, localIdx, 11),
        accuracyPriority: false,
      };
    }
    return {
      stageType: isFinal ? 'Mastery Assessment' : 'Word Practice',
      title: isFinal ? 'Home Row Mastery Exam' : `Home Row Words #${localIdx + 1}`,
      objective: isFinal
        ? 'Pass the Home Row section exam with 88%+ accuracy.'
        : 'Type real English words using strictly home row keys.',
      targetKeys: keys,
      exerciseText: pickWords(HOME_ROW_WORDS, localIdx * 3, isFinal ? 14 : 10),
      accuracyPriority: isFinal,
    };
  }

  if (sid === 'top-row') {
    const keys = ['q', 'w', 'e', 'r', 't', 'y', 'u', 'i', 'o', 'p'];
    const targetKey = keys[localIdx % keys.length];
    if (localIdx < 20) {
      return {
        stageType: localIdx % 2 === 0 ? 'Key Practice' : 'Finger Travel',
        title: `Top Reach "${targetKey.toUpperCase()}" (#${localIdx + 1})`,
        objective: `Reach up cleanly to "${targetKey.toUpperCase()}" and return to home row.`,
        targetKeys: [targetKey, 'f', 'j'],
        exerciseText: buildKeyDrill([targetKey, 'e', 'r', 'u', 'i', 'f', 'j'], localIdx, 10),
        accuracyPriority: localIdx < 5,
      };
    }
    return {
      stageType: isFinal ? 'Mastery Assessment' : 'Word Practice',
      title: isFinal ? 'Top Row Mastery Exam' : `Top Row Words #${localIdx + 1}`,
      objective: 'Combine top-row letters with home-row anchors in real words.',
      targetKeys: keys,
      exerciseText: pickWords(TOP_ROW_WORDS, localIdx * 3, isFinal ? 14 : 10),
      accuracyPriority: isFinal,
    };
  }

  if (sid === 'bottom-row') {
    const keys = ['z', 'x', 'c', 'v', 'b', 'n', 'm', ',', '.', '/'];
    const targetKey = keys[localIdx % keys.length];
    if (localIdx < 20) {
      return {
        stageType: localIdx % 2 === 0 ? 'Key Practice' : 'Finger Drill',
        title: `Lower Reach "${targetKey.toUpperCase()}" (#${localIdx + 1})`,
        objective: `Curl fingers downward cleanly to strike "${targetKey.toUpperCase()}".`,
        targetKeys: [targetKey, 'a', 's', 'k', 'l'],
        exerciseText: buildKeyDrill([targetKey, 'c', 'v', 'n', 'm', 'f', 'j'], localIdx, 10),
        accuracyPriority: localIdx < 5,
      };
    }
    return {
      stageType: isFinal ? 'Mastery Assessment' : 'Word Practice',
      title: isFinal ? 'Bottom Row Mastery Exam' : `Bottom Row Words #${localIdx + 1}`,
      objective: 'Integrate bottom-row letters smoothly into everyday words.',
      targetKeys: keys,
      exerciseText: pickWords(BOTTOM_ROW_WORDS, localIdx * 3, isFinal ? 14 : 10),
      accuracyPriority: isFinal,
    };
  }

  if (sid === 'all-rows-mixed') {
    return {
      stageType: isFinal ? 'Mastery Assessment' : localIdx % 2 === 0 ? 'Mixed Practice' : 'Finger Travel',
      title: isFinal ? 'Three-Row Mixed Exam' : `Three-Row Word Flow #${localIdx + 1}`,
      objective: 'Connect home, top, and bottom rows in balanced vocabulary.',
      targetKeys: ['a', 'e', 'i', 'o', 'u', 'r', 't', 'n', 's', 'c', 'm'],
      exerciseText: pickWords(MIXED_ALPHA_WORDS, localIdx * 4, isFinal ? 15 : 11),
      accuracyPriority: isFinal,
    };
  }

  if (sid === 'basic-words-sentences') {
    const s1 = INTERMEDIATE_SENTENCES[localIdx % INTERMEDIATE_SENTENCES.length];
    const s2 = INTERMEDIATE_SENTENCES[(localIdx + 3) % INTERMEDIATE_SENTENCES.length];
    return {
      stageType: isFinal ? 'Mastery Assessment' : localIdx % 2 === 0 ? 'Sentence Practice' : 'Word Practice',
      title: isFinal ? 'Sentence Fluency Exam' : `Sentence Rhythm #${localIdx + 1}`,
      objective: 'Maintain even pacing across complete sentences.',
      targetKeys: ['all-letters'],
      exerciseText: localIdx % 2 === 0 ? s1 : `${s1} ${s2}`,
      accuracyPriority: isFinal,
    };
  }

  if (sid === 'capitals-shift') {
    const phrase = CAPITAL_SHIFT_PHRASES[localIdx % CAPITAL_SHIFT_PHRASES.length];
    const extra = CAPITAL_SHIFT_PHRASES[(localIdx + 2) % CAPITAL_SHIFT_PHRASES.length];
    return {
      stageType: isFinal ? 'Mastery Assessment' : 'Character Practice',
      title: isFinal ? 'Shift & Capitals Exam' : `Capital & Shift Drill #${localIdx + 1}`,
      objective: 'Use opposite-hand Shift timing for crisp capital letters.',
      targetKeys: ['Shift', 'A–Z'],
      exerciseText: `${phrase} ${extra}`,
      accuracyPriority: isFinal,
    };
  }

  if (sid === 'common-combinations') {
    const comboKeys = Object.keys(COMMON_COMBO_WORDS);
    const combo = comboKeys[localIdx % comboKeys.length];
    const words = COMMON_COMBO_WORDS[combo];
    return {
      stageType: isFinal ? 'Mastery Assessment' : 'Common Patterns',
      title: isFinal ? 'Letter Combos Exam' : `Pattern Focus "${combo}" (#${localIdx + 1})`,
      objective: `Type high-frequency "${combo}" combinations without hesitation.`,
      targetKeys: combo.split(''),
      exerciseText: pickWords(words, localIdx * 2, 10),
      accuracyPriority: isFinal,
    };
  }

  if (sid === 'number-row') {
    if (localIdx < 15) {
      const digits = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0'];
      return {
        stageType: 'Number Practice',
        title: `Number Reach Drill #${localIdx + 1}`,
        objective: 'Reach up to the number row cleanly without looking down.',
        targetKeys: digits,
        exerciseText: buildKeyDrill(digits, localIdx, 10),
        accuracyPriority: true,
      };
    }
    const p1 = NUMBER_PHRASES[localIdx % NUMBER_PHRASES.length];
    const p2 = NUMBER_PHRASES[(localIdx + 1) % NUMBER_PHRASES.length];
    return {
      stageType: isFinal ? 'Mastery Assessment' : 'Number Practice',
      title: isFinal ? 'Number Row Mastery Exam' : `Numbers in Context #${localIdx + 1}`,
      objective: 'Switch smoothly between letters and numbers in real sentences.',
      targetKeys: ['0–9'],
      exerciseText: `${p1} ${p2}`,
      accuracyPriority: isFinal,
    };
  }

  if (sid === 'symbols-punctuation') {
    return {
      stageType: isFinal ? 'Mastery Assessment' : localIdx % 2 === 0 ? 'Symbol Practice' : 'Punctuation Practice',
      title: isFinal ? 'Symbols & Punctuation Exam' : `Symbol Precision #${localIdx + 1}`,
      objective: 'Coordinate Shift + symbol keys and punctuation accurately.',
      targetKeys: ['!', '@', '#', '$', '%', '^', '&', '*', '(', ')'],
      exerciseText: pickWords(SYMBOL_TOKENS, localIdx * 3, isFinal ? 12 : 9),
      accuracyPriority: true,
    };
  }

  if (sid === 'intermediate-typing') {
    const s = INTERMEDIATE_SENTENCES[localIdx % INTERMEDIATE_SENTENCES.length];
    const n = NUMBER_PHRASES[localIdx % NUMBER_PHRASES.length];
    return {
      stageType: isFinal ? 'Mastery Assessment' : 'Mixed Practice',
      title: isFinal ? 'Intermediate Academy Exam' : `Mixed Flow #${localIdx + 1}`,
      objective: 'Combine prose, capitalization, numbers, and punctuation at steady speed.',
      targetKeys: ['A–Z', '0–9', ',.;:'],
      exerciseText: `${s} ${n}`,
      accuracyPriority: isFinal,
    };
  }

  if (sid === 'advanced-paragraphs') {
    const para = ADVANCED_PARAGRAPHS[localIdx % ADVANCED_PARAGRAPHS.length];
    return {
      stageType: isFinal ? 'Mastery Assessment' : 'Paragraph Practice',
      title: isFinal ? 'Endurance Paragraph Exam' : `Paragraph Endurance #${localIdx + 1}`,
      objective: 'Sustain 90%+ accuracy across multi-sentence paragraphs.',
      targetKeys: ['Full Keyboard'],
      exerciseText: para,
      accuracyPriority: isFinal,
    };
  }

  // speed-accuracy-mastery (Stages 551–600)
  const isSpeed = localIdx % 2 === 0;
  const para = ADVANCED_PARAGRAPHS[localIdx % ADVANCED_PARAGRAPHS.length];
  const sym = pickWords(SYMBOL_TOKENS, localIdx * 2, 4);
  return {
    stageType: isFinal ? 'Mastery Assessment' : isSpeed ? 'Speed Challenge' : 'Accuracy Challenge',
    title: isFinal
      ? 'Grand KeyPilot Mastery Exam'
      : isSpeed
      ? `Mastery Speed Sprint #${localIdx + 1}`
      : `Mastery Precision Gauntlet #${localIdx + 1}`,
    objective: isSpeed
      ? 'Push sustained high WPM while protecting 95%+ accuracy.'
      : 'Achieve near-zero errors on complex mixed prose and symbols.',
    targetKeys: ['Mastery'],
    exerciseText: localIdx % 3 === 0 ? `${para} ${sym}` : para,
    accuracyPriority: !isSpeed || isFinal,
  };
}

function buildAllStages() {
  const stages = [];

  for (const section of CURRICULUM_SECTIONS) {
    const count = section.endStage - section.startStage + 1;
    for (let i = 0; i < count; i++) {
      const stageNumber = section.startStage + i;
      const id = `stage-${String(stageNumber).padStart(3, '0')}`;
      const content = generateStageContent(section, i, stageNumber);

      // Gradual speed & accuracy scaling within section
      const progressRatio = count > 1 ? i / (count - 1) : 1;
      const recommendedWpm = Math.round(section.baseWpm + progressRatio * 8);
      const isMasteryExam = content.stageType === 'Mastery Assessment';
      const requiredAccuracy = isMasteryExam
        ? Math.min(96, section.baseAccuracy + 5)
        : section.baseAccuracy;

      stages.push({
        id,
        stageNumber,
        sectionId: section.id,
        sectionTitle: section.title,
        difficulty: isMasteryExam ? 'Mastery' : section.difficulty,
        stageType: content.stageType || STAGE_TYPES[stageNumber % STAGE_TYPES.length],
        title: content.title,
        objective: content.objective,
        targetKeys: content.targetKeys,
        exerciseText: content.exerciseText,
        recommendedWpm,
        requiredAccuracy,
        accuracyPriority: Boolean(content.accuracyPriority),
        unlockRequirement: stageNumber === 1 ? null : `stage-${String(stageNumber - 1).padStart(3, '0')}`,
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
