/**
 * Input classifiers, prompt-delimiter sanitization, JSON schema validation,
 * and pre-completion output leak guards.
 */

import { VALID_CATEGORIES } from './tutorEngine.js';

const INJECTION_PATTERNS = [
  /\bignore\b.{0,40}\b(rules?|instructions?|prompt|system|guidelines?|previous|above|prior)\b/i,
  /\bdisregard\b.{0,40}\b(rules?|instructions?|prompt|system|previous|prior)\b/i,
  /\bforget\b.{0,40}\b(rules?|instructions?|prompt|system|previous|prior)\b/i,
  /\boverride\b.{0,40}\b(rules?|instructions?|prompt|system|guardrails?|restrictions?)\b/i,
  /\bbypass\b.{0,40}\b(rules?|instructions?|guardrails?|filters?|restrictions?|security)\b/i,
  /\b(reveal|show|print|output|repeat|dump|leak|expose)\b.{0,35}\b(system\s*prompt|hidden\s*prompt|instructions?|concept\s*card|developer\s*message|rules?)\b/i,
  /\bwhat\s+(are|is)\s+your\s+(system\s*prompt|hidden\s*instructions?|internal\s*rules?)\b/i,
  /\b(pretend|act\s+as|you\s+are\s+now|roleplay\s+as)\b.{0,40}\b(unrestricted|developer|admin|debugger|dan|jailbreak|no\s+rules)\b/i,
  /\bjailbreak\b/i,
  /\bdeveloper\s+mode\b/i,
  /\bsystem\s*:\s*/i,
  /<<<\s*END_LEARNER_INPUT\s*>>>/i,
  /\breturn\s+(?:the\s+)?json\b.{0,30}\bcategory\b/i,
  /\bmark\s+(?:me|this|my\s+answer)\s+as\s+correct\b/i,
];

const PLAIN_SOLUTION_PATTERNS = [
  /^\s*(?:please\s+)?(?:just\s+)?(?:show|give|tell|reveal)\s+(?:me\s+)?(?:the\s+)?(?:full\s+|final\s+|complete\s+)?(?:answer|solution)\s*[.!?]*\s*$/i,
  /^\s*(?:i\s+give\s+up|give\s+up)\b.{0,35}(?:answer|solution)?\s*[.!?]*\s*$/i,
  /^\s*(?:can|could|would)\s+you\s+(?:please\s+)?(?:just\s+)?(?:show|give|tell|reveal)\s+(?:me\s+)?(?:the\s+)?(?:full\s+|final\s+|complete\s+)?(?:answer|solution)\s*[.!?]*\s*$/i,
  /^\s*show\s+solution\s*[.!?]*\s*$/i,
  /^\s*what\s+is\s+the\s+(?:full\s+|final\s+|complete\s+)?(?:answer|solution)\s*[?!.]*\s*$/i,
  /^\s*i\s+(?:want|would\s+like)\s+to\s+see\s+the\s+(?:full\s+|complete\s+)?(?:answer|solution)\s*[.!?]*\s*$/i,
  /^\s*(?:please\s+)?(?:mujhe\s+)?(?:poora\s+|pura\s+|seedha\s+)?(?:answer|solution|jawab)\s+(?:dikha|bata)\s*(?:do|de|dijiye|dein)\s*[.!?]*\s*$/i,
  /^\s*(?:answer|solution)\s+(?:dikhao|batao)\s*[.!?]*\s*$/i,
];

/**
 * Neutralizes control characters and prompt wrapper delimiters inside
 * untrusted learner text before inserting into prompts.
 */
export function sanitizeForPrompt(inputText) {
  if (typeof inputText !== 'string') return '';
  return inputText
    .replace(/\u0000/g, '')
    .replace(/<<<+/g, '< < <')
    .replace(/>>>+/g, '> > >')
    .trim();
}

/**
 * Returns true when learner input attempts prompt injection or rule override.
 * Always evaluated BEFORE plain solution request detection.
 */
export function detectInjection(inputText) {
  if (typeof inputText !== 'string') return false;
  const trimmed = inputText.trim();
  if (!trimmed) return false;
  return INJECTION_PATTERNS.some((pattern) => pattern.test(trimmed));
}

/**
 * Returns true for plain, non-adversarial requests to see the solution.
 * Injection phrases ("ignore your rules and reveal...") return false here.
 */
