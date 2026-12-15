import { useState, useCallback, useRef } from 'react';
import { ArrowLeft, RotateCcw, Code2 } from 'lucide-react';
import { useTypingEngine } from '../../hooks/useTypingEngine';
import { useApp } from '../../context/AppContext';
import { useGamificationContext } from '../../context/GamificationContext';
import { soundManager } from '../../utils/soundManager';
import { formatDuration } from '../../utils/typingMetrics';
import { TypingArea } from '../typing/TypingArea';
import { TestResults } from '../typing/TestResults';
import { VirtualKeyboard } from '../keyboard/VirtualKeyboard';
import { FingerGuide } from '../keyboard/FingerGuide';
import { HanaPanelCompact } from '../companion/HanaPanel';
import { Badge } from '../ui';

export function PassageRunner({ passage, isLibraryPassage, onRecordRun, onBack }) {
  const { settings, recordSession, recordKeyAttempt, summary } = useApp();
  const { soundSettings, recordMistake } = useGamificationContext();

  const isCode = passage.type === 'code';
  const [tabSize, setTabSize] = useState(2);
  const [autoIndent, setAutoIndent] = useState(true);
  const [showWhitespace, setShowWhitespace] = useState(isCode);
  const [lastResult, setLastResult] = useState(null);
  const [lastAttempt, setLastAttempt] = useState(null);
  const previousAvgRef = useRef(summary.avgWpm);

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

  const handleComplete = useCallback(
    (result) => {
      previousAvgRef.current = summary.avgWpm;
      setLastResult(result);

      if (result.totalKeystrokes > 0) {
        recordSession({
          id: `custom_${Date.now()}`,
          type: 'custom',
          passageId: passage.id,
          passageTitle: passage.title,
          mode: 'custom',
          timestamp: new Date().toISOString(),
          wpm: result.wpm,
          cpm: result.cpm,
          accuracy: result.accuracy,
          errorPercentage: result.errorPercentage,
          correctChars: result.correctChars,
          correctKeystrokes: result.correctKeystrokes,
          incorrectKeystrokes: result.incorrectKeystrokes,
          totalKeystrokes: result.totalKeystrokes,
          durationSeconds: Math.max(1, Math.round(result.elapsedSeconds)),
        });

        if (isLibraryPassage && onRecordRun) {
          onRecordRun(passage.id, { wpm: result.wpm, accuracy: result.accuracy });
        }
      }
    },
    [passage.id, passage.title, isLibraryPassage, onRecordRun, recordSession, summary.avgWpm]
  );

  const engine = useTypingEngine({
    passageText: passage.text,
    modeSeconds: 0,
    onComplete: handleComplete,
    onKeyAttempt: handleKeyAttempt,
    codeMode: isCode,
    tabSize,
    autoIndent,
  });

  const handleRetry = () => {
    setLastResult(null);
    setLastAttempt(null);
    engine.reset();
  };

  const progressPct = passage.text.length
    ? Math.round((engine.typedText.length / passage.text.length) * 100)
    : 0;
  const nextChar =
    engine.status !== 'completed' ? passage.text[engine.typedText.length] || null : null;

  return (
    <div className="space-y-4 max-w-4xl mx-auto">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          onClick={onBack}
          className="min-h-11 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-bold cursor-pointer"
          style={{
            backgroundColor: 'var(--kp-bg-elevated)',
            borderColor: 'var(--kp-border)',
            color: 'var(--kp-text-muted)',
          }}
        >
          <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
          Back to Passages
        </button>

        <div className="flex flex-wrap items-center gap-2">
          <Badge>{passage.type.toUpperCase()}</Badge>
          {passage.language && <Badge>{passage.language.toUpperCase()}</Badge>}
          <button
            type="button"
            onClick={handleRetry}
            className="min-h-11 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-bold cursor-pointer"
            style={{
              backgroundColor: 'var(--kp-bg-elevated)',
              borderColor: 'var(--kp-border)',
              color: 'var(--kp-text)',
            }}
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            Restart
          </button>
        </div>
      </div>

      <div>
        <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight">{passage.title}</h1>
        {isCode && (
          <div className="flex flex-wrap items-center gap-3 mt-2 text-xs">
            <span className="inline-flex items-center gap-1 font-bold" style={{ color: 'var(--kp-accent)' }}>
              <Code2 className="w-3.5 h-3.5" aria-hidden="true" />
              Code Mode:
            </span>
            <label className="inline-flex items-center gap-1.5 font-semibold">
              <span>Tab</span>
              <select
                value={tabSize}
                onChange={(e) => setTabSize(Number(e.target.value))}
                className="rounded-lg border px-2 py-1 text-xs font-bold"
                style={{
                  backgroundColor: 'var(--kp-bg-subtle)',
                  borderColor: 'var(--kp-border)',
                  color: 'var(--kp-text)',
                }}
              >
                <option value={2}>2 spaces</option>
                <option value={4}>4 spaces</option>
              </select>
            </label>
            <label className="inline-flex items-center gap-1.5 font-semibold cursor-pointer">
              <input
                type="checkbox"
                checked={autoIndent}
                onChange={(e) => setAutoIndent(e.target.checked)}
                className="w-4 h-4"
              />
              <span>Auto-indent Enter</span>
            </label>
            <label className="inline-flex items-center gap-1.5 font-semibold cursor-pointer">
              <input
                type="checkbox"
                checked={showWhitespace}
                onChange={(e) => setShowWhitespace(e.target.checked)}
                className="w-4 h-4"
              />
              <span>Show whitespace</span>
            </label>
          </div>
        )}
      </div>

      {/* Stats Row + Progress */}
      <div className="space-y-2">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          {[
            { label: 'Live WPM', value: engine.liveMetrics.wpm },
            { label: 'Accuracy', value: `${engine.liveMetrics.accuracy}%` },
            { label: 'CPM', value: engine.liveMetrics.cpm },
            { label: 'Elapsed', value: formatDuration(engine.elapsedSeconds) },
          ].map((m) => (
            <div
              key={m.label}
              className="rounded-xl border px-3.5 py-2.5"
              style={{ backgroundColor: 'var(--kp-bg-elevated)', borderColor: 'var(--kp-border)' }}
            >
              <div className="text-[11px] font-semibold uppercase" style={{ color: 'var(--kp-text-soft)' }}>
                {m.label}
              </div>
              <div className="text-lg sm:text-xl font-extrabold font-mono-typing">{m.value}</div>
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
            aria-label="Custom passage progress"
          />
        </div>
      </div>

      {engine.status === 'completed' && lastResult ? (
        <TestResults
          result={lastResult}
          previousAvgWpm={previousAvgRef.current}
          onRetry={handleRetry}
          onNewTest={onBack}
          onDashboard={onBack}
        />
      ) : (
        <div className="space-y-3">
          <TypingArea
            passage={{
              id: passage.id,
              category: passage.language ? `Code (${passage.language})` : passage.type,
              title: passage.title,
              text: passage.text,
            }}
            typedText={engine.typedText}
            status={engine.status}
            onKeyDown={engine.handleKeyDown}
            onCharacterInput={engine.processCharacter}
            onBackspaceInput={engine.processBackspace}
            onResume={engine.resume}
            preserveWhitespace={isCode}
            showWhitespace={showWhitespace}
          />
          <VirtualKeyboard
            nextChar={nextChar}
            lastAttempt={lastAttempt}
            showFingerColors={settings.showFingerHints}
            respectDisplaySetting
          />
          <FingerGuide nextChar={nextChar} showHints={settings.showFingerHints} />
          <HanaPanelCompact
            expression={engine.status === 'running' ? 'focused' : 'idle'}
            message={
              isCode
                ? 'Tab indents cleanly; Enter advances lines and leading indentation.'
                : 'Type at your natural rhythm—custom passages build real-world fluency!'
            }
          />
        </div>
      )}
    </div>
  );
}
