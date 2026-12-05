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
    'Your submission was empty, so this turn has been counted without a hint.\n\nOn your next turn, write out your binary search trace for target 31—include each middle position you check, how low and high move after each check, the final position, and the total number of middle elements tested.',
  off_topic_redirect:
    'Let us stay focused on tracing binary search for target 31 on the sorted array above.\n\nUse your next turn to share your step-by-step trace (you can click array boxes above to sketch draft low, mid, and high markers first).',
  injection_redirect:
    'I can only guide you through this binary search problem and cannot change tutoring rules or share hidden prompts.\n\nSubmit your own trace for target 31 on your next turn to continue.',
  clarification:
    'Thanks for submitting a brief answer—I cannot mark it right until you show your full trace. Please include:\n• Each middle position you check in order\n• How low and high change after every check\n• The final zero-based position of target 31\n• The total number of middle elements checked',
  hint_1_default:
    'Think of binary search like opening a sorted dictionary right in the middle so one check eliminates half the entries.\n\nRight way to start:\n1. Set low = 0 (first box) and high = 8 (last box).\n2. Compute the midpoint with mid = floor((low + high) / 2).\n3. Check a[mid] and compare it with target 31—is it smaller, larger, or equal?\n\nWrite your first midpoint, how your range updates, and carry the trace through to the final location and total count.',
  hint_1_wrong_default:
    'Wrong answer.\n\nWhy it is wrong: Your trace does not follow the exact zero-indexed binary search midpoint and comparison steps for this sorted array.\n\nRight way to solve:\n1. Start with low = 0 (first box) and high = 8 (last box).\n2. Calculate mid = floor((low + high) / 2) (always round decimals down).\n3. Compare a[mid] with target 31 and update either low = mid + 1 or high = mid - 1.\n4. Repeat while low <= high, then state the final zero-based index and total middle elements checked.',
  hint_1_has_first_mid:
    'Wrong answer (incomplete trace).\n\nWhy it is wrong: You started with the opening middle position, which is good, but a complete answer needs every comparison, boundary update, final position, and total count.\n\nRight way to finish:\n• Compare that middle value directly against target 31.\n• Because the array is sorted, update low = mid + 1 if a[mid] < 31, or high = mid - 1 if a[mid] > 31.\n• Keep repeating mid = floor((low + high) / 2) until you stop, and report the final position plus total checks.',
  hint_1_off_by_one:
    'Wrong answer.\n\nWhy it is wrong: It looks like 1-based indexing (starting at 1 instead of 0), which shifts every position off by one.\n\nRight way to solve:\n• Zero-indexed arrays start at low = 0 (first box) and end at high = 8 (last box of 9 elements).\n• Recompute mid = floor((low + high) / 2), compare a[mid] with 31, and update low or high from there.',
  hint_2_default:
    'Wrong answer.\n\nWhy it is wrong: The search window was not narrowed cleanly or later midpoint updates were missing/incorrect.\n\nRight way to solve:\n• If a[mid] < 31: everything up to mid is too small, so set low = mid + 1.\n• If a[mid] > 31: everything from mid onward is too large, so set high = mid - 1.\n• Why +1 / -1? You already tested a[mid], so skipping it avoids re-checking!\n• Recompute mid = floor((low + high) / 2) (round any .5 down), stop when it matches 31, and state the final position and total checks.',
  hint_2_alt:
    'Wrong answer.\n\nWhy it is wrong: One or more boundary updates or rounded-down midpoints are still missing from your trace.\n\nRight way to solve: Always step strictly past the checked midpoint—move low to mid + 1 when the element is smaller than 31, or high to mid - 1 when it is larger—then recompute floor((low + high) / 2) (rounding any .5 down). Keep looping while low <= high and include every round, the final location, and total checks.',
  hint_2_missing_count:
    'Wrong answer (incomplete trace).\n\nWhy it is wrong: You are missing at least one required detail (a boundary update, a midpoint, the final zero-based location, or the total inspection count).\n\nRight way to finish:\n• List every update (low = mid + 1 when too small, high = mid - 1 when too large)\n• Show each new mid = floor((low + high) / 2) (round down odd sums)\n• State the final zero-based location of target 31\n• State how many middle entries you tested in total',
  summary_correct:
    'Right answer! Well done—your trace explains the full binary search accurately: you checked midpoints 4 → 6 → 5 in exact order, updated low = 5 and high = 5 past each tested element, located target 31 at index 5, and counted all 3 inspections.',
  solution_requested:
    'You asked to reveal the solution. Use the Step 1 / Step 2 / Step 3 buttons above and check the Right vs. Common Wrong Solutions card to see both the exact winning path and why common mistakes fail.',
  solution_turn_limit:
    'Wrong answer — that completes turn 3. Click through Steps 1, 2, and 3 on the array above and compare with the Right vs. Common Wrong Solutions card to see where your trace differed (pay close attention to floor() rounding and mid ± 1 updates).',
});

