import React, { useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  XCircle,
  RotateCcw,
  ClipboardCheck,
  Sparkles,
} from 'lucide-react';
import { getAssessmentSkillsForCareer } from '../data/careers';
import { generateAdaptiveAssessment } from '../services/api';
import type {
  AppView,
  AssessmentAttempt,
  ExperienceLevel,
  GeneratedAssessment,
  SkillScoreRecord,
  WorkspaceState,
} from '../types';
import { ErrorBanner, LoadingPanel } from './shared/UIPrimitives';

interface SkillAssessmentViewProps {
  workspace: WorkspaceState;
  onCompleteAssessment: (attempt: AssessmentAttempt) => void;
  onNavigate: (view: AppView) => void;
}

function classifyLevel(score: number): ExperienceLevel {
  if (score >= 75) return 'Advanced';
  if (score >= 45) return 'Intermediate';
  return 'Beginner';
}

export default function SkillAssessmentView({
  workspace,
  onCompleteAssessment,
  onNavigate,
}: SkillAssessmentViewProps) {
  const targetCareer = workspace.profile.targetCareer;
  const roleSkills = getAssessmentSkillsForCareer(targetCareer);

  const [phase, setPhase] = useState<'overview' | 'running' | 'review'>('overview');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [assessment, setAssessment] = useState<GeneratedAssessment | null>(null);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [lastResult, setLastResult] = useState<AssessmentAttempt | null>(null);

  const handleStartAssessment = async () => {
    setLoading(true);
    setError('');
    try {
      const generated = await generateAdaptiveAssessment(
        workspace.profile,
        targetCareer,
        roleSkills
      );
      if (!generated.questions || generated.questions.length === 0) {
        throw new Error('Assessment returned no questions. Please retry.');
      }
      setAssessment(generated);
      setAnswers({});
      setCurrentIndex(0);
      setPhase('running');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to generate adaptive assessment.');
    } finally {
      setLoading(false);
    }
  };

  const handleSelectOption = (questionId: string, optionIdx: number) => {
    setAnswers((prev) => ({ ...prev, [questionId]: optionIdx }));
  };

  const handleSubmitAssessment = () => {
    if (!assessment) return;
    const nowIso = new Date().toISOString();
    const skillMap: Record<string, { correct: number; total: number }> = {};

    let totalCorrect = 0;
    for (const q of assessment.questions) {
      const chosen = answers[q.id];
      const isCorrect = chosen === q.correctOptionIndex;
      if (isCorrect) totalCorrect += 1;
      if (!skillMap[q.skill]) {
        skillMap[q.skill] = { correct: 0, total: 0 };
      }
      skillMap[q.skill].total += 1;
      if (isCorrect) skillMap[q.skill].correct += 1;
    }

    const skillBreakdown: SkillScoreRecord[] = Object.entries(skillMap).map(([skill, stats]) => {
      const pct = Math.round((stats.correct / Math.max(stats.total, 1)) * 100);
      // Scale partial credit smoothly when 1 question per skill: 100% -> 85% (verified strong), 0% -> 25% (needs foundation) unless multi-question
      const calibratedScore =
        stats.total === 1 ? (stats.correct === 1 ? 82 : 28) : pct;
      const prev = workspace.latestSkillScores[skill]?.score;
      return {
        skill,
        score: calibratedScore,
        level: classifyLevel(calibratedScore),
        correctCount: stats.correct,
        totalCount: stats.total,
        previousScore: prev,
        measuredAt: nowIso,
      };
    });

    const overallScore = Math.round(
      (totalCorrect / Math.max(assessment.questions.length, 1)) * 100
    );

    const attempt: AssessmentAttempt = {
      id: `attempt-${Date.now()}`,
      careerRole: targetCareer,
      completedAt: nowIso,
      overallScore,
      correctAnswers: totalCorrect,
      totalQuestions: assessment.questions.length,
      skillBreakdown,
    };

    onCompleteAssessment(attempt);
    setLastResult(attempt);
    setPhase('review');
  };

  const measuredList = Object.values(workspace.latestSkillScores);

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold text-[#C27D16]">Anvikshiki · Analytical Self-Diagnosis</p>
          <h1 className="font-serif text-2xl sm:text-3xl font-semibold text-[#101827] mt-1">
            Adaptive Skill Assessment
          </h1>
          <p className="text-sm text-[#788092] mt-1.5 max-w-2xl">
            Measure real technical competence for <strong className="text-[#101827]">{targetCareer}</strong>{' '}
            using scenario and conceptual questions generated dynamically by Gemini.
          </p>
        </div>

        {phase !== 'running' && (
          <button
            type="button"
            disabled={loading}
            onClick={handleStartAssessment}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-semibold text-[#101827] bg-[#E5A13A] hover:bg-[#D99A32] disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Sparkles className="w-4 h-4" />
            {loading
              ? 'Generating Diagnostic...'
              : measuredList.length > 0
              ? 'Take Adaptive Reassessment'
              : 'Start Diagnostic Assessment'}
          </button>
        )}
      </div>

      {error && <ErrorBanner message={error} onRetry={handleStartAssessment} />}

      {loading && (
        <LoadingPanel
          title={`Constructing your ${targetCareer} diagnostic assessment`}
          subtitle={`Adapting 8 conceptual and practical scenario questions across ${roleSkills.slice(0, 5).join(', ')} and more.`}
        />
      )}

      {/* OVERVIEW PHASE */}
      {!loading && phase === 'overview' && (
        <div className="space-y-6">
          {/* Role Competency Scope */}
          <div className="bg-white rounded-xl border border-[#172033]/10 p-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[#172033]/8">
              <div>
                <h2 className="font-serif text-lg font-semibold text-[#101827]">
                  Tested Competency Domains for {targetCareer}
                </h2>
                <p className="text-xs text-[#788092] mt-0.5">
                  8 practical &amp; conceptual questions · Beginner to Advanced difficulty · Instant skill-wise scoring
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('careers')}
                className="text-xs font-semibold text-[#C27D16] hover:text-[#101827] cursor-pointer whitespace-nowrap"
              >
                Change Target Career
              </button>
            </div>

            <div className="mt-4 grid grid-cols-2 sm:grid-cols-4 gap-3">
              {roleSkills.map((skill) => {
                const measured = workspace.latestSkillScores[skill];
                return (
                  <div
                    key={skill}
                    className="rounded-lg bg-[#F8F8F6] border border-[#172033]/8 p-3.5"
                  >
                    <div className="text-xs font-semibold text-[#101827] truncate">{skill}</div>
                    {measured ? (
                      <div className="mt-2 flex items-baseline justify-between">
                        <span className="font-mono text-lg font-semibold text-[#101827] tabular-nums">
                          {measured.score}%
                        </span>
                        <span
                          className={`text-[11px] font-medium ${
                            measured.level === 'Advanced'
                              ? 'text-[#269B72]'
                              : measured.level === 'Intermediate'
                              ? 'text-[#C27D16]'
                              : 'text-[#D85C5C]'
                          }`}
                        >
                          {measured.level}
                        </span>
                      </div>
                    ) : (
                      <div className="mt-2 text-[11px] text-[#788092]">Not yet measured</div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Current Measured Skill Profile */}
          {measuredList.length > 0 ? (
            <div className="bg-white rounded-xl border border-[#172033]/10 p-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
                <div>
                  <h2 className="font-serif text-lg font-semibold text-[#101827]">
                    Verified Skill Profile
                  </h2>
                  <p className="text-xs text-[#788092] mt-0.5">
                    Derived strictly from completed diagnostic assessments ({workspace.assessmentHistory.length} attempt{workspace.assessmentHistory.length === 1 ? '' : 's'}).
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate('skill-gap')}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#172033] hover:bg-[#101827] rounded-lg cursor-pointer whitespace-nowrap"
                >
                  Open Skill Gap Analysis
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="divide-y divide-[#172033]/8">
                {measuredList
                  .sort((a, b) => b.score - a.score)
                  .map((s) => (
                    <div key={s.skill} className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2 text-sm">
                          <span className="font-semibold text-[#101827]">{s.skill}</span>
                          <span className="text-xs text-[#788092]">· {s.level}</span>
                          {typeof s.previousScore === 'number' && s.score !== s.previousScore && (
                            <span
                              className={`text-xs font-mono tabular-nums ${
                                s.score > s.previousScore ? 'text-[#269B72]' : 'text-[#D85C5C]'
                              }`}
                            >
                              ({s.score > s.previousScore ? '+' : ''}
                              {s.score - s.previousScore}% vs prior)
                            </span>
                          )}
                        </div>
                        <div className="mt-2 h-1.5 bg-[#172033]/8 rounded-full overflow-hidden max-w-md">
                          <div
                            className="h-full rounded-full"
                            style={{
                              width: `${s.score}%`,
                              backgroundColor:
                                s.score >= 75 ? '#269B72' : s.score >= 45 ? '#D99A32' : '#D85C5C',
                            }}
                          />
                        </div>
                      </div>
                      <div className="font-mono text-base font-semibold text-[#101827] tabular-nums shrink-0">
                        {s.score}%
                      </div>
                    </div>
                  ))}
              </div>
            </div>
          ) : (
            <div className="bg-white rounded-xl border border-[#172033]/10 p-8 text-center">
              <ClipboardCheck className="w-8 h-8 text-[#D99A32] mx-auto mb-3" />
              <h3 className="font-serif text-xl font-semibold text-[#101827]">
                Establish Your Measured Baseline
              </h3>
              <p className="text-sm text-[#788092] mt-2 max-w-lg mx-auto">
                Rather than guessing your skill level, take a live 8-question technical assessment
                adapted to {targetCareer}. Your results immediately power Skill Gap Analysis and Roadmap Generation.
              </p>
              <button
                type="button"
                onClick={handleStartAssessment}
                className="mt-5 px-5 py-2.5 text-sm font-semibold text-white bg-[#172033] hover:bg-[#101827] rounded-lg cursor-pointer"
              >
                Launch Diagnostic Now
              </button>
            </div>
          )}
        </div>
      )}

      {/* RUNNING QUIZ PHASE */}
      {!loading && phase === 'running' && assessment && (
        <div className="bg-white rounded-xl border border-[#172033]/10 p-6 sm:p-8 max-w-3xl mx-auto">
          {(() => {
            const q = assessment.questions[currentIndex];
            const selectedOpt = answers[q.id];
            const answeredCount = Object.keys(answers).length;
            const total = assessment.questions.length;

            return (
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-[#172033]/10 text-xs text-[#788092]">
                  <span className="font-semibold text-[#101827]">
                    {q.skill} · {q.difficulty} · {q.questionType}
                  </span>
                  <span className="font-mono tabular-nums">
                    Question {currentIndex + 1} of {total} ({answeredCount}/{total} answered)
                  </span>
                </div>

                {/* Progress Bar */}
                <div className="mt-4 h-1.5 bg-[#172033]/8 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-[#D99A32] transition-all duration-200"
                    style={{ width: `${((currentIndex + 1) / total) * 100}%` }}
                  />
                </div>

                <h2 className="font-serif text-xl font-semibold text-[#101827] mt-6 leading-snug">
                  {q.prompt}
                </h2>

                {q.codeSnippet && q.codeSnippet.trim().length > 0 && (
                  <pre className="mt-4 p-4 rounded-lg bg-[#101827] text-white/90 font-mono text-xs overflow-x-auto leading-relaxed">
                    <code>{q.codeSnippet}</code>
                  </pre>
                )}

                <div className="mt-6 space-y-3">
                  {q.options.map((opt, idx) => {
                    const isPicked = selectedOpt === idx;
                    return (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => handleSelectOption(q.id, idx)}
                        className={`w-full text-left p-4 rounded-lg border text-sm transition-colors flex items-start gap-3 cursor-pointer ${
                          isPicked
                            ? 'bg-[#172033] text-white border-[#172033]'
                            : 'bg-[#F8F8F6] text-[#202A3A] border-[#172033]/10 hover:border-[#172033]/35'
                        }`}
                      >
                        <span
                          className={`font-mono text-xs font-semibold shrink-0 mt-0.5 ${
                            isPicked ? 'text-[#E5A13A]' : 'text-[#788092]'
                          }`}
                        >
                          {String.fromCharCode(65 + idx)}.
                        </span>
                        <span className="leading-relaxed">{opt}</span>
                      </button>
                    );
                  })}
                </div>

                <div className="mt-8 pt-5 border-t border-[#172033]/10 flex items-center justify-between gap-4">
                  <button
                    type="button"
                    disabled={currentIndex === 0}
                    onClick={() => setCurrentIndex((i) => Math.max(0, i - 1))}
                    className="px-4 py-2 text-xs font-semibold text-[#202A3A] disabled:opacity-40 cursor-pointer"
                  >
                    Previous
                  </button>

                  {currentIndex < total - 1 ? (
                    <button
                      type="button"
                      disabled={selectedOpt === undefined}
                      onClick={() => setCurrentIndex((i) => i + 1)}
                      className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#172033] hover:bg-[#101827] disabled:opacity-45 rounded-lg cursor-pointer"
                    >
                      Next Question
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={answeredCount < total}
                      onClick={handleSubmitAssessment}
                      className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-[#101827] bg-[#E5A13A] hover:bg-[#D99A32] disabled:opacity-45 rounded-lg cursor-pointer"
                    >
                      Submit &amp; Score Assessment
                      <CheckCircle2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
            );
          })()}
        </div>
      )}

      {/* REVIEW PHASE */}
      {!loading && phase === 'review' && assessment && lastResult && (
        <div className="space-y-6">
          <div className="bg-[#101827] text-white rounded-xl p-6 sm:p-7 flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div>
              <div className="text-xs font-medium text-[#E5A13A]">Diagnostic Complete · Profile Updated</div>
              <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-white mt-1">
                You scored {lastResult.overallScore}% ({lastResult.correctAnswers}/{lastResult.totalQuestions} correct)
              </h2>
              <p className="text-sm text-white/75 mt-2">
                Your verified skill scores have been saved. Proceed to AI Skill Gap Analysis to see
                exact priority gaps against {targetCareer} industry standards.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <button
                type="button"
                onClick={() => onNavigate('skill-gap')}
                className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-[#101827] bg-[#E5A13A] hover:bg-[#D99A32] rounded-lg cursor-pointer"
              >
                Run Skill Gap Analysis
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setPhase('overview')}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-medium text-white border border-white/20 hover:bg-white/5 rounded-lg cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Overview
              </button>
            </div>
          </div>

          {/* Skill Breakdown */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            {lastResult.skillBreakdown.map((s) => (
              <div key={s.skill} className="bg-white rounded-xl border border-[#172033]/10 p-4">
                <div className="text-xs font-semibold text-[#101827] truncate">{s.skill}</div>
                <div className="font-mono text-2xl font-semibold text-[#101827] tabular-nums mt-1.5">
                  {s.score}%
                </div>
                <div className="text-xs text-[#788092] mt-0.5">{s.level}</div>
              </div>
            ))}
          </div>

          {/* Detailed Question Review */}
          <div className="bg-white rounded-xl border border-[#172033]/10 p-6 space-y-5">
            <h3 className="font-serif text-lg font-semibold text-[#101827]">
              Question-by-Question Technical Feedback
            </h3>
            <div className="divide-y divide-[#172033]/10">
              {assessment.questions.map((q, idx) => {
                const chosen = answers[q.id];
                const isRight = chosen === q.correctOptionIndex;
                return (
                  <div key={q.id} className="py-4 first:pt-0 last:pb-0">
                    <div className="flex items-start gap-3">
                      {isRight ? (
                        <CheckCircle2 className="w-4 h-4 text-[#269B72] shrink-0 mt-1" />
                      ) : (
                        <XCircle className="w-4 h-4 text-[#D85C5C] shrink-0 mt-1" />
                      )}
                      <div className="min-w-0 flex-1">
                        <div className="text-xs text-[#788092]">
                          Q{idx + 1} · {q.skill} · {q.difficulty}
                        </div>
                        <div className="text-sm font-semibold text-[#101827] mt-0.5">{q.prompt}</div>
                        <div className="mt-2 text-xs space-y-1">
                          <div className={isRight ? 'text-[#269B72]' : 'text-[#D85C5C]'}>
                            Your answer: {q.options[chosen] ?? 'Not answered'}
                          </div>
                          {!isRight && (
                            <div className="text-[#269B72] font-medium">
                              Correct answer: {q.options[q.correctOptionIndex]}
                            </div>
                          )}
                          <p className="text-[#788092] leading-relaxed pt-1">{q.explanation}</p>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
