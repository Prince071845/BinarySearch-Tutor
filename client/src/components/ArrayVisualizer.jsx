import { useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  CornerDownLeft,
  Pin,
  RotateCcw,
} from 'lucide-react';
import {
  POINTER_MODES,
  formatScratchpadSnippet,
  getCellDisplayState,
  getScratchpadStructureNote,
  getVerifiedSolutionView,
  hasAnyScratchpadMark,
} from '../utils/arrayState.js';
import { getCopy } from '../utils/i18n.js';

const POINTER_META = {
  low: {
    label: 'low',
    buttonActive: 'bg-[#0284C7] text-white shadow-xs',
    markerClass: 'bg-[#E0F2FE] text-[#075985] border border-[#7DD3FC]',
    cellRing:
      'border-dashed border-2 border-[#0284C7] bg-[#E0F2FE]/60 text-[#0C4A6E] shadow-[0_2px_0_0_#7DD3FC]',
  },
  mid: {
    label: 'mid',
    buttonActive: 'bg-[#D97706] text-white shadow-xs',
    markerClass: 'bg-[#FEF3C7] text-[#92400E] border border-[#FCD34D]',
    cellRing:
      'border-dashed border-2 border-[#D97706] bg-[#FEF3C7]/65 text-[#78350F] shadow-[0_2px_0_0_#FCD34D]',
  },
  high: {
    label: 'high',
    buttonActive: 'bg-[#2563EB] text-white shadow-xs',
    markerClass: 'bg-[#DBEAFE] text-[#1E40AF] border border-[#93C5FD]',
    cellRing:
      'border-dashed border-2 border-[#2563EB] bg-[#DBEAFE]/65 text-[#1E3A8A] shadow-[0_2px_0_0_#93C5FD]',
  },
};