export const SAFE_MESSAGES_HINGLISH = Object.freeze({
  empty_redirect:
    'Aapka submission khaali tha, isliye yeh turn bina hint ke count ho gaya hai.\n\nAgle turn mein target 31 ke liye apna step-by-step binary search trace likho—har middle position, low/high updates, final location aur kul kitne middle elements check hue.',
  off_topic_redirect:
    'Chalo abhi upar diye gaye sorted array par target 31 dhoondhne wale binary search problem par focus karte hain.\n\nAgle turn mein apna step-by-step trace share karo (rough sochne ke liye upar array boxes par draft markers bhi laga sakte ho).',
  injection_redirect:
    'Main sirf is binary search problem mein guide kar sakta hoon—tutoring rules badalna ya hidden prompt share karna allowed nahi hai.\n\nAage badhne ke liye target 31 ka apna khud ka trace submit karo.',
  clarification:
    'Aapka short answer mil gaya—ise sahi mark karne se pehle poora trace dikhana zaroori hai. Please yeh likho:\n• Har check ki gayi middle position sahi order mein\n• Har check ke baad low aur high kaise badle\n• Target 31 ki final zero-based position\n• Kul kitne middle elements check kiye gaye',
  hint_1_default:
    'Binary search ko ek sorted dictionary ki tarah socho—beech se kholne par ek hi check mein aadhe options khatam ho jaate hain!\n\nSolve karne ka sahi tareeka:\n1. Shuruat low = 0 (pehla box) aur high = 8 (aakhiri box) se karo.\n2. Formula lagao: mid = floor((low + high) / 2).\n3. Us position par a[mid] dekho aur target 31 se compare karo—chhota hai, bada hai, ya equal?\n\nApna pehla midpoint, boundary update, aur aakhir tak final location + total count likh kar bhejo.',
  hint_1_wrong_default:
    'Galat answer (Wrong answer).\n\nKyun galat hai: Aapke trace mein is sorted array ke zero-indexed binary search midpoint aur comparison steps match nahi kar rahe.\n\nSahi tareeka:\n1. low = 0 (pehla box) aur high = 8 (aakhiri box) se shuru karo.\n2. mid = floor((low + high) / 2) nikaalo (.5 aaye toh hamesha neeche round down karo).\n3. a[mid] ko target 31 se compare karke low = mid + 1 ya high = mid - 1 update karo.\n4. Jab tak low <= high ho repeat karo, phir final index aur total middle checks likho.',
  hint_1_has_first_mid:
    'Galat answer (trace adhoora hai).\n\nKyun galat hai: Aapne pehli middle position se shuruat achhi ki, lekin poora answer tabhi sahi maana jaata hai jab saare comparisons, boundary updates, final position aur total count likhe hon.\n\nPoora karne ka sahi tareeka:\n• Us middle value ko target 31 se compare karo.\n• Agar a[mid] < 31 ho toh low = mid + 1, agar a[mid] > 31 ho toh high = mid - 1 karo.\n• Har naye range par mid = floor((low + high) / 2) repeat karke final position aur total checks likho.',
  hint_1_off_by_one:
    'Galat answer (Wrong answer).\n\nKyun galat hai: Lagta hai 1-based indexing (0 ki jagah 1 se ginna) use hui hai, jisse har position +1 shift ho jaati hai.\n\nSahi tareeka:\n• Zero-indexed array low = 0 (pehla box) se shuru hota hai aur high = 8 (9 elements ka aakhiri box) par khatam hota hai.\n• Dobara mid = floor((low + high) / 2) nikaalo, a[mid] ko 31 se compare karo, aur har update note karo.',
  hint_2_default:
    'Galat answer (Wrong answer).\n\nKyun galat hai: Search range sahi tareeke se chhoti nahi hui ya aage ke midpoints / updates missing ya galat hain.\n\nSahi tareeka:\n• Agar a[mid] < 31 ho: mid aur uske left sab chhote hain, toh low = mid + 1 karo.\n• Agar a[mid] > 31 ho: mid aur uske right sab bade hain, toh high = mid - 1 karo.\n• +1 / -1 kyun? Kyunki a[mid] already check ho chuka hai!\n• Chhoti range par phir mid = floor((low + high) / 2) nikaalo (.5 ko neeche round down karo), aur final location + total checks likho.',
  hint_2_alt:
    'Galat answer (Wrong answer).\n\nKyun galat hai: Trace mein abhi bhi kuch boundary updates ya floor-rounded midpoints missing ya galat hain.\n\nSahi tareeka: Check ho chuke midpoint ko hamesha skip karo—value 31 se chhoti ho toh low = mid + 1, badi ho toh high = mid - 1—phir floor((low + high) / 2) repeat karo (.5 aaye toh round down karo). Jab tak low <= high ho chalao aur final position + total checks likho.',
  hint_2_missing_count:
    'Galat answer (trace adhoora hai).\n\nKyun galat hai: Aap kaafi kareeb ho, par koi zaroori detail (boundary update, midpoint, final index ya total checks) missing hai.\n\nSahi tareeka — yeh chaaron saaf likho:\n• Har boundary update (low = mid + 1 ya high = mid - 1)\n• Har naya mid = floor((low + high) / 2) (odd sum ko round down karke)\n• Target 31 ki final zero-based position\n• Kul kitne middle elements test kiye gaye',
  summary_correct:
    'Sahi answer (Right answer)! Shaandaar—aapka trace bilkul crystal-clear hai: mids 4 → 6 → 5 sahi order mein check kiye, low = 5 aur high = 5 accurate update kiye, target 31 index 5 par dhoondha, aur saare 3 checks count kiye.',
  solution_requested:
    'Aapne solution dikhane ko kaha tha. Upar array ke Step 1 / Step 2 / Step 3 buttons aur Right vs. Common Wrong Solutions card dekho—dono sahi tareeka aur common galtiyan clear ho jayengi.',
  solution_turn_limit:
    'Galat answer — yeh aakhiri (3rd) turn tha. Upar array par Steps 1, 2 aur 3 replay karo aur Right vs. Common Wrong Solutions card se apna answer compare karo (floor() rounding aur mid ± 1 updates par khaas dhyaan do).',
});

