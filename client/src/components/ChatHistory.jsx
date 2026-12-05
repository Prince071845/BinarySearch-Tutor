import { useEffect, useRef } from 'react';
import { Loader2 } from 'lucide-react';
import { getCopy } from '../utils/i18n.js';

const BADGE_STYLES = {
  'Hint 1': 'bg-[#FEF3C7] text-[#92400E] border border-[#FDE68A]',
  'Hint 2': 'bg-[#FFEDD5] text-[#9A3412] border border-[#FDBA74]',
  Clarification: 'bg-[#E0F2FE] text-[#075985] border border-[#BAE6FD]',
  Redirect: 'bg-[#EDF3F7] text-[#334155] border border-[#CBDCE6]',
  Complete: 'bg-[#D1FAE5] text-[#065F46] border border-[#A7F3D0]',
  Solution: 'bg-[#DBEAFE] text-[#1E40AF] border border-[#BFDBFE]',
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
      {/* Initial Socratic task prompt in welcoming mint-teal */}
      <article className="bg-[#F0FDFA] border border-[#99F6E4] rounded-xl p-4">
        <div className="flex items-center justify-between gap-2 text-xs text-[#0F766E]">
          <span className="font-semibold text-[#115E59]">{t.tutorName}</span>
          <span>{t.openingPromptTag}</span>
        </div>
        <p className="mt-2 text-[15px] leading-relaxed text-[#0F2942]">
          {t.openingPrompt}
        </p>
        <p className="mt-2 text-xs text-[#115E59]/85">{t.openingSub}</p>
      </article>

      {messages.map((msg) => {
        if (msg.role === 'learner') {
          const markSummary = formatScratchpadLine(msg.scratchpad);
          return (
            <article
              key={msg.id}
              className="ml-4 sm:ml-10 bg-[#EFF8FF] border border-[#BAE6FD] rounded-xl p-4"
            >
              <div className="flex items-center justify-between gap-2 text-xs text-[#0369A1]">
                <span className="font-semibold">{t.learnerName}</span>
                <span className="font-mono tabular-nums">
                  {t.turnWord} {msg.turn}/3
                </span>
              </div>
              <p
                className={`mt-2 text-[15px] leading-relaxed whitespace-pre-wrap break-words ${
                  msg.isEmpty ? 'italic text-slate-500' : 'text-[#0F2942]'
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
          BADGE_STYLES[msg.badge] ?? 'bg-slate-100 text-slate-700 border border-slate-200';

        return (
          <article
            key={msg.id}
            className="mr-2 sm:mr-6 bg-white border border-[#CFE0EA] rounded-xl p-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-semibold text-[#0F2942]">
                  {t.tutorName}
                </span>
                {msg.badge && (
                  <span
                    className={`px-2 py-0.5 text-[11px] font-semibold rounded-md ${badgeClass}`}
                  >
                    {msg.badge}
                  </span>
                )}
                {msg.mode === 'fallback' && (
                  <span className="px-2 py-0.5 text-[11px] font-medium rounded-md bg-slate-100 text-slate-700 border border-slate-200">
                    {t.fallbackBadge}
                  </span>
                )}
              </div>
              <span className="text-xs font-mono text-slate-500 tabular-nums">
                {t.turnWord} {msg.turn}/3
              </span>
            </div>
            <p className="mt-2.5 text-[15px] leading-relaxed text-slate-800 whitespace-pre-wrap break-words">
              {msg.text}
            </p>
          </article>
        );
      })}

      {isSubmitting && (
        <div
          role="status"
          aria-live="assertive"
          className="mr-6 bg-[#F0FDFA] border border-[#99F6E4] rounded-xl p-4 flex items-center gap-2.5 text-sm text-[#115E59]"
        >
          <Loader2 className="w-4 h-4 animate-spin text-[#0F766E]" aria-hidden="true" />
          <span>{t.evaluating}</span>
        </div>
      )}

      <div ref={endRef} />
    </div>
  );
}
