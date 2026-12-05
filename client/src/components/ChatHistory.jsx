import { useEffect, useRef } from 'react';
import { Loader2 } from 'lucide-react';

const BADGE_STYLES = {
  'Hint 1': 'bg-[#FEF3C7] text-[#92400E]',
  'Hint 2': 'bg-[#FFEDD5] text-[#9A3412]',
  Clarification: 'bg-[#E0F2FE] text-[#075985]',
  Redirect: 'bg-slate-100 text-slate-700',
  Complete: 'bg-[#D1FAE5] text-[#065F46]',
  Solution: 'bg-[#E0E7FF] text-[#3730A3]',
};

function formatScratchpadLine(scratchpad) {
  if (!scratchpad) return null;
  const items = [];
  if (Number.isInteger(scratchpad.low)) items.push(`low=${scratchpad.low}`);
  if (Number.isInteger(scratchpad.mid)) items.push(`mid=${scratchpad.mid}`);
  if (Number.isInteger(scratchpad.high)) items.push(`high=${scratchpad.high}`);
  return items.length > 0 ? items.join(' · ') : null;
}

export default function ChatHistory({ messages, isSubmitting, promptText }) {
  const endRef = useRef(null);

  useEffect(() => {
    if (messages.length > 0 || isSubmitting) {
      endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  }, [messages.length, isSubmitting]);

  return (
    <div
      className="flex-1 space-y-5"
      role="log"
      aria-live="polite"
      aria-relevant="additions text"
      aria-label="Tutor conversation history"
    >
      {/* Initial Socratic task prompt */}
      <article className="bg-slate-50 border border-slate-200/90 rounded-lg p-4">
        <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
          <span className="font-semibold text-slate-800">Tutor</span>
          <span>Opening prompt</span>
        </div>
        <p className="mt-2 text-[15px] leading-relaxed text-slate-800">
          {promptText}
        </p>
        <p className="mt-2 text-xs text-slate-500">
          You have up to 3 turns and up to 2 progressive hints. Any equivalent prose or table format counts.
        </p>
      </article>

      {messages.map((msg) => {
        if (msg.role === 'learner') {
          const markSummary = formatScratchpadLine(msg.scratchpad);
          return (
            <article
              key={msg.id}
              className="ml-4 sm:ml-10 bg-[#F0F9FF] border border-[#BAE6FD] rounded-lg p-4"
            >
              <div className="flex items-center justify-between gap-2 text-xs text-[#075985]">
                <span className="font-semibold">You</span>
                <span className="font-mono tabular-nums">Turn {msg.turn}/3</span>
              </div>
              <p
                className={`mt-2 text-[15px] leading-relaxed whitespace-pre-wrap break-words ${
                  msg.isEmpty ? 'italic text-slate-500' : 'text-slate-900'
                }`}
              >
                {msg.text}
              </p>
              {markSummary && (
                <p className="mt-2 text-[11px] font-mono text-[#0369A1] tabular-nums">
                  Scratchpad at submit: {markSummary}
                </p>
              )}
            </article>
          );
        }

        const badgeClass = BADGE_STYLES[msg.badge] ?? 'bg-slate-100 text-slate-700';

        return (
          <article
            key={msg.id}
            className="mr-2 sm:mr-6 bg-white border border-slate-200 rounded-lg p-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-semibold text-slate-900">Tutor</span>
                {msg.badge && (
                  <span
                    className={`px-2 py-0.5 text-[11px] font-semibold rounded-md ${badgeClass}`}
                  >
                    {msg.badge}
                  </span>
                )}
                {msg.mode === 'fallback' && (
                  <span className="px-2 py-0.5 text-[11px] font-medium rounded-md bg-slate-100 text-slate-700 border border-slate-200">
                    Fallback mode
                  </span>
                )}
              </div>
              <span className="text-xs font-mono text-slate-500 tabular-nums">
                Turn {msg.turn}/3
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
          className="mr-6 bg-white border border-slate-200 rounded-lg p-4 flex items-center gap-2.5 text-sm text-slate-600"
        >
          <Loader2 className="w-4 h-4 animate-spin text-[#0369A1]" aria-hidden="true" />
          <span>Evaluating your binary search trace...</span>
        </div>
      )}

      <div ref={endRef} />
    </div>
  );
}
