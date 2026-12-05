import { describe, expect, it } from 'vitest';
import {
  createEmptyScratchpad,
  formatScratchpadSnippet,
  getCellDisplayState,
  getScratchpadStructureNote,
  getVerifiedSolutionView,
  hasAnyScratchpadMark,
  setScratchpadPointer,
  toggleScratchpadPointer,
} from '../client/src/utils/arrayState.js';
import { getCanonicalSolution, PROBLEM_ARRAY } from '../server/conceptCard.js';

describe('arrayState interactive visualizer helpers', () => {
  it('starts completely neutral with zero highlighted pointers on an active run', () => {
    const pad = createEmptyScratchpad();
    expect(hasAnyScratchpadMark(pad)).toBe(false);

    const activeSession = { status: 'active', solution: null };
    const solView = getVerifiedSolutionView(activeSession, 0);
    expect(solView.available).toBe(false);

    PROBLEM_ARRAY.forEach((value, index) => {
      const cell = getCellDisplayState({
        index,
        value,
        session: activeSession,
        scratchpad: pad,
        solutionView: solView,
      });
      expect(cell.mode).toBe('scratchpad');
      expect(cell.markers).toEqual([]);
      expect(cell.isFound).toBe(false);
      expect(cell.eliminated).toBe(false);
      expect(cell.hasScratchpadMark).toBe(false);
    });
  });

  it('allows selecting, replacing, and toggling off low, mid, and high pointers during active run', () => {
    let pad = createEmptyScratchpad();
    pad = toggleScratchpadPointer(pad, 'low', 0, 9, 'active');
    pad = toggleScratchpadPointer(pad, 'high', 8, 9, 'active');
    pad = toggleScratchpadPointer(pad, 'mid', 4, 9, 'active');
    expect(pad).toEqual({ low: 0, mid: 4, high: 8 });

    // Clicking the same index toggles it off
    pad = toggleScratchpadPointer(pad, 'mid', 4, 9, 'active');
    expect(pad).toEqual({ low: 0, mid: null, high: 8 });

    // Out-of-bounds or invalid mode ignored safely
    expect(toggleScratchpadPointer(pad, 'low', 99, 9, 'active')).toEqual(pad);
    expect(toggleScratchpadPointer(pad, 'low', -1, 9, 'active')).toEqual(pad);
    expect(toggleScratchpadPointer(pad, 'bogus', 2, 9, 'active')).toEqual(pad);

    // Explicit setter works and clears cleanly
    pad = setScratchpadPointer(pad, 'mid', 5, 9, 'active');
    expect(pad.mid).toBe(5);
    pad = setScratchpadPointer(pad, 'mid', null, 9, 'active');
    expect(pad.mid).toBeNull();
  });

  it('locks scratchpad mutations once the engine reports status === ended', () => {
    const pad = { low: 0, mid: 4, high: 8 };
    expect(toggleScratchpadPointer(pad, 'low', 5, 9, 'ended')).toBe(pad);
    expect(setScratchpadPointer(pad, 'high', 5, 9, 'ended')).toBe(pad);
  });

  it('formats only user-picked scratchpad pointers without computing or leaking unpicked values', () => {
    expect(formatScratchpadSnippet(createEmptyScratchpad(), PROBLEM_ARRAY)).toBe('');
    expect(
      formatScratchpadSnippet({ low: 0, mid: null, high: 8 }, PROBLEM_ARRAY)
    ).toBe('(low=0, high=8)');
    expect(
      formatScratchpadSnippet({ low: 0, mid: 4, high: 8 }, PROBLEM_ARRAY)
    ).toBe('(low=0, high=8, mid=4 (a[4]=23))');
  });

  it('provides a neutral structural note when low > high without leaking answers', () => {
    expect(getScratchpadStructureNote({ low: 6, mid: null, high: 4 })).toMatch(
      /low > high/
    );
    expect(getScratchpadStructureNote({ low: 0, mid: 4, high: 8 })).toBeNull();
  });

  it('never exposes solution steps before session.status === ended, even if solution were passed accidentally', () => {
    const leakedAttempt = {
      status: 'active',
      solution: getCanonicalSolution(),
    };
    const view = getVerifiedSolutionView(leakedAttempt, 0);
    expect(view.available).toBe(false);
    expect(view.step).toBeNull();
  });

  it('reveals verified engine solution steps after completion with clamped step index', () => {
    const endedSession = {
      status: 'ended',
      solution: getCanonicalSolution(),
    };

    const step1 = getVerifiedSolutionView(endedSession, -5);
    expect(step1.available).toBe(true);
    expect(step1.stepIndex).toBe(0);
    expect(step1.step.mid).toBe(4);

    const step2 = getVerifiedSolutionView(endedSession, 1);
    expect(step2.step.low).toBe(5);
    expect(step2.step.high).toBe(8);
    expect(step2.step.mid).toBe(6);

    const cell0Step2 = getCellDisplayState({
      index: 0,
      value: 3,
      session: endedSession,
      scratchpad: { low: 0, mid: 4, high: 8 },
      solutionView: step2,
    });
    expect(cell0Step2.eliminated).toBe(true);
    expect(cell0Step2.markers).toEqual([]);

    const step3 = getVerifiedSolutionView(endedSession, 99);
    expect(step3.stepIndex).toBe(2);
    const cell5Step3 = getCellDisplayState({
      index: 5,
      value: 31,
      session: endedSession,
      scratchpad: createEmptyScratchpad(),
      solutionView: step3,
    });
    expect(cell5Step3.isFound).toBe(true);
    expect(cell5Step3.markers).toEqual(['low', 'mid', 'high']);
  });
});
