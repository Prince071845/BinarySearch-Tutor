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
          className="bg-white border border-[#CFE0EA] rounded-2xl p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)]"
        >
          <div className="flex items-center justify-between gap-2">
            <h2
              id="pinned-notes-heading"
              className="text-sm font-bold text-[#0F2942]"
            >
              {t.pinnedHeading}
            </h2>
            {!isEnded && (
              <button
                type="button"
                onClick={onClearPinnedSteps}
                className="text-xs text-slate-500 hover:text-slate-800 transition-colors cursor-pointer"
              >
                {t.clearAll}
              </button>
            )}
          </div>
          <ol className="mt-3 space-y-2">
            {pinnedSteps.map((note, idx) => (
              <li
                key={note.id}
                className="flex items-center justify-between gap-2 text-xs font-mono text-slate-700 py-1.5 border-b border-[#EDF4F8] last:border-b-0 tabular-nums"
              >
                <span className="truncate">
                  {idx + 1}. {note.text}
                </span>
                {!isEnded && (
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => onInsertPinnedStep(note.text)}
                      className="text-[11px] font-sans font-semibold text-[#0F766E] hover:underline cursor-pointer"
                    >
                      {t.insertShort}
                    </button>
                    <button
                      type="button"
                      onClick={() => onRemovePinnedStep(note.id)}
                      aria-label={`Remove scratchpad note ${idx + 1}`}
                      className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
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

      {/* Non-spoiler Concept Card Reference with crisp dark-navy formula box */}
      <section
        aria-labelledby="concept-card-heading"
        className="bg-white border border-[#CFE0EA] rounded-2xl p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04),0_10px_24px_-18px_rgba(15,118,110,0.16)]"
      >
        <div className="flex items-center justify-between gap-2">
          <h2
            id="concept-card-heading"
            className="text-base font-bold text-[#0F2942]"
          >
            {t.referenceHeading}
          </h2>
          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-expanded={mobileOpen}
            aria-controls="concept-card-body"
            className="lg:hidden inline-flex items-center gap-1 text-xs font-semibold text-[#0F766E] hover:text-[#115E59] cursor-pointer"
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
          <div className="rounded-xl bg-[#0F2942] px-4 py-3.5 font-mono text-xs text-[#E2F1F8] space-y-1.5 leading-relaxed">
            <div>
              <span className="text-[#7DD3FC]">low</span> = 0,{' '}
              <span className="text-[#93C5FD]">high</span> = n - 1
            </div>
            <div>
              <span className="text-[#FCD34D]">mid</span> = floor((
              <span className="text-[#7DD3FC]">low</span> +{' '}
              <span className="text-[#93C5FD]">high</span>) / 2)
            </div>
            <div className="pt-1.5 border-t border-white/10 text-[#CBDCE6]">
              a[<span className="text-[#FCD34D]">mid</span>] == target →{' '}
              <span className="text-[#6EE7B7] font-medium">{t.formulaFound}</span>
            </div>
            <div className="text-[#CBDCE6]">
              a[<span className="text-[#FCD34D]">mid</span>] &lt; target →{' '}
              <span className="text-[#7DD3FC]">low</span> ={' '}
              <span className="text-[#FCD34D]">mid</span> + 1
            </div>
            <div className="text-[#CBDCE6]">
              a[<span className="text-[#FCD34D]">mid</span>] &gt; target →{' '}
              <span className="text-[#93C5FD]">high</span> ={' '}
              <span className="text-[#FCD34D]">mid</span> - 1
            </div>
            <div className="text-[#94B4C6] pt-1 text-[11px]">
              {t.formulaRepeat}
            </div>
          </div>

          <div className="flex items-center gap-2 text-xs text-[#335469] font-mono">
            <span>
              {t.timeLabel} {problem.complexity?.time ?? 'O(log n)'}
            </span>
            <span aria-hidden="true" className="text-[#BFD5E2]">·</span>
            <span>
              {t.spaceLabel} {problem.complexity?.space ?? 'O(1)'}
            </span>
          </div>

          <div className="pt-3.5 border-t border-[#E6F0F5]">
            <h3 className="text-xs font-semibold text-[#0F766E]">
              {t.includeHeading}
            </h3>
            <ul className="mt-2 space-y-1.5 text-[13px] text-slate-700 list-disc pl-4">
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
