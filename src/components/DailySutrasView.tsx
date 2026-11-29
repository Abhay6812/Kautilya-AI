import React, { useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Eye,
  Lightbulb,
  Moon,
  RefreshCw,
  RotateCcw,
  Sparkles,
  Sun,
} from 'lucide-react';
import { DAILY_SUTRAS } from '../data/dailySutras';
import { evaluateDailySutraGuess } from '../services/api';
import type { DailySutrasState, SutraDeductionRecord, WorkspaceState } from '../types';
import { ErrorBanner } from './shared/UIPrimitives';

interface DailySutrasViewProps {
  workspace: WorkspaceState;
  onUpdateSutras: (
    nextState: DailySutrasState,
    activityLogEntry?: { title: string; detail: string }
  ) => void;
}

export default function DailySutrasView({
  workspace,
  onUpdateSutras,
}: DailySutrasViewProps) {
  const sutraState: DailySutrasState = workspace.dailySutras ?? {
    currentDay: 1,
    completedDays: [],
    deductions: {},
  };

  const activeDay = Math.max(1, Math.min(7, sutraState.currentDay || 1));
  const activeSutra = DAILY_SUTRAS.find((s) => s.day === activeDay) || DAILY_SUTRAS[0];
  const isUnraveled = sutraState.completedDays.includes(activeDay);
  const existingDeduction = sutraState.deductions[activeDay];

  const [guessInput, setGuessInput] = useState('');
  const [evaluating, setEvaluating] = useState(false);
  const [evalError, setEvalError] = useState('');

  const handleSelectDay = (day: number) => {
    setGuessInput('');
    setEvalError('');
    onUpdateSutras({
      ...sutraState,
      currentDay: day,
    });
  };

  const handleRevealUnraveling = () => {
    const alreadyDone = sutraState.completedDays.includes(activeDay);
    const nextCompleted = alreadyDone
      ? sutraState.completedDays
      : [...sutraState.completedDays, activeDay].sort((a, b) => a - b);

    onUpdateSutras(
      {
        ...sutraState,
        completedDays: nextCompleted,
      },
      alreadyDone
        ? undefined
        : {
            title: `Unraveled Day ${activeDay} Sutra: ${activeSutra.title}`,
            detail: activeSutra.hiddenConcept,
          }
    );
  };

  const handleSubmitDeduction = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = guessInput.trim();
    if (!cleaned || evaluating) return;

    setEvaluating(true);
    setEvalError('');
    try {
      const res = await evaluateDailySutraGuess({
        dayNumber: activeSutra.day,
        title: activeSutra.title,
        morningClue: activeSutra.morningClue,
        hiddenConcept: activeSutra.hiddenConcept,
        eveningUnraveling: activeSutra.eveningUnraveling,
        studentGuess: cleaned,
        targetCareer: workspace.profile.targetCareer,
      });

      const record: SutraDeductionRecord = {
        ...res,
        guess: cleaned,
        evaluatedAt: new Date().toISOString(),
      };

      const alreadyDone = sutraState.completedDays.includes(activeDay);
      const nextCompleted = alreadyDone
        ? sutraState.completedDays
        : [...sutraState.completedDays, activeDay].sort((a, b) => a - b);

      onUpdateSutras(
        {
          ...sutraState,
          completedDays: nextCompleted,
          deductions: {
            ...sutraState.deductions,
            [activeDay]: record,
          },
        },
        {
          title: `Solved Day ${activeDay} Sutra: ${activeSutra.title}`,
          detail: `${res.verdict} (${res.clarityScore}/100) · ${activeSutra.hiddenConcept}`,
        }
      );
      setGuessInput('');
    } catch (err) {
      setEvalError(
        err instanceof Error
          ? err.message
          : 'Unable to verify deduction right now. You can retry or reveal the Evening Unraveling.'
      );
    } finally {
      setEvaluating(false);
    }
  };

  const handleResetToDay1 = () => {
    setGuessInput('');
    setEvalError('');
    onUpdateSutras({
      currentDay: 1,
      completedDays: [],
      deductions: {},
    });
  };

  return (
    <div className="space-y-8">
      {/* Executive Header */}
      <section className="bg-[#101827] text-white rounded-xl p-6 sm:p-8">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="max-w-3xl">
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#E5A13A]">
              <BookOpen className="w-3.5 h-3.5" />
              <span>Ānvīkṣikī · 7-Day Statecraft to Systems Engineering Curriculum</span>
            </div>
            <h1 className="font-serif text-2xl sm:text-3xl font-semibold text-white mt-2">
              Kautilya&rsquo;s Daily Sutras
            </h1>
            <p className="text-sm text-white/75 mt-2 leading-relaxed">
              Seven daily clues connecting ancient Arthashastra principles directly to foundational
              computer science and distributed systems concepts. Study each Morning Clue, test your
              engineering deduction, then unlock the Evening Unraveling.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-4 shrink-0">
            <div className="text-left lg:text-right">
              <div className="text-[11px] text-white/55">Sutras Unraveled</div>
              <div className="font-mono text-2xl font-semibold text-[#E5A13A] tabular-nums">
                {sutraState.completedDays.length} / 7
              </div>
            </div>
            {sutraState.completedDays.length > 0 && (
              <button
                type="button"
                onClick={handleResetToDay1}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white/80 hover:text-white border border-white/20 hover:border-[#E5A13A] rounded-lg transition-colors cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Restart from Day 1
              </button>
            )}
          </div>
        </div>

        {/* 7-Day Interactive Selector Bar */}
        <div className="mt-7 pt-5 border-t border-white/10 grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2.5">
          {DAILY_SUTRAS.map((sutra) => {
            const selected = sutra.day === activeDay;
            const done = sutraState.completedDays.includes(sutra.day);
            return (
              <button
                key={sutra.day}
                type="button"
                onClick={() => handleSelectDay(sutra.day)}
                className={`text-left p-3 rounded-lg border transition-colors cursor-pointer ${
                  selected
                    ? 'bg-white text-[#101827] border-[#E5A13A]'
                    : done
                    ? 'bg-white/[0.08] text-white border-[#269B72]/50 hover:border-[#E5A13A]'
                    : 'bg-white/[0.03] text-white/75 border-white/12 hover:border-white/30'
                }`}
              >
                <div className="flex items-center justify-between gap-1 text-[11px] font-mono">
                  <span className={selected ? 'text-[#C27D16] font-semibold' : 'text-[#E5A13A]'}>
                    Day 0{sutra.day}
                  </span>
                  {done && (
                    <CheckCircle2
                      className={`w-3.5 h-3.5 shrink-0 ${
                        selected ? 'text-[#269B72]' : 'text-[#269B72]'
                      }`}
                    />
                  )}
                </div>
                <div
                  className={`text-xs font-semibold mt-1 line-clamp-1 ${
                    selected ? 'text-[#101827]' : 'text-white'
                  }`}
                >
                  {sutra.title.replace(/^The\s+/i, '')}
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Active Day Sutra Stage */}
      <section className="bg-white rounded-xl border border-[#172033]/10 p-6 sm:p-8 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-5 border-b border-[#172033]/8">
          <div>
            <div className="text-xs font-semibold text-[#C27D16]">
              Day {activeSutra.day} of 7 · Chanakya Niti Principle: {activeSutra.principle}
            </div>
            <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-[#101827] mt-1.5">
              {activeSutra.title}
            </h2>
          </div>

          <div className="font-mono text-xs tabular-nums shrink-0">
            {isUnraveled ? (
              <span className="inline-flex items-center gap-1.5 text-[#269B72] font-semibold">
                <CheckCircle2 className="w-4 h-4" />
                Evening Unraveled
              </span>
            ) : (
              <span className="text-[#788092]">Morning Clue Active</span>
            )}
          </div>
        </div>

        {/* Morning Clue Block */}
        <div className="rounded-xl bg-[#F8F8F6] border border-[#172033]/10 p-6 space-y-2.5">
          <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#C27D16]">
            <Sun className="w-4 h-4" />
            <span>Morning Clue</span>
          </div>
          <blockquote className="font-serif text-lg sm:text-xl text-[#101827] leading-relaxed">
            &ldquo;{activeSutra.morningClue}&rdquo;
          </blockquote>
        </div>

        {/* Student Hypothesis Input (Available before or to test intuition) */}
        {!isUnraveled && (
          <form onSubmit={handleSubmitDeduction} className="space-y-4">
            <div>
              <label
                htmlFor="sutra-deduction-input"
                className="block text-xs font-semibold text-[#101827]"
              >
                Your Engineering Deduction — What modern computer science concept solves this?
              </label>
              <textarea
                id="sutra-deduction-input"
                rows={2}
                maxLength={700}
                value={guessInput}
                onChange={(e) => setGuessInput(e.target.value)}
                disabled={evaluating}
                placeholder={activeSutra.guessPlaceholder}
                className="mt-2 w-full px-4 py-3 text-sm bg-[#F8F8F6] border border-[#172033]/15 rounded-lg focus:outline-none focus:border-[#D99A32] focus:bg-white"
              />
            </div>

            {evalError && <ErrorBanner message={evalError} />}

            <div className="flex flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                disabled={evaluating}
                onClick={handleRevealUnraveling}
                className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-[#101827] bg-[#F8F8F6] hover:bg-[#172033]/5 border border-[#172033]/15 rounded-lg transition-colors cursor-pointer"
              >
                <Eye className="w-3.5 h-3.5 text-[#C27D16]" />
                Reveal Evening Unraveling Directly
              </button>

              <button
                type="submit"
                disabled={evaluating || !guessInput.trim()}
                className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#172033] hover:bg-[#101827] disabled:opacity-45 rounded-lg transition-colors cursor-pointer"
              >
                {evaluating ? (
                  <>
                    <RefreshCw className="w-4 h-4 text-[#E5A13A] animate-spin" />
                    Verifying with Kautilya AI...
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4 text-[#E5A13A]" />
                    Verify Deduction &amp; Unravel
                  </>
                )}
              </button>
            </div>
          </form>
        )}

        {/* Evening Unraveling & Hidden Tech Concept (Revealed State) */}
        {isUnraveled && (
          <div className="space-y-5">
            {existingDeduction && (
              <div className="rounded-xl bg-[#F8F8F6] border border-[#172033]/12 p-5 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="font-semibold text-[#101827]">
                    Kautilya AI Deduction Audit · {existingDeduction.verdict}
                  </span>
                  <span
                    className={`font-mono font-semibold tabular-nums ${
                      existingDeduction.clarityScore >= 70
                        ? 'text-[#269B72]'
                        : 'text-[#C27D16]'
                    }`}
                  >
                    Clarity Score: {existingDeduction.clarityScore}/100
                  </span>
                </div>
                <p className="text-xs text-[#788092]">
                  <strong className="text-[#101827]">Your guess:</strong> &ldquo;
                  {existingDeduction.guess}&rdquo;
                </p>
                <p className="text-sm text-[#202A3A] leading-relaxed">
                  {existingDeduction.feedback}
                </p>
                {existingDeduction.engineeringBridge && (
                  <p className="text-xs text-[#788092] pt-2 border-t border-[#172033]/8">
                    <strong className="text-[#C27D16]">
                      For {workspace.profile.targetCareer}:{' '}
                    </strong>
                    {existingDeduction.engineeringBridge}
                  </p>
                )}
              </div>
            )}

            {/* Hidden Tech Concept + Evening Unraveling */}
            <div className="rounded-xl bg-[#101827] text-white p-6 sm:p-7 space-y-5">
              <div>
                <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#E5A13A]">
                  <Lightbulb className="w-4 h-4" />
                  <span>Hidden Tech Concept</span>
                </div>
                <h3 className="font-serif text-xl sm:text-2xl font-semibold text-white mt-1.5">
                  {activeSutra.hiddenConcept}
                </h3>
                <div className="mt-2 text-xs font-mono text-white/65">
                  {activeSutra.technologies.join(' · ')}
                </div>
              </div>

              <div className="pt-4 border-t border-white/12">
                <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#E5A13A] mb-1.5">
                  <Moon className="w-4 h-4" />
                  <span>Evening Unraveling</span>
                </div>
                <p className="text-sm sm:text-base text-white/90 leading-relaxed">
                  &ldquo;{activeSutra.eveningUnraveling}&rdquo;
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
              <div className="text-xs text-[#788092]">
                {activeDay < 7
                  ? `Ready for Day ${activeDay + 1}: ${DAILY_SUTRAS[activeDay].title}`
                  : 'All 7 Kautilya Sutras explored. Revisit any day below to sharpen recall.'}
              </div>
              {activeDay < 7 ? (
                <button
                  type="button"
                  onClick={() => handleSelectDay(activeDay + 1)}
                  className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-[#101827] bg-[#E5A13A] hover:bg-[#D99A32] rounded-lg transition-colors cursor-pointer"
                >
                  Continue to Day {activeDay + 1}
                  <ArrowRight className="w-4 h-4" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => handleSelectDay(1)}
                  className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#172033] hover:bg-[#101827] rounded-lg transition-colors cursor-pointer"
                >
                  Return to Day 1
                  <RotateCcw className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>
        )}
      </section>

      {/* Complete 7-Day Curriculum Ledger */}
      <section className="bg-white rounded-xl border border-[#172033]/10 p-6 sm:p-7">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 pb-4 border-b border-[#172033]/8">
          <div>
            <div className="text-xs font-semibold text-[#C27D16]">
              Complete 7-Day Sequence
            </div>
            <h2 className="font-serif text-xl font-semibold text-[#101827] mt-1">
              Statecraft-to-Systems Sutra Ledger
            </h2>
          </div>
          <span className="text-xs text-[#788092]">
            Hidden tech concepts remain veiled until you unravel each day
          </span>
        </div>

        <div className="divide-y divide-[#172033]/8 mt-2">
          {DAILY_SUTRAS.map((sutra) => {
            const done = sutraState.completedDays.includes(sutra.day);
            const isCurrent = sutra.day === activeDay;
            const deduction = sutraState.deductions[sutra.day];

            return (
              <div
                key={sutra.day}
                className="py-4 flex flex-col md:flex-row md:items-center justify-between gap-3"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-xs">
                    <span className="font-mono font-semibold text-[#C27D16]">
                      Day 0{sutra.day}
                    </span>
                    <span aria-hidden="true" className="text-[#788092]">·</span>
                    <span className="text-[#788092]">{sutra.principle}</span>
                  </div>
                  <div className="text-sm sm:text-base font-semibold text-[#101827] mt-0.5">
                    {sutra.title}
                  </div>
                  <div className="text-xs mt-1">
                    {done ? (
                      <span className="text-[#269B72] font-medium">
                        Unraveled: {sutra.hiddenConcept}
                        {deduction ? ` · AI Clarity ${deduction.clarityScore}/100` : ''}
                      </span>
                    ) : (
                      <span className="text-[#788092]">
                        Hidden Tech Concept · Awaiting Evening Unraveling
                      </span>
                    )}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => handleSelectDay(sutra.day)}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    isCurrent
                      ? 'bg-[#101827] text-white'
                      : 'bg-[#F8F8F6] text-[#101827] border border-[#172033]/12 hover:border-[#D99A32]'
                  }`}
                >
                  {isCurrent ? 'Active Sutra' : done ? 'Review Day' : `Open Day ${sutra.day}`}
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
