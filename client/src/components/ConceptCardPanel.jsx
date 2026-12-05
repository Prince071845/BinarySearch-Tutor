import { useState } from 'react';
import { ChevronDown, ChevronUp, Trash2 } from 'lucide-react';

export default function ConceptCardPanel({
  problem,
  pinnedSteps,
  onRemovePinnedStep,
  onClearPinnedSteps,
  onInsertPinnedStep,
  isEnded,
}) {
  const [mobileOpen, setMobileOpen] = useState(false);

  if (!problem) return null;

  return (
    <div className="space-y-5">
      {/* Pinned learner scratchpad notes (personal draft log) */}
      {pinnedSteps.length > 0 && (
        <section
          aria-labelledby="pinned-notes-heading"
          className="bg-white border border-slate-200 rounded-xl p-5"
        >
          <div className="flex items-center justify-between gap-2">
            <h2
              id="pinned-notes-heading"
              className="text-sm font-bold text-slate-900"
            >
              Your scratchpad notes
            </h2>
            {!isEnded && (
              <button
                type="button"
                onClick={onClearPinnedSteps}
                className="text-xs text-slate-500 hover:text-slate-800 transition-colors cursor-pointer"
              >
                Clear all
              </button>
            )}
          </div>
          <ol className="mt-3 space-y-2">
            {pinnedSteps.map((note, idx) => (
              <li
                key={note.id}
                className="flex items-center justify-between gap-2 text-xs font-mono text-slate-700 py-1.5 border-b border-slate-100 last:border-b-0 tabular-nums"
              >
                <span className="truncate">
                  {idx + 1}. {note.text}
                </span>
                {!isEnded && (
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => onInsertPinnedStep(note.text)}
                      className="text-[11px] font-sans font-medium text-[#0369A1] hover:underline cursor-pointer"
                    >
                      Insert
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

      {/* Non-spoiler Concept Card Reference */}
      <section
        aria-labelledby="concept-card-heading"
        className="bg-white border border-slate-200 rounded-xl p-5"
      >
        <div className="flex items-center justify-between gap-2">
          <h2
            id="concept-card-heading"
            className="text-base font-bold text-slate-900"
          >
            Binary search reference
          </h2>
          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-expanded={mobileOpen}
            aria-controls="concept-card-body"
            className="lg:hidden inline-flex items-center gap-1 text-xs font-medium text-slate-600 hover:text-slate-900 cursor-pointer"
          >
            {mobileOpen ? 'Hide' : 'Show'}
            {mobileOpen ? (
              <ChevronUp className="w-4 h-4" aria-hidden="true" />
            ) : (
              <ChevronDown className="w-4 h-4" aria-hidden="true" />
            )}
          </button>
        </div>

        <div
          id="concept-card-body"
          className={`mt-4 space-y-5 ${mobileOpen ? 'block' : 'hidden lg:block'}`}
        >
          <div className="rounded-lg bg-slate-50 px-3.5 py-2.5 font-mono text-xs text-slate-800 space-y-1">
            <div>low = 0, high = n - 1</div>
            <div>mid = floor((low + high) / 2)</div>
            <div className="text-slate-600 pt-1">
              a[mid] == target → found
            </div>
            <div className="text-slate-600">a[mid] &lt; target → low = mid + 1</div>
            <div className="text-slate-600">a[mid] &gt; target → high = mid - 1</div>
            <div className="text-slate-500 pt-1">
              Repeat while low &lt;= high
            </div>
          </div>

          <div className="flex items-center gap-2 text-xs text-slate-600 font-mono">
            <span>Time {problem.complexity?.time ?? 'O(log n)'}</span>
            <span aria-hidden="true" className="text-slate-300">·</span>
            <span>Iterative space {problem.complexity?.space ?? 'O(1)'}</span>
          </div>

          <div className="pt-4 border-t border-slate-100">
            <h3 className="text-xs font-semibold text-slate-500">
              Include in a complete answer
            </h3>
            <ul className="mt-2 space-y-1.5 text-[13px] text-slate-700 list-disc pl-4">
              {problem.requiredItems.map((item, idx) => (
                <li key={idx}>{item}</li>
              ))}
            </ul>
          </div>
        </div>
      </section>
    </div>
  );
}
