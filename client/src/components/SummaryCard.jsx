import { Award, Compass, RotateCcw, TrendingUp } from 'lucide-react';
import { getCopy } from '../utils/i18n.js';

const LABEL_CONFIG = {
  'Demonstrated Understanding': {
    icon: Award,
    surface: 'bg-[#ECFDF5] border-[#6EE7B7] text-[#065F46]',
  },
  Developing: {
    icon: TrendingUp,
    surface: 'bg-[#E0F2FE] border-[#7DD3FC] text-[#075985]',
  },
  'Getting Started': {
    icon: Compass,
    surface: 'bg-[#FFFBEB] border-[#FCD34D] text-[#92400E]',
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
      className="bg-white border border-[#CFE0EA] rounded-2xl p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04),0_10px_24px_-18px_rgba(15,118,110,0.16)]"
    >
      <p className="text-xs font-medium text-[#0F766E]">{t.summaryKicker}</p>

      <div
        className={`mt-2.5 rounded-xl border px-4 py-3 flex items-start gap-3 ${meta.surface}`}
      >
        <Icon className="w-5 h-5 mt-0.5 shrink-0" aria-hidden="true" />
        <div>
          <h2
            id="summary-card-heading"
            className="text-base font-bold leading-snug"
          >
            {summary.label}
          </h2>
          {friendlySubtitle && (
            <p className="text-xs mt-0.5 opacity-95">{friendlySubtitle}</p>
          )}
          <p className="text-[11px] opacity-85 mt-1 font-mono tabular-nums">
            {t.turnWord}s {summary.turnsUsed}/3 · {t.hintsWord} {summary.hintsUsed}/2
            {summary.clarificationUsed ? ` · ${t.clarificationTag}` : ''}
          </p>
        </div>
      </div>

      <div className="mt-4 space-y-4 text-sm">
        <div>
          <h3 className="text-xs font-semibold text-[#4B6B7F]">
            {t.reasonHeading}
          </h3>
          <p className="mt-1 text-[#0F2942] leading-relaxed">{summary.reason}</p>
        </div>

        {summary.evidence && summary.evidence.length > 0 && (
          <div>
            <h3 className="text-xs font-semibold text-[#059669]">
              {t.evidenceHeading}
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
            <h3 className="text-xs font-semibold text-[#B45309]">
              {t.gapsHeading}
            </h3>
            <ul className="mt-1.5 space-y-1 text-slate-700 text-[13px] list-disc pl-4">
              {summary.gaps.map((item, idx) => (
                <li key={idx}>{item}</li>
              ))}
            </ul>
          </div>
        )}

        <div className="pt-3 border-t border-[#E6F0F5]">
          <h3 className="text-xs font-semibold text-[#0F766E]">
            {t.nextStepHeading}
          </h3>
          <p className="mt-1 text-[#0F2942] leading-relaxed">
            {summary.nextStep}
          </p>
        </div>
      </div>

      <button
        type="button"
        onClick={onReset}
        disabled={isSubmitting}
        className="mt-5 w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-[#0F766E] hover:bg-[#115E59] rounded-xl shadow-xs transition-colors cursor-pointer disabled:opacity-50 min-h-[42px]"
      >
        <RotateCcw className="w-4 h-4" aria-hidden="true" />
        {t.startNewRun}
      </button>
    </section>
  );
}
