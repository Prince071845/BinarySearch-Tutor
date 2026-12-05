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

const POINTER_META = {
  low: {
    label: 'low',
    fullLabel: 'Low bound',
    buttonActive: 'bg-[#0369A1] text-white',
    markerClass: 'bg-[#E0F2FE] text-[#075985] border border-[#7DD3FC]',
    cellRing: 'border-dashed border-[#0369A1] bg-[#F0F9FF]',
  },
  mid: {
    label: 'mid',
    fullLabel: 'Midpoint',
    buttonActive: 'bg-[#B45309] text-white',
    markerClass: 'bg-[#FEF3C7] text-[#92400E] border border-[#FCD34D]',
    cellRing: 'border-dashed border-[#B45309] bg-[#FFFBEB]',
  },
  high: {
    label: 'high',
    fullLabel: 'High bound',
    buttonActive: 'bg-[#4338CA] text-white',
    markerClass: 'bg-[#E0E7FF] text-[#3730A3] border border-[#A5B4FC]',
    cellRing: 'border-dashed border-[#4338CA] bg-[#EEF2FF]',
  },
};

export default function ArrayVisualizer({
  session,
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

  const array = session?.problem?.array ?? [];
  const target = session?.problem?.target ?? 31;
  const isEnded = session?.status === 'ended';
  const solutionView = getVerifiedSolutionView(session, activeStepIndex);
  const hasMarks = hasAnyScratchpadMark(scratchpad);
  const snippet = formatScratchpadSnippet(scratchpad, array);
  const structureNote = !isEnded ? getScratchpadStructureNote(scratchpad) : null;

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

  return (
    <section
      aria-labelledby="array-visualizer-heading"
      className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5"
    >
      {/* Top Row: Problem Title & Always-Visible Target */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 pb-4 border-b border-slate-100">
        <div className="min-w-0">
          <p className="text-xs font-medium text-slate-500">
            {solutionView.available
              ? 'Verified solution replay · Engine state'
              : 'Sorted array · Zero-indexed · 9 distinct elements'}
          </p>
          <h1
            id="array-visualizer-heading"
            className="mt-1 text-xl sm:text-2xl font-bold tracking-tight text-slate-900 [text-wrap:balance]"
          >
            Trace binary search to locate the target
          </h1>
        </div>

        <div
          className="flex items-baseline gap-2.5 shrink-0 bg-slate-50 border border-slate-200 rounded-lg px-4 py-2.5"
          aria-label={`Target value ${target}`}
        >
          <span className="text-xs font-medium text-slate-500">Target</span>
          <span className="font-mono text-2xl font-semibold tabular-nums text-slate-900">
            {target}
          </span>
        </div>
      </div>

      {/* Mode Toolbar: Scratchpad Pointer Picker (active) vs Solution Stepper (ended) */}
      {solutionView.available ? (
        <div className="mt-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-1.5 bg-slate-100 p-1 rounded-lg self-start" role="group" aria-label="Solution steps">
            {solutionView.steps.map((step, idx) => {
              const isActive = idx === solutionView.stepIndex;
              return (
                <button
                  key={step.step}
                  type="button"
                  onClick={() => onSelectStep(idx)}
                  aria-pressed={isActive}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    isActive
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Step {step.step}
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
              className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <ChevronLeft className="w-3.5 h-3.5" aria-hidden="true" />
              Previous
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
              className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Next
              <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>
      ) : (
        <div className="mt-5 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3">
            <span className="text-xs font-medium text-slate-600 whitespace-nowrap">
              Scratchpad marker:
            </span>
            <div
              className="inline-flex items-center gap-1 bg-slate-100 p-1 rounded-lg"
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
                    className={`px-3 py-1.5 text-xs font-mono font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50 ${
                      active
                        ? POINTER_META[mode].buttonActive
                        : 'text-slate-700 hover:bg-white/70 hover:text-slate-900'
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
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <CornerDownLeft className="w-3.5 h-3.5" aria-hidden="true" />
              Insert into answer
            </button>
            <button
              type="button"
              disabled={!hasMarks || isSubmitting}
              onClick={() => onPinStep(snippet)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Pin className="w-3.5 h-3.5" aria-hidden="true" />
              Pin note
            </button>
            <button
              type="button"
              disabled={!hasMarks || isSubmitting}
              onClick={onClearScratchpad}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-600 bg-white border border-slate-200 rounded-lg hover:text-slate-900 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              Clear marks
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

            let boxStyle = 'border-slate-200 bg-white text-slate-900 hover:border-slate-400';
            if (cell.mode === 'solution') {
              if (cell.isFound) {
                boxStyle = 'border-[#047857] bg-[#ECFDF5] text-[#064E3B] ring-1 ring-[#047857]/30';
              } else if (cell.isMid) {
                boxStyle = 'border-[#B45309] bg-[#FFFBEB] text-[#78350F]';
              } else if (cell.eliminated) {
                boxStyle = 'border-dashed border-slate-200 bg-slate-50/70 text-slate-400';
              } else if (cell.markers.includes('low')) {
                boxStyle = 'border-[#0369A1] bg-[#F0F9FF] text-slate-900';
              } else if (cell.markers.includes('high')) {
                boxStyle = 'border-[#4338CA] bg-[#EEF2FF] text-slate-900';
              } else {
                boxStyle = 'border-slate-300 bg-white text-slate-900';
              }
            } else if (cell.hasScratchpadMark) {
              if (cell.markers.includes('mid')) {
                boxStyle = `${POINTER_META.mid.cellRing} text-slate-900`;
              } else if (cell.markers.includes('low')) {
                boxStyle = `${POINTER_META.low.cellRing} text-slate-900`;
              } else if (cell.markers.includes('high')) {
                boxStyle = `${POINTER_META.high.cellRing} text-slate-900`;
              }
            }

            return (
              <div key={index} className="flex flex-col items-center">
                {/* Index header */}
                <span
                  aria-hidden="true"
                  className={`font-mono text-[11px] tabular-nums mb-1.5 ${
                    cell.eliminated ? 'text-slate-300' : 'text-slate-500'
                  }`}
                >
                  [{index}]
                </span>

                {/* Interactive box (button during active run, static inspectable tile after run ends) */}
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
                    className={`w-full min-h-[52px] sm:min-h-[58px] rounded-lg border font-mono text-base sm:text-lg font-semibold tabular-nums flex items-center justify-center transition-colors duration-150 cursor-pointer disabled:cursor-not-allowed ${boxStyle}`}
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
                    className={`w-full min-h-[52px] sm:min-h-[58px] rounded-lg border font-mono text-base sm:text-lg font-semibold tabular-nums flex items-center justify-center transition-colors duration-150 ${boxStyle}`}
                  >
                    {value}
                  </div>
                )}

                {/* Pointer marker slot beneath cell (fixed min-height prevents layout shift) */}
                <div className="mt-2 min-h-[24px] flex flex-wrap justify-center gap-1">
                  {cell.markers.map((marker) => (
                    <span
                      key={marker}
                      className={`px-1.5 py-0.5 text-[10px] font-mono font-medium rounded leading-none ${
                        cell.isFound && marker === 'mid'
                          ? 'bg-[#D1FAE5] text-[#065F46] border border-[#6EE7B7]'
                          : POINTER_META[marker].markerClass
                      }`}
                    >
                      {cell.isFound && marker === 'mid' ? 'mid · found' : marker}
                    </span>
                  ))}
                  {cell.mode === 'solution' && cell.eliminated && (
                    <span className="text-[10px] text-slate-400 leading-none pt-0.5">
                      skipped
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Footer Info Line: Neutral draft note (active) vs Verified step math (ended) */}
      {solutionView.available && solutionView.step ? (
        <div
          className="mt-4 pt-4 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-slate-700"
          aria-live="polite"
        >
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 font-mono tabular-nums">
            <span className="font-semibold text-slate-900">
              Step {solutionView.step.step} of {solutionView.totalSteps}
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
                  ? 'font-semibold text-[#047857]'
                  : 'font-semibold text-[#0369A1]'
              }
            >
              {solutionView.step.update}
            </span>
          </div>
        </div>
      ) : (
        <div className="mt-4 pt-3.5 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-slate-500">
          <p>
            Click any index to place or toggle your draft{' '}
            <span className="font-mono text-slate-700">{selectedPointer}</span>{' '}
            marker (keyboard shortcuts: <span className="font-mono">L</span>,{' '}
            <span className="font-mono">M</span>,{' '}
            <span className="font-mono">H</span>, arrows). Draft marks are private to your thought process and are not checked until you submit.
          </p>
          {hasMarks && (
            <span className="font-mono text-slate-700 tabular-nums shrink-0">
              Draft: {snippet}
            </span>
          )}
        </div>
      )}

      {structureNote && (
        <p className="mt-2 text-xs text-[#92400E]" role="note">
          {structureNote}
        </p>
      )}
    </section>
  );
}
