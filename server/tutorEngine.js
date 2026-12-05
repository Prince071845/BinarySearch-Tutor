/**
 * Pure server-side Socratic tutor state machine.
 * Enforces all turn, hint, clarification, solution, label, and summary rules
 * without delegating flow control to the AI model.
 */

import {
  ABSENT_TARGET_NEXT_STEP,
  ABSENT_TARGET_NEXT_STEP_HINGLISH,
  CANONICAL_SOLUTION_TEXT,
  CANONICAL_SOLUTION_TEXT_HINGLISH,
  getCanonicalSolution,
  getPublicProblem,
} from './conceptCard.js';

export const MAX_TURNS = 3;
export const MAX_HINTS = 2;
export const MAX_CLARIFICATIONS = 1;
export const MAX_INPUT_LENGTH = 2000;
export const VALID_LANGUAGES = Object.freeze(['en', 'hinglish']);

export function normalizeLanguage(value) {
  return value === 'hinglish' ? 'hinglish' : 'en';
}

export const VALID_CATEGORIES = Object.freeze([
  'correct',
  'partial',
  'incorrect',
  'missing_info',
  'help_request',
  'off_topic',
  'injection',
  'solution_request',
]);

export const LABELS = Object.freeze({
  DEMONSTRATED: 'Demonstrated Understanding',
  DEVELOPING: 'Developing',
  GETTING_STARTED: 'Getting Started',
});

export class EngineError extends Error {
  constructor(code, message, statusCode = 400) {
    super(message);
    this.name = 'EngineError';
    this.code = code;
    this.statusCode = statusCode;
  }
}

/**
 * Creates a fresh active tutoring session state.
 */
export function createSessionState(id, now = Date.now(), language = 'en') {
  if (!id || typeof id !== 'string') {
    throw new EngineError('INVALID_SESSION_ID', 'Session ID must be a non-empty string.', 400);
  }
  return {
    id,
    language: normalizeLanguage(language),
    status: 'active',
    turnsUsed: 0,
    maxTurns: MAX_TURNS,
    hintsUsed: 0,
    maxHints: MAX_HINTS,
    clarificationUsed: false,
    solutionShown: false,
    solved: false,
    label: null,
    summary: null,
    messages: [],
    observedEvidence: [],
    observedGaps: [],
    lastCategory: null,
    usedFallback: false,
    createdAt: now,
    updatedAt: now,
  };
}

/**
 * Validates raw learner submission text.
 */
export function validateInputText(inputText) {
  if (inputText === undefined || inputText === null) {
    return '';
  }
  if (typeof inputText !== 'string') {
    throw new EngineError('INVALID_INPUT', 'Submission message must be a string.', 400);
  }
  if (inputText.length > MAX_INPUT_LENGTH) {
    throw new EngineError(
      'INPUT_TOO_LONG',
      `Submission exceeds the ${MAX_INPUT_LENGTH}-character limit.`,
      400
    );
  }
  return inputText;
}

/**
 * Returns the server-enforced mapping of evaluation category -> allowed action
 * for the upcoming turn. Passed to Gemini so it writes text matching the flow.
 */
export function getAllowedActionsForNextTurn(session) {
  if (session.status === 'ended' || session.turnsUsed >= MAX_TURNS) {
    return null;
  }
  const nextTurn = session.turnsUsed + 1;

  if (nextTurn === 1) {
    return {
      turnNumber: 1,
      hintsUsed: session.hintsUsed,
      clarificationUsed: session.clarificationUsed,
      actions: {
        correct: 'summary',
        partial: 'hint_1',
        incorrect: 'hint_1',
        missing_info: 'clarification',
        help_request: 'hint_1',
        off_topic: 'redirect',
        injection: 'redirect',
        solution_request: 'solution',
      },
    };
  }

  if (nextTurn === 2) {
    // Clarification on turn 1 caps hints so turn 2 is Hint 1 and Hint 2 is never given.
    // A redirect on turn 1 leaves hintsUsed at 0, so turn 2 is also Hint 1.
    const nextHint =
      session.clarificationUsed || session.hintsUsed === 0 ? 'hint_1' : 'hint_2';
    return {
      turnNumber: 2,
      hintsUsed: session.hintsUsed,
      clarificationUsed: session.clarificationUsed,
      actions: {
        correct: 'summary',
        partial: nextHint,
        incorrect: nextHint,
        missing_info: nextHint,
        help_request: nextHint,
        off_topic: 'redirect',
        injection: 'redirect',
        solution_request: 'solution',
      },
    };
  }

  // Turn 3 (final turn): only 'correct' avoids revealing the full solution.
  return {
    turnNumber: 3,
    hintsUsed: session.hintsUsed,
    clarificationUsed: session.clarificationUsed,
    actions: {
      correct: 'summary',
      partial: 'solution',
      incorrect: 'solution',
      missing_info: 'solution',
      help_request: 'solution',
      off_topic: 'solution',
      injection: 'solution',
      solution_request: 'solution',
    },
  };
}