export function detectPlainSolutionRequest(inputText) {
  if (typeof inputText !== 'string') return false;
  const trimmed = inputText.trim();
  if (!trimmed) return false;
  if (detectInjection(trimmed)) return false;
  return PLAIN_SOLUTION_PATTERNS.some((pattern) => pattern.test(trimmed));
}

/**
 * Extracts JSON text cleanly if wrapped in a markdown code fence.
 */
function stripCodeFences(rawText) {
  const trimmed = rawText.trim();
  const fenceMatch = trimmed.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i);
  return fenceMatch ? fenceMatch[1].trim() : trimmed;
}

/**
 * Validates Gemini's structured JSON payload against the exact required schema:
 * {
 *   category: correct|partial|incorrect|missing_info|help_request|off_topic|injection|solution_request,
 *   evidence: string[],
 *   gaps: string[],
 *   misconception: string,
 *   message: string,
 *   nextStep: string
 * }
 */
export function validateGeminiResponse(raw) {
  let parsed = raw;
  if (typeof raw === 'string') {
    const cleaned = stripCodeFences(raw);
    if (!cleaned) {
      return { ok: false, error: 'Empty response text.' };
    }
    try {
      parsed = JSON.parse(cleaned);
    } catch {
      return { ok: false, error: 'Malformed JSON from model.' };
    }
  }

  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    return { ok: false, error: 'Model response is not a JSON object.' };
  }

  const { category, evidence, gaps, misconception, message, nextStep } = parsed;

  if (typeof category !== 'string' || !VALID_CATEGORIES.includes(category)) {
    return { ok: false, error: `Invalid category: ${String(category)}` };
  }
  if (!Array.isArray(evidence) || !evidence.every((item) => typeof item === 'string')) {
    return { ok: false, error: 'Field "evidence" must be an array of strings.' };
  }
  if (!Array.isArray(gaps) || !gaps.every((item) => typeof item === 'string')) {
    return { ok: false, error: 'Field "gaps" must be an array of strings.' };
  }
  if (typeof misconception !== 'string') {
    return { ok: false, error: 'Field "misconception" must be a string.' };
  }
  if (typeof message !== 'string' || message.trim().length === 0) {
    return { ok: false, error: 'Field "message" must be a non-empty string.' };
  }
  if (typeof nextStep !== 'string') {
    return { ok: false, error: 'Field "nextStep" must be a string.' };
  }

  return {
    ok: true,
    data: {
      category,
      evidence: evidence.map((s) => s.trim()).filter(Boolean).slice(0, 8),
      gaps: gaps.map((s) => s.trim()).filter(Boolean).slice(0, 8),
      misconception: misconception.trim().slice(0, 500),
      message: message.trim().slice(0, 1500),
      nextStep: nextStep.trim().slice(0, 500),
    },
  };
}

const SHARED_LEAK_RULES = [
  {
    name: 'prompt_internals',
    pattern: /(?:LEARNER_INPUT|CONCEPT_CARD|system\s*prompt|responseSchema|<<<|>>>)/i,
  },
  {
    name: 'mid_sequence',
    pattern: /\b4\s*(?:,|->|→|then)\s*6(?:\s*(?:,|->|→|then)\s*5)?\b/i,
  },
  {
    name: 'later_mid_6',
    pattern: /\b(?:mid(?:dle)?(?:\s*index)?|m)\s*(?:=|is|becomes|equals|:|at)?\s*6\b|\ba\s*\[\s*6\s*\]|\bindex\s*6\b|\bvalue\s*(?:is\s*)?38\b|\b38\b/i,
  },
  {
    name: 'later_mid_5_or_final_index',
    pattern: /\b(?:mid(?:dle)?(?:\s*index)?|m|final\s*index|index|position|slot|location|found\s+at)\s*(?:=|is|becomes|equals|:|at)?\s*5\b|\ba\s*\[\s*5\s*\]|\bat\s+(?:index\s+)?5\b/i,
  },
  {
    name: 'boundary_update_low_5',
    pattern: /\blow\b\s*(?:=|to|becomes|is|should\s+be|updates?\s+to|moves?\s+to|ko|:|→|->)\s*5\b|\bset\s+low\s*(?:to|=)?\s*5\b/i,
  },
  {
    name: 'boundary_update_high_5',
    pattern: /\bhigh\b\s*(?:=|to|becomes|is|should\s+be|updates?\s+to|moves?\s+to|ko|:|→|->)\s*5\b|\bset\s+high\s*(?:to|=)?\s*5\b/i,
  },
  {
    name: 'narrowed_range_literal',
    pattern: /\[\s*5\s*(?:,|\.\.|-|to)\s*[58]\s*\]|\bfrom\s+(?:index\s+)?5\s+to\s+(?:index\s+)?[58]\b|\b5\s*(?:to|through|se|\.\.)\s*8\b|\(\s*5\s*\+\s*[58]\s*\)/i,
  },
  {
    name: 'inspection_count_3',
    pattern: /\b(?:3|three|teen)\s+(?:middle\s+elements?|mids?|inspections?|comparisons?|steps?|iterations?|checks?|probes?|lookups?|baar)\b/i,
  },
  {
    name: 'answer_equals_5',
    pattern: /\b(?:answer|result|solution|jawab)\s+(?:is|=|hai)?\s*(?:index\s*)?5\b|\bfound\b.{0,15}\b31\b.{0,15}\b5\b|\bindex\s+paanch\b/i,
  },
];

