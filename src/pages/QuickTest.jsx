import { useState, useCallback, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { PASSAGES, getRandomPassage } from '../data/passages';
import { useTypingEngine, DURATION_OPTIONS } from '../hooks/useTypingEngine';
import { useApp } from '../context/AppContext';
import { useGamificationContext } from '../context/GamificationContext';
import { soundManager } from '../utils/soundManager';
import { TestControls } from '../components/typing/TestControls';
import { TypingArea } from '../components/typing/TypingArea';
import { TestResults } from '../components/typing/TestResults';
import { VirtualKeyboard } from '../components/keyboard/VirtualKeyboard';
import { FingerGuide } from '../components/keyboard/FingerGuide';
import { HanaPanelCompact } from '../components/companion/HanaPanel';

export function QuickTest() {
  const navigate = useNavigate();
  const { settings, recordSession, recordKeyAttempt, summary } = useApp();
  const { soundSettings, recordMistake, recordActivityOutcome } = useGamificationContext();

  const [selectedMode, setSelectedMode] = useState(30);
  const [passage, setPassage] = useState(() => PASSAGES[0]);
  const [lastResult, setLastResult] = useState(null);
  const [lastAttempt, setLastAttempt] = useState(null);
  const previousAvgRef = useRef(summary.avgWpm);

  const modeConfig = DURATION_OPTIONS.find((d) => d.id === selectedMode) || DURATION_OPTIONS[1];

  const handleComplete = useCallback(
    (result) => {
      previousAvgRef.current = summary.avgWpm;
      setLastResult(result);

      if (result.totalKeystrokes > 0) {
        recordSession({
          id: `sess_${Date.now()}`,
          type: 'quick-test',
          timestamp: new Date().toISOString(),
          passageId: passage.id,
          passageTitle: passage.title,
          mode: result.mode,
          wpm: result.wpm,
          cpm: result.cpm,
          accuracy: result.accuracy,
          errorPercentage: result.errorPercentage,
          correctChars: result.correctChars,
          correctKeystrokes: result.correctKeystrokes,
          incorrectKeystrokes: result.incorrectKeystrokes,
          totalKeystrokes: result.totalKeystrokes,
          durationSeconds: Math.round(result.elapsedSeconds),
        });

        recordActivityOutcome({
          type: 'quick-test',
          id: `qt_${Date.now()}`,
          passed: true,
          noBackspace: result.completedPassage && !result.usedBackspace,
          typedSecret: result.typedSecretCallsign,
        });
      }
    },
    [passage, recordSession, recordActivityOutcome, summary.avgWpm]
  );

  const handleKeyAttempt = useCallback(
    ({ expectedChar, typedChar, isCorrect, position, word }) => {
      recordKeyAttempt(expectedChar, isCorrect);
      setLastAttempt({ expectedChar, isCorrect, ts: Date.now() });
      soundManager.playKey(isCorrect, soundSettings);
      if (!isCorrect) {
        recordMistake({
          expected: expectedChar,
          typed: typedChar,
          position,
          word,
          sourceId: passage.id,
          timestamp: new Date().toISOString(),
        });
      }
    },
    [recordKeyAttempt, soundSettings, recordMistake, passage.id]
  );

  const engine = useTypingEngine({
    passageText: passage.text,
    modeSeconds: modeConfig.seconds,
    onComplete: handleComplete,
    onKeyAttempt: handleKeyAttempt,
  });

  const handleRestart = () => {
    setLastResult(null);
    setLastAttempt(null);
    engine.reset();
  };

  const handleNewPassage = () => {
    setLastResult(null);
    setLastAttempt(null);
    setPassage((prev) => getRandomPassage(prev.id));
  };

  const handleSelectMode = (modeId) => {
    setLastResult(null);
    setLastAttempt(null);
    setSelectedMode(modeId);
  };

  const progressPct = passage.text.length
    ? Math.round((engine.typedText.length / passage.text.length) * 100)
    : 0;
  const nextChar =
    engine.status !== 'completed' ? passage.text[engine.typedText.length] || null : null;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight">Quick Test</h1>
          <p className="text-xs sm:text-sm" style={{ color: 'var(--kp-text-muted)' }}>
            Measure real-time WPM and accuracy. Backspace fixes characters without erasing error tracking.
          </p>
        </div>
      </div>

      <TestControls
        selectedMode={selectedMode}
        onSelectMode={handleSelectMode}
        status={engine.status}
        remainingSeconds={engine.remainingSeconds}
        elapsedSeconds={engine.elapsedSeconds}
        onPause={engine.pause}
        onResume={engine.resume}
        onRestart={handleRestart}
        onNewPassage={handleNewPassage}
      />

      {/* Stats Row + Progress Bar */}
      <div className="space-y-2">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          {[
            { label: 'Live WPM', value: engine.liveMetrics.wpm },
            { label: 'Accuracy', value: `${engine.liveMetrics.accuracy}%` },
            { label: 'CPM', value: engine.liveMetrics.cpm },
            { label: 'Errors', value: engine.liveMetrics.incorrectKeystrokes },
          ].map((metric) => (
            <div
              key={metric.label}
              className="rounded-xl border px-3.5 py-2.5"
              style={{
                backgroundColor: 'var(--kp-bg-elevated)',
                borderColor: 'var(--kp-border)',
              }}
            >
              <div className="text-[11px] font-semibold uppercase tracking-wider" style={{ color: 'var(--kp-text-soft)' }}>
                {metric.label}
              </div>
              <div className="text-lg sm:text-xl font-extrabold font-mono-typing">{metric.value}</div>
            </div>
          ))}
        </div>

        <div className="space-y-1">
          <div className="flex items-center justify-between text-xs font-semibold" style={{ color: 'var(--kp-text-muted)' }}>
            <span>Passage Progress</span>
            <span>{progressPct}%</span>
          </div>
          <progress
            className="kp-progress"
            value={progressPct}
            max={100}
            aria-valuenow={progressPct}
            aria-label="Quick test passage progress"
          />
        </div>
      </div>

      {/* Typing Area -> Virtual Keyboard -> Finger Guidance */}
      {engine.status === 'completed' && lastResult ? (
        <TestResults
          result={lastResult}
          previousAvgWpm={previousAvgRef.current}
          onRetry={handleRestart}
          onNewTest={handleNewPassage}
          onDashboard={() => navigate('/')}
        />
      ) : (
        <div className="space-y-3">
          <TypingArea
            passage={passage}
            typedText={engine.typedText}
            status={engine.status}
            onKeyDown={engine.handleKeyDown}
            onCharacterInput={engine.processCharacter}
            onBackspaceInput={engine.processBackspace}
            onResume={engine.resume}
          />
          <VirtualKeyboard
            nextChar={nextChar}
            lastAttempt={lastAttempt}
            showFingerColors={settings.showFingerHints}
            respectDisplaySetting
          />
          <FingerGuide nextChar={nextChar} showHints={settings.showFingerHints} />
          <HanaPanelCompact
            expression={
              engine.status === 'running'
                ? 'focused'
                : engine.status === 'paused'
                ? 'sleepy'
                : 'idle'
            }
            message={
              engine.status === 'running'
                ? 'Eyes on the line—steady rhythm builds effortless WPM!'
                : engine.status === 'paused'
                ? 'Taking a breather? Tap Resume whenever you are ready.'
                : 'Start typing the highlighted character to begin.'
            }
          />
        </div>
      )}
    </div>
  );
}
