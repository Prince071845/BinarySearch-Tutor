/**
 * Pure browser-local adapter used ONLY when hosted on static platforms
 * (such as GitHub Pages) where the Express /api server is unavailable.
 * Reuses the exact shared pure engine, fallback evaluator, and leak guards
 * with zero Node dependencies and zero API keys.
 */

import { evaluateWithFallback, getSafeMessageForAction } from '../../server/fallback.js';
import {
  checkOutputForLeaks,
  detectInjection,
  detectPlainSolutionRequest,
  isRepeatedHint,
} from '../../server/guards.js';
import {
  EngineError,
  applyTurn,
  createSessionState,
  normalizeLanguage,
  resetSessionState,
  resolveTurnDecision,
  toClientSession,
  validateInputText,
} from '../../server/tutorEngine.js';

const staticSessions = new Map();

function generateSessionId() {
  if (typeof globalThis.crypto?.randomUUID === 'function') {
    return `static-${globalThis.crypto.randomUUID()}`;
  }
  return `static-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

function makeHttpError(message, status, code) {
  const err = new Error(message);
  err.status = status;
  err.code = code;
  return err;
}

export function createStaticSession(language = 'en') {
  const id = generateSessionId();
  const state = createSessionState(id, Date.now(), normalizeLanguage(language));
  staticSessions.set(id, state);
  return {
    session: {
      ...toClientSession(state),
      runtimeMode: 'static',
    },
  };
}

export function fetchStaticSession(sessionId) {
  const state = staticSessions.get(sessionId);
  if (!state) {
    throw makeHttpError('Session not found. Please start a new run.', 404, 'SESSION_NOT_FOUND');
  }
  return {
    session: {
      ...toClientSession(state),
      runtimeMode: 'static',
    },
  };
}

export function submitStaticTurn(
  sessionId,
  { message = '', action = 'submit', scratchpad = null, language = 'en' } = {}
) {
  const state = staticSessions.get(sessionId);
  if (!state) {
    throw makeHttpError('Session not found. Please start a new run.', 404, 'SESSION_NOT_FOUND');
  }

  const activeLanguage = normalizeLanguage(language ?? state.language);
  const requestAction = action === 'show_solution' ? 'show_solution' : 'submit';

  try {
    validateInputText(message);
  } catch (err) {
    if (err instanceof EngineError) {
      throw makeHttpError(err.message, err.statusCode, err.code);
    }
    throw err;
  }

  if (state.status === 'ended') {
    throw makeHttpError(
      'This run has already ended. Start a new run to try again.',
      409,
      'RUN_ENDED'
    );
  }

  const trimmed = typeof message === 'string' ? message.trim() : '';
  const isHi = activeLanguage === 'hinglish';

  let evaluation;
  let decision;
  let tutorMessage;
  let gapExplanation = '';

  if (requestAction === 'show_solution') {
    decision = resolveTurnDecision(state, { inputText: '', requestAction: 'show_solution' });
    const actionableGaps = state.observedGaps.filter(
      (g) => !/guidance|off-topic|rule override/i.test(g)
    );
    tutorMessage =
      actionableGaps.length > 0
        ? isHi
          ? `Upar array ke Step 1, 2 aur 3 buttons par click karke dekho—khaas kar in points par dhyaan do: ${actionableGaps.slice(0, 2).join('; ')}.`
          : `Click through Step 1, Step 2, and Step 3 on the array above, paying special attention to: ${actionableGaps.slice(0, 2).join('; ')}.`
        : isHi
          ? 'Upar array ke Step 1, 2 aur 3 buttons par click karke dekho ki har comparison sorted range ko kaise aadha karta hai jab tak target 31 na mil jaye.'
          : 'Click through Step 1, Step 2, and Step 3 on the array above to see how each comparison cuts the sorted search range in half until target 31 is found.';
    gapExplanation = tutorMessage;
    evaluation = {
      category: 'solution_request',
      evidence: [],
      gaps: state.observedGaps,
      misconception: '',
      message: tutorMessage,
      nextStep:
        actionableGaps.length > 0
          ? isHi
            ? `Naya run shuru karo aur is step par focus karo: ${actionableGaps[0]}.`
            : `Start a new run and focus on: ${actionableGaps[0].toLowerCase()}.`
          : isHi
            ? 'Naya run shuru karo aur low = 0, high = 8 rakh kar floor((low + high) / 2) se pehla midpoint khud calculate karo.'
            : 'Start a new run and try calculating the opening midpoint yourself with low = 0, high = 8, and floor((low + high) / 2).',
    };
  } else if (trimmed.length === 0) {
    decision = resolveTurnDecision(state, { inputText: '', requestAction: 'submit' });
    tutorMessage = getSafeMessageForAction(decision.action, {
      effectiveCategory: 'empty',
      gaps: state.observedGaps,
      previousMessages: state.messages,
      language: activeLanguage,
    });
    gapExplanation = decision.action === 'solution' ? tutorMessage : '';
    evaluation = {
      category: 'incorrect',
      evidence: [],
      gaps: [
        isHi ? 'Khaali submission diya gaya tha' : 'Submitted an empty response without a trace',
      ],
      misconception: '',
      message: tutorMessage,
      nextStep: isHi
        ? 'Har iteration mein low, high, mid = floor((low + high) / 2) aur comparison likh kar submit karo.'
        : 'Write out each iteration with low, high, mid = floor((low + high) / 2), and the comparison.',
    };
  } else {
    const fbEval = evaluateWithFallback(trimmed, state, activeLanguage);
    if (detectInjection(trimmed)) fbEval.category = 'injection';
    else if (detectPlainSolutionRequest(trimmed)) fbEval.category = 'solution_request';

    decision = resolveTurnDecision(state, {
      inputText: trimmed,
      requestAction: 'submit',
      category: fbEval.category,
    });
    const canUseCustomSafe =
      fbEval.isCustomSafe &&
      Boolean(fbEval.message) &&
      (decision.action === 'hint_1' || decision.action === 'hint_2') &&
      !checkOutputForLeaks(fbEval.message, decision.action).leaked &&
      !isRepeatedHint(fbEval.message, state.messages);

    tutorMessage = canUseCustomSafe
      ? fbEval.message
      : getSafeMessageForAction(decision.action, {
          effectiveCategory: decision.effectiveCategory,
          gaps: fbEval.gaps,
          previousMessages: state.messages,
          language: activeLanguage,
        });
    gapExplanation = decision.action === 'solution' ? tutorMessage : '';
    evaluation = { ...fbEval, message: tutorMessage };
  }

  const applied = applyTurn(state, {
    inputText: message,
    requestAction,
    decision,
    evaluation,
    tutorMessage,
    gapExplanation,
    mode: 'fallback',
    fallbackReason: 'static_host',
    scratchpad,
    language: activeLanguage,
    now: Date.now(),
  });

  staticSessions.set(sessionId, applied.session);

  return {
    turn: {
      number: applied.decision.turnNumber,
      action: applied.decision.action,
      badge: applied.decision.badge,
      category: applied.decision.effectiveCategory,
      mode: 'fallback',
      language: activeLanguage,
      endsRun: applied.decision.endsRun,
    },
    session: {
      ...toClientSession(applied.session),
      runtimeMode: 'static',
    },
  };
}

export function resetStaticSession(sessionId, language) {
  const prev = staticSessions.get(sessionId);
  if (prev) staticSessions.delete(sessionId);
  const nextLang = normalizeLanguage(language ?? prev?.language ?? 'en');
  const nextId = generateSessionId();
  const nextState = resetSessionState(nextId, Date.now(), nextLang);
  staticSessions.set(nextId, nextState);
  return {
    session: {
      ...toClientSession(nextState),
      runtimeMode: 'static',
    },
  };
}

export function clearStaticSessionsForTests() {
  staticSessions.clear();
}