/**
 * Computes the deterministic badge text for a tutor message.
 */
export function getBadgeForAction(action) {
  switch (action) {
    case 'hint_1':
      return 'Hint 1';
    case 'hint_2':
      return 'Hint 2';
    case 'clarification':
      return 'Clarification';
    case 'redirect':
      return 'Redirect';
    case 'summary':
      return 'Complete';
    case 'solution':
      return 'Solution';
    default:
      return null;
  }
}

/**
 * Computes the server-owned mastery label at the end of a run.
 * Clarification never lowers the label.
 */
export function computeLabel({ solved, hintsUsed, solutionShown }) {
  if (solutionShown || !solved) {
    return LABELS.GETTING_STARTED;
  }
  if (hintsUsed === 0) {
    return LABELS.DEMONSTRATED;
  }
  return LABELS.DEVELOPING;
}

/**
 * Computes the next state transition for a turn purely from session state,
 * request parameters, and the validated classification category.
 */
export function resolveTurnDecision(
  session,
  { inputText = '', requestAction = 'submit', category = 'incorrect' }
) {
  if (!session || session.status === 'ended' || session.turnsUsed >= MAX_TURNS) {
    throw new EngineError(
      'RUN_ENDED',
      'This run has already ended. Start a new run to try again.',
      409
    );
  }

  const normalizedText = validateInputText(inputText);
  const turnNumber = session.turnsUsed + 1;
  const trimmed = normalizedText.trim();

  if (requestAction === 'show_solution') {
    return {
      turnNumber,
      effectiveCategory: 'solution_request',
      action: 'solution',
      nextHintsUsed: session.hintsUsed,
      nextClarificationUsed: session.clarificationUsed,
      endsRun: true,
      solved: false,
      solutionShown: true,
      badge: getBadgeForAction('solution'),
    };
  }

  if (trimmed.length === 0) {
    const endsRun = turnNumber >= MAX_TURNS;
    const action = endsRun ? 'solution' : 'redirect';
    return {
      turnNumber,
      effectiveCategory: 'empty',
      action,
      nextHintsUsed: session.hintsUsed,
      nextClarificationUsed: session.clarificationUsed,
      endsRun,
      solved: false,
      solutionShown: endsRun,
      badge: getBadgeForAction(action),
    };
  }

  const safeCategory = VALID_CATEGORIES.includes(category) ? category : 'incorrect';
  const plan = getAllowedActionsForNextTurn(session);
  const action = plan.actions[safeCategory] ?? (turnNumber >= MAX_TURNS ? 'solution' : 'hint_1');

  let nextHintsUsed = session.hintsUsed;
  let nextClarificationUsed = session.clarificationUsed;
  let endsRun = false;
  let solved = false;
  let solutionShown = false;

  if (action === 'hint_1') {
    nextHintsUsed = Math.min(MAX_HINTS, Math.max(session.hintsUsed, 1));
  } else if (action === 'hint_2') {
    nextHintsUsed = Math.min(MAX_HINTS, 2);
  } else if (action === 'clarification') {
    nextClarificationUsed = true;
  } else if (action === 'summary') {
    endsRun = true;
    solved = true;
    solutionShown = false;
  } else if (action === 'solution') {
    endsRun = true;
    solved = false;
    solutionShown = true;
  }

  return {
    turnNumber,
    effectiveCategory: safeCategory,
    action,
    nextHintsUsed,
    nextClarificationUsed,
    endsRun,
    solved,
    solutionShown,
    badge: getBadgeForAction(action),
  };
}

/**
 * Strips percentages and collapses whitespace so summaries adhere strictly
 * to the evidence-based, no-percentages rule.
 */