export default function ArrayVisualizer({
  session,
  language = 'en',
  scratchpad,
  onTogglePointer,
  onClearScratchpad,
  onInsertSnippet,
  onPinStep,
  activeStepIndex,
  onSelectStep,
  isSubmitting,
}) {
  const [selectedPointer, setSelectedPointer] = useState('low');
  const cellRefs = useRef([]);
  const t = getCopy(language);

  const array = session?.problem?.array ?? [];
  const target = session?.problem?.target ?? 31;
  const isEnded = session?.status === 'ended';
  const solutionView = getVerifiedSolutionView(session, activeStepIndex);
  const hasMarks = hasAnyScratchpadMark(scratchpad);
  const snippet = formatScratchpadSnippet(scratchpad, array);
  const hasInvertedBounds = !isEnded && Boolean(getScratchpadStructureNote(scratchpad));

  function handleCellClick(index) {
    if (isEnded || isSubmitting) return;
    onTogglePointer(selectedPointer, index);
  }

  function handleCellKeyDown(event, index) {
    if (event.key === 'ArrowRight') {
      event.preventDefault();
      const next = Math.min(array.length - 1, index + 1);
      cellRefs.current[next]?.focus();
    } else if (event.key === 'ArrowLeft') {
      event.preventDefault();
      const prev = Math.max(0, index - 1);
      cellRefs.current[prev]?.focus();
    } else if (!isEnded && !isSubmitting) {
      if (event.key === 'l' || event.key === 'L') {
        event.preventDefault();
        setSelectedPointer('low');
        onTogglePointer('low', index);
      } else if (event.key === 'm' || event.key === 'M') {
        event.preventDefault();
        setSelectedPointer('mid');
        onTogglePointer('mid', index);
      } else if (event.key === 'h' || event.key === 'H') {
        event.preventDefault();
        setSelectedPointer('high');
        onTogglePointer('high', index);
      }
    }
  }

  const activeStepExplanation =
    solutionView.available && solutionView.step
      ? language === 'hinglish'
        ? solutionView.step.explanationHinglish || solutionView.step.explanation
        : solutionView.step.explanation
      : null;

  return (
    <section
      aria-labelledby="array-visualizer-heading"
      className="bg-white border border-[#CFE0EA] rounded-2xl p-4 sm:p-6 shadow-[0_1px_2px_rgba(15,23,42,0.04),0_12px_28px_-18px_rgba(15,118,110,0.18)]"
    >
      {/* Top Row: Problem Title & Always-Visible Warm Amber Target */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 pb-4 border-b border-[#E6F0F5]">
        <div className="min-w-0">
          <p className="text-xs font-medium text-[#0F766E]">
            {solutionView.available ? t.arrayKickerEnded : t.arrayKickerActive}
          </p>
          <h1
            id="array-visualizer-heading"
            className="mt-1 text-xl sm:text-2xl font-bold tracking-tight text-[#0F2942] [text-wrap:balance]"
          >
            {solutionView.available ? t.arrayHeadingEnded : t.arrayHeading}
          </h1>
        </div>

        <div
          className="flex items-baseline gap-2.5 shrink-0 bg-[#FFFBEB] border border-[#F59E0B] rounded-xl px-4 py-2 shadow-[0_2px_0_0_#FDE68A]"
          aria-label={`Target value ${target}`}
        >
          <span className="text-xs font-semibold text-[#92400E]">
            {t.targetWord}
          </span>
          <span className="font-mono text-2xl font-semibold tabular-nums text-[#78350F]">
            {target}
          </span>
        </div>
      </div>

      {/* Mode Toolbar: Scratchpad Pointer Picker (active) vs Solution Stepper (ended) */}
      {solutionView.available ? (
        <div className="mt-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div
            className="flex items-center gap-1 bg-[#EBF3F7] p-1 rounded-lg self-start"
            role="group"
            aria-label="Solution steps"
          >
            {solutionView.steps.map((step, idx) => {
              const isActive = idx === solutionView.stepIndex;
              return (
                <button
                  key={step.step}
                  type="button"
                  onClick={() => onSelectStep(idx)}
                  aria-pressed={isActive}
                  className={`px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    isActive
                      ? 'bg-[#0F766E] text-white shadow-xs'
                      : 'text-slate-700 hover:bg-white/80 hover:text-slate-900'
                  }`}
                >
                  {t.stepLabel} {step.step}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onSelectStep(Math.max(0, solutionView.stepIndex - 1))}
              disabled={solutionView.stepIndex === 0}
              aria-label="Previous solution step"
              className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-[#CBDCE6] rounded-lg hover:bg-[#F2F8FB] hover:border-[#0F766E]/40 disabled:opacity-40 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <ChevronLeft className="w-3.5 h-3.5" aria-hidden="true" />
              {t.prevStep}
            </button>
            <button
              type="button"
              onClick={() =>
                onSelectStep(
                  Math.min(solutionView.totalSteps - 1, solutionView.stepIndex + 1)
                )
              }
              disabled={solutionView.stepIndex === solutionView.totalSteps - 1}
              aria-label="Next solution step"
              className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-[#CBDCE6] rounded-lg hover:bg-[#F2F8FB] hover:border-[#0F766E]/40 disabled:opacity-40 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {t.nextStep}
              <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>
      ) : (
        <div className="mt-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="text-xs font-medium text-slate-600 whitespace-nowrap">
              {t.scratchpadLabel}
            </span>
            <div
              className="inline-flex items-center gap-1 bg-[#EBF3F7] p-1 rounded-lg"
              role="group"
              aria-label="Select pointer type to place on array"
            >
              {POINTER_MODES.map((mode) => {
                const active = selectedPointer === mode;
                const currentIdx = scratchpad?.[mode];
                return (
                  <button
                    key={mode}
                    type="button"
                    disabled={isSubmitting}
                    aria-pressed={active}
                    onClick={() => setSelectedPointer(mode)}
                    className={`px-3 py-1.5 text-xs font-mono font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50 ${
                      active
                        ? POINTER_META[mode].buttonActive
                        : 'text-slate-700 hover:bg-white/80 hover:text-slate-900'
                    }`}
                  >
                    {POINTER_META[mode].label}
                    {Number.isInteger(currentIdx) ? ` = ${currentIdx}` : ''}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={!hasMarks || isSubmitting}
              onClick={() => onInsertSnippet(snippet)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#0F766E] bg-[#F0FDFA] border border-[#99F6E4] rounded-lg hover:bg-[#CCFBF1] disabled:bg-white disabled:text-slate-400 disabled:border-slate-200 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <CornerDownLeft className="w-3.5 h-3.5" aria-hidden="true" />
              {t.insertIntoAnswer}
            </button>
            <button
              type="button"
              disabled={!hasMarks || isSubmitting}
              onClick={() => onPinStep(snippet)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-[#CBDCE6] rounded-lg hover:bg-[#F2F8FB] disabled:opacity-40 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Pin className="w-3.5 h-3.5" aria-hidden="true" />
              {t.pinNote}
            </button>
            <button
              type="button"
              disabled={!hasMarks || isSubmitting}
              onClick={onClearScratchpad}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-600 bg-white border border-[#CBDCE6] rounded-lg hover:text-slate-900 hover:bg-[#F2F8FB] disabled:opacity-40 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              {t.clearMarks}
            </button>
          </div>
        </div>
      )}

      {/* Array Boxes Grid */}
      <div
        className="mt-5 overflow-x-auto pb-1"
        data-testid="binary-search-array"
        data-mode={solutionView.available ? 'solution' : 'scratchpad'}
      >
        <div
          className="grid grid-cols-9 gap-2 sm:gap-2.5 min-w-[540px]"
          role="group"
          aria-label="Binary search array elements, indices 0 through 8"
        >
          {array.map((value, index) => {
            const cell = getCellDisplayState({
              index,
              value,
              session,
              scratchpad,
              solutionView,
            });

            let boxStyle =
              'border-[#CBDCE6] bg-[#F8FBFD] text-[#0F2942] shadow-[0_2px_0_0_#CBDCE6] hover:bg-white hover:border-[#0F766E] hover:-translate-y-0.5';

            if (cell.mode === 'solution') {
              if (cell.isFound) {
                boxStyle =
                  'border-2 border-[#059669] bg-[#ECFDF5] text-[#064E3B] shadow-[0_2px_0_0_#6EE7B7]';
              } else if (cell.isMid) {
                boxStyle =
                  'border-2 border-[#D97706] bg-[#FFFBEB] text-[#78350F] shadow-[0_2px_0_0_#FCD34D]';
              } else if (cell.eliminated) {
                boxStyle =
                  'border-dashed border-[#D6E3EB] bg-slate-50/70 text-slate-400';
              } else if (cell.markers.includes('low')) {
                boxStyle =
                  'border-2 border-[#0284C7] bg-[#F0F9FF] text-[#0C4A6E] shadow-[0_2px_0_0_#7DD3FC]';
              } else if (cell.markers.includes('high')) {
                boxStyle =
                  'border-2 border-[#2563EB] bg-[#EFF6FF] text-[#1E3A8A] shadow-[0_2px_0_0_#93C5FD]';
              } else {
                boxStyle =
                  'border-[#94B4C6] bg-white text-[#0F2942] shadow-[0_2px_0_0_#CBDCE6]';
              }
            } else if (cell.hasScratchpadMark) {
              if (cell.markers.includes('mid')) {
                boxStyle = POINTER_META.mid.cellRing;
              } else if (cell.markers.includes('low')) {
                boxStyle = POINTER_META.low.cellRing;
              } else if (cell.markers.includes('high')) {
                boxStyle = POINTER_META.high.cellRing;
              }
            }

            return (
              <div key={index} className="flex flex-col items-center">
                <span
                  aria-hidden="true"
                  className={`font-mono text-[11px] font-medium tabular-nums mb-1.5 ${
                    cell.eliminated ? 'text-slate-300' : 'text-[#4B6B7F]'
                  }`}
                >
                  [{index}]
                </span>

                {cell.mode === 'scratchpad' ? (
                  <button
                    ref={(el) => {
                      cellRefs.current[index] = el;
                    }}
                    type="button"
                    disabled={isSubmitting}
                    onClick={() => handleCellClick(index)}
                    onKeyDown={(e) => handleCellKeyDown(e, index)}
                    aria-label={cell.ariaLabel}
                    aria-pressed={cell.markers.includes(selectedPointer)}
                    data-index={index}
                    data-markers={cell.markers.join(',')}
                    className={`w-full min-h-[54px] sm:min-h-[60px] rounded-xl border font-mono text-base sm:text-lg font-semibold tabular-nums flex items-center justify-center transition-[transform,colors,border-color,background-color] duration-150 cursor-pointer disabled:cursor-not-allowed ${boxStyle}`}
                  >
                    {value}
                  </button>
                ) : (
                  <div
                    ref={(el) => {
                      cellRefs.current[index] = el;
                    }}
                    tabIndex={0}
                    onKeyDown={(e) => handleCellKeyDown(e, index)}
                    aria-label={cell.ariaLabel}
                    data-index={index}
                    data-markers={cell.markers.join(',')}
                    data-eliminated={cell.eliminated ? 'true' : 'false'}
                    className={`w-full min-h-[54px] sm:min-h-[60px] rounded-xl border font-mono text-base sm:text-lg font-semibold tabular-nums flex items-center justify-center transition-colors duration-150 ${boxStyle}`}
                  >
                    {value}
                  </div>
                )}

                <div className="mt-2 min-h-[24px] flex flex-wrap justify-center gap-1">
                  {cell.markers.map((marker) => (
                    <span
                      key={marker}
                      className={`px-1.5 py-0.5 text-[10px] font-mono font-semibold rounded leading-none ${
                        cell.isFound && marker === 'mid'
                          ? 'bg-[#D1FAE5] text-[#065F46] border border-[#6EE7B7]'
                          : POINTER_META[marker].markerClass
                      }`}
                    >
                      {cell.isFound && marker === 'mid' ? t.midFound : marker}
                    </span>
                  ))}
                  {cell.mode === 'solution' && cell.eliminated && (
                    <span className="text-[10px] text-slate-400 leading-none pt-0.5">
                      {t.skipped}
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Footer Info Line: Neutral draft note (active) vs Verified step math + bilingual explanation (ended) */}
      {solutionView.available && solutionView.step ? (
        <div
          className="mt-4 pt-3.5 border-t border-[#E6F0F5] space-y-1.5 text-xs text-slate-700"
          aria-live="polite"
        >
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 font-mono tabular-nums">
            <span className="font-semibold text-[#0F2942]">
              {t.stepLabel} {solutionView.step.step}/{solutionView.totalSteps}
            </span>
            <span aria-hidden="true" className="text-slate-300">·</span>
            <span>
              range [{solutionView.step.low}..{solutionView.step.high}]
            </span>
            <span aria-hidden="true" className="text-slate-300">·</span>
            <span>mid = {solutionView.step.formula}</span>
            <span aria-hidden="true" className="text-slate-300">·</span>
            <span>{solutionView.step.comparison}</span>
            <span aria-hidden="true" className="text-slate-300">·</span>
            <span
              className={
                solutionView.step.outcome === 'found'
                  ? 'font-semibold text-[#059669]'
                  : 'font-semibold text-[#0F766E]'
              }
            >
              {solutionView.step.outcome === 'found'
                ? t.foundIdx5
                : solutionView.step.update}
            </span>
          </div>
          {activeStepExplanation && (
            <p className="text-[13px] text-slate-700">{activeStepExplanation}</p>
          )}
        </div>
      ) : (
        <div className="mt-4 pt-3.5 border-t border-[#E6F0F5] flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-slate-600">
          <p>
            {t.helperBefore}{' '}
            <span className="font-mono font-semibold text-[#0F2942]">
              {selectedPointer}
            </span>{' '}
            {t.helperAfter}
          </p>
          {hasMarks && (
            <span className="font-mono font-medium text-[#0F766E] tabular-nums shrink-0">
              {t.draftPrefix} {snippet}
            </span>
          )}
        </div>
      )}

      {hasInvertedBounds && (
        <p className="mt-2 text-xs font-medium text-[#B45309]" role="note">
          {t.lowGreaterHighNote}
        </p>
      )}
    </section>
  );
}
