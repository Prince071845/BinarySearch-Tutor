import { Award, Compass, RotateCcw, TrendingUp } from 'lucide-react';
import { getCopy } from '../utils/i18n.js';

const LABEL_CONFIG = {
  'Demonstrated Understanding': {
    icon: Award,
    surface: 'bg-[#ECFDF5] border-[#6EE7B7] text-[#065F46]',
    iconColor: 'text-[#059669]',
  },
  Developing: {
    icon: TrendingUp,
    surface: 'bg-[#F0F9FF] border-[#7DD3FC] text-[#075985]',
    iconColor: 'text-[#0284C7]',
  },
  'Getting Started': {
    icon: Compass,
    surface: 'bg-[#FFFBEB] border-[#FCD34D] text-[#92400E]',
    iconColor: 'text-[#D97706]',
  },
};

export default function SummaryCard({
  summary,
  onReset,
  isSubmitting,
  language = 'en',
}) {
  if (!summary) return null;

  const t = getCopy(language);
  const meta = LABEL_CONFIG[summary.label] ?? LABEL_CONFIG['Getting Started'];
  const Icon = meta.icon;
  const friendlySubtitle = t.labelSubtitle[summary.label] ?? '';

  return (
    <section
      aria-labelledby="summary-card-heading"
      className="bg-white border border-[#E2E8F0] rounded-2xl p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)]"
    >
      <p className="text-xs font-semibold text-[#4F46E5]">{t.summaryKicker}</p>

      <div
        className={`mt-2.5 rounded-xl border px-4 py-3 flex items-start gap-3 ${meta.surface}`}
      >
        <Icon className={`w-5 h-5 mt-0.5 shrink-0 ${meta.iconColor}`} aria-hidden="true" />
        <div>
          <h2
            id="summary-card-heading"
            className="text-base font-bold leading-snug text-[#0F172A]"
          >
            {summary.label}
          </h2>
          {friendlySubtitle && (
            <p className="text-xs mt-0.5 font-medium">{friendlySubtitle}</p>
          )}
          <p className="text-[11px] opacity-85 mt-1 font-mono tabular-nums">
            {t.turnWord}s {summary.turnsUsed}/3 · {t.hintsWord} {summary.hintsUsed}/2
            {summary.clarificationUsed ? ` · ${t.clarificationTag}` : ''}
          </p>
        </div>
      </div>

      <div className="mt-4 space-y-4 text-sm">
        <div>
          <h3 className="text-xs font-semibold text-[#475569]">
            {t.reasonHeading}
          </h3>
          <p className="mt-1 text-[#1E293B] leading-relaxed">{summary.reason}</p>
        </div>

        {summary.evidence && summary.evidence.length > 0 && (
          <div>
            <h3 className="text-xs font-semibold text-[#059669]">
              {t.evidenceHeading}
            </h3>
            <ul className="mt-1.5 space-y-1 text-[#334155] text-[13px] list-disc pl-4">
              {summary.evidence.map((item, idx) => (
                <li key={idx}>{item}</li>
              ))}
            </ul>
          </div>
        )}

        {summary.gaps && summary.gaps.length > 0 && (
          <div>
            <h3 className="text-xs font-semibold text-[#B45309]">
              {t.gapsHeading}
            </h3>
            <ul className="mt-1.5 space-y-1 text-[#334155] text-[13px] list-disc pl-4">
              {summary.gaps.map((item, idx) => (
                <li key={idx}>{item}</li>
              ))}
            </ul>
          </div>
        )}

        <div className="pt-3 border-t border-[#E2E8F0]">
          <h3 className="text-xs font-semibold text-[#0284C7]">
            {t.nextStepHeading}
          </h3>
          <p className="mt-1 text-[#1E293B] leading-relaxed">
            {summary.nextStep}
          </p>
        </div>
      </div>

      <button
        type="button"
        onClick={onReset}
        disabled={isSubmitting}
        className="mt-5 w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-[#4F46E5] hover:bg-[#4338CA] rounded-xl shadow-[0_2px_0_0_#312E81] transition-colors cursor-pointer disabled:opacity-50 min-h-[42px]"
      >
        <RotateCcw className="w-4 h-4" aria-hidden="true" />
        {t.startNewRun}
      </button>
    </section>
  );
}
