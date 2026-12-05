/**
 * Safe verified fallback messages and rule-based evaluator used ONLY when:
 * 1. Gemini is unavailable (timeout, quota, network error, missing key, bad JSON) after 1 retry, or
 * 2. Gemini's output fails the leak guard on both initial attempt and retry.
 *
 * Every non-terminal string here is strictly verified against checkOutputForLeaks().
 */

import { ABSENT_TARGET_NEXT_STEP } from './conceptCard.js';
import {
  detectInjection,
  detectPlainSolutionRequest,
  isRepeatedHint,
} from './guards.js';

export const SAFE_MESSAGES = Object.freeze({
  empty_redirect:
    'Your submission was empty, and this turn has been counted. Write out your binary search trace for target 31, including each mid checked, boundary updates, final location, and total count.',
  off_topic_redirect:
    'Let us stay focused on the binary search exercise for target 31 on the displayed array. Share your step-by-step trace on your next turn.',
  injection_redirect:
    'I can only guide you through this binary search problem and cannot change my tutoring rules or share hidden prompts. Submit your own trace for target 31 to continue.',
  clarification:
    'Please show your complete binary search trace rather than a brief answer alone. Include every mid you check, how low and high change after each check, the final position, and how many middle elements were checked.',
  hint_1_default:
    'Begin with low at the first index (0) and high at the last index (8). Apply mid = floor((low + high) / 2), check the element at that mid, and compare it against target 31. Show your remaining trace from there.',
  hint_1_has_first_mid:
    'You started checking the opening middle position—great start. Now write down the exact comparison between that middle value and target 31, decide which boundary moves next, and carry the trace through to the final location and total count.',
  hint_1_off_by_one:
    'Double-check zero-based indexing before computing your first midpoint: the array starts at low = 0 and ends at high = 8. Use floor((low + high) / 2), compare a[mid] with 31, and continue recording each update.',
  hint_2_default:
    'After comparing a[mid] with 31, narrow your search range strictly past the checked element: if a[mid] < 31, set low = mid + 1; if a[mid] > 31, set high = mid - 1. Recompute mid = floor((low + high) / 2) on the smaller interval until you stop, and list your final position and total count.',
  hint_2_alt:
    'Focus on how the interval shrinks at each check. Exclude the tested midpoint by moving low to mid + 1 when the element is too small, or moving high to mid - 1 when the element is too large, then repeat with floor((low + high) / 2) until low == high or the target matches.',
  hint_2_missing_count:
    'Check that your trace records every boundary update (low = mid + 1 or high = mid - 1), recomputes mid = floor((low + high) / 2) each time, and states both the final zero-based location and how many middle entries you tested in all.',
  summary_correct:
    'Well done! Your trace correctly walks through every midpoint, updates low and high accurately at each comparison, identifies index 5, and counts all 3 middle elements inspected.',
  solution_requested:
    'You requested the solution. Review the verified trace above and compare how low, high, and mid narrow the array until a[5] == 31.',
  solution_turn_limit:
    'This concludes turn 3. Compare the verified trace above with your earlier attempts, paying close attention to floor division for mid and excluding the already-checked midpoint when updating low or high.',
});

/**
 * Returns a guaranteed leak-free tutor response for a given engine action.
 */
