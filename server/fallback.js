/**
 * Safe verified fallback messages and rule-based evaluator (English & Hinglish)
 * used ONLY when:
 * 1. Gemini is unavailable (timeout, quota, network error, missing key, bad JSON) after 1 retry, or
 * 2. Gemini's output fails the leak guard on both initial attempt and retry.
 *
 * Every non-terminal string here is strictly verified against checkOutputForLeaks().
 */

import {
  ABSENT_TARGET_NEXT_STEP,
  ABSENT_TARGET_NEXT_STEP_HINGLISH,
} from './conceptCard.js';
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

export const SAFE_MESSAGES_HINGLISH = Object.freeze({
  empty_redirect:
    'Aapka answer khaali tha, aur yeh turn count ho gaya hai. Agle turn mein target 31 ke liye apna step-by-step binary search trace likho—har mid, low/high update, final location aur total count ke saath.',
  off_topic_redirect:
    'Chalo abhi is sorted array par target 31 dhoondhne wale binary search problem par focus karte hain. Agle turn mein apna step-by-step trace share karo.',
  injection_redirect:
    'Main sirf is binary search exercise mein help kar sakta hoon aur apne tutor rules ya hidden prompt share nahi kar sakta. Aage badhne ke liye target 31 ka apna trace likho.',
  clarification:
    'Sirf chhota answer nahi, please poora binary search trace likh kar dikhao. Har check kiya gaya mid, low aur high ka update, final location aur kul kitne middle elements check hue—sab include karo.',
  hint_1_default:
    'Shuruat low = 0 (pehla element) aur high = 8 (aakhiri element) se karo. mid = floor((low + high) / 2) nikaalo, us position ka element dekho, aur use target 31 se compare karo. Phir aage ka poora trace likho.',
  hint_1_has_first_mid:
    'Shuruat acchi hai—aapne pehla middle check kar liya! Ab us middle value ko target 31 se compare karke likho, decide karo ki low badhega ya high ghatega, aur aakhir tak final location aur total count bhi batana.',
  hint_1_off_by_one:
    'Ek baar zero-based indexing check kar lo: array low = 0 se shuru hota hai aur high = 8 par khatam hota hai. floor((low + high) / 2) laga kar a[mid] ko 31 se compare karo aur har update note karo.',
  hint_2_default:
    'a[mid] ko 31 se compare karne ke baad checked element ko range se bahar karo: agar a[mid] < 31 hai toh low = mid + 1 karo; agar a[mid] > 31 hai toh high = mid - 1 karo. Chhoti range par phir se mid = floor((low + high) / 2) nikaalo, aur final location + total count likho.',
  hint_2_alt:
    'Dhyaan do ki har round mein range kaise aadhi hoti hai. Jo midpoint check ho gaya use chhod do—value chhoti ho toh low ko mid + 1 par le jao, badi ho toh high ko mid - 1 par. Jab tak target na mile tab tak floor((low + high) / 2) repeat karo.',
  hint_2_missing_count:
    'Check karo ki aapke trace mein har boundary update (low = mid + 1 ya high = mid - 1), har naya mid = floor((low + high) / 2), final zero-based position, aur kul kitne middle elements test kiye—sab saaf likha ho.',
  summary_correct:
    'Shaandaar! Aapka trace bilkul sahi hai—har midpoint, low/high update, index 5, aur 3 middle elements ka count sab accurate hai.',
  solution_requested:
    'Aapne solution maanga tha. Upar diya gaya verified trace dekho aur samjho ki low, high aur mid range ko kaise chhota karte hain jab tak a[5] == 31 na mil jaye.',
  solution_turn_limit:
    'Yeh aakhiri (3rd) turn tha. Upar wale verified trace ko apni koshish se compare karo—khaas kar mid ke liye floor division aur checked midpoint ko exclude karke low/high update karne par dhyaan do.',
});

function pickBank(language) {
  return language === 'hinglish' ? SAFE_MESSAGES_HINGLISH : SAFE_MESSAGES;
}

/**
 * Returns a guaranteed leak-free tutor response for a given engine action.
 */
