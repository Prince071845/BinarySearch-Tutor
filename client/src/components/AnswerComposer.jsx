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
      <div className="pt-4 mt-5 border-t border-[#E2E8F0] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <p className="text-sm text-[#475569]">
          {t.composerLocked(turnsUsed, maxTurns)}
        </p>
        <button
          type="button"
          onClick={onReset}
          disabled={isSubmitting}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-[#4F46E5] hover:bg-[#4338CA] rounded-xl shadow-[0_2px_0_0_#312E81] transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50 min-h-[42px]"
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
      className="pt-4 mt-4 border-t border-[#E2E8F0]"
      noValidate
    >
      <div className="flex items-baseline justify-between gap-2 mb-2">
        <label
          htmlFor="learner-answer"
          className="text-sm font-semibold text-[#0F172A]"
        >
          {t.yourTraceLabel(nextTurn, maxTurns)}
        </label>
        <span
          id="answer-char-count"
          className={`text-xs font-mono tabular-nums ${
            isOverLimit ? 'text-[#E11D48] font-semibold' : 'text-[#64748B]'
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
        className="w-full rounded-xl border border-[#CBD5E1] bg-[#F8FAFC] px-3.5 py-2.5 text-[15px] leading-relaxed text-[#0F172A] placeholder:text-[#94A3B8] focus:bg-white focus:border-[#4F46E5] focus:ring-2 focus:ring-[#4F46E5]/15 focus:outline-none disabled:bg-[#F1F5F9] disabled:text-[#94A3B8] resize-y transition-colors"
      />

      <div
        id="answer-help"
        className="mt-1.5 flex flex-wrap items-center justify-between gap-2 text-xs text-[#64748B]"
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
          className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-sm font-medium text-[#334155] bg-white border border-[#CBD5E1] rounded-xl hover:bg-[#F8FAFC] hover:text-[#0F172A] hover:border-[#94A3B8] transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50 min-h-[42px]"
        >
          <Eye className="w-4 h-4 text-[#64748B]" aria-hidden="true" />
          {t.showSolution}
        </button>

        <button
          type="submit"
          disabled={isSubmitting || isOverLimit}
          className="inline-flex items-center justify-center gap-2 px-5 py-2 text-sm font-semibold text-white bg-[#4F46E5] hover:bg-[#4338CA] rounded-xl shadow-[0_2px_0_0_#312E81] active:translate-y-px transition-all whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50 min-h-[42px]"
        >
          <Send className="w-4 h-4" aria-hidden="true" />
          {isSubmitting ? t.submitting : t.submitAnswer}
        </button>
      </div>
    </form>
  );
}
