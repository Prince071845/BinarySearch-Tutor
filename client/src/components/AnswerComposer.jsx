import { Eye, RotateCcw, Send } from 'lucide-react';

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
}) {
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
      <div className="pt-5 mt-5 border-t border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <p className="text-sm text-slate-600">
          This run is complete ({turnsUsed}/{maxTurns} turns used). Further turns are locked—review the verified solution and summary, or start fresh.
        </p>
        <button
          type="button"
          onClick={onReset}
          disabled={isSubmitting}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-[#0369A1] hover:bg-[#075985] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50 min-h-[42px]"
        >
          <RotateCcw className="w-4 h-4" aria-hidden="true" />
          Start New Run
        </button>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleFormSubmit}
      className="pt-5 mt-5 border-t border-slate-200"
      noValidate
    >
      <div className="flex items-baseline justify-between gap-2 mb-2">
        <label
          htmlFor="learner-answer"
          className="text-sm font-semibold text-slate-900"
        >
          Your trace (Turn {nextTurn} of {maxTurns})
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
        placeholder="Example: Step 1: low=0, high=8, mid=..., a[mid]=... compare with 31, update... Include final index and total middle elements inspected."
        className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-[15px] leading-relaxed text-slate-900 placeholder:text-slate-400 focus:border-[#0369A1] focus:ring-2 focus:ring-[#0369A1]/15 focus:outline-none disabled:bg-slate-50 disabled:text-slate-500 resize-y"
      />

      <div
        id="answer-help"
        className="mt-1.5 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500"
      >
        <span>Every submission counts as a turn, including empty entries.</span>
        <span className="hidden sm:inline font-mono text-[11px]">
          Ctrl+Enter to submit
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

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onShowSolution}
          disabled={isSubmitting}
          className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 hover:text-slate-900 transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50 min-h-[42px]"
        >
          <Eye className="w-4 h-4" aria-hidden="true" />
          Show Solution
        </button>

        <button
          type="submit"
          disabled={isSubmitting || isOverLimit}
          className="inline-flex items-center justify-center gap-2 px-5 py-2 text-sm font-medium text-white bg-[#0369A1] hover:bg-[#075985] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50 min-h-[42px]"
        >
          <Send className="w-4 h-4" aria-hidden="true" />
          {isSubmitting ? 'Submitting...' : 'Submit Answer'}
        </button>
      </div>
    </form>
  );
}
