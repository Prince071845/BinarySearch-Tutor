import { useEffect, useRef } from 'react';
import { CheckCircle2, Loader2, XCircle } from 'lucide-react';
import { getCopy } from '../utils/i18n.js';

const BADGE_STYLES = {
  'Hint 1': 'bg-[#FFFBEB] text-[#92400E] border border-[#FCD34D]',
  'Hint 2': 'bg-[#FFF7ED] text-[#9A3412] border border-[#FDBA74]',
  Clarification: 'bg-[#F0FDFA] text-[#115E59] border border-[#5EEAD4]',
  Redirect: 'bg-[#F1F5F9] text-[#475569] border border-[#CBD5E1]',
  Complete: 'bg-[#ECFDF5] text-[#065F46] border border-[#6EE7B7]',
  Solution: 'bg-[#EEF2FF] text-[#3730A3] border border-[#C7D2FE]',
};

function formatScratchpadLine(scratchpad) {
  if (!scratchpad) return null;
  const items = [];
  if (Number.isInteger(scratchpad.low)) items.push(`low=${scratchpad.low}`);
  if (Number.isInteger(scratchpad.mid)) items.push(`mid=${scratchpad.mid}`);
  if (Number.isInteger(scratchpad.high)) items.push(`high=${scratchpad.high}`);
  return items.length > 0 ? items.join(' · ') : null;
}

export default function ChatHistory({ messages, isSubmitting, language = 'en' }) {
  const endRef = useRef(null);
  const t = getCopy(language);

  useEffect(() => {
    if (messages.length > 0 || isSubmitting) {
      endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  }, [messages.length, isSubmitting]);

  return (
    <div
      className="flex-1 space-y-4"
      role="log"
      aria-live="polite"
      aria-relevant="additions text"
      aria-label="Tutor conversation history"
    >
      {/* Initial Socratic task prompt in soft Indigo tint */}
      <article className="bg-[#EEF2FF] border border-[#C7D2FE] rounded-xl p-4">
        <div className="flex items-center justify-between gap-2 text-xs text-[#4338CA]">
          <span className="font-semibold text-[#312E81]">{t.tutorName}</span>
          <span className="font-medium">{t.openingPromptTag}</span>
        </div>
        <p className="mt-2 text-[15px] leading-relaxed text-[#1E1B4B]">
          {t.openingPrompt}
        </p>
        <p className="mt-2 text-xs text-[#4338CA]">{t.openingSub}</p>
      </article>

      {messages.map((msg) => {
        if (msg.role === 'learner') {
          const markSummary = formatScratchpadLine(msg.scratchpad);
          return (
            <article
              key={msg.id}
              className="ml-4 sm:ml-10 bg-[#F0F9FF] border border-[#BAE6FD] rounded-xl p-4"
            >
              <div className="flex items-center justify-between gap-2 text-xs text-[#0369A1]">
                <span className="font-semibold">{t.learnerName}</span>
                <span className="font-mono tabular-nums">
                  {t.turnWord} {msg.turn}/3
                </span>
              </div>
              <p
                className={`mt-2 text-[15px] leading-relaxed whitespace-pre-wrap break-words ${
                  msg.isEmpty ? 'italic text-[#64748B]' : 'text-[#0F172A]'
                }`}
              >
                {msg.text}
              </p>
              {markSummary && (
                <p className="mt-2 text-[11px] font-mono text-[#0284C7] tabular-nums">
                  {t.scratchpadAtSubmit} {markSummary}
                </p>
              )}
            </article>
          );
        }

        const badgeClass =
          BADGE_STYLES[msg.badge] ?? 'bg-[#F1F5F9] text-[#475569] border border-[#CBD5E1]';
        const isWrong = msg.category === 'incorrect';
        const isPartial = msg.category === 'partial';
        const isRight = msg.category === 'correct';

        const cardTone = isRight
          ? 'bg-[#ECFDF5]/60 border-[#A7F3D0]'
          : isWrong || isPartial
            ? 'bg-[#FFF1F2]/45 border-[#FECDD3]'
            : 'bg-[#F8FAFC] border-[#E2E8F0]';

        return (
          <article
            key={msg.id}
            className={`mr-2 sm:mr-6 border rounded-xl p-4 ${cardTone}`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-xs font-semibold text-[#0F172A]">
                  {t.tutorName}
                </span>
                {isRight && (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-semibold rounded-md bg-[#ECFDF5] text-[#065F46] border border-[#6EE7B7]">
                    <CheckCircle2 className="w-3 h-3 text-[#059669]" aria-hidden="true" />
                    {t.rightAnswerTag}
                  </span>
                )}
                {isWrong && (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-semibold rounded-md bg-[#FFF1F2] text-[#9F1239] border border-[#FDA4AF]">
                    <XCircle className="w-3 h-3 text-[#E11D48]" aria-hidden="true" />
                    {t.wrongAnswerTag}
                  </span>
                )}
                {isPartial && (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-semibold rounded-md bg-[#FFF1F2] text-[#9F1239] border border-[#FDA4AF]">
                    <XCircle className="w-3 h-3 text-[#E11D48]" aria-hidden="true" />
                    {t.incompleteTag}
                  </span>
                )}
                {msg.badge && (
                  <span
                    className={`px-2 py-0.5 text-[11px] font-semibold rounded-md ${badgeClass}`}
                  >
                    {msg.badge}
                  </span>
                )}
                {msg.mode === 'fallback' && (
                  <span className="px-2 py-0.5 text-[11px] font-medium rounded-md bg-white text-[#475569] border border-[#CBD5E1]">
                    {t.fallbackBadge}
                  </span>
                )}
              </div>
              <span className="text-xs font-mono text-[#64748B] tabular-nums">
                {t.turnWord} {msg.turn}/3
              </span>
            </div>
            <p className="mt-2.5 text-[15px] leading-[1.65] text-[#1E293B] whitespace-pre-wrap break-words">
              {msg.text}
            </p>
          </article>
        );
      })}

      {isSubmitting && (
        <div
          role="status"
          aria-live="assertive"
          className="mr-6 bg-[#EEF2FF] border border-[#C7D2FE] rounded-xl p-4 flex items-center gap-2.5 text-sm text-[#3730A3]"
        >
          <Loader2 className="w-4 h-4 animate-spin text-[#4F46E5]" aria-hidden="true" />
          <span>{t.evaluating}</span>
        </div>
      )}

      <div ref={endRef} />
    </div>
  );
}
