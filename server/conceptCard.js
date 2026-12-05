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
    explanation:
      'Start across the full array [0..8]. The middle index is floor((0 + 8) / 2) = 4, giving a[4] = 23. Because the array is sorted in ascending order and 23 < 31, every element from index 0 to 4 is guaranteed to be too small—skip all 5 at once and set low = mid + 1 = 5 (we skip index 4 itself because we already checked it).',
    explanationHinglish:
      'Poori array [0..8] se shuru karo. Middle index floor((0 + 8) / 2) = 4 aata hai, jahan a[4] = 23 hai. Kyunki array ascending sorted hai aur 23 target 31 se chhota hai, indices 0 se 4 tak sabhi values 31 se chhoti hongi—ek hi baar mein 5 elements skip karke low = mid + 1 = 5 kar do (index 4 ko isliye chhoda kyunki 23 check ho chuka hai).',
    discardedNote: 'Ruled out: 5 elements [0..4] · Remaining: 4 elements [5..8]',
    discardedNoteHinglish: 'Hataaye gaye: 5 elements [0..4] · Baaki: 4 elements [5..8]',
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
    explanation:
      'Now narrow down to [5..8]. Compute floor((5 + 8) / 2) = floor(6.5) = 6 (always round down with floor), giving a[6] = 38. Since 38 > 31 and everything to its right is even larger, discard indices 6 through 8 and set high = mid - 1 = 5.',
    explanationHinglish:
      'Ab sirf [5..8] range mein dekho. floor((5 + 8) / 2) = floor(6.5) = 6 (hamesha neeche round down karte hain), jahan a[6] = 38 hai. Kyunki 38 target 31 se bada hai aur iske right mein sab aur bade honge, indices 6 se 8 skip karke high = mid - 1 = 5 kar do.',
    discardedNote: 'Ruled out: 3 more elements [6..8] · Remaining: 1 element [5..5]',
    discardedNoteHinglish: 'Hataaye gaye: 3 aur elements [6..8] · Baaki: 1 element [5..5]',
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
    explanation:
      'Only one candidate remains: [5..5]. Because low == high still satisfies low <= high, check mid = floor((5 + 5) / 2) = 5, giving a[5] = 31. Exact match! Target 31 is found at index 5 after just 3 middle-element inspections (compared to 6 checks with linear search).',
    explanationHinglish:
      'Ab sirf ek hi box bacha hai: [5..5]. Kyunki low == high par bhi loop condition (low <= high) true hoti hai, mid = floor((5 + 5) / 2) = 5 check karo—a[5] = 31 exact match ho gaya! Target 31 index 5 par sirf 3 checks mein mil gaya (linear search mein 6 checks lagte).',
    discardedNote: 'Exact match at index 5 · Total checks: 3 (half the 6 checks of linear search)',
    discardedNoteHinglish: 'Index 5 par exact match · Kul checks: 3 (linear search ke 6 checks se aadhe!)',
  }),
]);

export const FINAL_INDEX = 5;
export const TOTAL_INSPECTIONS = 3;
export const CANONICAL_MIDS = Object.freeze([4, 6, 5]);

export const CANONICAL_SOLUTION_TEXT = [
  'Step 1: [0..8] → mid = floor((0 + 8) / 2) = 4, a[4] = 23 < 31 → discard left half, set low = 5.',
  'Step 2: [5..8] → mid = floor((5 + 8) / 2) = 6, a[6] = 38 > 31 → discard right half, set high = 5.',
  'Step 3: [5..5] → mid = floor((5 + 5) / 2) = 5, a[5] = 31 == 31 → match found!',
  'Result: Target 31 is at index 5 after 3 middle elements inspected (mids: 4 → 6 → 5).',
].join('\n');

export const CANONICAL_SOLUTION_TEXT_HINGLISH = [
  'Step 1: [0..8] → mid = floor((0 + 8) / 2) = 4, a[4] = 23 < 31 → left side chhodo, low = 5 karo.',
  'Step 2: [5..8] → mid = floor((5 + 8) / 2) = 6, a[6] = 38 > 31 → right side chhodo, high = 5 karo.',
  'Step 3: [5..5] → mid = floor((5 + 5) / 2) = 5, a[5] = 31 == 31 → exact match mil gaya!',
  'Result: Target 31 index 5 par mila, aur kul 3 middle elements check hue (mids: 4 → 6 → 5).',
].join('\n');

export const ABSENT_TARGET_NEXT_STEP =
  'Next challenge: trace an absent target like 25 on [3, 8, 12, 17, 23, 31, 38, 42, 56] and verify the exact step where low becomes greater than high (low > high), proving 25 is not in the array.';

