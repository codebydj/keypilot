import { useState, useEffect, useMemo } from 'react';
import { Sparkles, AlertTriangle, Scissors, X, Plus } from 'lucide-react';
import { Modal, Badge } from '../ui';
import {
  LONG_PASSAGE_WARNING_CHARS,
  computePassageDifficulty,
  normalizePassageText,
  splitPassageIntoChunks,
  estimateTypingSeconds,
} from '../../utils/passageUtils';
import { formatDuration } from '../../utils/typingMetrics';

const TYPES = [
  { id: 'prose', label: 'Prose' },
  { id: 'code', label: 'Code' },
  { id: 'notes', label: 'Study Notes' },
  { id: 'quotes', label: 'Quotes' },
];

const LANGUAGES = [
  { id: 'cpp', label: 'C++' },
  { id: 'js', label: 'JavaScript' },
  { id: 'py', label: 'Python' },
  { id: 'java', label: 'Java' },
  { id: 'html', label: 'HTML' },
  { id: 'css', label: 'CSS' },
  { id: 'sql', label: 'SQL' },
  { id: 'other', label: 'Other' },
];

export function PassageFormModal({ isOpen, onClose, initialPassage, avgWpm, onSave, onSaveMany }) {
  const [title, setTitle] = useState('');
  const [text, setText] = useState('');
  const [type, setType] = useState('prose');
  const [language, setLanguage] = useState('js');
  const [tags, setTags] = useState([]);
  const [tagInput, setTagInput] = useState('');
  const [normOptions, setNormOptions] = useState({
    smartQuotes: true,
    stripTrailingSpaces: true,
    collapseWhitespace: false,
    preserveIndentation: false,
  });

  useEffect(() => {
    if (!isOpen) return;
    if (initialPassage) {
      setTitle(initialPassage.title || '');
      setText(initialPassage.text || '');
      setType(initialPassage.type || 'prose');
      setLanguage(initialPassage.language || 'js');
      setTags(initialPassage.tags || []);
      setNormOptions({
        smartQuotes: true,
        stripTrailingSpaces: true,
        collapseWhitespace: initialPassage.type !== 'code',
        preserveIndentation: initialPassage.type === 'code',
      });
    } else {
      setTitle('');
      setText('');
      setType('prose');
      setLanguage('js');
      setTags([]);
      setNormOptions({
        smartQuotes: true,
        stripTrailingSpaces: true,
        collapseWhitespace: false,
        preserveIndentation: false,
      });
    }
    setTagInput('');
  }, [isOpen, initialPassage]);

  const handleTypeChange = (nextType) => {
    setType(nextType);
    setNormOptions((prev) => ({
      ...prev,
      preserveIndentation: nextType === 'code',
      collapseWhitespace: nextType === 'code' ? false : prev.collapseWhitespace,
    }));
  };

  const addTag = () => {
    const clean = tagInput.trim().toLowerCase().replace(/[^a-z0-9-_+#]/g, '');
    if (clean && !tags.includes(clean) && tags.length < 8) {
      setTags([...tags, clean]);
    }
    setTagInput('');
  };

  const handleApplyNormalization = () => {
    setText((prev) => normalizePassageText(prev, normOptions));
  };

  const previewDifficulty = useMemo(
    () => computePassageDifficulty(text, type),
    [text, type]
  );

  const estimatedSecs = useMemo(
    () => estimateTypingSeconds(text.length, avgWpm),
    [text.length, avgWpm]
  );

  const isTooLong = text.length > LONG_PASSAGE_WARNING_CHARS;
  const canSave = title.trim().length > 0 && text.trim().length >= 10;

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!canSave) return;
    const cleaned = normalizePassageText(text, normOptions);
    onSave({
      id: initialPassage?.id || `custom_${Date.now()}`,
      title: title.trim(),
      text: cleaned,
      type,
      language: type === 'code' ? language : undefined,
      tags,
      difficulty: computePassageDifficulty(cleaned, type),
      timesTyped: initialPassage?.timesTyped || 0,
      bestWpm: initialPassage?.bestWpm || 0,
      bestAccuracy: initialPassage?.bestAccuracy || 0,
      favorite: Boolean(initialPassage?.favorite),
      createdAt: initialPassage?.createdAt,
    });
    onClose();
  };

  const handleSplitChunks = () => {
    if (!title.trim() || !text.trim()) return;
    const cleaned = normalizePassageText(text, normOptions);
    const chunks = splitPassageIntoChunks(cleaned, 750);
    if (chunks.length <= 1) return;
    const entries = chunks.map((chunkText, i) => ({
      id: `custom_${Date.now()}_${i}`,
      title: `${title.trim()} (Part ${i + 1}/${chunks.length})`,
      text: chunkText,
      type,
      language: type === 'code' ? language : undefined,
      tags,
      difficulty: computePassageDifficulty(chunkText, type),
      timesTyped: 0,
      bestWpm: 0,
      bestAccuracy: 0,
      favorite: false,
    }));
    onSaveMany(entries);
    onClose();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={initialPassage?.id ? 'Edit Custom Passage' : 'Create Custom Passage'}
      maxWidth="max-w-2xl"
    >
      <form onSubmit={handleSubmit} className="space-y-4 max-h-[75dvh] overflow-y-auto pr-1">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <label className="block space-y-1">
            <span className="text-xs font-bold" style={{ color: 'var(--kp-text-muted)' }}>
              Title
            </span>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Dijkstra Shortest Path or Exam Notes"
              className="w-full min-h-11 rounded-xl border px-3 py-2 text-sm font-semibold"
              style={{
                backgroundColor: 'var(--kp-bg-subtle)',
                borderColor: 'var(--kp-border)',
                color: 'var(--kp-text)',
              }}
            />
          </label>

          <div className="grid grid-cols-2 gap-2">
            <label className="block space-y-1">
              <span className="text-xs font-bold" style={{ color: 'var(--kp-text-muted)' }}>
                Type
              </span>
              <select
                value={type}
                onChange={(e) => handleTypeChange(e.target.value)}
                className="w-full min-h-11 rounded-xl border px-2.5 py-2 text-xs font-bold"
                style={{
                  backgroundColor: 'var(--kp-bg-subtle)',
                  borderColor: 'var(--kp-border)',
                  color: 'var(--kp-text)',
                }}
              >
                {TYPES.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.label}
                  </option>
                ))}
              </select>
            </label>

            {type === 'code' && (
              <label className="block space-y-1">
                <span className="text-xs font-bold" style={{ color: 'var(--kp-text-muted)' }}>
                  Language
                </span>
                <select
                  value={language}
                  onChange={(e) => setLanguage(e.target.value)}
                  className="w-full min-h-11 rounded-xl border px-2.5 py-2 text-xs font-bold"
                  style={{
                    backgroundColor: 'var(--kp-bg-subtle)',
                    borderColor: 'var(--kp-border)',
                    color: 'var(--kp-text)',
                  }}
                >
                  {LANGUAGES.map((l) => (
                    <option key={l.id} value={l.id}>
                      {l.label}
                    </option>
                  ))}
                </select>
              </label>
            )}
          </div>
        </div>

        {/* Tags */}
        <div className="space-y-1.5">
          <span className="text-xs font-bold block" style={{ color: 'var(--kp-text-muted)' }}>
            Tags
          </span>
          <div className="flex flex-wrap items-center gap-1.5">
            {tags.map((t) => (
              <span
                key={t}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full border text-xs font-bold"
                style={{ backgroundColor: 'var(--kp-bg-subtle)', borderColor: 'var(--kp-border)' }}
              >
                #{t}
                <button
                  type="button"
                  onClick={() => setTags(tags.filter((x) => x !== t))}
                  aria-label={`Remove tag ${t}`}
                  className="cursor-pointer opacity-70 hover:opacity-100"
                >
                  <X className="w-3 h-3" aria-hidden="true" />
                </button>
              </span>
            ))}
            <div className="inline-flex items-center gap-1">
              <input
                type="text"
                value={tagInput}
                onChange={(e) => setTagInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    addTag();
                  }
                }}
                placeholder="Add tag..."
                aria-label="New tag"
                className="min-h-9 w-28 rounded-xl border px-2.5 py-1 text-xs font-semibold"
                style={{
                  backgroundColor: 'var(--kp-bg-subtle)',
                  borderColor: 'var(--kp-border)',
                  color: 'var(--kp-text)',
                }}
              />
              <button
                type="button"
                onClick={addTag}
                aria-label="Add tag"
                className="min-h-9 min-w-9 inline-flex items-center justify-center rounded-xl border cursor-pointer"
                style={{ backgroundColor: 'var(--kp-bg-subtle)', borderColor: 'var(--kp-border)' }}
              >
                <Plus className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>

        {/* Passage Textarea */}
        <label className="block space-y-1">
          <span className="text-xs font-bold" style={{ color: 'var(--kp-text-muted)' }}>
            Passage Text (min 10 characters)
          </span>
          <textarea
            rows={7}
            required
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Paste prose, study notes, quotes, or code snippets here..."
            className="w-full rounded-xl border p-3 text-sm font-mono-typing"
            style={{
              backgroundColor: 'var(--kp-bg-subtle)',
              borderColor: 'var(--kp-border)',
              color: 'var(--kp-text)',
            }}
          />
        </label>

        {/* Normalization options */}
        <div
          className="rounded-xl border p-3 space-y-2"
          style={{ backgroundColor: 'var(--kp-bg-subtle)', borderColor: 'var(--kp-border)' }}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-bold">Text Normalization</span>
            <button
              type="button"
              onClick={handleApplyNormalization}
              className="min-h-9 inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border text-xs font-bold cursor-pointer"
              style={{
                backgroundColor: 'var(--kp-bg-elevated)',
                borderColor: 'var(--kp-border-strong)',
                color: 'var(--kp-accent)',
              }}
            >
              <Sparkles className="w-3 h-3" aria-hidden="true" />
              Apply Now
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
            {[
              { key: 'smartQuotes', label: 'Convert smart quotes & dashes' },
              { key: 'stripTrailingSpaces', label: 'Strip trailing line spaces' },
              { key: 'collapseWhitespace', label: 'Collapse extra whitespace' },
              { key: 'preserveIndentation', label: 'Preserve indentation (code)' },
            ].map((opt) => (
              <label key={opt.key} className="inline-flex items-center gap-2 min-h-8 cursor-pointer">
                <input
                  type="checkbox"
                  checked={normOptions[opt.key]}
                  onChange={(e) =>
                    setNormOptions((prev) => ({ ...prev, [opt.key]: e.target.checked }))
                  }
                  className="w-4 h-4"
                />
                <span>{opt.label}</span>
              </label>
            ))}
          </div>
        </div>

        {/* Live Preview Summary */}
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex flex-wrap items-center gap-2">
            <Badge>{previewDifficulty}</Badge>
            <span style={{ color: 'var(--kp-text-muted)' }}>
              {text.length} chars • Est. {formatDuration(estimatedSecs)} at {avgWpm || 40} WPM
            </span>
          </div>
        </div>

        {isTooLong && (
          <div
            className="rounded-xl border p-3 flex flex-wrap items-center justify-between gap-2 text-xs"
            style={{
              backgroundColor: 'var(--kp-bg-subtle)',
              borderColor: 'var(--kp-warn)',
            }}
          >
            <span className="inline-flex items-center gap-1.5 font-semibold" style={{ color: 'var(--kp-warn)' }}>
              <AlertTriangle className="w-4 h-4 shrink-0" aria-hidden="true" />
              Passage exceeds {LONG_PASSAGE_WARNING_CHARS} chars. Split into manageable chunks?
            </span>
            <button
              type="button"
              onClick={handleSplitChunks}
              disabled={!title.trim()}
              className="min-h-9 inline-flex items-center gap-1 px-3 py-1 rounded-lg font-bold cursor-pointer disabled:opacity-50"
              style={{
                backgroundColor: 'var(--kp-accent)',
                color: 'var(--kp-accent-contrast)',
              }}
            >
              <Scissors className="w-3.5 h-3.5" aria-hidden="true" />
              Split & Save Chunks
            </button>
          </div>
        )}

        <div className="flex flex-wrap justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="min-h-11 px-4 py-2 rounded-xl border text-xs font-bold cursor-pointer"
            style={{ borderColor: 'var(--kp-border)', color: 'var(--kp-text-muted)' }}
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={!canSave}
            className="min-h-11 px-5 py-2 rounded-xl text-xs font-bold cursor-pointer disabled:opacity-45"
            style={{
              backgroundColor: 'var(--kp-accent)',
              color: 'var(--kp-accent-contrast)',
            }}
          >
            Save Passage
          </button>
        </div>
      </form>
    </Modal>
  );
}