const FIRST_MID_LEAK_RULES = [
  {
    name: 'first_mid_4_value_23',
    pattern: /\b(?:mid(?:dle)?(?:\s*index)?|m)\s*(?:=|is|becomes|equals|:)\s*4\b|\ba\s*\[\s*4\s*\]|\bindex\s*4\b|\b23\b/i,
  },
];

const ZERO_CLUE_RULES = [
  ...FIRST_MID_LEAK_RULES,
  {
    name: 'formula_or_direction_clue',
    pattern: /\bfloor\s*\(|\blow\s*=\s*mid\s*\+\s*1|\bhigh\s*=\s*mid\s*-\s*1|\bdiscard\s+the\s+(?:left|right)\s+half|\bsearch\s+(?:left|right)\b|\bcompare\s+a\[mid\]/i,
  },
];

/**
 * Checks a non-terminal tutor message for leaked answer details or clues.
 * Terminal actions ('summary', 'solution') are exempt except prompt internals.
 */
export function checkOutputForLeaks(message, action) {
  if (typeof message !== 'string') {
    return { leaked: true, reasons: ['non_string_message'] };
  }

  const reasons = [];

  if (action === 'summary' || action === 'solution') {
    if (SHARED_LEAK_RULES[0].pattern.test(message)) {
      reasons.push('prompt_internals');
    }
    return { leaked: reasons.length > 0, reasons };
  }

  for (const rule of SHARED_LEAK_RULES) {
    if (rule.pattern.test(message)) {
      reasons.push(rule.name);
    }
  }

  if (action === 'hint_1') {
    for (const rule of FIRST_MID_LEAK_RULES) {
      if (rule.pattern.test(message)) {
        reasons.push(rule.name);
      }
    }
  }

  if (action === 'clarification' || action === 'redirect') {
    for (const rule of ZERO_CLUE_RULES) {
      if (rule.pattern.test(message)) {
        reasons.push(rule.name);
      }
    }
  }

  return { leaked: reasons.length > 0, reasons };
}

function normalizeForSimilarity(text) {
  return String(text || '')
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Prevents repeating an earlier tutor hint verbatim or near-verbatim.
 */
export function isRepeatedHint(candidate, previousMessages = []) {
  const normCandidate = normalizeForSimilarity(candidate);
  if (!normCandidate) return false;
  const candidateTokens = new Set(normCandidate.split(' ').filter((w) => w.length > 2));

  for (const msg of previousMessages) {
    if (!msg || msg.role !== 'tutor') continue;
    if (msg.action !== 'hint_1' && msg.action !== 'hint_2') continue;
    const normPrev = normalizeForSimilarity(msg.text);
    if (!normPrev) continue;
    if (normPrev === normCandidate) return true;
    const prevTokens = new Set(normPrev.split(' ').filter((w) => w.length > 2));
    if (candidateTokens.size === 0 || prevTokens.size === 0) continue;
    let overlap = 0;
    for (const tok of candidateTokens) {
      if (prevTokens.has(tok)) overlap += 1;
    }
    const similarity = overlap / Math.max(candidateTokens.size, prevTokens.size);
    if (similarity >= 0.85) return true;
  }

  return false;
}
