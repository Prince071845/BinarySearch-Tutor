import { Eye, RotateCcw, Send } from 'lucide-react';
import { getCopy } from '../utils/i18n.js';

const MAX_CHARS = 2000;

export default function AnswerComposer({
  value,
  onChange,
  onSubmit,
  onShowSolution,
  onReset,
  turnsUsed,
  maxTurns,
  isEnded,
  isSubmitting,
  error,
  language = 'en',
}) {
  const t = getCopy(language);
  const charCount = value.length;
  const isOverLimit = charCount > MAX_CHARS;
  const nextTurn = Math.min(maxTurns, turnsUsed + 1);

  function handleFormSubmit(event) {
    event.preventDefault();
    if (isEnded || isSubmitting || isOverLimit) return;
    onSubmit();
  }

  function handleKeyDown(event) {
    if ((event.ctrlKey || event.metaKey) && event.key === 'Enter') {
      event.preventDefault();
      if (!isEnded && !isSubmitting && !isOverLimit) {
        onSubmit();
      }
    }
  }

  if (isEnded) {
    return (
      <div className="pt-4 mt-5 border-t border-[#E6F0F5] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <p className="text-sm text-slate-600">
          {t.composerLocked(turnsUsed, maxTurns)}
        </p>
        <button
          type="button"
          onClick={onReset}
          disabled={isSubmitting}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-[#0F766E] hover:bg-[#115E59] rounded-xl shadow-xs transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50 min-h-[42px]"
        >
          <RotateCcw className="w-4 h-4" aria-hidden="true" />
          {t.startNewRun}
        </button>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleFormSubmit}
      className="pt-4 mt-4 border-t border-[#E6F0F5]"
      noValidate
    >
      <div className="flex items-baseline justify-between gap-2 mb-2">
        <label
          htmlFor="learner-answer"
          className="text-sm font-semibold text-[#0F2942]"
        >
          {t.yourTraceLabel(nextTurn, maxTurns)}
        </label>
        <span
          id="answer-char-count"
          className={`text-xs font-mono tabular-nums ${
            isOverLimit ? 'text-[#BE123C] font-semibold' : 'text-slate-500'
          }`}
        >
          {charCount} / {MAX_CHARS}
        </span>
      </div>

      <textarea
        id="learner-answer"
        name="learner-answer"
        rows={3}
        maxLength={MAX_CHARS}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={handleKeyDown}
        disabled={isSubmitting}
        aria-describedby="answer-help answer-char-count"
        placeholder={t.placeholder}
        className="w-full rounded-xl border border-[#BFD5E2] bg-[#FAFDFE] px-3.5 py-2.5 text-[15px] leading-relaxed text-[#0F2942] placeholder:text-slate-400 focus:bg-white focus:border-[#0F766E] focus:ring-2 focus:ring-[#0F766E]/15 focus:outline-none disabled:bg-slate-50 disabled:text-slate-500 resize-y transition-colors"
      />

      <div
        id="answer-help"
        className="mt-1.5 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500"
      >
        <span>{t.composerHelp}</span>
        <span className="hidden sm:inline font-mono text-[11px]">
          {t.shortcutHint}
        </span>
      </div>

      {error && (
        <p
          role="alert"
          className="mt-3 rounded-lg border border-[#FECDD3] bg-[#FFF1F2] px-3 py-2 text-xs font-medium text-[#9F1239]"
        >
          {error}
        </p>
      )}

      <div className="mt-3.5 flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onShowSolution}
          disabled={isSubmitting}
          className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-sm font-medium text-[#0F2942] bg-white border border-[#BFD5E2] rounded-xl hover:bg-[#F2F8FB] hover:border-[#94B4C6] transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50 min-h-[42px]"
        >
          <Eye className="w-4 h-4 text-slate-600" aria-hidden="true" />
          {t.showSolution}
        </button>

        <button
          type="submit"
          disabled={isSubmitting || isOverLimit}
          className="inline-flex items-center justify-center gap-2 px-5 py-2 text-sm font-semibold text-white bg-[#0F766E] hover:bg-[#115E59] rounded-xl shadow-[0_2px_0_0_#134E4A] active:translate-y-px transition-all whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50 min-h-[42px]"
        >
          <Send className="w-4 h-4" aria-hidden="true" />
          {isSubmitting ? t.submitting : t.submitAnswer}
        </button>
      </div>
    </form>
  );
}