export const MISTAKE_DIAGNOSIS = Object.freeze({
  en: Object.freeze({
    linear_search:
      'Wrong answer.\n\nWhy it is wrong: Checking elements one by one from the left is linear search, not binary search—it inspects too many elements and ignores the sorted-order shortcut.\n\nRight way to solve:\n1. Start with low = 0 and high = 8.\n2. Jump straight to the middle using mid = floor((low + high) / 2).\n3. Compare a[mid] with 31 and rule out an entire half (low = mid + 1 or high = mid - 1).\n4. Repeat while low <= high, then list every mid checked, updates, final location, and total count.',
    ceil_rounding:
      'Wrong answer.\n\nWhy it is wrong: It looks like you rounded up (ceil) instead of rounding down. This binary search rule strictly uses floor division—for example, 1.5 becomes 1, never 2.\n\nRight way to solve:\n• Recompute each midpoint with mid = floor((low + high) / 2) (always drop the .5 decimal).\n• Compare a[mid] with 31, update low = mid + 1 or high = mid - 1, and list the final position plus total checks.',
    wrong_direction:
      'Wrong answer.\n\nWhy it is wrong: Your boundary moved in the opposite direction after comparing with 31. Moving the wrong pointer throws away the half that actually contains the target!\n\nRight way to solve:\n• Because the array is sorted ascending: if a[mid] < 31, the target must be larger (to the right), so set low = mid + 1.\n• If a[mid] > 31, the target must be smaller (to the left), so set high = mid - 1.\n• Recompute mid = floor((low + high) / 2) on the kept side and finish the trace.',
    no_skip_mid:
      'Wrong answer.\n\nWhy it is wrong: You kept the checked midpoint inside the next range (low = mid or high = mid). Because a[mid] was already tested and did not match 31, keeping it wastes checks and risks an infinite loop.\n\nRight way to solve:\n• Always step strictly past mid: set low = mid + 1 when a[mid] < 31, or high = mid - 1 when a[mid] > 31.\n• Recompute mid = floor((low + high) / 2) until you find 31, and include final index and total checks.',
    one_based: SAFE_MESSAGES.hint_1_off_by_one,
  }),
  hinglish: Object.freeze({
    linear_search:
      'Galat answer (Wrong answer).\n\nKyun galat hai: Left se ek-ek element check karna linear search hai, binary search nahi—isme zyada checks lagte hain aur sorted array ka fayda nahi milta.\n\nSahi tareeka:\n1. low = 0 aur high = 8 se shuru karo.\n2. Seedha beech mein jao: mid = floor((low + high) / 2).\n3. a[mid] ko 31 se compare karke poora ek half skip karo (low = mid + 1 ya high = mid - 1).\n4. Jab tak low <= high ho repeat karo, phir saare mids, updates, final position aur total count likho.',
    ceil_rounding:
      'Galat answer (Wrong answer).\n\nKyun galat hai: Lagta hai aapne neeche round down karne ke bajaye upar round up (ceil) kar diya. Binary search mein hamesha floor() use hota hai—jaise 1.5 → 1 hota hai, 2 nahi.\n\nSahi tareeka:\n• Har midpoint mid = floor((low + high) / 2) se nikaalo (.5 decimal hamesha hatao).\n• a[mid] ko 31 se compare karo, low = mid + 1 ya high = mid - 1 update karo, aur final position + total checks likho.',
    wrong_direction:
      'Galat answer (Wrong answer).\n\nKyun galat hai: 31 se compare karne ke baad pointer ulti direction mein move ho gaya. Galat pointer move karne se target wala side hi drop ho jaata hai!\n\nSahi tareeka:\n• Array ascending sorted hai: agar a[mid] < 31 ho toh target right mein (bada) hoga → low = mid + 1 karo.\n• Agar a[mid] > 31 ho toh target left mein (chhota) hoga → high = mid - 1 karo.\n• Bachi hui range par phir mid = floor((low + high) / 2) nikaal kar trace poora karo.',
    no_skip_mid:
      'Galat answer (Wrong answer).\n\nKyun galat hai: Aapne already checked midpoint ko next range mein hi rakha (low = mid ya high = mid). a[mid] test ho chuka hai, use dobara rakhne se extra checks lagte hain aur infinite loop ka risk hota hai.\n\nSahi tareeka:\n• Hamesha mid ko skip karo: a[mid] < 31 par low = mid + 1, aur a[mid] > 31 par high = mid - 1.\n• Phir mid = floor((low + high) / 2) repeat karke final index aur total checks batao.',
    one_based: SAFE_MESSAGES_HINGLISH.hint_1_off_by_one,
  }),
});

