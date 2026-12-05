export default function SolutionTable({ solution, activeStepIndex, onSelectStep }) {
  if (!solution || !Array.isArray(solution.steps) || solution.steps.length === 0) {
    return null;
  }

  return (
    <section
      aria-labelledby="solution-table-heading"
      className="bg-white border border-slate-200 rounded-xl p-5"
    >
      <div className="flex items-baseline justify-between gap-2 mb-3">
        <h2
          id="solution-table-heading"
          className="text-base font-bold text-slate-900"
        >
          Verified solution trace
        </h2>
        <span className="text-xs text-slate-500">Click a row to highlight above</span>
      </div>

      <div className="overflow-x-auto -mx-1 px-1">
        <table className="w-full border-collapse text-left text-xs font-mono tabular-nums">
          <thead>
            <tr className="border-b border-slate-200 text-slate-500">
              <th scope="col" className="py-2 pr-2 font-medium">Step</th>
              <th scope="col" className="py-2 px-2 font-medium">low</th>
              <th scope="col" className="py-2 px-2 font-medium">high</th>
              <th scope="col" className="py-2 px-2 font-medium">mid</th>
              <th scope="col" className="py-2 px-2 font-medium">a[mid]</th>
              <th scope="col" className="py-2 px-2 font-medium">Check</th>
              <th scope="col" className="py-2 pl-2 font-medium">Update</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {solution.steps.map((step, idx) => {
              const isSelected = idx === activeStepIndex;
              const isFound = step.outcome === 'found';
              return (
                <tr
                  key={step.step}
                  onClick={() => onSelectStep(idx)}
                  className={`transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-[#F0F9FF] text-slate-900'
                      : 'text-slate-700 hover:bg-slate-50'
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
                        isSelected ? 'text-[#0369A1] underline' : 'text-slate-900 hover:underline'
                      }`}
                    >
                      {step.step}
                    </button>
                  </td>
                  <td className="py-2.5 px-2">{step.low}</td>
                  <td className="py-2.5 px-2">{step.high}</td>
                  <td className="py-2.5 px-2 font-semibold text-[#92400E]">{step.mid}</td>
                  <td className="py-2.5 px-2">{step.value}</td>
                  <td className="py-2.5 px-2 whitespace-nowrap">{step.comparison.replace(/^a\[\d+\]\s*=\s*/, '')}</td>
                  <td
                    className={`py-2.5 pl-2 whitespace-nowrap font-medium ${
                      isFound ? 'text-[#047857]' : 'text-[#0369A1]'
                    }`}
                  >
                    {isFound ? 'Found (idx 5)' : step.update}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <div className="mt-4 pt-3 border-t border-slate-100 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-slate-600 font-mono tabular-nums">
        <span>
          Final index: <strong className="text-slate-900">{solution.finalIndex}</strong>
        </span>
        <span aria-hidden="true" className="text-slate-300">·</span>
        <span>
          Inspections: <strong className="text-slate-900">{solution.inspections}</strong>
        </span>
        <span aria-hidden="true" className="text-slate-300">·</span>
        <span>
          Mids: <strong className="text-slate-900">{solution.mids.join(' → ')}</strong>
        </span>
      </div>
    </section>
  );
}