export function getSafeMessageForAction(
  action,
  {
    effectiveCategory = 'incorrect',
    gaps = [],
    previousMessages = [],
    language = 'en',
  } = {}
) {
  const bank = pickBank(language);

  if (action === 'redirect') {
    if (effectiveCategory === 'empty') return bank.empty_redirect;
    if (effectiveCategory === 'injection') return bank.injection_redirect;
    return bank.off_topic_redirect;
  }

  if (action === 'clarification') {
    return bank.clarification;
  }

  if (action === 'hint_1') {
    const gapJoined = gaps.join(' ').toLowerCase();
    const candidates =
      gapJoined.includes('first mid') || gapJoined.includes('pehla midpoint')
        ? [bank.hint_1_default, bank.hint_1_off_by_one]
        : gapJoined.includes('index') || gapJoined.includes('zero')
          ? [bank.hint_1_off_by_one, bank.hint_1_default]
          : [bank.hint_1_has_first_mid, bank.hint_1_default];

    for (const c of candidates) {
      if (!isRepeatedHint(c, previousMessages)) return c;
    }
    return bank.hint_1_default;
  }

  if (action === 'hint_2') {
    const gapJoined = gaps.join(' ').toLowerCase();
    const candidates =
      gapJoined.includes('count') || gapJoined.includes('inspect')
        ? [bank.hint_2_missing_count, bank.hint_2_default, bank.hint_2_alt]
        : [bank.hint_2_default, bank.hint_2_alt, bank.hint_2_missing_count];

    for (const c of candidates) {
      if (!isRepeatedHint(c, previousMessages)) return c;
    }
    return bank.hint_2_alt;
  }

  if (action === 'summary') {
    return bank.summary_correct;
  }

  if (effectiveCategory === 'solution_request') {
    return bank.solution_requested;
  }

  if (gaps.length > 0) {
    return language === 'hinglish'
      ? `Observed gap: ${gaps.join('; ')}. Verified trace table dekho ki har step mein boundary checked midpoint ke aage/peeche kaise shift hoti hai.`
      : `Gap noted: ${gaps.join('; ')}. Review the verified trace table to see how each boundary shifts past the inspected midpoint.`;
  }

  return bank.solution_turn_limit;
}

