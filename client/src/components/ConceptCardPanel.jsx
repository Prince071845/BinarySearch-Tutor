import { useState } from 'react';
import { ChevronDown, ChevronUp, Trash2 } from 'lucide-react';
import { getCopy } from '../utils/i18n.js';

export default function ConceptCardPanel({
  problem,
  pinnedSteps,
  onRemovePinnedStep,
  onClearPinnedSteps,
  onInsertPinnedStep,
  isEnded,
  language = 'en',
}) {
  const [mobileOpen, setMobileOpen] = useState(false);

  if (!problem) return null;
  const t = getCopy(language);

  return (
    <div className="space-y-5">
      {/* Pinned learner scratchpad notes */}
      {pinnedSteps.length > 0 && (
        <section
          aria-labelledby="pinned-notes-heading"
          className="bg-white border border-[#E2E8F0] rounded-2xl p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)]"
        >
          <div className="flex items-center justify-between gap-2">
            <h2
              id="pinned-notes-heading"
              className="text-sm font-bold text-[#0F172A]"
            >
              {t.pinnedHeading}
            </h2>
            {!isEnded && (
              <button
                type="button"
                onClick={onClearPinnedSteps}
                className="text-xs text-[#64748B] hover:text-[#0F172A] transition-colors cursor-pointer"
              >
                {t.clearAll}
              </button>
            )}
          </div>
          <ol className="mt-3 space-y-2">
            {pinnedSteps.map((note, idx) => (
              <li
                key={note.id}
                className="flex items-center justify-between gap-2 text-xs font-mono text-[#334155] py-1.5 border-b border-[#F1F5F9] last:border-b-0 tabular-nums"
              >
                <span className="truncate">
                  {idx + 1}. {note.text}
                </span>
                {!isEnded && (
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => onInsertPinnedStep(note.text)}
                      className="text-[11px] font-sans font-semibold text-[#0284C7] hover:underline cursor-pointer"
                    >
                      {t.insertShort}
                    </button>
                    <button
                      type="button"
                      onClick={() => onRemovePinnedStep(note.id)}
                      aria-label={`Remove scratchpad note ${idx + 1}`}
                      className="p-1 text-[#94A3B8] hover:text-[#E11D48] cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  </div>
                )}
              </li>
            ))}
          </ol>
        </section>
      )}

      {/* Non-spoiler Concept Card Reference with light syntax-colored formula box */}
      <section
        aria-labelledby="concept-card-heading"
        className="bg-white border border-[#E2E8F0] rounded-2xl p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)]"
      >
        <div className="flex items-center justify-between gap-2">
          <h2
            id="concept-card-heading"
            className="text-base font-bold text-[#0F172A]"
          >
            {t.referenceHeading}
          </h2>
          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-expanded={mobileOpen}
            aria-controls="concept-card-body"
            className="lg:hidden inline-flex items-center gap-1 text-xs font-semibold text-[#4F46E5] hover:text-[#4338CA] cursor-pointer"
          >
            {mobileOpen ? t.hideRef : t.showRef}
            {mobileOpen ? (
              <ChevronUp className="w-4 h-4" aria-hidden="true" />
            ) : (
              <ChevronDown className="w-4 h-4" aria-hidden="true" />
            )}
          </button>
        </div>

        <div
          id="concept-card-body"
          className={`mt-4 space-y-4 ${mobileOpen ? 'block' : 'hidden lg:block'}`}
        >
          <div className="rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] px-4 py-3.5 font-mono text-xs text-[#1E293B] space-y-1.5 leading-relaxed">
            <div>
              <span className="font-semibold text-[#0284C7]">low</span> = 0,{' '}
              <span className="font-semibold text-[#E11D48]">high</span> = n - 1
            </div>
            <div>
              <span className="font-semibold text-[#B45309]">mid</span> ={' '}
              <span className="font-semibold text-[#4F46E5]">floor</span>((
              <span className="font-semibold text-[#0284C7]">low</span> +{' '}
              <span className="font-semibold text-[#E11D48]">high</span>) / 2)
            </div>
            <div className="pt-1.5 border-t border-[#E2E8F0] text-[#334155]">
              a[<span className="font-semibold text-[#B45309]">mid</span>] == target →{' '}
              <span className="text-[#059669] font-semibold">{t.formulaFound}</span>
            </div>
            <div className="text-[#334155]">
              a[<span className="font-semibold text-[#B45309]">mid</span>] &lt; target →{' '}
              <span className="font-semibold text-[#0284C7]">low</span> ={' '}
              <span className="font-semibold text-[#B45309]">mid</span> + 1
            </div>
            <div className="text-[#334155]">
              a[<span className="font-semibold text-[#B45309]">mid</span>] &gt; target →{' '}
              <span className="font-semibold text-[#E11D48]">high</span> ={' '}
              <span className="font-semibold text-[#B45309]">mid</span> - 1
            </div>
            <div className="text-[#64748B] pt-1 text-[11px]">
              {t.formulaRepeat}
            </div>
          </div>

          <div className="flex items-center gap-2 text-xs text-[#64748B] font-mono">
            <span>
              {t.timeLabel}{' '}
              <strong className="text-[#0F766E] font-semibold">
                {problem.complexity?.time ?? 'O(log n)'}
              </strong>
            </span>
            <span aria-hidden="true" className="text-[#CBD5E1]">·</span>
            <span>
              {t.spaceLabel}{' '}
              <strong className="text-[#4F46E5] font-semibold">
                {problem.complexity?.space ?? 'O(1)'}
              </strong>
            </span>
          </div>

          {t.whyItWorksItems && t.whyItWorksItems.length > 0 && (
            <div className="pt-3.5 border-t border-[#E2E8F0]">
              <h3 className="text-xs font-semibold text-[#B45309]">
                {t.whyItWorksHeading}
              </h3>
              <ul className="mt-2 space-y-2 text-[13px] leading-relaxed text-[#334155]">
                {t.whyItWorksItems.map((item, idx) => (
                  <li key={idx}>
                    <span className="font-semibold text-[#0F172A]">{item.title}</span>{' '}
                    {item.body}
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className="pt-3.5 border-t border-[#E2E8F0]">
            <h3 className="text-xs font-semibold text-[#0284C7]">
              {t.includeHeading}
            </h3>
            <ul className="mt-2 space-y-1.5 text-[13px] text-[#334155] list-disc pl-4">
              {t.requiredItems.map((item, idx) => (
                <li key={idx}>{item}</li>
              ))}
            </ul>
          </div>
        </div>
      </section>
    </div>
  );
}
