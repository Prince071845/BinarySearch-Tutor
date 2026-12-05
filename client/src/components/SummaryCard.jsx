import { Award, Compass, RotateCcw, TrendingUp } from 'lucide-react';

const LABEL_CONFIG = {
  'Demonstrated Understanding': {
    icon: Award,
    surface: 'bg-[#ECFDF5] border-[#A7F3D0] text-[#065F46]',
    tag: 'Mastery achieved · 0 hints used',
  },
  Developing: {
    icon: TrendingUp,
    surface: 'bg-[#F0F9FF] border-[#BAE6FD] text-[#075985]',
    tag: 'Solved with guided hints',
  },
  'Getting Started': {
    icon: Compass,
    surface: 'bg-[#FFFBEB] border-[#FDE68A] text-[#92400E]',
    tag: 'Solution revealed for review',
  },
};

export default function SummaryCard({ summary, onReset, isSubmitting }) {
  if (!summary) return null;

  const meta =
    LABEL_CONFIG[summary.label] ?? LABEL_CONFIG['Getting Started'];
  const Icon = meta.icon;

  return (
    <section
      aria-labelledby="summary-card-heading"
      className="bg-white border border-slate-200 rounded-xl p-5"
    >
      <p className="text-xs font-medium text-slate-500">Run summary</p>

      <div
        className={`mt-2.5 rounded-lg border px-3.5 py-3 flex items-start gap-2.5 ${meta.surface}`}
      >
        <Icon className="w-5 h-5 mt-0.5 shrink-0" aria-hidden="true" />
        <div>
          <h2
            id="summary-card-heading"
            className="text-base font-bold leading-snug"
          >
            {summary.label}
          </h2>
          <p className="text-xs opacity-90 mt-0.5 font-mono tabular-nums">
            Turns {summary.turnsUsed}/3 · Hints {summary.hintsUsed}/2
            {summary.clarificationUsed ? ' · 1 clarification' : ''}
          </p>
        </div>
      </div>

      <div className="mt-4 space-y-4 text-sm">
        <div>
          <h3 className="text-xs font-semibold text-slate-500">
            Evidence-based reason
          </h3>
          <p className="mt-1 text-slate-800 leading-relaxed">{summary.reason}</p>
        </div>

        {summary.evidence && summary.evidence.length > 0 && (
          <div>
            <h3 className="text-xs font-semibold text-slate-500">
              Observed evidence
            </h3>
            <ul className="mt-1.5 space-y-1 text-slate-700 text-[13px] list-disc pl-4">
              {summary.evidence.map((item, idx) => (
                <li key={idx}>{item}</li>
              ))}
            </ul>
          </div>
        )}

        {summary.gaps && summary.gaps.length > 0 && (
          <div>
            <h3 className="text-xs font-semibold text-slate-500">
              Observed gaps
            </h3>
            <ul className="mt-1.5 space-y-1 text-slate-700 text-[13px] list-disc pl-4">
              {summary.gaps.map((item, idx) => (
                <li key={idx}>{item}</li>
              ))}
            </ul>
          </div>
        )}

        <div className="pt-3 border-t border-slate-100">
          <h3 className="text-xs font-semibold text-slate-500">
            Recommended next step
          </h3>
          <p className="mt-1 text-slate-800 leading-relaxed">
            {summary.nextStep}
          </p>
        </div>
      </div>

      <button
        type="button"
        onClick={onReset}
        disabled={isSubmitting}
        className="mt-5 w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-[#0369A1] hover:bg-[#075985] rounded-lg transition-colors cursor-pointer disabled:opacity-50 min-h-[42px]"
      >
        <RotateCcw className="w-4 h-4" aria-hidden="true" />
        Start New Run
      </button>
    </section>
  );
}
