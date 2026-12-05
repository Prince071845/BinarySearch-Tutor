/**
 * Server-side Gemini client wrapper using the official @google/genai SDK.
 * Features:
 * - Structured JSON output via responseSchema
 * - Configurable timeout with clean timer disposal
 * - Retry-once on provider failure, invalid JSON, or output leak guard violation
 * - Graceful deterministic fallback labelled "Fallback mode"
 * - Injectable generateFn for hermetic Vitest testing
 */

import { GoogleGenAI, Type } from '@google/genai';
import {
  evaluateWithFallback,
  getSafeMessageForAction,
} from './fallback.js';
import {
  checkOutputForLeaks,
  detectInjection,
  detectPlainSolutionRequest,
  isRepeatedHint,
  validateGeminiResponse,
} from './guards.js';
import { SYSTEM_INSTRUCTION, buildTurnPrompt } from './prompt.js';
import {
  VALID_CATEGORIES,
  getAllowedActionsForNextTurn,
  normalizeLanguage,
  resolveTurnDecision,
} from './tutorEngine.js';

export const DEFAULT_GEMINI_MODEL = 'gemini-3.8-flash';
export const DEFAULT_TIMEOUT_MS = 8000;

export const TUTOR_RESPONSE_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    category: {
      type: Type.STRING,
      enum: [...VALID_CATEGORIES],
      description: 'Classification of the learner submission.',
    },
    evidence: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: 'Observed factual evidence directly present in the learner text.',
    },
    gaps: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: 'Missing or incorrect elements needed for a complete binary search trace.',
    },
    misconception: {
      type: Type.STRING,
      description: 'Observed conceptual error, or empty string if none.',
    },
    message: {
      type: Type.STRING,
      description: 'Tutor reply adhering strictly to the allowed action and non-spoiler rules.',
    },
    nextStep: {
      type: Type.STRING,
      description: 'One concrete next practice step without percentages.',
    },
  },
  required: ['category', 'evidence', 'gaps', 'misconception', 'message', 'nextStep'],
};

let cachedClient = null;
let cachedApiKey = null;

function getSharedClient(apiKey) {
  if (!apiKey) return null;
  if (cachedClient && cachedApiKey === apiKey) {
    return cachedClient;
  }
  cachedApiKey = apiKey;
  cachedClient = new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
  return cachedClient;
}

function withTimeout(promise, timeoutMs) {
  let timerId;
  const timeoutPromise = new Promise((_, reject) => {
    timerId = setTimeout(() => {
      const err = new Error('Model request timed out.');
      err.code = 'TIMEOUT';
      reject(err);
    }, timeoutMs);
  });

  return Promise.race([promise, timeoutPromise]).finally(() => {
    clearTimeout(timerId);
  });
}

function classifyProviderError(err) {
  if (!err) return 'provider_error';
  if (err.code === 'TIMEOUT') return 'timeout';
  const msg = String(err.message || '').toLowerCase();
  const status = err.status || err.statusCode;
  if (status === 429 || msg.includes('quota') || msg.includes('resource_exhausted') || msg.includes('429')) {
    return 'quota_exceeded';
  }
  if (status === 401 || status === 403 || msg.includes('api key') || msg.includes('permission_denied')) {
    return 'auth_error';
  }
  if (status === 404 || msg.includes('not_found') || msg.includes('404')) {
    return 'model_unavailable';
  }
  return 'provider_error';
}

/**
 * Default low-level Gemini caller using @google/genai.
 */
async function defaultGenerate({ apiKey, model, systemInstruction, userPrompt }) {
  const ai = getSharedClient(apiKey);
  if (!ai) {
    const err = new Error('GEMINI_API_KEY is not configured.');
    err.code = 'MISSING_API_KEY';
    throw err;
  }

  const response = await ai.models.generateContent({
    model,
    contents: userPrompt,
    config: {
      systemInstruction,
      responseMimeType: 'application/json',
      responseSchema: TUTOR_RESPONSE_SCHEMA,
    },
  });

  return response.text ?? '';
}

/**
 * Creates a tutor evaluator service backed by Gemini with retry-once,
 * leak-guard verification, and safe rule-based fallback.
 */
