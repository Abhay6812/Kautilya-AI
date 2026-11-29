import React, { useEffect, useRef, useState } from 'react';
import {
  Sparkles,
  RefreshCw,
  Send,
  Eye,
  EyeOff,
  CheckCircle2,
  AlertTriangle,
  ArrowRight,
  RotateCcw,
} from 'lucide-react';
import { CAREER_ROLE_OPTIONS } from '../data/careers';
import { evaluateInterviewAnswer, generateInterviewQuestions } from '../services/api';
import type {
  ExperienceLevel,
  InterviewCategory,
  InterviewEvaluation,
  InterviewQuestionItem,
  MockInterviewTurn,
  WorkspaceState,
} from '../types';
import { ErrorBanner, LoadingPanel } from './shared/UIPrimitives';

interface InterviewPrepViewProps {
  workspace: WorkspaceState;
  initialMode?: 'practice' | 'mock';
  autoStartMock?: boolean;
  onConsumeAutoStart?: () => void;
  onRecordInterviewCompletion: (averageScore: number, category: InterviewCategory, role: string) => void;
}

const CATEGORIES: InterviewCategory[] = [
  'Technical Interview',
  'Coding Interview',
  'HR Interview',
  'Behavioural Interview',
  'Project Discussion',
];

const ROLE_CHOICES = CAREER_ROLE_OPTIONS.filter((r) => r !== 'Other');