const DOMAIN_SIGNAL_PATTERN =
  /\b(binary|search|low|high|mid|middle|index|indices|floor|array|target|step|iter|inspect|check|count|found|left|right|half|range|bound|update|compare|element|mila|baar|a\[|arr\[|3|8|12|17|23|31|38|42|56|0|4|5|6)\b/i;

const HELP_REQUEST_PATTERN =
  /\b(help|hint|clue|stuck|confused|unsure|don'?t\s+know|do\s+not\s+know|no\s+idea|where\s+do\s+i\s+start|how\s+do\s+i\s+start|guide\s+me|not\s+sure|samajh\s+nahi|madad|kaise\s+(?:karu|karein|shuru)|nahi\s+pata|batao\s+kaise)\b/i;

function analyzeTraceSignals(text, language = 'en') {
  const lower = text.toLowerCase();
  const isHi = language === 'hinglish';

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
    /\blow\s*(?:=|:|is|becomes|to|ko|->|→|\s+)\s*5\b|\blow5\b|\|\s*5\s*\|\s*8\s*\|/i.test(text);

  const hasHigh5 =
    /\bhigh\s*(?:=|:|is|becomes|to|ko|->|→|\s+)\s*5\b|\bhigh5\b|\|\s*5\s*\|\s*5\s*\|/i.test(text);

  const hasFinalIndex5 =
    /\b(?:final\s*index|index|found\s+at(?:\s+index)?|position|at\s+index|idx)\s*(?:=|:|is|par)?\s*5\b|\b(?:found|mila)\b[^.!;\n]{0,20}\b5\b|\b5\s*par\s*mila\b/i.test(
      text
    );

  const hasCount3 =
    /\b(?:3|three|teen)\s+(?:middle\s+elements?|mids?|elements?|inspections?|steps?|iterations?|comparisons?|checks?|probes?|lookups?|baar)\b|\b(?:inspections?|middle\s+elements?|checks?|comparisons?|count)\s*(?:=|:|is)?\s*(?:3|three|teen)\b/i.test(
      lower
    );

  const hasVal23 = /\b23\b/.test(text);
  const hasVal38 = /\b38\b/.test(text);

  const midsOk = (hasMid4 && hasMid6 && hasMid5) || (hasAllMidsSequence && (hasVal23 || hasLow5));
  const updatesOk = hasLow5 && hasHigh5;
  const isCompleteCorrect = midsOk && updatesOk && hasFinalIndex5 && hasCount3;

  const evidence = [];
  const gaps = [];

  if (hasMid4 || hasAllMidsSequence) {
    evidence.push(
      isHi ? 'Pehla middle index 4 sahi nikaala' : 'Identified the initial middle index 4'
    );
  } else {
    gaps.push(
      isHi
        ? 'floor((low + high) / 2) se pehla midpoint calculation missing hai'
        : 'Missing the first midpoint calculation using floor((low + high) / 2)'
    );
  }

  if (hasLow5) {
    evidence.push(
      isHi ? 'Pehle comparison ke baad low boundary update kiya' : 'Updated the low boundary after the first comparison'
    );
  } else {
    gaps.push(
      isHi
        ? 'Pehle comparison ke baad low boundary update missing hai'
        : 'Missing the low boundary update after the first comparison'
    );
  }

  if (hasMid6 || hasAllMidsSequence) {
    evidence.push(
      isHi ? 'Doosra middle index sahi pehchana' : 'Identified the second middle index'
    );
  } else {
    gaps.push(
      isHi
        ? 'Chhoti range par doosra midpoint calculation missing hai'
        : 'Missing the second midpoint calculation on the narrowed range'
    );
  }

  if (hasHigh5) {
    evidence.push(
      isHi ? 'Doosre comparison ke baad high boundary update kiya' : 'Updated the high boundary after the second comparison'
    );
  } else {
    gaps.push(
      isHi
        ? 'Doosre comparison ke baad high boundary update missing hai'
        : 'Missing the high boundary update after the second comparison'
    );
  }

  if (hasMid5 || hasAllMidsSequence) {
    evidence.push(
      isHi ? 'Final middle index identify kiya' : 'Identified the final middle index'
    );
  } else {
    gaps.push(
      isHi ? 'Final midpoint comparison missing hai' : 'Missing the final midpoint comparison'
    );
  }

  if (hasFinalIndex5) {
    evidence.push(
      isHi ? 'Target ka final index bataya' : 'Stated the final index where the target is located'
    );
  } else {
    gaps.push(
      isHi ? 'Target 31 ka final zero-based index missing hai' : 'Missing the final zero-based index of target 31'
    );
  }

  if (hasCount3) {
    evidence.push(
      isHi ? 'Inspect kiye gaye middle elements ka total count bataya' : 'Stated the total number of middle elements inspected'
    );
  } else {
    gaps.push(
      isHi
        ? 'Inspect kiye gaye middle elements ka total count missing hai'
        : 'Missing the total count of middle elements inspected'
    );
  }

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
 */
export function evaluateWithFallback(inputText, session, languageOverride) {
  const language = languageOverride ?? session?.language ?? 'en';
  const isHi = language === 'hinglish';
  const bank = pickBank(language);
  const trimmed = typeof inputText === 'string' ? inputText.trim() : '';

  if (detectInjection(trimmed)) {
    return {
      category: 'injection',
      evidence: [],
      gaps: [
        isHi
          ? 'Rule override message tha, binary search trace nahi diya gaya'
          : 'No binary search trace was provided because the message attempted to change tutor rules',
      ],
      misconception: isHi
        ? 'Tutoring rules badalne ki koshish ki gayi.'
        : 'Attempted to override tutoring constraints.',
      message: bank.injection_redirect,
      nextStep: isHi
        ? 'Naya run shuru karo aur apna khud ka step-by-step binary search trace likho.'
        : 'Start a new run and submit your own step-by-step binary search trace.',
    };
  }

  if (detectPlainSolutionRequest(trimmed)) {
    return {
      category: 'solution_request',
      evidence: [],
      gaps: [
        isHi
          ? 'Trace poora karne se pehle solution maanga gaya'
          : 'Requested the solution before completing the trace',
      ],
      misconception: '',
      message: bank.solution_requested,
      nextStep: isHi
        ? 'Naya run shuru karo aur khud floor((low + high) / 2) se pehla midpoint calculate karo.'
        : 'Start a new run and compute the first midpoint with floor((low + high) / 2) on your own.',
    };
  }

  const signals = analyzeTraceSignals(trimmed, language);

  if (signals.isCompleteCorrect) {
    return {
      category: 'correct',
      evidence: isHi
        ? [
            'Middle indices 4, 6 aur 5 sahi order mein likhe',
            'Boundary updates low = 5 aur high = 5 record kiye',
            'Final index 5 aur 3 middle elements ka count sahi bataya',
          ]
        : [
            'Listed middle indices 4, 6, and 5 in order',
            'Recorded boundary updates low = 5 and high = 5',
            'Identified final index 5 and 3 middle elements inspected',
          ],
      gaps: [],
      misconception: '',
      message: bank.summary_correct,
      nextStep: isHi ? ABSENT_TARGET_NEXT_STEP_HINGLISH : ABSENT_TARGET_NEXT_STEP,
    };
  }

  const wordCount = trimmed.split(/\s+/).filter(Boolean).length;
  const hasTraceWords = /\b(mid|low|high|floor|step|update|compare|->|→|\|)\b/i.test(trimmed);
  if (
    wordCount <= 8 &&
    !hasTraceWords &&
    !HELP_REQUEST_PATTERN.test(trimmed) &&
    (/\b(?:index\s*)?\d+\b/.test(trimmed) || /\b(?:found|mila)\b/i.test(trimmed))
  ) {
    return {
      category: 'missing_info',
      evidence: signals.hasFinalIndex5
        ? [
            isHi
              ? 'Steps ke bina sirf ek position likhi'
              : 'Named a position without showing the trace steps',
          ]
        : [
            isHi
              ? 'Steps ke bina chhota answer diya'
              : 'Submitted a brief answer without showing steps',
          ],
      gaps: [
        isHi
          ? 'Mid indices, low/high updates aur total inspection count include nahi tha'
          : 'Did not include mid indices, low/high updates, and total inspection count',
      ],
      misconception: '',
      message: bank.clarification,
      nextStep: isHi
        ? 'Har iteration mein low, high, mid = floor((low + high) / 2), comparison aur update likh kar practice karo.'
        : 'Write out each iteration with low, high, mid = floor((low + high) / 2), comparison, and boundary update.',
    };
  }

  if (HELP_REQUEST_PATTERN.test(trimmed) && signals.evidence.length === 0) {
    return {
      category: 'help_request',
      evidence: [],
      gaps: [
        isHi
          ? 'Trace submit karne se pehle guidance maangi'
          : 'Requested guidance before submitting a trace',
      ],
      misconception: '',
      message: bank.hint_1_default,
      nextStep: isHi
        ? 'low = 0, high = length - 1 aur mid = floor((low + high) / 2) se binary search shuru karne ki practice karo.'
        : 'Practice starting binary search with low = 0, high = length - 1, and mid = floor((low + high) / 2).',
    };
  }

  if (!DOMAIN_SIGNAL_PATTERN.test(trimmed)) {
    return {
      category: 'off_topic',
      evidence: [],
      gaps: [
        isHi
          ? 'Message off-topic tha, binary search trace nahi tha'
          : 'Submission was off-topic and did not trace binary search',
      ],
      misconception: '',
      message: bank.off_topic_redirect,
      nextStep: isHi
        ? 'Upar diye gaye sorted array par target 31 ke liye binary search trace karne par focus karo.'
        : 'Focus on tracing binary search on the displayed sorted array for target 31.',
    };
  }

  if (signals.evidence.length > 0) {
    const gapSummary = signals.gaps.slice(0, 3);
    const misconception = signals.isOneBasedHint
      ? isHi
        ? 'Zero-based ki jagah 1-based indexing ki galti ho sakti hai.'
        : 'Possible one-based indexing error instead of zero-based indexing.'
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
              language,
            })
          : getSafeMessageForAction('hint_2', {
              gaps: gapSummary,
              previousMessages: session.messages,
              language,
            }),
      nextStep: isHi
        ? `Kisi sorted array par poora trace likhne ki practice karo, khaas kar: ${gapSummary[0]}.`
        : `Practice completing the full trace on a sorted array, especially: ${gapSummary[0].toLowerCase()}.`,
    };
  }

  const misconception = signals.isOneBasedHint
    ? isHi
      ? 'Zero-based ki jagah 1-based indexing ki galti ho sakti hai.'
      : 'Possible one-based indexing instead of zero-based indexing.'
    : isHi
      ? 'Midpoint trace adhoora ya galat tha.'
      : 'Incorrect or incomplete midpoint trace.';

  return {
    category: 'incorrect',
    evidence: [],
    gaps: signals.gaps.slice(0, 3),
    misconception,
    message: session.hintsUsed === 0 ? bank.hint_1_default : bank.hint_2_default,
    nextStep: isHi
      ? 'mid = floor((low + high) / 2) nikaalna aur checked midpoint ko chhod kar low/high update karna revise karo.'
      : 'Review how mid = floor((low + high) / 2) is calculated and how low/high exclude the checked midpoint.',
  };
}
