import { CheckCircle2, XCircle } from 'lucide-react';
import { getCopy } from '../utils/i18n.js';

export default function RightVsWrongPanel({ solution, language = 'en' }) {
  if (!solution || !Array.isArray(solution.commonMistakes) || solution.commonMistakes.length === 0) {
    return null;
  }

  const t = getCopy(language);
  const isHi = language === 'hinglish';

  return (
    <section
      aria-labelledby="right-vs-wrong-heading"
      className="bg-white border border-[#E2E8F0] rounded-2xl p-5 sm:p-6 shadow-[0_1px_2px_rgba(15,23,42,0.04)]"
    >
      <div className="pb-4 border-b border-[#E2E8F0] flex flex-col sm:flex-row sm:items-end justify-between gap-2">
        <div>
          <p className="text-xs font-semibold text-[#4F46E5]">
            {t.rightVsWrongKicker}
          </p>
          <h2
            id="right-vs-wrong-heading"
            className="mt-0.5 text-lg font-bold tracking-tight text-[#0F172A]"
          >
            {t.rightVsWrongHeading}
          </h2>
        </div>
        <p className="text-xs text-[#64748B]">{t.rightVsWrongSub}</p>
      </div>

      {/* Verified Right Solution Highlight */}
      <div className="mt-4 rounded-xl bg-[#ECFDF5] border border-[#A7F3D0] p-4">
        <div className="flex items-start gap-2.5">
          <CheckCircle2
            className="w-5 h-5 text-[#059669] shrink-0 mt-0.5"
            aria-hidden="true"
          />
          <div className="min-w-0 flex-1 space-y-2">
            <h3 className="text-sm font-bold text-[#065F46]">
              {t.rightSolutionTitle}
            </h3>
            <p className="text-sm text-[#064E3B] leading-relaxed">
              {t.rightSolutionSummary}
            </p>
            <ol className="space-y-1 text-xs font-mono tabular-nums text-[#065F46] bg-white/80 border border-[#A7F3D0] rounded-lg px-3 py-2.5">
              {solution.steps.map((step) => (
                <li key={step.step} className="leading-relaxed">
                  <span className="font-semibold text-[#0F172A]">
                    {t.stepLabel} {step.step}:
                  </span>{' '}
                  <span className="text-[#0369A1]">low={step.low}</span>,{' '}
                  <span className="text-[#BE123C]">high={step.high}</span> →{' '}
                  <span className="font-semibold text-[#B45309]">
                    mid={step.formula}
                  </span>
                  , {step.comparison} →{' '}
                  <span className="font-semibold text-[#047857]">
                    {step.outcome === 'found' ? t.foundIdx5 : step.update}
                  </span>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </div>

      {/* Common Wrong Solutions Grid */}
      <div className="mt-5">
        <h3 className="text-xs font-bold uppercase tracking-wider text-[#9F1239] mb-3">
          {t.commonWrongHeading}
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {solution.commonMistakes.map((item, idx) => {
            const title = isHi ? item.wrongTitleHinglish || item.wrongTitle : item.wrongTitle;
            const whyWrong = isHi ? item.whyWrongHinglish || item.whyWrong : item.whyWrong;
            const rightWay = isHi ? item.rightWayHinglish || item.rightWay : item.rightWay;
            const isTrailingOdd =
              idx === solution.commonMistakes.length - 1 &&
              solution.commonMistakes.length % 2 === 1;

            return (
              <article
                key={item.id}
                className={`rounded-xl border border-[#E2E8F0] bg-[#FAFAFB] p-4 flex flex-col justify-between gap-2.5 ${
                  isTrailingOdd ? 'md:col-span-2' : ''
                }`}
              >
                <div className="space-y-2">
                  <div className="flex items-start gap-2">
                    <XCircle
                      className="w-4 h-4 text-[#E11D48] shrink-0 mt-0.5"
                      aria-hidden="true"
                    />
                    <h4 className="text-[13px] font-bold text-[#9F1239] leading-snug">
                      {title}
                    </h4>
                  </div>
                  <p className="text-[13px] leading-relaxed text-[#334155]">
                    <span className="font-semibold text-[#BE123C]">
                      {t.whyWrongLabel}{' '}
                    </span>
                    {whyWrong}
                  </p>
                </div>

                <p className="text-[13px] leading-relaxed text-[#065F46] bg-[#ECFDF5] border border-[#A7F3D0] rounded-lg px-3 py-2">
                  <span className="font-semibold">{t.rightWayLabel} </span>
                  {rightWay}
                </p>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