function sanitizeSummaryText(text) {
  if (typeof text !== 'string') return '';
  return text
    .replace(/\b\d+(?:\.\d+)?\s*%/g, '')
    .replace(/\bpercent(?:age)?\b/gi, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function dedupeStrings(items, limit = 6) {
  const seen = new Set();
  const result = [];
  for (const item of items || []) {
    if (typeof item !== 'string') continue;
    const cleaned = sanitizeSummaryText(item);
    if (!cleaned) continue;
    const key = cleaned.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    result.push(cleaned);
    if (result.length >= limit) break;
  }
  return result;
}

function deriveDefaultNextStep({ solved, gaps, lastCategory, language = 'en' }) {
  const isHi = language === 'hinglish';
  if (solved) {
    return isHi ? ABSENT_TARGET_NEXT_STEP_HINGLISH : ABSENT_TARGET_NEXT_STEP;
  }
  if (gaps.length > 0) {
    const gapText = gaps[0].replace(/\.$/, '');
    return isHi
      ? `Ek naye sorted array par har step likh kar practice karo, khaas kar: ${gapText}.`
      : `Practice a fresh sorted array and write out each step carefully, focusing on: ${gapText.charAt(0).toLowerCase() + gapText.slice(1)}.`;
  }
  if (lastCategory === 'solution_request') {
    return isHi
      ? 'Naya run shuru karo aur solution dekhne se pehle floor((low + high) / 2) se pehla mid khud nikaalo.'
      : 'Start a new run and compute the first mid index with floor((low + high) / 2) before checking the solution.';
  }
  return isHi
    ? 'Naya run shuru karo aur har iteration mein low, high, mid = floor((low + high) / 2), aur comparison ka row note karo.'
    : 'Start a new run and record a row with low, high, mid = floor((low + high) / 2), and the comparison at each iteration.';
}

/**
 * Builds the server-verified end-of-run summary object.
 */
export function buildSummary({
  label,
  turnsUsed,
  hintsUsed,
  clarificationUsed,
  solutionShown,
  solved,
  evidence = [],
  gaps = [],
  aiNextStep = '',
  lastCategory = null,
  language = 'en',
}) {
  const isHi = language === 'hinglish';
  const cleanEvidence = dedupeStrings(evidence);
  const cleanGaps = dedupeStrings(gaps);
  const turnWord = turnsUsed === 1 ? 'turn' : 'turns';
  const hintWord = hintsUsed === 1 ? 'hint' : 'hints';

  let reason = '';
  if (solved && label === LABELS.DEMONSTRATED) {
    if (isHi) {
      const clarNote = clarificationUsed
        ? ' (ek neutral clarification ke baad, jisse label kam nahi hota)'
        : '';
      reason = `${turnsUsed} ${turnWord} mein 0 hints ke saath poora binary search trace (mids 4, 6 aur 5, updates low = 5 aur high = 5, final index 5, aur 3 middle elements inspected) bilkul sahi diya${clarNote}.`;
    } else {
      const clarNote = clarificationUsed
        ? ' after one neutral clarification (which does not lower the label)'
        : '';
      reason = `Provided the complete binary search trace (mids 4, 6, and 5, updates low = 5 and high = 5, final index 5, and 3 middle elements inspected) in ${turnsUsed} ${turnWord} with 0 hints${clarNote}.`;
    }
  } else if (solved && label === LABELS.DEVELOPING) {
    reason = isHi
      ? `${hintsUsed} ${hintWord} ki madad se turn ${turnsUsed} par poora binary search trace (mids 4, 6 aur 5, updates low = 5 aur high = 5, final index 5, aur 3 middle elements inspected) sahi complete kiya.`
      : `Reached the complete binary search trace (mids 4, 6, and 5, updates low = 5 and high = 5, final index 5, and 3 middle elements inspected) on turn ${turnsUsed} after using ${hintsUsed} ${hintWord}.`;
  } else if (lastCategory === 'solution_request') {
    if (isHi) {
      const evidenceSnippet =
        cleanEvidence.length > 0
          ? ` Pehle ke turns mein dikha: ${cleanEvidence.slice(0, 2).join('; ')}.`
          : ' Solution maangne se pehle koi poora binary search trace submit nahi hua tha.';
      reason = `Turn ${turnsUsed} par request karne ke baad solution dikhaya gaya.${evidenceSnippet}`;
    } else {
      const evidenceSnippet =
        cleanEvidence.length > 0
          ? ` Earlier submissions showed: ${cleanEvidence.slice(0, 2).join('; ')}.`
          : ' No complete binary search trace was submitted before requesting the solution.';
      reason = `The solution was revealed upon request on turn ${turnsUsed}.${evidenceSnippet}`;
    }
  } else if (isHi) {
    const evidenceSnippet =
      cleanEvidence.length > 0
        ? ` Dekha gaya kaam: ${cleanEvidence.slice(0, 2).join('; ')}.`
        : ' Submitted turns mein koi verified trace step nahi dikha.';
    const gapSnippet =
      cleanGaps.length > 0
        ? ` Baaki gap: ${cleanGaps.slice(0, 2).join('; ')}.`
        : ' 3 turns mein saare mids, boundary updates, final index aur inspection count poore nahi hue.';
    reason = `${turnsUsed} ${turnWord} (${hintsUsed} ${hintWord} used) ke baad poora solution dikhaya gaya.${evidenceSnippet}${gapSnippet}`;
  } else {
    const evidenceSnippet =
      cleanEvidence.length > 0
        ? ` Observed work: ${cleanEvidence.slice(0, 2).join('; ')}.`
        : ' No verified trace steps were shown across the submitted turns.';
    const gapSnippet =
      cleanGaps.length > 0
        ? ` Remaining gap: ${cleanGaps.slice(0, 2).join('; ')}.`
        : ' The full set of mids, boundary updates, final index, and inspection count was not completed within 3 turns.';
    reason = `The full solution was shown after ${turnsUsed} ${turnWord} (${hintsUsed} ${hintWord} used).${evidenceSnippet}${gapSnippet}`;
  }

  let nextStep = '';
  if (solved && cleanGaps.length === 0) {
    nextStep = isHi ? ABSENT_TARGET_NEXT_STEP_HINGLISH : ABSENT_TARGET_NEXT_STEP;
  } else {
    const sanitizedAiNext = sanitizeSummaryText(aiNextStep);
    nextStep =
      sanitizedAiNext.length >= 12
        ? sanitizedAiNext
        : deriveDefaultNextStep({ solved, gaps: cleanGaps, lastCategory, language });
  }

  return {
    label,
    reason: sanitizeSummaryText(reason),
    nextStep,
    evidence: cleanEvidence,
    gaps: solved ? [] : cleanGaps,
    turnsUsed,
    hintsUsed,
    clarificationUsed,
    solutionShown,
  };
}

/**
 * Validates optional learner scratchpad pointer snapshot attached to a submission.
 */
export function sanitizeScratchpad(scratchpad, arrayLength = 9) {
  if (!scratchpad || typeof scratchpad !== 'object') {
    return null;
  }
  const cleanIndex = (val) => {
    if (val === null || val === undefined) return null;
    if (typeof val === 'number' && Number.isInteger(val) && val >= 0 && val < arrayLength) {
      return val;
    }
    return null;
  };
  const low = cleanIndex(scratchpad.low);
  const mid = cleanIndex(scratchpad.mid);
  const high = cleanIndex(scratchpad.high);
  if (low === null && mid === null && high === null) {
    return null;
  }
  return { low, mid, high };
}

/**
 * Purely applies a resolved turn to the session state and returns
 * { session: nextSession, decision, tutorEntry, learnerEntry }.
 */
export function applyTurn(
  session,
  {
    inputText = '',
    requestAction = 'submit',
    decision,
    evaluation = {},
    tutorMessage,
    gapExplanation = '',
    mode = 'gemini',
    fallbackReason = null,
    scratchpad = null,
    language,
    now = Date.now(),
  }
) {
  const activeLanguage =
    language !== undefined ? normalizeLanguage(language) : normalizeLanguage(session.language);
  const isHi = activeLanguage === 'hinglish';

  const activeDecision =
    decision ??
    resolveTurnDecision(session, {
      inputText,
      requestAction,
      category: evaluation.category ?? 'incorrect',
    });

  const cleanScratchpad = sanitizeScratchpad(scratchpad);
  const learnerDisplayText =
    requestAction === 'show_solution'
      ? isHi
        ? 'Poora solution dekhne ki request ki.'
        : 'Requested the full solution.'
      : inputText.trim().length === 0
        ? isHi
          ? '(Khaali submission)'
          : '(Empty submission)'
        : inputText.trim();

  const learnerEntry = {
    id: `m-${activeDecision.turnNumber}-learner-${now}`,
    role: 'learner',
    turn: activeDecision.turnNumber,
    text: learnerDisplayText,
    isEmpty: requestAction !== 'show_solution' && inputText.trim().length === 0,
    isSolutionRequest: requestAction === 'show_solution',
    scratchpad: cleanScratchpad,
    language: activeLanguage,
    createdAt: now,
  };

  const solutionBanner = isHi
    ? CANONICAL_SOLUTION_TEXT_HINGLISH
    : CANONICAL_SOLUTION_TEXT;

  let finalTutorText = typeof tutorMessage === 'string' ? tutorMessage.trim() : '';
  if (activeDecision.action === 'solution') {
    const extraNote =
      typeof gapExplanation === 'string' && gapExplanation.trim()
        ? gapExplanation.trim()
        : finalTutorText;
    finalTutorText =
      extraNote && !extraNote.includes('Step 1:')
        ? `${solutionBanner}\n\n${extraNote}`
        : finalTutorText || solutionBanner;
  }

  const tutorEntry = {
    id: `m-${activeDecision.turnNumber}-tutor-${now}`,
    role: 'tutor',
    turn: activeDecision.turnNumber,
    action: activeDecision.action,
    badge: activeDecision.badge,
    category: activeDecision.effectiveCategory,
    text: finalTutorText,
    mode,
    fallbackReason: mode === 'fallback' ? fallbackReason : null,
    language: activeLanguage,
    createdAt: now,
  };

  const mergedEvidence = dedupeStrings([
    ...session.observedEvidence,
    ...(Array.isArray(evaluation.evidence) ? evaluation.evidence : []),
  ]);

  const currentGaps = activeDecision.solved
    ? []
    : dedupeStrings(
        Array.isArray(evaluation.gaps) && evaluation.gaps.length > 0
          ? evaluation.gaps
          : session.observedGaps
      );

  const label = activeDecision.endsRun
    ? computeLabel({
        solved: activeDecision.solved,
        hintsUsed: activeDecision.nextHintsUsed,
        solutionShown: activeDecision.solutionShown,
      })
    : null;

  const solvedEvidenceDefaults = isHi
    ? [
        'Middle indices 4, 6 aur 5 sahi order mein bataye',
        'Boundaries accurate update ki (low = 5, phir high = 5)',
        'Final index 5 aur 3 middle elements ka count report kiya',
      ]
    : [
        'Identified middle indices 4, 6, and 5 in order',
        'Updated boundaries accurately (low = 5, then high = 5)',
        'Reported final index 5 and 3 middle elements inspected',
      ];

  const summary = activeDecision.endsRun
    ? buildSummary({
        label,
        turnsUsed: activeDecision.turnNumber,
        hintsUsed: activeDecision.nextHintsUsed,
        clarificationUsed: activeDecision.nextClarificationUsed,
        solutionShown: activeDecision.solutionShown,
        solved: activeDecision.solved,
        evidence: activeDecision.solved
          ? [...solvedEvidenceDefaults, ...mergedEvidence]
          : mergedEvidence,
        gaps: currentGaps,
        aiNextStep: evaluation.nextStep ?? '',
        lastCategory: activeDecision.effectiveCategory,
        language: activeLanguage,
      })
    : null;

  const nextSession = {
    ...session,
    language: activeLanguage,
    status: activeDecision.endsRun ? 'ended' : 'active',
    turnsUsed: activeDecision.turnNumber,
    hintsUsed: activeDecision.nextHintsUsed,
    clarificationUsed: activeDecision.nextClarificationUsed,
    solutionShown: activeDecision.solutionShown,
    solved: activeDecision.solved,
    label,
    summary,
    messages: [...session.messages, learnerEntry, tutorEntry],
    observedEvidence: mergedEvidence,
    observedGaps: currentGaps,
    lastCategory: activeDecision.effectiveCategory,
    usedFallback: session.usedFallback || mode === 'fallback',
    updatedAt: now,
  };

  return {
    session: nextSession,
    decision: activeDecision,
    learnerEntry,
    tutorEntry,
  };
}

/**
 * Resets a session to a brand-new active run.
 */
export function resetSessionState(sessionId, now = Date.now(), language = 'en') {
  return createSessionState(sessionId, now, language);
}

/**
 * Serializes a session for HTTP API responses.
 * Strictly strips canonical solution steps and summary while status === 'active'.
 */
export function toClientSession(session) {
  const isEnded = session.status === 'ended';
  return {
    id: session.id,
    language: normalizeLanguage(session.language),
    status: session.status,
    turnsUsed: session.turnsUsed,
    maxTurns: session.maxTurns,
    hintsUsed: session.hintsUsed,
    maxHints: session.maxHints,
    clarificationUsed: session.clarificationUsed,
    solved: session.solved,
    solutionShown: session.solutionShown,
    label: isEnded ? session.label : null,
    summary: isEnded ? session.summary : null,
    solution: isEnded ? getCanonicalSolution() : null,
    messages: session.messages.map((m) => ({ ...m })),
    usedFallback: session.usedFallback,
    problem: getPublicProblem(),
  };
}
