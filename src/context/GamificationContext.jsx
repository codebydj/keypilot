import { createContext, useContext, useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { useApp } from './AppContext';
import {
  getGamificationProfile,
  saveGamificationProfile,
  getXpTransactions,
  appendXpTransaction,
  getAchievementsState,
  saveAchievementsState,
  getDailyMissionsState,
  saveDailyMissionsState,
  getInventoryState,
  saveInventoryState,
  getSoundSettings,
  saveSoundSettings,
  getMistakeHistory,
  appendMistakeRecordsBatch,
  clearMistakeHistory,
  getGameHistory,
  saveGameRun,
  getMonthlyBadgesState,
  saveMonthlyBadgesState,
} from '../utils/storage';
import { reconcileMonthlyBadges } from '../utils/gamification/monthlyBadgeEngine';
import { registerPreFlushHook } from '../utils/deferredPersistence';
import { calculateLevelInfo } from '../utils/gamification/levelCalculator';
import { computeActivityXP } from '../utils/gamification/xpCalculator';
import { calculateStreaksFromSessions } from '../utils/gamification/streakCalculator';
import {
  ALL_ACHIEVEMENTS,
  buildAchievementContext,
  evaluateAchievements,
} from '../utils/gamification/achievementEngine';
import { computeTodayMissionMetrics, evaluateMissions } from '../utils/gamification/missionEngine';
import { evaluateUnlockedRewards } from '../utils/gamification/rewardEngine';
import { getLocalDateKey, selectMissionsForDate } from '../data/missions/dailyMissions';
import { TITLES } from '../data/achievements/rewards';
import { soundManager } from '../utils/soundManager';
import { effectsBus } from '../components/effects/effectsBus';

const GamificationContext = createContext(null);

export function GamificationProvider({ children }) {
  const {
    sessions,
    lastRecordedSession,
    lessonsProgress,
    stageProgress,
    stageAttempts,
    keyboardStats,
    adaptiveProgress,
    settings,
  } = useApp();

  const [profile, setProfile] = useState(() => getGamificationProfile());
  const [xpTransactions, setXpTransactions] = useState(() => getXpTransactions());
  const [achievementsState, setAchievementsState] = useState(() => getAchievementsState());
  const [dailyMissionsState, setDailyMissionsState] = useState(() => {
    const stored = getDailyMissionsState();
    const todayKey = getLocalDateKey();
    if (stored.dateKey === todayKey && stored.missions.length > 0) {
      return stored;
    }
    const prevHistory = stored.dateKey && stored.missions.length > 0
      ? [{ dateKey: stored.dateKey, missions: stored.missions }, ...(stored.history || [])].slice(0, 30)
      : stored.history || [];
    const fresh = {
      schemaVersion: 1,
      dateKey: todayKey,
      missions: selectMissionsForDate(todayKey),
      history: prevHistory,
    };
    saveDailyMissionsState(fresh);
    return fresh;
  });

  const [inventory, setInventory] = useState(() => getInventoryState());
  const [soundSettings, setSoundSettingsState] = useState(() => getSoundSettings());
  const [mistakeHistory, setMistakeHistory] = useState(() => getMistakeHistory());
  const [gameHistory, setGameHistory] = useState(() => getGameHistory());
  const [monthlyBadgesState, setMonthlyBadgesState] = useState(() => getMonthlyBadgesState());
  const [toasts, setToasts] = useState([]);
  const [companionMood, setCompanionMood] = useState({
    mood: 'welcome',
    message: 'Welcome back to KeyPilot Space Academy! Ready for a calm, accurate flight?',
  });

  const processedSessionIdRef = useRef(null);
  const pendingMistakesRef = useRef([]);

  const flushPendingMistakesSync = useCallback(() => {
    const batch = pendingMistakesRef.current;
    if (batch.length === 0) return;
    pendingMistakesRef.current = [];
    setMistakeHistory(appendMistakeRecordsBatch(batch));
  }, []);

  useEffect(() => {
    return registerPreFlushHook(flushPendingMistakesSync);
  }, [flushPendingMistakesSync]);

  const pushToast = useCallback((toast) => {
    const id = `toast_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev.slice(-3), { id, ...toast }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4200);
  }, []);

  const dismissToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const levelInfo = useMemo(() => calculateLevelInfo(profile.xp), [profile.xp]);

  const streaks = useMemo(
    () => calculateStreaksFromSessions(sessions, xpTransactions),
    [sessions, xpTransactions]
  );

  const achievementContext = useMemo(
    () => ({
      ...buildAchievementContext({
        sessions,
        lessonsProgress,
        stageProgress,
        stageAttempts,
        keyboardStats,
        longestStreak: streaks.longestStreak,
        flags: profile.flags,
        gameHistory,
        adaptiveProgress,
      }),
      level: levelInfo.level,
    }),
    [sessions, lessonsProgress, stageProgress, stageAttempts, keyboardStats, streaks.longestStreak, profile.flags, gameHistory, adaptiveProgress, levelInfo.level]
  );

  const unlockedRewards = useMemo(
    () => evaluateUnlockedRewards(achievementContext),
    [achievementContext]
  );

  const profileRef = useRef(profile);
  profileRef.current = profile;
  const soundSettingsRef = useRef(soundSettings);
  soundSettingsRef.current = soundSettings;

  const awardDirectXP = useCallback(
    (xpAmount, sourceKey, reason) => {
      if (!xpAmount || xpAmount <= 0 || !sourceKey) return false;
      const cur = profileRef.current;
      if (cur.awardedSources?.[sourceKey]) return false;

      const oldLevel = calculateLevelInfo(cur.xp).level;
      const nextXp = cur.xp + xpAmount;
      const newLevel = calculateLevelInfo(nextXp).level;
      const nextProfile = {
        ...cur,
        xp: nextXp,
        awardedSources: { ...cur.awardedSources, [sourceKey]: true },
      };
      profileRef.current = nextProfile;
      saveGamificationProfile(nextProfile);
      setProfile(nextProfile);

      const tx = {
        id: `xp_${Date.now()}_${sourceKey}`,
        amount: xpAmount,
        reason,
        sourceKey,
        timestamp: new Date().toISOString(),
      };
      setXpTransactions(appendXpTransaction(tx));

      if (newLevel > oldLevel) {
        soundManager.playReward(soundSettingsRef.current);
        effectsBus.emit({ type: 'level-up', level: newLevel });
        pushToast({
          type: 'level',
          title: `Level Up! Level ${newLevel}`,
          description: `You reached ${calculateLevelInfo(nextXp).rank.title}!`,
        });
        setCompanionMood({
          mood: 'celebrating',
          message: `Incredible! You just reached Level ${newLevel}!`,
        });
      }
      return true;
    },
    [pushToast]
  );

  const recordActivityOutcome = useCallback(
    ({
      type,
      id,
      sessionId = null,
      passed = true,
      stars = 0,
      improved = false,
      bigComeback = false,
      noBackspace = false,
      typedSecret = false,
    }) => {
      // Update special flags cleanly
      const cur = profileRef.current;
      if (improved || bigComeback || noBackspace || typedSecret) {
        const nextFlags = { ...(cur.flags || {}) };
        if (improved) nextFlags.beatPersonalBestCount = (nextFlags.beatPersonalBestCount || 0) + 1;
        if (bigComeback) nextFlags.hasBigComeback = true;
        if (noBackspace) nextFlags.hasNoBackspaceSession = true;
        if (typedSecret) nextFlags.typedSecretCallsign = true;
        const next = { ...cur, flags: nextFlags };
        profileRef.current = next;
        saveGamificationProfile(next);
        setProfile(next);
      }

      flushPendingMistakesSync();

      const reward = computeActivityXP({
        type,
        id,
        sessionId,
        passed,
        stars,
        improved,
        awardedSources: profileRef.current.awardedSources,
      });

      if (reward) {
        const ok = awardDirectXP(reward.xpAmount, reward.sourceKey, reward.reason);
        if (ok) {
          pushToast({
            type: 'xp',
            title: `+${reward.xpAmount} XP`,
            description: reward.reason,
          });
        }
      }

      if (!passed) {
        setCompanionMood({
          mood: 'encouraging',
          message: 'Keep going! Slow down slightly for accuracy and you will pass on the next try.',
        });
      } else {
        setCompanionMood({
          mood: 'happy',
          message: 'Great flight! Your consistency is building real muscle memory.',
        });
      }
    },
    [awardDirectXP, pushToast, flushPendingMistakesSync]
  );

  // Evaluate achievements whenever context changes
  useEffect(() => {
    const newlyUnlocked = evaluateAchievements(achievementContext, achievementsState.unlocked);
    if (newlyUnlocked.length === 0) return;

    const timestamp = new Date().toISOString();
    const nextUnlocked = { ...achievementsState.unlocked };
    for (const badge of newlyUnlocked) {
      nextUnlocked[badge.id] = { unlockedAt: timestamp, claimed: true };
      awardDirectXP(badge.xp, `ach_${badge.id}`, `Achievement: ${badge.name}`);
      pushToast({
        type: 'achievement',
        title: `Badge Unlocked: ${badge.name}`,
        description: `+${badge.xp} XP • ${badge.rarity}`,
      });
    }

    const nextState = { ...achievementsState, unlocked: nextUnlocked };
    saveAchievementsState(nextState);
    setAchievementsState(nextState);
    soundManager.playReward(soundSettings);
    setCompanionMood({
      mood: 'celebrating',
      message: `Awesome! You unlocked "${newlyUnlocked[0].name}"!`,
    });
  }, [achievementContext, achievementsState, awardDirectXP, pushToast, soundSettings]);

  // Evaluate XP only for newly completed Quick Test sessions recorded during this session
  useEffect(() => {
    if (!lastRecordedSession || lastRecordedSession === processedSessionIdRef.current) {
      return;
    }
    processedSessionIdRef.current = lastRecordedSession;
    const prevBest = sessions
      .filter((s) => s?.id !== lastRecordedSession.id)
      .reduce((m, s) => Math.max(m, s.wpm || 0), 0);
    const improved = prevBest > 0 && (lastRecordedSession.wpm || 0) > prevBest;
    const bigComeback = prevBest > 0 && (lastRecordedSession.wpm || 0) - prevBest >= 5;
    if (lastRecordedSession.type === 'quick-test' || !lastRecordedSession.type) {
      recordActivityOutcome({
        type: 'quick-test',
        id: lastRecordedSession.id,
        passed: true,
        improved,
        bigComeback,
      });
    }
  }, [lastRecordedSession, sessions, recordActivityOutcome]);

  // Daily Missions evaluation
  const missionMetrics = useMemo(
    () => computeTodayMissionMetrics(sessions, stageAttempts),
    [sessions, stageAttempts]
  );

  const dailyMissions = useMemo(
    () => evaluateMissions(dailyMissionsState.missions, missionMetrics),
    [dailyMissionsState.missions, missionMetrics]
  );

  const claimMission = useCallback(
    (missionId) => {
      const target = dailyMissions.find((m) => m.id === missionId);
      if (!target || !target.completed || target.claimed) return false;

      const sourceKey = `mission_${dailyMissionsState.dateKey}_${missionId}`;
      const awarded = awardDirectXP(target.xpReward, sourceKey, `Daily Mission: ${target.title}`);
      if (!awarded) return false;

      const nextMissions = dailyMissionsState.missions.map((m) =>
        m.id === missionId ? { ...m, claimed: true } : m
      );
      const nextState = { ...dailyMissionsState, missions: nextMissions };
      saveDailyMissionsState(nextState);
      setDailyMissionsState(nextState);
      soundManager.playReward(soundSettings);
      pushToast({
        type: 'mission',
        title: `Mission Claimed: +${target.xpReward} XP`,
        description: target.title,
      });
      return true;
    },
    [dailyMissions, dailyMissionsState, awardDirectXP, soundSettings, pushToast]
  );

  const equipTitle = useCallback(
    (titleId) => {
      if (!unlockedRewards.unlockedTitles.includes(titleId)) return false;
      const next = { ...inventory, equippedTitleId: titleId };
      saveInventoryState(next);
      setInventory(next);
      soundManager.playUI(soundSettings);
      return true;
    },
    [unlockedRewards.unlockedTitles, inventory, soundSettings]
  );

  const equippedTitle = useMemo(
    () => TITLES.find((t) => t.id === inventory.equippedTitleId) || TITLES[0],
    [inventory.equippedTitleId]
  );

  const updateSoundSettings = useCallback((partial) => {
    const next = saveSoundSettings(partial);
    setSoundSettingsState(next);
    return next;
  }, []);

  const recordMistake = useCallback(
    (mistake) => {
      if (settings.saveMistakeHistory === false) return;
      if (pendingMistakesRef.current.length < 30) {
        pendingMistakesRef.current.push(mistake);
      }
    },
    [settings.saveMistakeHistory]
  );

  const clearMistakes = useCallback(() => {
    pendingMistakesRef.current = [];
    setMistakeHistory(clearMistakeHistory());
  }, []);

  const recordGameResult = useCallback(
    (run) => {
      const next = saveGameRun(run);
      setGameHistory(next);
      recordActivityOutcome({ type: 'game', id: run.id, passed: true });
      return next;
    },
    [recordActivityOutcome]
  );

  const refreshGamificationFromStorage = useCallback(() => {
    setProfile(getGamificationProfile());
    setXpTransactions(getXpTransactions());
    setAchievementsState(getAchievementsState());
    const storedMissions = getDailyMissionsState();
    const todayKey = getLocalDateKey();
    if (storedMissions.dateKey === todayKey && storedMissions.missions.length > 0) {
      setDailyMissionsState(storedMissions);
    } else {
      const fresh = {
        schemaVersion: 1,
        dateKey: todayKey,
        missions: selectMissionsForDate(todayKey),
        history: storedMissions.history || [],
      };
      saveDailyMissionsState(fresh);
      setDailyMissionsState(fresh);
    }
    setInventory(getInventoryState());
    setSoundSettingsState(getSoundSettings());
    setMistakeHistory(getMistakeHistory());
    setGameHistory(getGameHistory());
    setMonthlyBadgesState(getMonthlyBadgesState());
  }, []);

  const monthlyStatus = useMemo(
    () =>
      reconcileMonthlyBadges({
        storedState: monthlyBadgesState,
        sessions,
        gameHistory,
      }),
    [monthlyBadgesState, sessions, gameHistory]
  );

  useEffect(() => {
    if (
      monthlyStatus.newlyUnlocked.length === 0 &&
      monthlyBadgesState.activeMonthKey === monthlyStatus.monthKey
    ) {
      return;
    }
    saveMonthlyBadgesState(monthlyStatus.nextState);
    setMonthlyBadgesState(monthlyStatus.nextState);

    for (const badge of monthlyStatus.newlyUnlocked) {
      awardDirectXP(
        badge.xp,
        `monthly_${monthlyStatus.monthKey}_${badge.id}`,
        `Monthly Badge: ${badge.name}`
      );
      pushToast({
        type: 'achievement',
        title: `Monthly Badge: ${badge.name}`,
        description: `+${badge.xp} XP • ${badge.monthName}`,
      });
    }
  }, [monthlyStatus, monthlyBadgesState.activeMonthKey, awardDirectXP, pushToast]);

  const contextValue = useMemo(
    () => ({
      profile,
      levelInfo,
      xpTransactions,
      achievements: ALL_ACHIEVEMENTS,
      achievementsState,
      achievementContext,
      streaks,
      dailyMissions,
      missionHistory: dailyMissionsState.history || [],
      dailyDateKey: dailyMissionsState.dateKey,
      claimMission,
      inventory,
      unlockedRewards,
      equippedTitle,
      equipTitle,
      soundSettings,
      updateSoundSettings,
      mistakeHistory,
      recordMistake,
      clearMistakes,
      gameHistory,
      recordGameResult,
      monthlyStatus,
      monthlyBadgesState,
      recordActivityOutcome,
      companionMood,
      setCompanionMood,
      toasts,
      dismissToast,
      refreshGamificationFromStorage,
    }),
    [
      profile,
      levelInfo,
      xpTransactions,
      achievementsState,
      achievementContext,
      streaks,
      dailyMissions,
      dailyMissionsState.history,
      dailyMissionsState.dateKey,
      claimMission,
      inventory,
      unlockedRewards,
      equippedTitle,
      equipTitle,
      soundSettings,
      updateSoundSettings,
      mistakeHistory,
      recordMistake,
      clearMistakes,
      gameHistory,
      recordGameResult,
      monthlyStatus,
      monthlyBadgesState,
      recordActivityOutcome,
      companionMood,
      toasts,
      dismissToast,
      refreshGamificationFromStorage,
    ]
  );

  return (
    <GamificationContext.Provider value={contextValue}>
      {children}
    </GamificationContext.Provider>
  );
}

export function useGamificationContext() {
  const ctx = useContext(GamificationContext);
  if (!ctx) throw new Error('useGamificationContext must be used inside GamificationProvider');
  return ctx;
}