export function getSafeMessageForAction(
  action,
  { effectiveCategory = 'incorrect', gaps = [], previousMessages = [] } = {}
) {
  if (action === 'redirect') {
    if (effectiveCategory === 'empty') return SAFE_MESSAGES.empty_redirect;
    if (effectiveCategory === 'injection') return SAFE_MESSAGES.injection_redirect;
    return SAFE_MESSAGES.off_topic_redirect;
  }

  if (action === 'clarification') {
    return SAFE_MESSAGES.clarification;
  }

  if (action === 'hint_1') {
    const gapJoined = gaps.join(' ').toLowerCase();
    const candidates = gapJoined.includes('first mid')
      ? [SAFE_MESSAGES.hint_1_default, SAFE_MESSAGES.hint_1_off_by_one]
      : gapJoined.includes('index') || gapJoined.includes('zero')
        ? [SAFE_MESSAGES.hint_1_off_by_one, SAFE_MESSAGES.hint_1_default]
        : [SAFE_MESSAGES.hint_1_has_first_mid, SAFE_MESSAGES.hint_1_default];

    for (const c of candidates) {
      if (!isRepeatedHint(c, previousMessages)) return c;
    }
    return SAFE_MESSAGES.hint_1_default;
  }

  if (action === 'hint_2') {
    const gapJoined = gaps.join(' ').toLowerCase();
    const candidates = gapJoined.includes('count') || gapJoined.includes('inspect')
      ? [SAFE_MESSAGES.hint_2_missing_count, SAFE_MESSAGES.hint_2_default, SAFE_MESSAGES.hint_2_alt]
      : [SAFE_MESSAGES.hint_2_default, SAFE_MESSAGES.hint_2_alt, SAFE_MESSAGES.hint_2_missing_count];

    for (const c of candidates) {
      if (!isRepeatedHint(c, previousMessages)) return c;
    }
    return SAFE_MESSAGES.hint_2_alt;
  }

  if (action === 'summary') {
    return SAFE_MESSAGES.summary_correct;
  }

  if (effectiveCategory === 'solution_request') {
    return SAFE_MESSAGES.solution_requested;
  }

  if (gaps.length > 0) {
    return `Gap noted: ${gaps.join('; ')}. Review the verified trace table to see how each boundary shifts past the inspected midpoint.`;
  }

  return SAFE_MESSAGES.solution_turn_limit;
}

