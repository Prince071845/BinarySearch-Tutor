import { useCallback, useEffect, useState } from 'react';
import { AlertCircle, Loader2, RotateCcw } from 'lucide-react';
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

export default function App() {
  const [session, setSession] = useState(null);
  const [isLoadingSession, setIsLoadingSession] = useState(true);
  const [bootError, setBootError] = useState(null);

  const [draft, setDraft] = useState('');
  const [scratchpad, setScratchpad] = useState(createEmptyScratchpad);
  const [pinnedSteps, setPinnedSteps] = useState([]);
  const [activeSolutionStep, setActiveSolutionStep] = useState(0);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [turnError, setTurnError] = useState(null);

  const initSession = useCallback(async () => {
    setIsLoadingSession(true);
    setBootError(null);
    try {
      const data = await createSession();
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
    initSession();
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
      { id: `pin-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`, text: snippet },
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
        ? await resetSession(session.id)
        : await createSession();
      setSession(data.session);
      setDraft('');
      setScratchpad(createEmptyScratchpad());
      setPinnedSteps([]);
      setActiveSolutionStep(0);
    } catch {
      await initSession();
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
    <div className="min-h-screen flex flex-col bg-[#F4F6F9] text-slate-900">
      {/* Strict 3-zone single-row Top Bar */}
      <header className="bg-white border-b border-slate-200">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-8">
          <a
            href="#main-content"
            className="font-display text-base sm:text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
          >
            Binary Search Tutor
          </a>

          {session && (
            <div
              className="hidden sm:flex items-center gap-2.5 text-xs font-mono text-slate-600 tabular-nums whitespace-nowrap shrink-0"
              aria-label={`Turn ${turnsUsed} of ${maxTurns}, Hints used ${hintsUsed} of ${maxHints}`}
            >
              <span className="font-semibold text-slate-900">
                Turn {turnsUsed}/{maxTurns}
              </span>
              <span aria-hidden="true" className="text-slate-300">·</span>
              <span>
                Hints {hintsUsed}/{maxHints}
              </span>
              <span aria-hidden="true" className="text-slate-300">·</span>
              <span>Target {session.problem?.target ?? 31}</span>
            </div>
          )}

          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={handleReset}
              disabled={isLoadingSession || isSubmitting}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 hover:text-slate-900 transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              Start New Run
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
            className="bg-white border border-slate-200 rounded-xl p-12 flex flex-col items-center justify-center gap-3 text-sm text-slate-600"
          >
            <Loader2 className="w-5 h-5 animate-spin text-[#0369A1]" aria-hidden="true" />
            <span>Starting a new tutoring session...</span>
          </div>
        ) : bootError || !session ? (
          <div
            role="alert"
            className="bg-white border border-[#FECDD3] rounded-xl p-8 max-w-lg mx-auto text-center space-y-4"
          >
            <AlertCircle className="w-6 h-6 text-[#BE123C] mx-auto" aria-hidden="true" />
            <p className="text-sm text-slate-800">{bootError || 'Session unavailable.'}</p>
            <button
              type="button"
              onClick={initSession}
              className="px-4 py-2 text-sm font-medium text-white bg-[#0369A1] hover:bg-[#075985] rounded-lg transition-colors cursor-pointer"
            >
              Retry
            </button>
          </div>
        ) : (
          <>
            {/* Mobile compact counter strip (unboxed text metadata) */}
            <div className="flex sm:hidden items-center justify-between text-xs font-mono text-slate-600 tabular-nums px-0.5">
              <span className="font-semibold text-slate-900">
                Turn {turnsUsed}/{maxTurns}
              </span>
              <span>
                Hints {hintsUsed}/{maxHints}
              </span>
              <span>
                {isEnded ? 'Run complete' : 'Active run'}
              </span>
            </div>

            {/* Labelled Fallback mode banner (only visible when fallback actually occurred) */}
            {session.usedFallback && (
              <div
                role="status"
                className="bg-white border border-slate-300 rounded-lg px-4 py-2.5 text-xs text-slate-700 flex items-center gap-2"
              >
                <span className="font-semibold text-slate-900">Fallback mode</span>
                <span aria-hidden="true" className="text-slate-300">·</span>
                <span>
                  The AI service was temporarily unavailable for a turn, so verified rule-based guidance was used.
                </span>
              </div>
            )}

            {/* Top Interactive Stage: Indexed Array Visualizer */}
            <ArrayVisualizer
              session={session}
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
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              {/* Primary Column: Socratic Dialogue & Answer Composer */}
              <section
                aria-labelledby="dialogue-heading"
                className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-5 sm:p-6 flex flex-col"
              >
                <div className="flex items-baseline justify-between gap-2 pb-4 mb-5 border-b border-slate-100">
                  <h2
                    id="dialogue-heading"
                    className="text-base font-bold text-slate-900"
                  >
                    Guided dialogue
                  </h2>
                  <span className="text-xs font-mono text-slate-500 tabular-nums">
                    Turn {turnsUsed}/{maxTurns} · Hints {hintsUsed}/{maxHints}
                  </span>
                </div>

                <ChatHistory
                  messages={session.messages}
                  isSubmitting={isSubmitting}
                  promptText={session.problem.prompt}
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
                />
              </section>

              {/* Secondary Column: Summary + Solution Table (after end) & Concept Reference */}
              <aside className="lg:col-span-5 space-y-6">
                {isEnded && session.summary && (
                  <SummaryCard
                    summary={session.summary}
                    onReset={handleReset}
                    isSubmitting={isSubmitting}
                  />
                )}

                {isEnded && session.solution && (
                  <SolutionTable
                    solution={session.solution}
                    activeStepIndex={activeSolutionStep}
                    onSelectStep={setActiveSolutionStep}
                  />
                )}

                <ConceptCardPanel
                  problem={session.problem}
                  pinnedSteps={pinnedSteps}
                  onRemovePinnedStep={handleRemovePinnedStep}
                  onClearPinnedSteps={() => setPinnedSteps([])}
                  onInsertPinnedStep={handleInsertSnippet}
                  isEnded={isEnded}
                />
              </aside>
            </div>
          </>
        )}
      </main>
    </div>
  );
}
