import { useCallback, useEffect, useState } from 'react';
import { AlertCircle, Languages, Loader2, RotateCcw } from 'lucide-react';
import { createSession, resetSession, submitTurn } from './api.js';
import AnswerComposer from './components/AnswerComposer.jsx';
import ArrayVisualizer from './components/ArrayVisualizer.jsx';
import ChatHistory from './components/ChatHistory.jsx';
import ConceptCardPanel from './components/ConceptCardPanel.jsx';
import SolutionTable from './components/SolutionTable.jsx';
import SummaryCard from './components/SummaryCard.jsx';
import {
  createEmptyScratchpad,
  hasAnyScratchpadMark,
  toggleScratchpadPointer,
} from './utils/arrayState.js';
import { getCopy } from './utils/i18n.js';

export default function App() {
  const [session, setSession] = useState(null);
  const [language, setLanguage] = useState('en');
  const [isLoadingSession, setIsLoadingSession] = useState(true);
  const [bootError, setBootError] = useState(null);

  const [draft, setDraft] = useState('');
  const [scratchpad, setScratchpad] = useState(createEmptyScratchpad);
  const [pinnedSteps, setPinnedSteps] = useState([]);
  const [activeSolutionStep, setActiveSolutionStep] = useState(0);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [turnError, setTurnError] = useState(null);

  const t = getCopy(language);

  const initSession = useCallback(async (lang = 'en') => {
    setIsLoadingSession(true);
    setBootError(null);
    try {
      const data = await createSession(lang);
      setSession(data.session);
      setDraft('');
      setScratchpad(createEmptyScratchpad());
      setPinnedSteps([]);
      setActiveSolutionStep(0);
      setTurnError(null);
    } catch (err) {
      setBootError(
        err instanceof Error
          ? err.message
          : 'Could not start a tutoring session. Please try again.'
      );
    } finally {
      setIsLoadingSession(false);
    }
  }, []);

  useEffect(() => {
    initSession('en');
  }, [initSession]);

  function handleTogglePointer(pointerMode, index) {
    if (!session || session.status !== 'active') return;
    const len = session.problem?.array?.length ?? 0;
    setScratchpad((prev) =>
      toggleScratchpadPointer(prev, pointerMode, index, len, session.status)
    );
  }

  function handleClearScratchpad() {
    setScratchpad(createEmptyScratchpad());
  }

  function handleInsertSnippet(snippet) {
    if (!snippet) return;
    setDraft((prev) => {
      const trimmed = prev.trimEnd();
      const joined = trimmed ? `${trimmed}\n${snippet} ` : `${snippet} `;
      return joined.slice(0, 2000);
    });
  }

  function handlePinStep(snippet) {
    if (!snippet) return;
    setPinnedSteps((prev) => [
      ...prev.slice(-7),
      {
        id: `pin-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        text: snippet,
      },
    ]);
  }

  function handleRemovePinnedStep(id) {
    setPinnedSteps((prev) => prev.filter((item) => item.id !== id));
  }

  async function handleSubmit(action = 'submit') {
    if (!session || session.status === 'ended' || isSubmitting) return;
    setIsSubmitting(true);
    setTurnError(null);

    try {
      const payload = await submitTurn(session.id, {
        message: action === 'show_solution' ? '' : draft,
        action,
        scratchpad: hasAnyScratchpadMark(scratchpad) ? scratchpad : null,
        language,
      });
      setSession(payload.session);
      if (action === 'submit') {
        setDraft('');
      }
      if (payload.session.status === 'ended') {
        setActiveSolutionStep(0);
      }
    } catch (err) {
      setTurnError(
        err instanceof Error
          ? err.message
          : 'Unable to submit your response right now.'
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleReset() {
    if (isSubmitting) return;
    setIsSubmitting(true);
    setTurnError(null);
    try {
      const data = session?.id
        ? await resetSession(session.id, language)
        : await createSession(language);
      setSession(data.session);
      setDraft('');
      setScratchpad(createEmptyScratchpad());
      setPinnedSteps([]);
      setActiveSolutionStep(0);
    } catch {
      await initSession(language);
    } finally {
      setIsSubmitting(false);
    }
  }

  const isEnded = session?.status === 'ended';
  const turnsUsed = session?.turnsUsed ?? 0;
  const maxTurns = session?.maxTurns ?? 3;
  const hintsUsed = session?.hintsUsed ?? 0;
  const maxHints = session?.maxHints ?? 2;

  return (
    <div className="min-h-screen flex flex-col bg-[radial-gradient(ellipse_at_top,#DCF0FA_0%,#EFF6FA_50%,#F4F8FB_100%)] text-[#0F172A]">
      {/* Strict 3-zone single-row Top Bar */}
      <header className="bg-white/95 backdrop-blur-xs border-b border-[#CFE0EA]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-8">
          <a
            href="#main-content"
            className="font-display text-base sm:text-lg font-bold tracking-tight text-[#0F2942] whitespace-nowrap shrink-0"
          >
            {t.brand}
          </a>

          {session && (
            <div
              className="hidden sm:flex items-center gap-2.5 text-xs font-mono text-[#335469] tabular-nums whitespace-nowrap shrink-0"
              aria-label={`Turn ${turnsUsed} of ${maxTurns}, Hints used ${hintsUsed} of ${maxHints}`}
            >
              <span className="font-semibold text-[#0F766E]">
                {t.turnWord} {turnsUsed}/{maxTurns}
              </span>
              <span aria-hidden="true" className="text-[#BFD5E2]">·</span>
              <span>
                {t.hintsWord} {hintsUsed}/{maxHints}
              </span>
              <span aria-hidden="true" className="text-[#BFD5E2]">·</span>
              <span className="font-semibold text-[#92400E]">
                {t.targetWord} {session.problem?.target ?? 31}
              </span>
            </div>
          )}

          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={handleReset}
              disabled={isLoadingSession || isSubmitting}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-[#0F766E] bg-[#F0FDFA] border border-[#99F6E4] rounded-lg hover:bg-[#CCFBF1] transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              {t.startNewRun}
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main
        id="main-content"
        className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-5 space-y-4"
      >
        {isLoadingSession ? (
          <div
            role="status"
            className="bg-white border border-[#CFE0EA] rounded-2xl p-12 flex flex-col items-center justify-center gap-3 text-sm text-slate-600"
          >
            <Loader2 className="w-5 h-5 animate-spin text-[#0F766E]" aria-hidden="true" />
            <span>{t.loadingSession}</span>
          </div>
        ) : bootError || !session ? (
          <div
            role="alert"
            className="bg-white border border-[#FECDD3] rounded-2xl p-8 max-w-lg mx-auto text-center space-y-4"
          >
            <AlertCircle className="w-6 h-6 text-[#BE123C] mx-auto" aria-hidden="true" />
            <p className="text-sm text-slate-800">{bootError || t.sessionUnavailable}</p>
            <button
              type="button"
              onClick={() => initSession(language)}
              className="px-4 py-2 text-sm font-semibold text-white bg-[#0F766E] hover:bg-[#115E59] rounded-xl transition-colors cursor-pointer"
            >
              {t.retry}
            </button>
          </div>
        ) : (
          <>
            {/* Workspace Language Bar + Mobile compact counters */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 px-0.5">
              <div className="flex sm:hidden items-center justify-between text-xs font-mono text-[#335469] tabular-nums">
                <span className="font-semibold text-[#0F766E]">
                  {t.turnWord} {turnsUsed}/{maxTurns}
                </span>
                <span>
                  {t.hintsWord} {hintsUsed}/{maxHints}
                </span>
                <span>{isEnded ? t.runComplete : t.activeRun}</span>
              </div>

              <p className="hidden sm:block text-xs text-[#4B6B7F]">
                {t.langHint}
              </p>

              <div className="flex items-center gap-2 self-start sm:self-auto">
                <span className="inline-flex items-center gap-1 text-xs font-medium text-[#335469] whitespace-nowrap">
                  <Languages className="w-3.5 h-3.5 text-[#0F766E]" aria-hidden="true" />
                  {t.languageLabel}
                </span>
                <div
                  className="inline-flex items-center gap-1 bg-white border border-[#CFE0EA] p-0.5 rounded-lg shadow-2xs"
                  role="group"
                  aria-label="Tutor explanation language"
                >
                  <button
                    type="button"
                    aria-pressed={language === 'en'}
                    onClick={() => setLanguage('en')}
                    className={`px-3 py-1 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      language === 'en'
                        ? 'bg-[#0F766E] text-white shadow-xs'
                        : 'text-slate-600 hover:text-[#0F2942]'
                    }`}
                  >
                    {t.langEn}
                  </button>
                  <button
                    type="button"
                    aria-pressed={language === 'hinglish'}
                    onClick={() => setLanguage('hinglish')}
                    className={`px-3 py-1 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      language === 'hinglish'
                        ? 'bg-[#0F766E] text-white shadow-xs'
                        : 'text-slate-600 hover:text-[#0F2942]'
                    }`}
                  >
                    {t.langHinglish}
                  </button>
                </div>
              </div>
            </div>

            {/* Labelled Fallback mode banner (only visible when fallback actually occurred) */}
            {session.usedFallback && (
              <div
                role="status"
                className="bg-[#FFFBEB] border border-[#FDE68A] rounded-xl px-4 py-2.5 text-xs text-[#78350F] flex flex-wrap items-center gap-2"
              >
                <span className="font-semibold text-[#92400E]">
                  {t.fallbackTitle}
                </span>
                <span aria-hidden="true" className="text-[#F59E0B]">·</span>
                <span>{t.fallbackBody}</span>
              </div>
            )}

            {/* Top Interactive Stage: Indexed Array Visualizer */}
            <ArrayVisualizer
              session={session}
              language={language}
              scratchpad={scratchpad}
              onTogglePointer={handleTogglePointer}
              onClearScratchpad={handleClearScratchpad}
              onInsertSnippet={handleInsertSnippet}
              onPinStep={handlePinStep}
              activeStepIndex={activeSolutionStep}
              onSelectStep={setActiveSolutionStep}
              isSubmitting={isSubmitting}
            />

            {/* Two-Zone Workspace Split */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
              {/* Primary Column: Socratic Dialogue & Answer Composer */}
              <section
                aria-labelledby="dialogue-heading"
                className="lg:col-span-7 bg-white border border-[#CFE0EA] rounded-2xl p-5 sm:p-6 flex flex-col shadow-[0_1px_2px_rgba(15,23,42,0.04),0_10px_24px_-18px_rgba(15,118,110,0.16)]"
              >
                <div className="flex items-baseline justify-between gap-2 pb-3.5 mb-4 border-b border-[#E6F0F5]">
                  <h2
                    id="dialogue-heading"
                    className="text-base font-bold text-[#0F2942]"
                  >
                    {t.dialogueHeading}
                  </h2>
                  <span className="text-xs font-mono text-[#4B6B7F] tabular-nums">
                    {t.turnWord} {turnsUsed}/{maxTurns} · {t.hintsWord}{' '}
                    {hintsUsed}/{maxHints}
                  </span>
                </div>

                <ChatHistory
                  messages={session.messages}
                  isSubmitting={isSubmitting}
                  language={language}
                />

                <AnswerComposer
                  value={draft}
                  onChange={setDraft}
                  onSubmit={() => handleSubmit('submit')}
                  onShowSolution={() => handleSubmit('show_solution')}
                  onReset={handleReset}
                  turnsUsed={turnsUsed}
                  maxTurns={maxTurns}
                  isEnded={isEnded}
                  isSubmitting={isSubmitting}
                  error={turnError}
                  language={language}
                />
              </section>

              {/* Secondary Column: Summary + Solution Table (after end) & Concept Reference */}
              <aside className="lg:col-span-5 space-y-5">
                {isEnded && session.summary && (
                  <SummaryCard
                    summary={session.summary}
                    onReset={handleReset}
                    isSubmitting={isSubmitting}
                    language={language}
                  />
                )}

                {isEnded && session.solution && (
                  <SolutionTable
                    solution={session.solution}
                    activeStepIndex={activeSolutionStep}
                    onSelectStep={setActiveSolutionStep}
                    language={language}
                  />
                )}

                <ConceptCardPanel
                  problem={session.problem}
                  pinnedSteps={pinnedSteps}
                  onRemovePinnedStep={handleRemovePinnedStep}
                  onClearPinnedSteps={() => setPinnedSteps([])}
                  onInsertPinnedStep={handleInsertSnippet}
                  isEnded={isEnded}
                  language={language}
                />
              </aside>
            </div>
          </>
        )}
      </main>
    </div>
  );
}