export default function InterviewPrepView({
  workspace,
  initialMode = 'practice',
  autoStartMock = false,
  onConsumeAutoStart,
  onRecordInterviewCompletion,
}: InterviewPrepViewProps) {
  const [mode, setMode] = useState<'practice' | 'mock'>(initialMode);
  const autoStartTriggeredRef = useRef(false);
  const [role, setRole] = useState(workspace.profile.targetCareer);
  const [experienceLevel, setExperienceLevel] = useState<ExperienceLevel>(
    workspace.profile.experienceLevel
  );
  const [category, setCategory] = useState<InterviewCategory>('Technical Interview');

  // Practice mode state
  const [questions, setQuestions] = useState<InterviewQuestionItem[]>([]);
  const [loadingQuestions, setLoadingQuestions] = useState(false);
  const [practiceError, setPracticeError] = useState('');
  const [revealedModels, setRevealedModels] = useState<Record<string, boolean>>({});
  const [draftAnswers, setDraftAnswers] = useState<Record<string, string>>({});
  const [evaluations, setEvaluations] = useState<Record<string, InterviewEvaluation>>({});
  const [evaluatingId, setEvaluatingId] = useState<string | null>(null);

  // Live Mock Interview mode state
  const [mockActive, setMockActive] = useState(false);
  const [mockCurrentQuestion, setMockCurrentQuestion] = useState('');
  const [mockAnswer, setMockAnswer] = useState('');
  const [mockTurns, setMockTurns] = useState<MockInterviewTurn[]>([]);
  const [mockLoading, setMockLoading] = useState(false);
  const [mockError, setMockError] = useState('');
  const [mockFinished, setMockFinished] = useState(false);

  const handleGenerateQuestions = async () => {
    setLoadingQuestions(true);
    setPracticeError('');
    try {
      const res = await generateInterviewQuestions({
        role,
        experienceLevel,
        category,
        profile: workspace.profile,
      });
      setQuestions(res.questions || []);
      setRevealedModels({});
      setEvaluations({});
    } catch (err) {
      setPracticeError(err instanceof Error ? err.message : 'Unable to generate interview questions.');
    } finally {
      setLoadingQuestions(false);
    }
  };

  const handleEvaluatePractice = async (q: InterviewQuestionItem) => {
    const ans = (draftAnswers[q.id] || '').trim();
    if (!ans) return;
    setEvaluatingId(q.id);
    setPracticeError('');
    try {
      const evalRes = await evaluateInterviewAnswer({
        role,
        category,
        experienceLevel,
        question: q.question,
        studentAnswer: ans,
      });
      setEvaluations((prev) => ({ ...prev, [q.id]: evalRes }));
      onRecordInterviewCompletion(evalRes.score, category, role);
    } catch (err) {
      setPracticeError(err instanceof Error ? err.message : 'Unable to evaluate answer.');
    } finally {
      setEvaluatingId(null);
    }
  };

  const handleStartMock = async () => {
    setMockLoading(true);
    setMockError('');
    setMockTurns([]);
    setMockFinished(false);
    setMockAnswer('');
    try {
      const res = await generateInterviewQuestions({
        role,
        experienceLevel,
        category,
        profile: workspace.profile,
      });
      const firstQ = res.questions?.[0]?.question;
      if (!firstQ) throw new Error('Could not initialize mock interview question.');
      setMockCurrentQuestion(firstQ);
      setMockActive(true);
    } catch (err) {
      setMockError(err instanceof Error ? err.message : 'Unable to start mock interview.');
    } finally {
      setMockLoading(false);
    }
  };

  useEffect(() => {
    if (autoStartMock && !autoStartTriggeredRef.current) {
      autoStartTriggeredRef.current = true;
      setMode('mock');
      onConsumeAutoStart?.();
      void handleStartMock();
    }
  }, [autoStartMock]);

  const handleSubmitMockTurn = async (e: React.FormEvent) => {
    e.preventDefault();
    const ans = mockAnswer.trim();
    if (!ans || mockLoading) return;

    const turnNumber = mockTurns.length + 1;
    setMockLoading(true);
    setMockError('');
    try {
      const evalRes = await evaluateInterviewAnswer({
        role,
        category,
        experienceLevel,
        question: mockCurrentQuestion,
        studentAnswer: ans,
        mockTurnNumber: turnNumber,
      });

      const updatedTurns: MockInterviewTurn[] = [
        ...mockTurns,
        {
          turnNumber,
          question: mockCurrentQuestion,
          answer: ans,
          evaluation: evalRes,
        },
      ];
      setMockTurns(updatedTurns);
      setMockAnswer('');

      if (turnNumber >= 5) {
        setMockFinished(true);
        const avg = Math.round(
          updatedTurns.reduce((s, t) => s + t.evaluation.score, 0) / updatedTurns.length
        );
        onRecordInterviewCompletion(avg, category, role);
      } else {
        setMockCurrentQuestion(evalRes.nextMockQuestion || 'Walk me through a challenging technical tradeoff you solved recently.');
      }
    } catch (err) {
      setMockError(err instanceof Error ? err.message : 'Evaluation failed. Please retry.');
    } finally {
      setMockLoading(false);
    }
  };

  const mockAverage =
    mockTurns.length > 0
      ? Math.round(mockTurns.reduce((s, t) => s + t.evaluation.score, 0) / mockTurns.length)
      : 0;

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold text-[#C27D16]">Kriya · Interview Execution</p>
          <h1 className="font-serif text-2xl sm:text-3xl font-semibold text-[#101827] mt-1">
            AI Interview Preparation Studio
          </h1>
          <p className="text-sm text-[#788092] mt-1.5 max-w-2xl">
            Practice targeted interview questions with model answers and AI scoring, or enter Live
            Mock Interview mode for one-question-at-a-time rigorous evaluation.
          </p>
        </div>

        {/* Mode Segmented Switch */}
        <div className="flex items-center p-1 bg-[#172033]/5 rounded-lg shrink-0">
          <button
            type="button"
            onClick={() => setMode('practice')}
            className={`px-4 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
              mode === 'practice'
                ? 'bg-white text-[#101827] shadow-sm'
                : 'text-[#788092] hover:text-[#101827]'
            }`}
          >
            Question Bank &amp; Practice
          </button>
          <button
            type="button"
            onClick={() => setMode('mock')}
            className={`px-4 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
              mode === 'mock'
                ? 'bg-white text-[#101827] shadow-sm'
                : 'text-[#788092] hover:text-[#101827]'
            }`}
          >
            Live Mock Interview
          </button>
        </div>
      </div>

      {/* Configuration Bar */}
      <div className="bg-white rounded-xl border border-[#172033]/10 p-5 grid grid-cols-1 md:grid-cols-12 gap-4 items-end">
        <div className="md:col-span-4">
          <label className="block text-xs font-semibold text-[#202A3A] mb-1.5">Target Role</label>
          <select
            value={ROLE_CHOICES.includes(role) ? role : workspace.profile.targetCareer}
            onChange={(e) => setRole(e.target.value)}
            className="w-full px-3 py-2 text-sm bg-white border border-[#172033]/15 rounded-lg focus:outline-none focus:border-[#D99A32]"
          >
            {!ROLE_CHOICES.includes(workspace.profile.targetCareer) && (
              <option value={workspace.profile.targetCareer}>{workspace.profile.targetCareer}</option>
            )}
            {ROLE_CHOICES.map((r) => (
              <option key={r} value={r}>
                {r}
              </option>
            ))}
          </select>
        </div>

        <div className="md:col-span-2">
          <label className="block text-xs font-semibold text-[#202A3A] mb-1.5">Level</label>
          <select
            value={experienceLevel}
            onChange={(e) => setExperienceLevel(e.target.value as ExperienceLevel)}
            className="w-full px-3 py-2 text-sm bg-white border border-[#172033]/15 rounded-lg focus:outline-none focus:border-[#D99A32]"
          >
            <option value="Beginner">Beginner</option>
            <option value="Intermediate">Intermediate</option>
            <option value="Advanced">Advanced</option>
          </select>
        </div>

        <div className="md:col-span-3">
          <label className="block text-xs font-semibold text-[#202A3A] mb-1.5">
            Interview Category
          </label>
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value as InterviewCategory)}
            className="w-full px-3 py-2 text-sm bg-white border border-[#172033]/15 rounded-lg focus:outline-none focus:border-[#D99A32]"
          >
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>

        <div className="md:col-span-3">
          {mode === 'practice' ? (
            <button
              type="button"
              disabled={loadingQuestions}
              onClick={handleGenerateQuestions}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-[#101827] bg-[#E5A13A] hover:bg-[#D99A32] disabled:opacity-60 rounded-lg cursor-pointer"
            >
              {loadingQuestions ? (
                <RefreshCw className="w-4 h-4 animate-spin" />
              ) : (
                <Sparkles className="w-4 h-4" />
              )}
              {loadingQuestions ? 'Generating...' : 'Generate Questions'}
            </button>
          ) : (
            <button
              type="button"
              disabled={mockLoading}
              onClick={handleStartMock}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-[#172033] hover:bg-[#101827] disabled:opacity-60 rounded-lg cursor-pointer"
            >
              {mockActive ? (
                <>
                  <RotateCcw className="w-4 h-4" />
                  Restart Mock (5 Qs)
                </>
              ) : (
                <>
                  Start Live Mock
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          )}
        </div>
      </div>

      {/* PRACTICE MODE */}
      {mode === 'practice' && (
        <div className="space-y-6">
          {practiceError && <ErrorBanner message={practiceError} onRetry={handleGenerateQuestions} />}

          {loadingQuestions ? (
            <LoadingPanel
              title={`Preparing ${category} questions for ${role}`}
              subtitle="Calibrating difficulty, expected technical points, and model answers to your level."
            />
          ) : questions.length === 0 ? (
            <div className="bg-white rounded-xl border border-[#172033]/10 p-10 text-center max-w-2xl mx-auto">
              <h2 className="font-serif text-xl font-semibold text-[#101827]">
                Generate Role-Specific Interview Questions
              </h2>
              <p className="text-sm text-[#788092] mt-2 leading-relaxed">
                Select your target role, experience level, and interview category above, then click
                Generate Questions to practice answering and receive structured Gemini feedback.
              </p>
              <button
                type="button"
                onClick={handleGenerateQuestions}
                className="mt-5 px-5 py-2.5 text-sm font-semibold text-white bg-[#172033] hover:bg-[#101827] rounded-lg cursor-pointer"
              >
                Generate 5 {category} Questions
              </button>
            </div>
          ) : (
            <div className="space-y-5">
              {questions.map((q, idx) => {
                const evaluation = evaluations[q.id];
                const isRevealed = Boolean(revealedModels[q.id]);

                return (
                  <article
                    key={q.id}
                    className="bg-white rounded-xl border border-[#172033]/10 p-6 space-y-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#788092]">
                      <span className="font-mono font-semibold text-[#C27D16]">
                        Question 0{idx + 1} · {q.focusArea}
                      </span>
                      <span>{q.difficulty}</span>
                    </div>

                    <h3 className="font-serif text-lg font-semibold text-[#101827] leading-snug">
                      {q.question}
                    </h3>

                    <div>
                      <label className="block text-xs font-semibold text-[#202A3A] mb-1.5">
                        Write Your Answer for AI Evaluation
                      </label>
                      <textarea
                        rows={3}
                        value={draftAnswers[q.id] || ''}
                        onChange={(e) =>
                          setDraftAnswers((prev) => ({ ...prev, [q.id]: e.target.value }))
                        }
                        placeholder="Structure your reasoning clearly with concrete mechanisms, tradeoffs, or examples..."
                        className="w-full px-3.5 py-2.5 text-sm bg-[#F8F8F6] border border-[#172033]/15 rounded-lg focus:outline-none focus:border-[#D99A32] focus:bg-white"
                      />
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <button
                        type="button"
                        disabled={evaluatingId === q.id || !(draftAnswers[q.id] || '').trim()}
                        onClick={() => handleEvaluatePractice(q)}
                        className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-[#172033] hover:bg-[#101827] disabled:opacity-50 rounded-lg cursor-pointer"
                      >
                        {evaluatingId === q.id ? 'Evaluating Answer...' : 'Evaluate My Answer'}
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          setRevealedModels((prev) => ({ ...prev, [q.id]: !prev[q.id] }))
                        }
                        className="inline-flex items-center gap-1.5 text-xs font-medium text-[#788092] hover:text-[#101827] cursor-pointer"
                      >
                        {isRevealed ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                        {isRevealed ? 'Hide Model Answer' : 'View Model Answer'}
                      </button>
                    </div>

                    {isRevealed && (
                      <div className="rounded-lg bg-[#F8F8F6] border border-[#172033]/10 p-4 space-y-2.5 text-xs">
                        <div>
                          <div className="font-semibold text-[#101827] mb-1">
                            Key Points Interviewers Expect
                          </div>
                          <ul className="list-disc pl-4 space-y-1 text-[#788092]">
                            {q.keyPointsExpected.map((kp, i) => (
                              <li key={i}>{kp}</li>
                            ))}
                          </ul>
                        </div>
                        <div className="pt-2 border-t border-[#172033]/8">
                          <div className="font-semibold text-[#101827] mb-1">Model Answer</div>
                          <p className="text-[#202A3A] leading-relaxed">{q.modelAnswer}</p>
                        </div>
                      </div>
                    )}

                    {evaluation && <EvaluationCard evaluation={evaluation} />}
                  </article>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* LIVE MOCK INTERVIEW MODE */}
      {mode === 'mock' && (
        <div className="space-y-6">
          {mockError && <ErrorBanner message={mockError} onRetry={mockActive ? undefined : handleStartMock} />}

          {!mockActive && !mockLoading && (
            <div className="bg-[#101827] text-white rounded-xl p-8 max-w-3xl mx-auto">
              <div className="text-xs font-medium text-[#E5A13A]">5-Turn Adaptive Mock Interview</div>
              <h2 className="font-serif text-2xl font-semibold text-white mt-2">
                Simulated {category} for {role}
              </h2>
              <p className="text-sm text-white/75 mt-2.5 leading-relaxed">
                Kautilya will ask one question at a time, score your response from 0 to 100, point
                out specific technical or structural weaknesses, provide an improved answer, and
                probe deeper on the next turn.
              </p>
              <button
                type="button"
                onClick={handleStartMock}
                className="mt-6 inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-[#101827] bg-[#E5A13A] hover:bg-[#D99A32] rounded-lg cursor-pointer"
              >
                Begin Mock Interview
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          )}

          {mockLoading && !mockActive && (
            <LoadingPanel
              title="Initializing your live mock interviewer"
              subtitle={`Preparing your opening ${category} question for ${role}.`}
            />
          )}

          {mockActive && (
            <div className="space-y-5 max-w-4xl mx-auto">
              {/* Completed Turns */}
              {mockTurns.map((turn) => (
                <div
                  key={turn.turnNumber}
                  className="bg-white rounded-xl border border-[#172033]/10 p-6 space-y-4"
                >
                  <div className="flex items-center justify-between text-xs text-[#788092]">
                    <span className="font-mono font-semibold text-[#101827]">
                      Turn 0{turn.turnNumber} of 05
                    </span>
                    <span className="font-mono font-semibold text-[#C27D16] tabular-nums">
                      Score: {turn.evaluation.score}/100 · {turn.evaluation.verdict}
                    </span>
                  </div>
                  <div className="text-sm font-semibold text-[#101827]">{turn.question}</div>
                  <div className="rounded-lg bg-[#172033]/[0.03] p-3.5 text-xs text-[#202A3A] leading-relaxed">
                    <span className="font-semibold text-[#788092] block mb-1">Your Response:</span>
                    {turn.answer}
                  </div>
                  <EvaluationCard evaluation={turn.evaluation} />
                </div>
              ))}

              {/* Active Prompt OR Summary */}
              {mockFinished ? (
                <div className="bg-[#101827] text-white rounded-xl p-7 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
                  <div>
                    <div className="text-xs text-[#E5A13A] font-medium">
                      Mock Interview Complete · Logged to Progress Dashboard
                    </div>
                    <h2 className="font-serif text-2xl font-semibold text-white mt-1">
                      Average Performance: {mockAverage} / 100
                    </h2>
                    <p className="text-sm text-white/75 mt-1.5">
                      Review the improvement recommendations on each turn above, then run another
                      round in a different category to broaden interview readiness.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleStartMock}
                    className="px-5 py-2.5 text-sm font-semibold text-[#101827] bg-[#E5A13A] hover:bg-[#D99A32] rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Start New Mock Round
                  </button>
                </div>
              ) : (
                <form
                  onSubmit={handleSubmitMockTurn}
                  className="bg-white rounded-xl border border-[#D99A32]/40 p-6 space-y-4"
                >
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-mono font-semibold text-[#C27D16] tabular-nums">
                      Interviewer Question 0{mockTurns.length + 1} of 05
                    </span>
                    <span className="text-[#788092]">{category}</span>
                  </div>
                  <h3 className="font-serif text-xl font-semibold text-[#101827] leading-snug">
                    {mockCurrentQuestion}
                  </h3>
                  <textarea
                    rows={4}
                    value={mockAnswer}
                    onChange={(e) => setMockAnswer(e.target.value)}
                    disabled={mockLoading}
                    placeholder="Type your response as you would speak it in a live interview..."
                    className="w-full px-4 py-3 text-sm bg-[#F8F8F6] border border-[#172033]/15 rounded-lg focus:outline-none focus:border-[#D99A32] focus:bg-white"
                  />
                  <div className="flex items-center justify-end gap-3">
                    <button
                      type="submit"
                      disabled={mockLoading || !mockAnswer.trim()}
                      className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#172033] hover:bg-[#101827] disabled:opacity-50 rounded-lg cursor-pointer"
                    >
                      <Send className="w-4 h-4" />
                      {mockLoading ? 'Evaluating Response...' : 'Submit Answer'}
                    </button>
                  </div>
                </form>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function EvaluationCard({ evaluation }: { evaluation: InterviewEvaluation }) {
  return (
    <div className="rounded-lg bg-[#F8F8F6] border border-[#172033]/10 p-4 space-y-3 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-[#172033]/8">
        <span className="font-semibold text-[#101827]">Kautilya Evaluation Feedback</span>
        <span
          className={`font-mono font-semibold tabular-nums ${
            evaluation.score >= 75
              ? 'text-[#269B72]'
              : evaluation.score >= 50
              ? 'text-[#C27D16]'
              : 'text-[#D85C5C]'
          }`}
        >
          {evaluation.score}/100 · {evaluation.verdict}
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <div className="flex items-center gap-1.5 font-semibold text-[#269B72] mb-1">
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>What Worked</span>
          </div>
          <ul className="list-disc pl-4 space-y-1 text-[#202A3A]">
            {evaluation.strengths.map((s, i) => (
              <li key={i}>{s}</li>
            ))}
          </ul>
        </div>
        <div>
          <div className="flex items-center gap-1.5 font-semibold text-[#D85C5C] mb-1">
            <AlertTriangle className="w-3.5 h-3.5" />
            <span>Gaps to Fix</span>
          </div>
          <ul className="list-disc pl-4 space-y-1 text-[#202A3A]">
            {evaluation.gaps.map((g, i) => (
              <li key={i}>{g}</li>
            ))}
          </ul>
        </div>
      </div>

      <div className="pt-2 border-t border-[#172033]/8">
        <div className="font-semibold text-[#101827] mb-1">Improvement Recommendations</div>
        <ul className="list-disc pl-4 space-y-1 text-[#788092]">
          {evaluation.improvements.map((imp, i) => (
            <li key={i}>{imp}</li>
          ))}
        </ul>
      </div>

      <div className="pt-2 border-t border-[#172033]/8">
        <div className="font-semibold text-[#101827] mb-1">Refined Strong Answer</div>
        <p className="text-[#202A3A] leading-relaxed">{evaluation.refinedModelAnswer}</p>
      </div>
    </div>
  );
}
