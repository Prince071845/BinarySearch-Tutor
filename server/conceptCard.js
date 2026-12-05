/**
 * Single source of truth for the Binary Search concept card,
 * fixed tutoring problem, and canonical 3-step solution.
 */

export const PROBLEM_ARRAY = Object.freeze([3, 8, 12, 17, 23, 31, 38, 42, 56]);
export const TARGET_VALUE = 31;

export const CONCEPT_RULES = Object.freeze([
  'Works on an ascending sorted array of distinct elements, zero-indexed.',
  'Initialize low = 0 and high = last index.',
  'Compute mid = floor((low + high) / 2).',
  'If a[mid] == target, the target is found at mid.',
  'If a[mid] < target, discard the left half by setting low = mid + 1.',
  'If a[mid] > target, discard the right half by setting high = mid - 1.',
  'Repeat while low <= high; if low > high, the target is absent.',
  'Time complexity: O(log n). Iterative space complexity: O(1).',
]);

export const REQUIRED_ANSWER_ITEMS = Object.freeze([
  'Each middle index (mid) inspected in order',
  'The low and high boundary updates after each comparison',
  'The final index where 31 is found',
  'The total count of middle elements inspected',
]);

export const CONCEPT_CARD_TEXT = [
  'CONCEPT: Binary Search',
  ...CONCEPT_RULES.map((rule) => `- ${rule}`),
  '',
  `FIXED PROBLEM: Array a = [${PROBLEM_ARRAY.join(', ')}] (zero-indexed, indices 0..${PROBLEM_ARRAY.length - 1}), target = ${TARGET_VALUE}.`,
  'CANONICAL SOLUTION (NEVER reveal before the run ends):',
  '- Step 1: low = 0, high = 8, mid = floor((0 + 8) / 2) = 4, a[4] = 23. Since 23 < 31, update low = 5 (high stays 8).',
  '- Step 2: low = 5, high = 8, mid = floor((5 + 8) / 2) = 6, a[6] = 38. Since 38 > 31, update high = 5 (low stays 5).',
  '- Step 3: low = 5, high = 5, mid = floor((5 + 5) / 2) = 5, a[5] = 31. Since 31 == 31, found at index 5.',
  '- Final answer: index 5, with 3 middle elements inspected (mids 4, 6, 5).',
  '',
  'CORRECTNESS CRITERION:',
  'A learner answer is CORRECT only if it includes mids 4, 6, and 5, the correct low/high updates (low=5 then high=5), final index 5, and 3 middle elements inspected. Any equivalent wording or table counts. A partial answer is NOT correct for flow.',
].join('\n');

export const CANONICAL_SOLUTION_STEPS = Object.freeze([
  Object.freeze({
    step: 1,
    low: 0,
    high: 8,
    mid: 4,
    value: 23,
    formula: 'floor((0 + 8) / 2) = 4',
    comparison: 'a[4] = 23 < 31',
    update: 'low = 5',
    nextLow: 5,
    nextHigh: 8,
    outcome: 'search_right',
    explanation: '23 is less than 31, so discard indices 0 through 4 and set low = mid + 1 = 5.',
    explanationHinglish: '23 target 31 se chhota hai, isliye indices 0 se 4 chhod kar low = mid + 1 = 5 kar do.',
  }),
  Object.freeze({
    step: 2,
    low: 5,
    high: 8,
    mid: 6,
    value: 38,
    formula: 'floor((5 + 8) / 2) = 6',
    comparison: 'a[6] = 38 > 31',
    update: 'high = 5',
    nextLow: 5,
    nextHigh: 5,
    outcome: 'search_left',
    explanation: '38 is greater than 31, so discard indices 6 through 8 and set high = mid - 1 = 5.',
    explanationHinglish: '38 target 31 se bada hai, isliye indices 6 se 8 chhod kar high = mid - 1 = 5 kar do.',
  }),
  Object.freeze({
    step: 3,
    low: 5,
    high: 5,
    mid: 5,
    value: 31,
    formula: 'floor((5 + 5) / 2) = 5',
    comparison: 'a[5] = 31 == 31',
    update: 'Found at index 5',
    nextLow: 5,
    nextHigh: 5,
    outcome: 'found',
    explanation: '31 matches the target. Stop searching: found at index 5 after 3 inspections.',
    explanationHinglish: '31 target se match ho gaya! Search yahan rukti hai: 3 checks ke baad index 5 par mil gaya.',
  }),
]);

export const FINAL_INDEX = 5;
export const TOTAL_INSPECTIONS = 3;
export const CANONICAL_MIDS = Object.freeze([4, 6, 5]);

export const CANONICAL_SOLUTION_TEXT =
  'Step 1: (low=0, high=8, mid=4, a[4]=23 < 31 → low=5). ' +
  'Step 2: (low=5, high=8, mid=6, a[6]=38 > 31 → high=5). ' +
  'Step 3: (low=5, high=5, mid=5, a[5]=31 == 31 → found). ' +
  'Target 31 is found at index 5 after 3 middle elements are inspected.';

export const CANONICAL_SOLUTION_TEXT_HINGLISH =
  'Step 1: (low=0, high=8, mid=4, a[4]=23 < 31 → low=5). ' +
  'Step 2: (low=5, high=8, mid=6, a[6]=38 > 31 → high=5). ' +
  'Step 3: (low=5, high=5, mid=5, a[5]=31 == 31 → mil gaya!). ' +
  'Target 31 index 5 par mila, aur kul 3 middle elements inspect kiye gaye.';

export const ABSENT_TARGET_NEXT_STEP =
  'Next, try tracing an absent target such as 25 on [3, 8, 12, 17, 23, 31, 38, 42, 56] and verify how the loop stops once low > high.';

export const ABSENT_TARGET_NEXT_STEP_HINGLISH =
  'Ab ek absent target (jaise 25) ko isi array [3, 8, 12, 17, 23, 31, 38, 42, 56] par trace karo aur dekho ki low > high hone par loop kaise rukta hai.';

/**
 * Returns ONLY the non-spoiler problem statement and concept rules
 * for display while a tutoring run is active.
 */
export function getPublicProblem() {
  return {
    array: [...PROBLEM_ARRAY],
    target: TARGET_VALUE,
    prompt:
      'Trace binary search on this zero-indexed sorted array to find target 31. Include every mid index checked, the low and high updates, the final index, and how many middle elements were inspected.',
    conceptRules: [...CONCEPT_RULES],
    requiredItems: [...REQUIRED_ANSWER_ITEMS],
    complexity: {
      time: 'O(log n)',
      space: 'O(1)',
    },
  };
}

/**
 * Returns the canonical verified solution. Must ONLY be exposed
 * by the server after a session has transitioned to status === 'ended'.
 */
export function getCanonicalSolution() {
  return {
    array: [...PROBLEM_ARRAY],
    target: TARGET_VALUE,
    mids: [...CANONICAL_MIDS],
    finalIndex: FINAL_INDEX,
    inspections: TOTAL_INSPECTIONS,
    text: CANONICAL_SOLUTION_TEXT,
    steps: CANONICAL_SOLUTION_STEPS.map((s) => ({ ...s })),
  };
}