export const ABSENT_TARGET_NEXT_STEP_HINGLISH =
  'Agla challenge: isi array [3, 8, 12, 17, 23, 31, 38, 42, 56] par ek absent target (jaise 25) trace karo aur dekho kis step par low > high ho kar prove hota hai ki 25 array mein nahi hai.';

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

export const COMMON_WRONG_SOLUTIONS = Object.freeze([
  Object.freeze({
    id: 'one_based',
    wrongTitle: 'Wrong: Saying index 6 (1-based indexing)',
    wrongTitleHinglish: 'Galat: Index 6 bolna (1-based indexing)',
    whyWrong:
      'Counting positions as 1 through 9 shifts every answer up by 1. This problem is zero-indexed, so 3 sits at [0] and 56 sits at [8].',
    whyWrongHinglish:
      'Positions ko 1 se 9 count karne par har index +1 shift ho jaata hai. Yeh array zero-indexed hai—3 [0] par aur 56 [8] par hai.',
    rightWay: 'Start at low = 0 and high = 8. Target 31 sits at zero-based index 5.',
    rightWayHinglish: 'low = 0 aur high = 8 se shuru karo. Target 31 zero-based index 5 par hai.',
  }),
  Object.freeze({
    id: 'ceil_rounding',
    wrongTitle: 'Wrong: Checking mid = 7 (rounding up instead of floor)',
    wrongTitleHinglish: 'Galat: mid = 7 check karna (floor ki jagah round up)',
    whyWrong:
      'On Step 2 ([5..8]), (5 + 8) / 2 = 6.5. Rounding up (ceil) inspects a[7] = 42 instead of a[6] = 38, violating the concept rule.',
    whyWrongHinglish:
      'Step 2 ([5..8]) mein (5 + 8) / 2 = 6.5 hota hai. Round up (ceil) karne se a[7] = 42 check hota hai, jo galat rule hai.',
    rightWay: 'Always round down with floor(): floor(6.5) = 6 → a[6] = 38.',
    rightWayHinglish: 'Hamesha floor() se neeche round karo: floor(6.5) = 6 → a[6] = 38.',
  }),
  Object.freeze({
    id: 'wrong_direction',
    wrongTitle: 'Wrong: Moving the opposite pointer after comparison',
    wrongTitleHinglish: 'Galat: Compare ke baad ulta pointer move karna',
    whyWrong:
      'After seeing a[4] = 23 < 31, setting high = 3 searches [0..3] (values 3..17) and throws away the half that actually contains 31.',
    whyWrongHinglish:
      'a[4] = 23 < 31 dekh kar high = 3 karne se [0..3] (values 3..17) search hota hai aur 31 wala right side chhoot jaata hai.',
    rightWay: 'If a[mid] < target, move low = mid + 1 (go right). If a[mid] > target, move high = mid - 1 (go left).',
    rightWayHinglish: 'a[mid] < target ho toh low = mid + 1 (right jao). a[mid] > target ho toh high = mid - 1 (left jao).',
  }),
  Object.freeze({
    id: 'no_skip_mid',
    wrongTitle: 'Wrong: Setting low = mid or high = mid (forgetting ±1)',
    wrongTitleHinglish: 'Galat: low = mid ya high = mid rakhna (±1 bhoolna)',
    whyWrong:
      'Keeping the already-tested index (4 or 6) wastes extra steps and can cause an infinite loop when low and high are side by side.',
    whyWrongHinglish:
      'Already check ho chuka index (4 ya 6) range mein rakhne se extra checks lagte hain aur infinite loop bhi ban sakta hai.',
    rightWay: 'Exclude mid every time: low = 4 + 1 = 5, then high = 6 - 1 = 5.',
    rightWayHinglish: 'Har baar mid ko skip karo: low = 4 + 1 = 5, phir high = 6 - 1 = 5.',
  }),
  Object.freeze({
    id: 'linear_or_early_stop',
    wrongTitle: 'Wrong: Linear scan (6 checks) or stopping when low == high',
    wrongTitleHinglish: 'Galat: Linear search (6 checks) ya low == high par ruk jaana',
    whyWrong:
      'Scanning 3 → 8 → 12 → 17 → 23 → 31 checks 6 elements instead of 3. Stopping before low == high skips [5..5] and misses 31.',
    whyWrongHinglish:
      'Ek-ek karke 3 → 8 → 12 → 17 → 23 → 31 dekhne mein 6 checks lagte hain. Aur low == high par rukne se [5..5] miss ho jaata hai.',
    rightWay: 'Loop while low <= high so [5..5] is checked—only 3 middle inspections total (mids 4 → 6 → 5).',
    rightWayHinglish: 'Jab tak low <= high ho loop chalao taki [5..5] check ho—sirf 3 checks lagte hain (mids 4 → 6 → 5).',
  }),
]);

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
    commonMistakes: COMMON_WRONG_SOLUTIONS.map((m) => ({ ...m })),
  };
}