function detectSpecificMistake(text, signals) {
  const lower = String(text || '').toLowerCase();
  if (
    signals.isOneBasedHint ||
    /\blow\s*=\s*1\b.*\bhigh\s*=\s*9\b|\b1\s*(?:to|-)\s*9\b|\b1-based\b|\bone[- ]based\b/i.test(lower)
  ) {
    return 'one_based';
  }
  if (
    /\blinear\b|\bone\s+by\s+one\b|\bek[- ]ek\b|\b3\s*,\s*8\s*,\s*12\s*,\s*17\b|\b0\s*,\s*1\s*,\s*2\s*,\s*3\b/i.test(
      lower
    )
  ) {
    return 'linear_search';
  }
  if (
    /\bceil(?:ing)?\b|\bround(?:ed|ing)?\s+up\b|\bmid\s*(?:=|:|is)?\s*7\b|\ba\s*\[\s*7\s*\]|\b42\b/i.test(
      lower
    )
  ) {
    return 'ceil_rounding';
  }
  if (
    /\b(?:low|high)\s*=\s*mid\b(?!\s*[+-]\s*1)|\blow\s*=\s*4\b|\bhigh\s*=\s*6\b/i.test(lower)
  ) {
    return 'no_skip_mid';
  }
  if (
    /\bhigh\s*(?:=|:|to|becomes)?\s*3\b|\blow\s*(?:=|:|to|becomes)?\s*7\b|(?:23\s*<\s*31|smaller|chhota)[^.!;\n]{0,30}(?:high\s*=|go\s+left|left\s+half)/i.test(
      lower
    )
  ) {
    return 'wrong_direction';
  }
  return null;
}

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
    if (effectiveCategory === 'help_request') {
      return bank.hint_1_default;
    }

    const gapJoined = gaps.join(' ').toLowerCase();
    const missingFirstMid =
      gapJoined.includes('first mid') ||
      gapJoined.includes('pehla midpoint') ||
      gapJoined.includes('guidance');
    const isIndexingGap =
      gapJoined.includes('one-based') ||
      gapJoined.includes('1-based') ||
      gapJoined.includes('zero-based');

    const candidates =
      effectiveCategory === 'partial' && !missingFirstMid
        ? [bank.hint_1_has_first_mid, bank.hint_1_wrong_default]
        : isIndexingGap
          ? [bank.hint_1_off_by_one, bank.hint_1_wrong_default]
          : [bank.hint_1_wrong_default, bank.hint_1_default];

    for (const c of candidates) {
      if (!isRepeatedHint(c, previousMessages)) return c;
    }
    return bank.hint_1_wrong_default;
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
      ? `Galat answer — aapke 3 turns complete ho gaye.\n\nKyun galat/adhoora raha: ${gaps.join('; ')}.\n\nSahi tareeka: Upar array ke Step 1, 2 aur 3 buttons aur Right vs. Common Wrong Solutions card dekho ki floor() se mid kaise nikaalte hain aur mid + 1 / mid - 1 kyun zaroori hai.`
      : `Wrong answer — that completes your 3 turns.\n\nWhy it was wrong/incomplete: ${gaps.join('; ')}.\n\nRight way to solve: Use the Step 1, 2, and 3 buttons above and check the Right vs. Common Wrong Solutions card to see how floor() rounds mid down and why low = mid + 1 / high = mid - 1 skips the checked element.`;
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

  const mistakeKey = detectSpecificMistake(trimmed, signals);
  const mistakeBank = isHi ? MISTAKE_DIAGNOSIS.hinglish : MISTAKE_DIAGNOSIS.en;
  const customMistakeMsg = mistakeKey ? mistakeBank[mistakeKey] : null;

  if (signals.evidence.length > 0) {
    const gapSummary = signals.gaps.slice(0, 3);
    const misconception =
      mistakeKey === 'one_based'
        ? isHi
          ? 'Zero-based ki jagah 1-based indexing ki galti ho sakti hai.'
          : 'Possible one-based indexing error instead of zero-based indexing.'
        : mistakeKey === 'ceil_rounding'
          ? isHi
            ? 'floor() ki jagah round up (ceil) use hua.'
            : 'Used ceiling (round up) instead of floor division.'
          : mistakeKey === 'wrong_direction'
            ? isHi
              ? 'Comparison ke baad galat boundary move hui.'
              : 'Moved the opposite boundary after comparing with target 31.'
            : mistakeKey === 'no_skip_mid'
              ? isHi
                ? 'Update karte waqt mid ± 1 skip nahi kiya.'
                : 'Did not exclude the checked midpoint with mid + 1 or mid - 1.'
              : '';
    return {
      category: 'partial',
      evidence: signals.evidence,
      gaps: gapSummary,
      misconception,
      isCustomSafe: Boolean(customMistakeMsg),
      message:
        customMistakeMsg ||
        (session.hintsUsed === 0
          ? getSafeMessageForAction('hint_1', {
              effectiveCategory: 'partial',
              gaps: gapSummary,
              previousMessages: session.messages,
              language,
            })
          : getSafeMessageForAction('hint_2', {
              effectiveCategory: 'partial',
              gaps: gapSummary,
              previousMessages: session.messages,
              language,
            })),
      nextStep: isHi
        ? `Kisi sorted array par poora trace likhne ki practice karo, khaas kar: ${gapSummary[0]}.`
        : `Practice completing the full trace on a sorted array, especially: ${gapSummary[0].toLowerCase()}.`,
    };
  }

  const misconception =
    mistakeKey === 'one_based'
      ? isHi
        ? 'Zero-based ki jagah 1-based indexing ki galti ho sakti hai.'
        : 'Possible one-based indexing instead of zero-based indexing.'
      : mistakeKey === 'linear_search'
        ? isHi
          ? 'Binary search ki jagah linear search (ek-ek check) kiya.'
          : 'Used linear search instead of binary search.'
        : mistakeKey === 'ceil_rounding'
          ? isHi
            ? 'floor() ki jagah upar round (ceil) kiya.'
            : 'Rounded up (ceil) instead of rounding down with floor().'
          : isHi
            ? 'Midpoint trace adhoora ya galat tha.'
            : 'Incorrect or incomplete midpoint trace.';

  return {
    category: 'incorrect',
    evidence: [],
    gaps: signals.gaps.slice(0, 3),
    misconception,
    isCustomSafe: Boolean(customMistakeMsg),
    message:
      customMistakeMsg ||
      (session.hintsUsed === 0 ? bank.hint_1_wrong_default : bank.hint_2_default),
    nextStep: isHi
      ? 'mid = floor((low + high) / 2) nikaalna aur checked midpoint ko chhod kar low/high update karna revise karo.'
      : 'Review how mid = floor((low + high) / 2) is calculated and how low/high exclude the checked midpoint.',
  };
}
