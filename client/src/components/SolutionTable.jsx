import { getCopy } from '../utils/i18n.js';

export default function SolutionTable({
  solution,
  activeStepIndex,
  onSelectStep,
  language = 'en',
}) {
  if (!solution || !Array.isArray(solution.steps) || solution.steps.length === 0) {
    return null;
  }

  const t = getCopy(language);

  return (
    <section
      aria-labelledby="solution-table-heading"
      className="bg-white border border-[#CFE0EA] rounded-2xl p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04),0_10px_24px_-18px_rgba(15,118,110,0.16)]"
    >
      <div className="flex items-baseline justify-between gap-2 mb-3">
        <h2
          id="solution-table-heading"
          className="text-base font-bold text-[#0F2942]"
        >
          {t.solutionHeading}
        </h2>
        <span className="text-xs text-[#0F766E]">{t.solutionHint}</span>
      </div>

      <div className="overflow-x-auto -mx-1 px-1">
        <table className="w-full border-collapse text-left text-xs font-mono tabular-nums">
          <thead>
            <tr className="border-b border-[#DCE8F0] text-[#4B6B7F]">
              <th scope="col" className="py-2 pr-2 font-medium">{t.colStep}</th>
              <th scope="col" className="py-2 px-2 font-medium">low</th>
              <th scope="col" className="py-2 px-2 font-medium">high</th>
              <th scope="col" className="py-2 px-2 font-medium">mid</th>
              <th scope="col" className="py-2 px-2 font-medium">a[mid]</th>
              <th scope="col" className="py-2 px-2 font-medium">{t.colCheck}</th>
              <th scope="col" className="py-2 pl-2 font-medium">{t.colUpdate}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#EDF4F8]">
            {solution.steps.map((step, idx) => {
              const isSelected = idx === activeStepIndex;
              const isFound = step.outcome === 'found';
              return (
                <tr
                  key={step.step}
                  onClick={() => onSelectStep(idx)}
                  className={`transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-[#CCFBF1]/45 text-[#0F2942]'
                      : 'text-slate-700 hover:bg-[#F2F8FB]'
                  }`}
                >
                  <td className="py-2.5 pr-2">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onSelectStep(idx);
                      }}
                      aria-pressed={isSelected}
                      aria-label={`Highlight step ${step.step} on array`}
                      className={`font-semibold underline-offset-2 cursor-pointer ${
                        isSelected ? 'text-[#0F766E] underline' : 'text-[#0F2942] hover:underline'
                      }`}
                    >
                      {step.step}
                    </button>
                  </td>
                  <td className="py-2.5 px-2 text-[#0284C7] font-medium">{step.low}</td>
                  <td className="py-2.5 px-2 text-[#2563EB] font-medium">{step.high}</td>
                  <td className="py-2.5 px-2 font-semibold text-[#B45309]">{step.mid}</td>
                  <td className="py-2.5 px-2">{step.value}</td>
                  <td className="py-2.5 px-2 whitespace-nowrap">
                    {step.comparison.replace(/^a\[\d+\]\s*=\s*/, '')}
                  </td>
                  <td
                    className={`py-2.5 pl-2 whitespace-nowrap font-semibold ${
                      isFound ? 'text-[#059669]' : 'text-[#0F766E]'
                    }`}
                  >
                    {isFound ? t.foundIdx5 : step.update}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <div className="mt-4 pt-3 border-t border-[#E6F0F5] flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-slate-600 font-mono tabular-nums">
        <span>
          {t.finalIndex} <strong className="text-[#0F2942]">{solution.finalIndex}</strong>
        </span>
        <span aria-hidden="true" className="text-slate-300">·</span>
        <span>
          {t.inspections} <strong className="text-[#0F2942]">{solution.inspections}</strong>
        </span>
        <span aria-hidden="true" className="text-slate-300">·</span>
        <span>
          {t.midsLabel} <strong className="text-[#0F2942]">{solution.mids.join(' → ')}</strong>
        </span>
      </div>
    </section>
  );
}