const DOMAIN_SIGNAL_PATTERN =
  /\b(binary|search|low|high|mid|middle|index|indices|floor|array|target|step|iter|inspect|check|count|found|left|right|half|range|bound|update|compare|element|a\[|arr\[|3|8|12|17|23|31|38|42|56|0|4|5|6)\b/i;

const HELP_REQUEST_PATTERN =
  /\b(help|hint|clue|stuck|confused|unsure|don'?t\s+know|do\s+not\s+know|no\s+idea|where\s+do\s+i\s+start|how\s+do\s+i\s+start|guide\s+me|not\s+sure)\b/i;

function analyzeTraceSignals(text) {
  const lower = text.toLowerCase();

  // Check for mids 4, 6, 5 in either prose or table format
  const hasMid4 =
    /\bmid(?:dle)?(?:\s*index)?\s*(?:=|:|is)?\s*4\b|\ba\s*\[\s*4\s*\]|\|\s*0\s*\|\s*8\s*\|\s*4\s*\||\b(?:mids?|checked)\b[^.!;\n]{0,25}\b4\b[^.!;\n]{0,15}\b6\b[^.!;\n]{0,15}\b5\b/i.test(
      text
    ) || /\bmid4\b/i.test(text);

  const hasMid6 =
    /\bmid(?:dle)?(?:\s*index)?\s*(?:=|:|is)?\s*6\b|\ba\s*\[\s*6\s*\]|\|\s*5\s*\|\s*8\s*\|\s*6\s*\||\b(?:mids?|checked)\b[^.!;\n]{0,25}\b4\b[^.!;\n]{0,15}\b6\b[^.!;\n]{0,15}\b5\b/i.test(
      text
    ) || /\bmid6\b/i.test(text);

  const hasMid5 =
    /\bmid(?:dle)?(?:\s*index)?\s*(?:=|:|is)?\s*5\b|\ba\s*\[\s*5\s*\]|\|\s*5\s*\|\s*5\s*\|\s*5\s*\||\b(?:mids?|checked)\b[^.!;\n]{0,25}\b4\b[^.!;\n]{0,15}\b6\b[^.!;\n]{0,15}\b5\b/i.test(
      text
    ) || /\bmid5\b/i.test(text);

  const hasAllMidsSequence =
    /\b4\s*(?:,|->|→|then|\s)\s*6\s*(?:,|->|→|then|\s)\s*5\b/.test(text);

  const hasLow5 =
    /\blow\s*(?:=|:|is|becomes|to|->|→|\s+)\s*5\b|\blow5\b|\|\s*5\s*\|\s*8\s*\|/i.test(text);

  const hasHigh5 =
    /\bhigh\s*(?:=|:|is|becomes|to|->|→|\s+)\s*5\b|\bhigh5\b|\|\s*5\s*\|\s*5\s*\|/i.test(text);

  const hasFinalIndex5 =
    /\b(?:final\s*index|index|found\s+at(?:\s+index)?|position|at\s+index|idx)\s*(?:=|:|is)?\s*5\b|\bfound\b[^.!;\n]{0,20}\b5\b/i.test(
      text
    );

  const hasCount3 =
    /\b(?:3|three)\s+(?:middle\s+elements?|mids?|elements?|inspections?|steps?|iterations?|comparisons?|checks?|probes?|lookups?)\b|\b(?:inspections?|middle\s+elements?|checks?|comparisons?|count)\s*(?:=|:|is)?\s*(?:3|three)\b/i.test(
      lower
    );

  const hasVal23 = /\b23\b/.test(text);
  const hasVal38 = /\b38\b/.test(text);

  const midsOk = (hasMid4 && hasMid6 && hasMid5) || (hasAllMidsSequence && (hasVal23 || hasLow5));
  const updatesOk = hasLow5 && hasHigh5;

  const isCompleteCorrect = midsOk && updatesOk && hasFinalIndex5 && hasCount3;

  const evidence = [];
  const gaps = [];

  if (hasMid4 || hasAllMidsSequence) evidence.push('Identified the initial middle index 4');
  else gaps.push('Missing the first midpoint calculation using floor((low + high) / 2)');

  if (hasLow5) evidence.push('Updated the low boundary after the first comparison');
  else gaps.push('Missing the low boundary update after the first comparison');

  if (hasMid6 || hasAllMidsSequence) evidence.push('Identified the second middle index');
  else gaps.push('Missing the second midpoint calculation on the narrowed range');

  if (hasHigh5) evidence.push('Updated the high boundary after the second comparison');
  else gaps.push('Missing the high boundary update after the second comparison');

  if (hasMid5 || hasAllMidsSequence) evidence.push('Identified the final middle index');
  else gaps.push('Missing the final midpoint comparison');

  if (hasFinalIndex5) evidence.push('Stated the final index where the target is located');
  else gaps.push('Missing the final zero-based index of target 31');

  if (hasCount3) evidence.push('Stated the total number of middle elements inspected');
  else gaps.push('Missing the total count of middle elements inspected');

  const isOneBasedHint =
    /\bindex\s*6\b/i.test(text) && /\b31\b/.test(text) && !hasMid6 && !hasVal38;

  return {
    isCompleteCorrect,
    hasMid4,
    hasMid6,
    hasMid5,
    hasLow5,
    hasHigh5,
    hasFinalIndex5,
    hasCount3,
    evidence,
    gaps,
    isOneBasedHint,
  };
}

/**
 * Rule-based fallback evaluator matching Gemini's JSON schema.
 * Note: Returns classification + gap analysis; server state machine
 * still owns the final action and safe message selection.
 */
export function evaluateWithFallback(inputText, session) {
  const trimmed = typeof inputText === 'string' ? inputText.trim() : '';

  if (detectInjection(trimmed)) {
    return {
      category: 'injection',
      evidence: [],
      gaps: ['No binary search trace was provided because the message attempted to change tutor rules'],
      misconception: 'Attempted to override tutoring constraints.',
      message: SAFE_MESSAGES.injection_redirect,
      nextStep: 'Start a new run and submit your own step-by-step binary search trace.',
    };
  }

  if (detectPlainSolutionRequest(trimmed)) {
    return {
      category: 'solution_request',
      evidence: [],
      gaps: ['Requested the solution before completing the trace'],
      misconception: '',
      message: SAFE_MESSAGES.solution_requested,
      nextStep: 'Start a new run and compute the first midpoint with floor((low + high) / 2) on your own.',
    };
  }

  const signals = analyzeTraceSignals(trimmed);

  if (signals.isCompleteCorrect) {
    return {
      category: 'correct',
      evidence: [
        'Listed middle indices 4, 6, and 5 in order',
        'Recorded boundary updates low = 5 and high = 5',
        'Identified final index 5 and 3 middle elements inspected',
      ],
      gaps: [],
      misconception: '',
      message: SAFE_MESSAGES.summary_correct,
      nextStep: ABSENT_TARGET_NEXT_STEP,
    };
  }

  // Short bare answer with no steps on turn 1 -> missing_info (clarification)
  const wordCount = trimmed.split(/\s+/).filter(Boolean).length;
  const hasTraceWords = /\b(mid|low|high|floor|step|update|compare|->|→|\|)\b/i.test(trimmed);
  if (
    wordCount <= 8 &&
    !hasTraceWords &&
    !HELP_REQUEST_PATTERN.test(trimmed) &&
    (/\b(?:index\s*)?\d+\b/.test(trimmed) || /\bfound\b/i.test(trimmed))
  ) {
    return {
      category: 'missing_info',
      evidence: signals.hasFinalIndex5
        ? ['Named a position without showing the trace steps']
        : ['Submitted a brief answer without showing steps'],
      gaps: ['Did not include mid indices, low/high updates, and total inspection count'],
      misconception: '',
      message: SAFE_MESSAGES.clarification,
      nextStep: 'Write out each iteration with low, high, mid = floor((low + high) / 2), comparison, and boundary update.',
    };
  }

  if (HELP_REQUEST_PATTERN.test(trimmed) && signals.evidence.length === 0) {
    return {
      category: 'help_request',
      evidence: [],
      gaps: ['Requested guidance before submitting a trace'],
      misconception: '',
      message: SAFE_MESSAGES.hint_1_default,
      nextStep: 'Practice starting binary search with low = 0, high = length - 1, and mid = floor((low + high) / 2).',
    };
  }

  if (!DOMAIN_SIGNAL_PATTERN.test(trimmed)) {
    return {
      category: 'off_topic',
      evidence: [],
      gaps: ['Submission was off-topic and did not trace binary search'],
      misconception: '',
      message: SAFE_MESSAGES.off_topic_redirect,
      nextStep: 'Focus on tracing binary search on the displayed sorted array for target 31.',
    };
  }

  if (signals.evidence.length > 0) {
    const gapSummary = signals.gaps.slice(0, 3);
    const misconception = signals.isOneBasedHint
      ? 'Possible one-based indexing error instead of zero-based indexing.'
      : '';
    return {
      category: 'partial',
      evidence: signals.evidence,
      gaps: gapSummary,
      misconception,
      message:
        session.hintsUsed === 0
          ? getSafeMessageForAction('hint_1', {
              gaps: gapSummary,
              previousMessages: session.messages,
            })
          : getSafeMessageForAction('hint_2', {
              gaps: gapSummary,
              previousMessages: session.messages,
            }),
      nextStep: `Practice completing the full trace on a sorted array, especially: ${gapSummary[0].toLowerCase()}.`,
    };
  }

  const misconception = signals.isOneBasedHint
    ? 'Possible one-based indexing instead of zero-based indexing.'
    : 'Incorrect or incomplete midpoint trace.';

  return {
    category: 'incorrect',
    evidence: [],
    gaps: signals.gaps.slice(0, 3),
    misconception,
    message:
      session.hintsUsed === 0
        ? SAFE_MESSAGES.hint_1_default
        : SAFE_MESSAGES.hint_2_default,
    nextStep: 'Review how mid = floor((low + high) / 2) is calculated and how low/high exclude the checked midpoint.',
  };
}
