import { useCallback, useEffect, useState } from 'react';
import { AlertCircle, Globe, Languages, Loader2, RotateCcw } from 'lucide-react';
import { createSession, resetSession, submitTurn } from './api.js';
import AnswerComposer from './components/AnswerComposer.jsx';
import ArrayVisualizer from './components/ArrayVisualizer.jsx';
import ChatHistory from './components/ChatHistory.jsx';
import ConceptCardPanel from './components/ConceptCardPanel.jsx';
import RightVsWrongPanel from './components/RightVsWrongPanel.jsx';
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
  const isStaticHost = session?.runtimeMode === 'static';
  const turnsUsed = session?.turnsUsed ?? 0;
  const maxTurns = session?.maxTurns ?? 3;
  const hintsUsed = session?.hintsUsed ?? 0;
  const maxHints = session?.maxHints ?? 2;

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC] text-[#0F172A]">
      {/* Whisper-thin multi-color accent bar at the very top edge */}
      <div
        aria-hidden="true"
        className="h-1 w-full bg-[linear-gradient(90deg,#0284C7_0%,#4F46E5_34%,#D97706_66%,#E11D48_83%,#059669_100%)]"
      />

      {/* Strict 3-zone single-row Top Bar */}
      <header className="bg-white border-b border-[#E2E8F0]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-8">
          <a
            href="#main-content"
            className="font-display text-base sm:text-lg font-bold tracking-tight text-[#0F172A] flex items-center gap-2 whitespace-nowrap shrink-0"
          >
            <span
              aria-hidden="true"
              className="inline-grid grid-cols-2 gap-0.5 w-3.5 h-3.5 shrink-0"
            >
              <span className="rounded-[2px] bg-[#0284C7]" />
              <span className="rounded-[2px] bg-[#D97706]" />
              <span className="rounded-[2px] bg-[#E11D48]" />
              <span className="rounded-[2px] bg-[#059669]" />
            </span>
            {t.brand}
          </a>

          {session && (
            <div
              className="hidden sm:flex items-center gap-2.5 text-xs font-mono text-[#64748B] tabular-nums whitespace-nowrap shrink-0"
              aria-label={`Turn ${turnsUsed} of ${maxTurns}, Hints used ${hintsUsed} of ${maxHints}`}
            >
              <span className="font-semibold text-[#0284C7]">
                {t.turnWord} {turnsUsed}/{maxTurns}
              </span>
              <span aria-hidden="true" className="text-[#CBD5E1]">·</span>
              <span className="font-semibold text-[#0D9488]">
                {t.hintsWord} {hintsUsed}/{maxHints}
              </span>
              <span aria-hidden="true" className="text-[#CBD5E1]">·</span>
              <span className="font-semibold text-[#B45309]">
                {t.targetWord} {session.problem?.target ?? 31}
              </span>
            </div>
          )}

          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={handleReset}
              disabled={isLoadingSession || isSubmitting}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-[#3730A3] bg-[#EEF2FF] border border-[#C7D2FE] rounded-lg hover:bg-[#E0E7FF] transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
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
        className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-5 space-y-5"
      >
        {isLoadingSession ? (
          <div
            role="status"
            className="bg-white border border-[#E2E8F0] rounded-2xl p-12 flex flex-col items-center justify-center gap-3 text-sm text-[#64748B] shadow-[0_1px_2px_rgba(15,23,42,0.04)]"
          >
            <Loader2 className="w-5 h-5 animate-spin text-[#4F46E5]" aria-hidden="true" />
            <span>{t.loadingSession}</span>
          </div>
        ) : bootError || !session ? (
          <div
            role="alert"
            className="bg-white border border-[#FECDD3] rounded-2xl p-8 max-w-lg mx-auto text-center space-y-4 shadow-[0_1px_2px_rgba(15,23,42,0.04)]"
          >
            <AlertCircle className="w-6 h-6 text-[#E11D48] mx-auto" aria-hidden="true" />
            <p className="text-sm text-[#0F172A]">{bootError || t.sessionUnavailable}</p>
            <button
              type="button"
              onClick={() => initSession(language)}
              className="px-4 py-2 text-sm font-semibold text-white bg-[#4F46E5] hover:bg-[#4338CA] rounded-xl transition-colors cursor-pointer"
            >
              {t.retry}
            </button>
          </div>
        ) : (
          <>
            {/* Workspace Language Bar + Mobile compact counters */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 px-0.5">
              <div className="flex sm:hidden items-center justify-between text-xs font-mono text-[#64748B] tabular-nums">
                <span className="font-semibold text-[#0284C7]">
                  {t.turnWord} {turnsUsed}/{maxTurns}
                </span>
                <span className="font-semibold text-[#0D9488]">
                  {t.hintsWord} {hintsUsed}/{maxHints}
                </span>
                <span>{isEnded ? t.runComplete : t.activeRun}</span>
              </div>

              <p className="hidden sm:block text-xs text-[#64748B]">
                {t.langHint}
              </p>

              <div className="flex items-center gap-2 self-start sm:self-auto">
                <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#334155] whitespace-nowrap">
                  <Languages className="w-3.5 h-3.5 text-[#4F46E5]" aria-hidden="true" />
                  {t.languageLabel}
                </span>
                <div
                  className="inline-flex items-center gap-1 bg-white border border-[#E2E8F0] p-0.5 rounded-lg shadow-[0_1px_2px_rgba(15,23,42,0.03)]"
                  role="group"
                  aria-label="Tutor explanation language"
                >
                  <button
                    type="button"
                    aria-pressed={language === 'en'}
                    onClick={() => setLanguage('en')}
                    className={`px-3 py-1 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      language === 'en'
                        ? 'bg-[#4F46E5] text-white'
                        : 'text-[#475569] hover:text-[#0F172A] hover:bg-[#F1F5F9]'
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
                        ? 'bg-[#4F46E5] text-white'
                        : 'text-[#475569] hover:text-[#0F172A] hover:bg-[#F1F5F9]'
                    }`}
                  >
                    {t.langHinglish}
                  </button>
                </div>
              </div>
            </div>

            {/* Static GitHub Pages info banner (only when running without backend) */}
            {isStaticHost && (
              <div
                role="status"
                className="bg-[#F0FDFA] border border-[#99F6E4] rounded-xl px-4 py-2.5 text-xs text-[#115E59] flex flex-wrap items-center gap-2"
              >
                <Globe className="w-3.5 h-3.5 text-[#0D9488] shrink-0" aria-hidden="true" />
                <span className="font-semibold text-[#0F766E]">
                  {t.staticModeTitle}
                </span>
                <span aria-hidden="true" className="text-[#5EEAD4]">·</span>
                <span>{t.staticModeBody}</span>
              </div>
            )}

            {/* Labelled Fallback mode banner (only on server runs when fallback actually occurred) */}
            {!isStaticHost && session.usedFallback && (
              <div
                role="status"
                className="bg-[#FFFBEB] border border-[#FDE68A] rounded-xl px-4 py-2.5 text-xs text-[#92400E] flex flex-wrap items-center gap-2"
              >
                <span className="font-semibold text-[#B45309]">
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
                className="lg:col-span-7 bg-white border border-[#E2E8F0] rounded-2xl p-5 sm:p-6 flex flex-col shadow-[0_1px_2px_rgba(15,23,42,0.04)]"
              >
                <div className="flex items-baseline justify-between gap-2 pb-3.5 mb-4 border-b border-[#E2E8F0]">
                  <h2
                    id="dialogue-heading"
                    className="text-base font-bold text-[#0F172A]"
                  >
                    {t.dialogueHeading}
                  </h2>
                  <span className="text-xs font-mono text-[#64748B] tabular-nums">
                    <span className="text-[#0284C7] font-medium">
                      {t.turnWord} {turnsUsed}/{maxTurns}
                    </span>{' '}
                    ·{' '}
                    <span className="text-[#0D9488] font-medium">
                      {t.hintsWord} {hintsUsed}/{maxHints}
                    </span>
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

            {/* Post-Run Full-Width Breakdown: Right Solution vs. 5 Common Wrong Solutions */}
            {isEnded && session.solution && (
              <RightVsWrongPanel
                solution={session.solution}
                language={language}
              />
            )}
          </>
        )}
      </main>
    </div>
  );
}
