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
      className="bg-white border border-[#E2E8F0] rounded-2xl p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)]"
    >
      <div className="mb-3 space-y-0.5">
        <h2
          id="solution-table-heading"
          className="text-base font-bold text-[#0F172A]"
        >
          {t.solutionHeading}
        </h2>
        <p className="text-xs text-[#4F46E5]">{t.solutionHint}</p>
      </div>

      <div className="overflow-x-auto -mx-1 px-1">
        <table className="w-full border-collapse text-left text-xs font-mono tabular-nums">
          <thead>
            <tr className="border-b border-[#E2E8F0] text-[#64748B]">
              <th scope="col" className="py-2 pr-2 font-medium">{t.colStep}</th>
              <th scope="col" className="py-2 px-2 font-medium">low</th>
              <th scope="col" className="py-2 px-2 font-medium">high</th>
              <th scope="col" className="py-2 px-2 font-medium">mid</th>
              <th scope="col" className="py-2 px-2 font-medium">a[mid]</th>
              <th scope="col" className="py-2 px-2 font-medium">{t.colCheck}</th>
              <th scope="col" className="py-2 pl-2 font-medium">{t.colUpdate}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#F1F5F9]">
            {solution.steps.map((step, idx) => {
              const isSelected = idx === activeStepIndex;
              const isFound = step.outcome === 'found';
              return (
                <tr
                  key={step.step}
                  onClick={() => onSelectStep(idx)}
                  className={`transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-[#EEF2FF] text-[#0F172A]'
                      : 'text-[#334155] hover:bg-[#F8FAFC]'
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
                        isSelected ? 'text-[#4F46E5] underline' : 'text-[#0F172A] hover:underline'
                      }`}
                    >
                      {step.step}
                    </button>
                  </td>
                  <td className="py-2.5 px-2 text-[#0284C7] font-semibold">{step.low}</td>
                  <td className="py-2.5 px-2 text-[#E11D48] font-semibold">{step.high}</td>
                  <td className="py-2.5 px-2 font-bold text-[#B45309]">{step.mid}</td>
                  <td className="py-2.5 px-2 text-[#0F172A]">{step.value}</td>
                  <td className="py-2.5 px-2 whitespace-nowrap">
                    {step.comparison.replace(/^a\[\d+\]\s*=\s*/, '')}
                  </td>
                  <td
                    className={`py-2.5 pl-2 whitespace-nowrap font-semibold ${
                      isFound ? 'text-[#059669]' : 'text-[#0369A1]'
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

      <div className="mt-4 pt-3 border-t border-[#E2E8F0] flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-[#64748B] font-mono tabular-nums">
        <span>
          {t.finalIndex} <strong className="text-[#0F172A]">{solution.finalIndex}</strong>
        </span>
        <span aria-hidden="true" className="text-[#CBD5E1]">·</span>
        <span>
          {t.inspections} <strong className="text-[#0F172A]">{solution.inspections}</strong>
        </span>
        <span aria-hidden="true" className="text-[#CBD5E1]">·</span>
        <span>
          {t.midsLabel} <strong className="text-[#B45309]">{solution.mids.join(' → ')}</strong>
        </span>
      </div>
    </section>
  );
}