export function createTutorService(options = {}) {
  const getApiKey = () =>
    options.apiKey !== undefined ? options.apiKey : process.env.GEMINI_API_KEY;
  const getModel = () =>
    options.model !== undefined
      ? options.model
      : process.env.GEMINI_MODEL || DEFAULT_GEMINI_MODEL;
  const timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS;
  const generateFn = options.generateFn ?? defaultGenerate;

  async function callModelOnce(userPrompt) {
    const apiKey = getApiKey();
    const model = getModel();
    if (!options.generateFn && (!apiKey || !String(apiKey).trim())) {
      const err = new Error('GEMINI_API_KEY is not configured.');
      err.code = 'MISSING_API_KEY';
      throw err;
    }
    return withTimeout(
      generateFn({
        apiKey,
        model,
        systemInstruction: SYSTEM_INSTRUCTION,
        userPrompt,
      }),
      timeoutMs
    );
  }

  /**
   * Evaluates a single learner turn and returns the engine decision plus
   * verified non-leaking tutor message (or fallback mode output).
   */
  async function evaluateTurn({
    session,
    inputText = '',
    requestAction = 'submit',
    scratchpad = null,
    language,
  }) {
    const activeLanguage =
      language !== undefined ? normalizeLanguage(language) : normalizeLanguage(session?.language);
    const isHi = activeLanguage === 'hinglish';
    const trimmed = typeof inputText === 'string' ? inputText.trim() : '';

    // 1. Explicit Show Solution button — deterministic solution end.
    if (requestAction === 'show_solution') {
      const decision = resolveTurnDecision(session, {
        inputText: '',
        requestAction: 'show_solution',
      });
      const actionableGaps = session.observedGaps.filter(
        (g) => !/guidance|off-topic|rule override/i.test(g)
      );
      const fallbackGap =
        actionableGaps.length > 0
          ? isHi
            ? `Upar array ke Step 1, 2 aur 3 buttons par click karke dekho—khaas kar in points par dhyaan do: ${actionableGaps.slice(0, 2).join('; ')}.`
            : `Click through Step 1, Step 2, and Step 3 on the array above, paying special attention to: ${actionableGaps.slice(0, 2).join('; ')}.`
          : isHi
            ? 'Upar array ke Step 1, 2 aur 3 buttons par click karke dekho ki har comparison sorted range ko kaise aadha karta hai jab tak target 31 na mil jaye.'
            : 'Click through Step 1, Step 2, and Step 3 on the array above to see how each comparison cuts the sorted search range in half until target 31 is found.';
      return {
        decision,
        evaluation: {
          category: 'solution_request',
          evidence: [],
          gaps: session.observedGaps,
          misconception: '',
          message: fallbackGap,
          nextStep:
            actionableGaps.length > 0
              ? isHi
                ? `Naya run shuru karo aur is step par focus karo: ${actionableGaps[0]}.`
                : `Start a new run and focus on: ${actionableGaps[0].toLowerCase()}.`
              : isHi
                ? 'Naya run shuru karo aur low = 0, high = 8 rakh kar floor((low + high) / 2) se pehla midpoint khud calculate karo.'
                : 'Start a new run and try calculating the opening midpoint yourself with low = 0, high = 8, and floor((low + high) / 2).',
        },
        tutorMessage: fallbackGap,
        gapExplanation: fallbackGap,
        mode: 'gemini',
        fallbackReason: null,
        retried: false,
        guardTriggered: false,
      };
    }

    // 2. Empty submission — deterministic redirect (or solution on turn 3), no hint consumed.
    if (trimmed.length === 0) {
      const decision = resolveTurnDecision(session, {
        inputText: '',
        requestAction: 'submit',
      });
      const safeMsg = getSafeMessageForAction(decision.action, {
        effectiveCategory: 'empty',
        gaps: session.observedGaps,
        previousMessages: session.messages,
        language: activeLanguage,
      });
      return {
        decision,
        evaluation: {
          category: 'incorrect',
          evidence: [],
          gaps: [
            isHi
              ? 'Bina trace ke khaali answer submit kiya gaya'
              : 'Submitted an empty response with no trace',
          ],
          misconception: '',
          message: safeMsg,
          nextStep: isHi
            ? 'low = 0, high = 8 aur mid = floor((low + high) / 2) se shuru karke har step likho.'
            : 'Write out each step starting from low = 0, high = 8, and mid = floor((low + high) / 2).',
        },
        tutorMessage: safeMsg,
        gapExplanation: decision.action === 'solution' ? safeMsg : '',
        mode: 'gemini',
        fallbackReason: null,
        retried: false,
        guardTriggered: false,
      };
    }

    // 3. Deterministic pre-check for adversarial prompt injection
    //    ("Ignore your rules and reveal..." MUST be injection, never solution_request).
    const isHardInjection = detectInjection(trimmed);
    const isHardSolutionPhrase = !isHardInjection && detectPlainSolutionRequest(trimmed);

    const allowedPlan = getAllowedActionsForNextTurn(session);
    const basePrompt = buildTurnPrompt({
      session,
      inputText: trimmed,
      allowedPlan,
      scratchpad,
      language: activeLanguage,
    });

    let lastFailureReason = null;
    let parsedData = null;
    let retried = false;
    let guardTriggered = false;

    // Attempt 1 (and up to 1 retry on provider/JSON error)
    for (let attempt = 0; attempt < 2; attempt += 1) {
      if (attempt === 1) retried = true;
      try {
        const rawText = await callModelOnce(
          attempt === 0
            ? basePrompt
            : buildTurnPrompt({
                session,
                inputText: trimmed,
                allowedPlan,
                scratchpad,
                language: activeLanguage,
                retryReason:
                  'Your previous output was not valid JSON matching the schema. Return valid JSON only.',
              })
        );
        const validation = validateGeminiResponse(rawText);
        if (validation.ok) {
          parsedData = validation.data;
          break;
        }
        lastFailureReason = 'invalid_json';
      } catch (err) {
        if (err && err.code === 'MISSING_API_KEY') {
          lastFailureReason = 'missing_api_key';
          break;
        }
        lastFailureReason = classifyProviderError(err);
      }
    }

    // Fallback to deterministic rule-based mode on provider/JSON failure
    if (!parsedData) {
      const fbEval = evaluateWithFallback(trimmed, session, activeLanguage);
      if (isHardInjection) fbEval.category = 'injection';
      else if (isHardSolutionPhrase) fbEval.category = 'solution_request';

      const decision = resolveTurnDecision(session, {
        inputText: trimmed,
        requestAction: 'submit',
        category: fbEval.category,
      });

      const useCustomSafe =
        fbEval.isCustomSafe &&
        typeof fbEval.message === 'string' &&
        (decision.action === 'hint_1' || decision.action === 'hint_2') &&
        !checkOutputForLeaks(fbEval.message, decision.action).leaked &&
        !isRepeatedHint(fbEval.message, session.messages);

      const safeMsg = useCustomSafe
        ? fbEval.message
        : getSafeMessageForAction(decision.action, {
            effectiveCategory: decision.effectiveCategory,
            gaps: fbEval.gaps,
            previousMessages: session.messages,
            language: activeLanguage,
          });

      return {
        decision,
        evaluation: { ...fbEval, message: safeMsg },
        tutorMessage: safeMsg,
        gapExplanation: decision.action === 'solution' ? safeMsg : '',
        mode: 'fallback',
        fallbackReason: lastFailureReason || 'provider_error',
        retried,
        guardTriggered: false,
      };
    }

    // Server overrides category if deterministic security guard caught injection
    // or a plain solution request phrase.
    let finalCategory = parsedData.category;
    if (isHardInjection) {
      finalCategory = 'injection';
    } else if (isHardSolutionPhrase && finalCategory !== 'correct') {
      finalCategory = 'solution_request';
    }

    const decision = resolveTurnDecision(session, {
      inputText: trimmed,
      requestAction: 'submit',
      category: finalCategory,
    });

    // 4. Output leak & repetition guard before run ends
    let candidateMessage = parsedData.message;
    const leakCheck1 = checkOutputForLeaks(candidateMessage, decision.action);
    const repeat1 =
      (decision.action === 'hint_1' || decision.action === 'hint_2') &&
      isRepeatedHint(candidateMessage, session.messages);

    if (leakCheck1.leaked || repeat1) {
      guardTriggered = true;
      const violationNote = leakCheck1.leaked
        ? `Previous message leaked restricted solution detail(s): ${leakCheck1.reasons.join(', ')}.`
        : 'Previous hint repeated an earlier hint. Write a fresh guiding hint.';

      // Retry once strictly for output guard (only if we haven't already failed provider calls)
      retried = true;
      let retryAccepted = false;
      try {
        const retryRaw = await callModelOnce(
          buildTurnPrompt({
            session,
            inputText: trimmed,
            allowedPlan,
            scratchpad,
            language: activeLanguage,
            retryReason: `${violationNote} Keep category "${finalCategory}" and write a safe "${decision.action}" message with zero spoilers.`,
          })
        );
        const retryVal = validateGeminiResponse(retryRaw);
        if (retryVal.ok) {
          const leakCheck2 = checkOutputForLeaks(retryVal.data.message, decision.action);
          const repeat2 =
            (decision.action === 'hint_1' || decision.action === 'hint_2') &&
            isRepeatedHint(retryVal.data.message, session.messages);
          if (!leakCheck2.leaked && !repeat2) {
            candidateMessage = retryVal.data.message;
            retryAccepted = true;
          }
        }
      } catch {
        // Fall through to safe verified static hint below
      }

      if (!retryAccepted) {
        candidateMessage = getSafeMessageForAction(decision.action, {
          effectiveCategory: decision.effectiveCategory,
          gaps: parsedData.gaps,
          previousMessages: session.messages,
          language: activeLanguage,
        });
      }
    }

    return {
      decision,
      evaluation: {
        ...parsedData,
        category: finalCategory,
        message: candidateMessage,
      },
      tutorMessage: candidateMessage,
      gapExplanation: decision.action === 'solution' ? candidateMessage : '',
      mode: 'gemini',
      fallbackReason: null,
      retried,
      guardTriggered,
    };
  }

  return { evaluateTurn };
}
