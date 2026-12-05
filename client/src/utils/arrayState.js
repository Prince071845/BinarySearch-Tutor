/**
 * Pure state helpers for the interactive Binary Search Array Visualizer.
 *
 * Strict anti-spoiler invariant:
 * - While session.status !== 'ended', NO canonical low/mid/high or solution step
 *   is ever computed, highlighted, or revealed. Only the learner's own scratchpad
 *   marks (initially all null) are shown.
 * - After session.status === 'ended', verified solution steps come strictly from
 *   the server engine's session.solution payload.
 */

export const POINTER_MODES = Object.freeze(['low', 'mid', 'high']);

export function createEmptyScratchpad() {
  return { low: null, mid: null, high: null };
}

export function hasAnyScratchpadMark(scratchpad) {
  if (!scratchpad || typeof scratchpad !== 'object') return false;
  return (
    scratchpad.low !== null ||
    scratchpad.mid !== null ||
    scratchpad.high !== null
  );
}

/**
 * Toggles or assigns a single learner scratchpad pointer ('low' | 'mid' | 'high')
 * onto an array index. Rejects invalid pointer modes, out-of-bounds indices,
 * or updates when the run has already ended.
 */
export function toggleScratchpadPointer(
  scratchpad,
  pointerMode,
  index,
  arrayLength,
  sessionStatus = 'active'
) {
  if (sessionStatus !== 'active') {
    return scratchpad;
  }
  if (!POINTER_MODES.includes(pointerMode)) {
    return scratchpad;
  }
  if (!Number.isInteger(index) || index < 0 || index >= arrayLength) {
    return scratchpad;
  }

  const current = scratchpad ?? createEmptyScratchpad();
  const nextValue = current[pointerMode] === index ? null : index;

  return {
    ...current,
    [pointerMode]: nextValue,
  };
}

/**
 * Assigns a pointer explicitly (used by select/reset controls or tests).
 */
export function setScratchpadPointer(
  scratchpad,
  pointerMode,
  indexOrNull,
  arrayLength,
  sessionStatus = 'active'
) {
  if (sessionStatus !== 'active') return scratchpad;
  if (!POINTER_MODES.includes(pointerMode)) return scratchpad;
  const current = scratchpad ?? createEmptyScratchpad();

  if (indexOrNull === null || indexOrNull === undefined || indexOrNull === '') {
    return { ...current, [pointerMode]: null };
  }
  const idx = Number(indexOrNull);
  if (!Number.isInteger(idx) || idx < 0 || idx >= arrayLength) {
    return current;
  }
  return { ...current, [pointerMode]: idx };
}

/**
 * Formats the learner's self-selected pointers into plain trace notation
 * so they can optionally paste it into the answer composer.
 * Never computes or auto-fills unpicked pointers.
 */
export function formatScratchpadSnippet(scratchpad, array = []) {
  if (!hasAnyScratchpadMark(scratchpad)) return '';
  const parts = [];
  if (Number.isInteger(scratchpad.low)) {
    parts.push(`low=${scratchpad.low}`);
  }
  if (Number.isInteger(scratchpad.high)) {
    parts.push(`high=${scratchpad.high}`);
  }
  if (Number.isInteger(scratchpad.mid)) {
    const val = array[scratchpad.mid];
    parts.push(
      val !== undefined
        ? `mid=${scratchpad.mid} (a[${scratchpad.mid}]=${val})`
        : `mid=${scratchpad.mid}`
    );
  }
  return `(${parts.join(', ')})`;
}

/**
 * Returns a strictly neutral structural observation if the learner placed
 * inverted bounds (low > high), without validating correctness or leaking clues.
 */
export function getScratchpadStructureNote(scratchpad) {
  if (!scratchpad) return null;
  if (
    Number.isInteger(scratchpad.low) &&
    Number.isInteger(scratchpad.high) &&
    scratchpad.low > scratchpad.high
  ) {
    return 'Your draft has low > high. (In binary search, an interval is empty when low > high.)';
  }
  return null;
}

/**
 * Returns the engine-gated solution replay view.
 * Always locked (`available: false`) until session.status === 'ended'
 * and canonical solution steps are provided by the server engine.
 */
export function getVerifiedSolutionView(session, requestedStepIndex = 0) {
  const steps = session?.solution?.steps;
  if (
    !session ||
    session.status !== 'ended' ||
    !Array.isArray(steps) ||
    steps.length === 0
  ) {
    return {
      available: false,
      steps: [],
      stepIndex: 0,
      step: null,
      totalSteps: 0,
    };
  }

  const parsed = Number.isInteger(requestedStepIndex) ? requestedStepIndex : 0;
  const clamped = Math.max(0, Math.min(steps.length - 1, parsed));

  return {
    available: true,
    steps,
    stepIndex: clamped,
    step: steps[clamped],
    totalSteps: steps.length,
  };
}

/**
 * Computes visual & accessibility display state for a single array cell.
 */
export function getCellDisplayState({
  index,
  value,
  session,
  scratchpad,
  solutionView,
}) {
  if (solutionView?.available && solutionView.step) {
    const { low, high, mid, outcome } = solutionView.step;
    const markers = [];
    if (index === low) markers.push('low');
    if (index === mid) markers.push('mid');
    if (index === high) markers.push('high');

    const inRange = index >= low && index <= high;
    const eliminated = !inRange;
    const isFound = index === mid && outcome === 'found';
    const isMid = index === mid;

    const labelParts = [`Index ${index}`, `value ${value}`];
    if (markers.length > 0) {
      labelParts.push(`solution ${markers.join(', ')}`);
    }
    if (isFound) {
      labelParts.push('target found here');
    } else if (eliminated) {
      labelParts.push('outside active search range');
    } else {
      labelParts.push('inside active search range');
    }

    return {
      mode: 'solution',
      markers,
      inRange,
      eliminated,
      isFound,
      isMid,
      hasScratchpadMark: false,
      ariaLabel: labelParts.join(', '),
    };
  }

  // Active run: strictly neutral unless learner manually marked this index
  const markers = [];
  if (session?.status === 'active' && scratchpad) {
    if (scratchpad.low === index) markers.push('low');
    if (scratchpad.mid === index) markers.push('mid');
    if (scratchpad.high === index) markers.push('high');
  }

  const hasScratchpadMark = markers.length > 0;
  const labelParts = [`Index ${index}`, `value ${value}`];
  if (hasScratchpadMark) {
    labelParts.push(`your draft ${markers.join(' and ')}`);
  }

  return {
    mode: 'scratchpad',
    markers,
    inRange: true,
    eliminated: false,
    isFound: false,
    isMid: false,
    hasScratchpadMark,
    ariaLabel: labelParts.join(', '),
  };
}
