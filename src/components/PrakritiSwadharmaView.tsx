import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Brain,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Code2,
  Compass,
  Copy,
  Check,
  Cpu,
  Layers,
  RefreshCw,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import {
  ResponsiveContainer,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  Radar,
  Tooltip,
} from 'recharts';
import type {
  AppView,
  LearningRoadmap,
  PrakritiArchetype,
  PrakritiScenarioAnswer,
  PrakritiSwadharmaDiagnosis,
  SkillGapAnalysis,
  WorkspaceState,
} from '../types';
import {
  generateLearningRoadmap,
  generateSkillGapAnalysis,
  normalizeRoadmapResponse,
  runPrakritiSwadharmaEngine,
} from '../services/api';
import { ErrorBanner, LoadingPanel } from './shared/UIPrimitives';

interface PrakritiSwadharmaViewProps {
  workspace: WorkspaceState;
  onSaveDiagnosis: (diagnosis: PrakritiSwadharmaDiagnosis) => void;
  onConfirmSwadharmaStrategy: (params: {
    targetRole: string;
    skillGap: SkillGapAnalysis;
    roadmap: LearningRoadmap;
  }) => void;
  onNavigate: (view: AppView) => void;
}

interface ScenarioOption {
  letter: 'A' | 'B' | 'C';
  archetype: PrakritiArchetype;
  instinctLabel: string;
  text: string;
}

interface ScenarioDefinition {
  id: string;
  title: string;
  prompt: string;
  options: ScenarioOption[];
}

const STRATEGIC_SCENARIOS: ScenarioDefinition[] = [
  {
    id: 'peak-crash',
    title: 'Scenario 01 · Peak Traffic Outage',
    prompt: 'A major platform crashes during a peak traffic sale. What is your immediate instinct?',
    options: [
      {
        letter: 'A',
        archetype: 'Anvikshiki',
        instinctLabel: 'Analytical Root-Cause',
        text: 'Analyze server logs and traffic metrics to find the mathematical root cause of the bottleneck.',
      },
      {
        letter: 'B',
        archetype: 'Srishti',
        instinctLabel: 'User-First Product Flow',
        text: 'Design a sleek fallback maintenance page and smooth user notification flow so customers stay calm.',
      },
      {
        letter: 'C',
        archetype: 'Kriya',
        instinctLabel: 'Operational Stabilization',
        text: 'Spin up emergency cloud auto-scaling instances and enforce security firewalls to stabilize uptime immediately.',
      },
    ],
  },
  {
    id: 'ai-feature-launch',
    title: 'Scenario 02 · 6-Week Product Launch',
    prompt: 'Your team has 6 weeks to ship a new AI-assisted learning feature for 50,000 students. Where do you gravitate first?',
    options: [
      {
        letter: 'A',
        archetype: 'Anvikshiki',
        instinctLabel: 'Evaluation & Logic',
        text: 'Design the evaluation benchmark, retrieval logic, and quantitative accuracy metrics before training or prompting.',
      },
      {
        letter: 'B',
        archetype: 'Srishti',
        instinctLabel: 'Interactive Prototyping',
        text: 'Sketch the interactive user journey and build a working end-to-end prototype students can test this week.',
      },
      {
        letter: 'C',
        archetype: 'Kriya',
        instinctLabel: 'Scale & Safeguards',
        text: 'Architect rate limits, caching, API latency budgets, and automated CI/CD checks so launch day cannot fail.',
      },
    ],
  },
  {
    id: 'legacy-codebase',
    title: 'Scenario 03 · Inheriting a Sluggish System',
    prompt: 'You inherit a slow, aging engineering platform with rising complaints. What excites you most to fix first?',
    options: [
      {
        letter: 'A',
        archetype: 'Anvikshiki',
        instinctLabel: 'Algorithmic Efficiency',
        text: 'Profile query complexity, algorithmic inefficiencies, and data bottlenecks to cut compute cost dramatically.',
      },
      {
        letter: 'B',
        archetype: 'Srishti',
        instinctLabel: 'Workflow & Architecture',
        text: 'Redesign confusing user workflows and rebuild a cohesive, responsive product experience end-to-end.',
      },
      {
        letter: 'C',
        archetype: 'Kriya',
        instinctLabel: 'Reliability & Security',
        text: 'Eliminate single points of failure, harden authentication & observability, and automate zero-downtime rollbacks.',
      },
    ],
  },
];

const FOUNDATION_PILLARS = [
  {
    principle: 'Prakriti',
    sanskritNote: 'Innate Nature',
    translation: 'Cognitive Style & Problem-Solving Wiring',
    evaluates: 'Is the student driven by abstract logic, visual creation, or operational stability?',
  },
  {
    principle: 'Swadharma',
    sanskritNote: 'True Career Path',
    translation: 'Optimal Tech Role Alignment',
    evaluates: 'Which high-demand tech role matches their natural strengths for minimal burnout?',
  },
  {
    principle: 'Atmabala',
    sanskritNote: 'Self-Strength',
    translation: 'Baseline Skill Gap Analysis',
    evaluates: 'Where does the student currently stand vs. what industry benchmarks demand?',
  },
];

const ARCHETYPES_SPEC: Array<{
  key: PrakritiArchetype;
  title: string;
  subtitle: string;
  icon: React.ComponentType<{ className?: string }>;
  traits: string;
  roles: string[];
}> = [
  {
    key: 'Anvikshiki',
    title: 'ANVIKSHIKI',
    subtitle: 'The Logical Strategist',
    icon: Brain,
    traits: 'High mathematical curiosity, abstract logic, data-driven analysis.',
    roles: ['AI/ML Engineer', 'Data Scientist', 'System Architect', 'Quantitative Developer'],
  },
  {
    key: 'Srishti',
    title: 'SRISHTI',
    subtitle: 'The Product Architect',
    icon: Layers,
    traits: 'Visual reasoning, user empathy, rapid prototyping, end-to-end product creation.',
    roles: ['Full-Stack Developer', 'Frontend Specialist', 'Mobile App Developer', 'Technical Product Manager'],
  },
  {
    key: 'Kriya',
    title: 'KRIYA',
    subtitle: 'The Systems Executor',
    icon: ShieldCheck,
    traits: 'Attention to detail, reliability, security, scale, operational performance.',
    roles: ['DevOps / Cloud Engineer', 'Cybersecurity Analyst', 'Site Reliability Engineer (SRE)', 'Database Administrator'],
  },
];

export default function PrakritiSwadharmaView({
  workspace,
  onSaveDiagnosis,
  onConfirmSwadharmaStrategy,
  onNavigate,
}: PrakritiSwadharmaViewProps) {
  const existingDiagnosis = workspace.prakritiDiagnosis ?? null;

  // Toggle between assessment input (Step 1) and results/confirmation (Step 2 & 3)
  const [showAssessment, setShowAssessment] = useState<boolean>(!existingDiagnosis);

  // Step 1 form state — prefill from prior diagnosis if retaking
  const [selections, setSelections] = useState<Record<string, 'A' | 'B' | 'C'>>(() => {
    const initial: Record<string, 'A' | 'B' | 'C'> = {};
    if (existingDiagnosis?.scenarioResponses) {
      for (const resp of existingDiagnosis.scenarioResponses) {
        initial[resp.scenarioId] = resp.selectedOption;
      }
    }
    return initial;
  });
  const [reflection, setReflection] = useState<string>(existingDiagnosis?.reflection || '');
  const [diagnosing, setDiagnosing] = useState(false);
  const [diagnoseError, setDiagnoseError] = useState('');

  // Step 2 & 3 state
  const [selectedTargetRole, setSelectedTargetRole] = useState<string>(
    existingDiagnosis?.swadharma_alignment.target_role || workspace.profile.targetCareer
  );
  const [showJsonInspector, setShowJsonInspector] = useState(false);
  const [copiedJson, setCopiedJson] = useState(false);

  // Step 3 automated pipeline state
  const [automationStage, setAutomationStage] = useState<'idle' | 'locking' | 'gap' | 'roadmap'>('idle');
  const [automationError, setAutomationError] = useState('');

  const allScenariosAnswered = STRATEGIC_SCENARIOS.every((s) => Boolean(selections[s.id]));
  const answeredCount = STRATEGIC_SCENARIOS.filter((s) => Boolean(selections[s.id])).length;

  const radarData = useMemo(() => {
    if (!existingDiagnosis) return [];
    const { anvikshiki, srishti, kriya } = existingDiagnosis.prakriti_profile.scores;
    return [
      { archetype: 'Anvikshiki (Logic)', score: anvikshiki, fullMark: 100 },
      { archetype: 'Srishti (Product)', score: srishti, fullMark: 100 },
      { archetype: 'Kriya (Systems)', score: kriya, fullMark: 100 },
    ];
  }, [existingDiagnosis]);

  const engineJsonString = useMemo(() => {
    if (!existingDiagnosis) return '';
    return JSON.stringify(
      {
        prakriti_profile: existingDiagnosis.prakriti_profile,
        swadharma_alignment: existingDiagnosis.swadharma_alignment,
        atmabala_gap_analysis: existingDiagnosis.atmabala_gap_analysis,
      },
      null,
      2
    );
  }, [existingDiagnosis]);

  const handleRunEngine = async () => {
    if (!allScenariosAnswered || diagnosing) return;
    setDiagnosing(true);
    setDiagnoseError('');

    const scenarioResponses: PrakritiScenarioAnswer[] = STRATEGIC_SCENARIOS.map((sc) => {
      const chosenLetter = selections[sc.id];
      const option = sc.options.find((o) => o.letter === chosenLetter) || sc.options[0];
      return {
        scenarioId: sc.id,
        scenarioPrompt: sc.prompt,
        selectedOption: option.letter,
        mappedArchetype: option.archetype,
        optionText: option.text,
      };
    });

    try {
      const measuredSkills = Object.values(workspace.latestSkillScores);
      const res = await runPrakritiSwadharmaEngine({
        profile: workspace.profile,
        scenarioResponses,
        reflection: reflection.trim() || undefined,
        measuredSkills,
      });

      const fullDiagnosis: PrakritiSwadharmaDiagnosis = {
        ...res,
        scenarioResponses,
        reflection: reflection.trim() || undefined,
        generatedAt: new Date().toISOString(),
      };

      onSaveDiagnosis(fullDiagnosis);
      setSelectedTargetRole(res.swadharma_alignment.target_role);
      setShowAssessment(false);
    } catch (err) {
      setDiagnoseError(
        err instanceof Error ? err.message : 'Unable to run the Prakriti-Swadharma diagnostic right now.'
      );
    } finally {
      setDiagnosing(false);
    }
  };

  const handleConfirmAndAutoGenerate = async () => {
    const roleToLock =
      selectedTargetRole.trim() ||
      existingDiagnosis?.swadharma_alignment.target_role ||
      workspace.profile.targetCareer;
    if (!roleToLock || automationStage !== 'idle') return;

    setAutomationError('');
    setAutomationStage('locking');

    const updatedProfile = {
      ...workspace.profile,
      targetCareer: roleToLock,
    };
    const measuredSkills = Object.values(workspace.latestSkillScores);

    try {
      setAutomationStage('gap');
      const gapRaw = await generateSkillGapAnalysis(updatedProfile, measuredSkills);
      const skillGap: SkillGapAnalysis = {
        ...gapRaw,
        generatedAt: new Date().toISOString(),
      };

      setAutomationStage('roadmap');
      const roadmapRaw = await generateLearningRoadmap(
        updatedProfile,
        skillGap,
        updatedProfile.weeklyHours,
        updatedProfile.targetTimeline
      );
      const roadmap = normalizeRoadmapResponse(
        roadmapRaw,
        updatedProfile.weeklyHours,
        updatedProfile.targetTimeline,
        roleToLock
      );

      onConfirmSwadharmaStrategy({
        targetRole: roleToLock,
        skillGap,
        roadmap,
      });
      setAutomationStage('idle');
      onNavigate('dashboard');
    } catch (err) {
      setAutomationError(
        err instanceof Error
          ? err.message
          : 'Failed to auto-generate Skill Gap & Strategic Milestones. Please retry.'
      );
      setAutomationStage('idle');
    }
  };

  const handleCopyJson = async () => {
    if (!engineJsonString) return;
    try {
      await navigator.clipboard.writeText(engineJsonString);
      setCopiedJson(true);
      window.setTimeout(() => setCopiedJson(false), 1800);
    } catch {
      // ignore clipboard restrictions
    }
  };

  const activeStepNumber = showAssessment ? 1 : automationStage !== 'idle' ? 3 : 2;

  return (
    <div className="space-y-8">
      {/* Executive Header Banner */}
      <section className="bg-[#101827] text-white rounded-xl p-6 sm:p-8">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="max-w-3xl">
            <div className="text-xs font-semibold text-[#E5A13A]">
              Anvikshiki · Gurukul Cognitive Diagnostic
            </div>
            <h1 className="font-serif text-2xl sm:text-3xl font-semibold text-white mt-2 leading-tight">
              The Prakriti-Swadharma Alignment Engine
            </h1>
            <p className="text-sm text-white/75 mt-2.5 leading-relaxed">
              Instead of guessing a job title out of pressure or hype, Kautilya AI diagnoses how
              your mind naturally solves technical problems (<strong className="text-white">Prakriti</strong>),
              computes your lowest-burnout high-demand tech calling (<strong className="text-white">Swadharma</strong>),
              and benchmarks your baseline readiness (<strong className="text-white">Atmabala</strong>) before
              building your execution roadmap.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            {existingDiagnosis && !showAssessment && (
              <button
                type="button"
                onClick={() => {
                  setDiagnoseError('');
                  setShowAssessment(true);
                }}
                className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-white border border-white/20 hover:border-[#E5A13A] rounded-lg transition-colors cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5 text-[#E5A13A]" />
                Retake Scenario Assessment
              </button>
            )}
            {existingDiagnosis && showAssessment && (
              <button
                type="button"
                onClick={() => setShowAssessment(false)}
                className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-[#101827] bg-[#E5A13A] hover:bg-[#D99A32] rounded-lg transition-colors cursor-pointer"
              >
                View Current Diagnosis
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* 3-Step Workflow Stepper */}
        <div className="mt-7 pt-5 border-t border-white/10 grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
          {[
            { num: 1, label: 'Strategic Scenario Assessment', sub: '3 real-world instinct probes' },
            { num: 2, label: 'Swadharma Scoring & Alignment', sub: 'Triguna radar & top 2 roles' },
            { num: 3, label: 'Automated Gap & Milestones', sub: 'Auto-builds 5-phase roadmap' },
          ].map((step) => {
            const isCurrent = activeStepNumber === step.num;
            const isDone =
              (step.num === 1 && Boolean(existingDiagnosis) && !showAssessment) ||
              (step.num === 2 && automationStage !== 'idle');
            return (
              <div key={step.num} className="flex items-start gap-3">
                <span
                  className={`font-mono text-xs font-semibold tabular-nums mt-0.5 ${
                    isDone
                      ? 'text-[#269B72]'
                      : isCurrent
                      ? 'text-[#E5A13A]'
                      : 'text-white/40'
                  }`}
                >
                  0{step.num}
                </span>
                <div className="min-w-0">
                  <div
                    className={`font-semibold ${
                      isCurrent || isDone ? 'text-white' : 'text-white/55'
                    }`}
                  >
                    {step.label}
                  </div>
                  <div className="text-[11px] text-white/50 mt-0.5">{step.sub}</div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Section 1: Philosophical & Cognitive Foundation + 3 Tech Archetypes */}
      <section className="bg-white rounded-xl border border-[#172033]/10 p-6 sm:p-7 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 pb-4 border-b border-[#172033]/8">
          <div>
            <div className="text-xs font-semibold text-[#C27D16]">
              Philosophical &amp; Cognitive Foundation
            </div>
            <h2 className="font-serif text-xl font-semibold text-[#101827] mt-1">
              Triguna-Tech Mapping Architecture
            </h2>
          </div>
          <span className="text-xs text-[#788092]">
            Prakriti Diagnosis → 3 Strategic Tech Archetypes
          </span>
        </div>

        {/* 3 Ancient-to-Modern Foundation Columns */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pb-6 border-b border-[#172033]/8">
          {FOUNDATION_PILLARS.map((item) => (
            <div key={item.principle} className="space-y-1.5">
              <div className="flex items-baseline gap-2">
                <span className="font-serif text-base font-semibold text-[#101827]">
                  {item.principle}
                </span>
                <span className="text-xs text-[#C27D16] font-medium">· {item.sanskritNote}</span>
              </div>
              <div className="text-xs font-semibold text-[#202A3A]">{item.translation}</div>
              <p className="text-xs text-[#788092] leading-relaxed">{item.evaluates}</p>
            </div>
          ))}
        </div>

        {/* Triguna-Tech 3-Archetype Diagram */}
        <div>
          <div className="flex flex-col items-center mb-5">
            <div className="px-4 py-2 rounded-lg bg-[#101827] text-white text-xs font-mono tracking-wider font-semibold">
              PRAKRITI DIAGNOSIS
            </div>
            <div className="h-4 w-px bg-[#172033]/20" aria-hidden="true" />
            <div className="hidden md:block w-2/3 h-px bg-[#172033]/20" aria-hidden="true" />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {ARCHETYPES_SPEC.map((arch) => {
              const Icon = arch.icon;
              const isMatched =
                !showAssessment && existingDiagnosis?.prakriti_profile.archetype === arch.key;
              const scoreValue =
                existingDiagnosis?.prakriti_profile.scores[
                  arch.key.toLowerCase() as 'anvikshiki' | 'srishti' | 'kriya'
                ];

              return (
                <div
                  key={arch.key}
                  className={`rounded-xl border p-5 transition-colors ${
                    isMatched
                      ? 'bg-[#101827] text-white border-[#D99A32]'
                      : 'bg-[#F8F8F6] text-[#101827] border-[#172033]/10'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-2.5">
                      <Icon
                        className={`w-4 h-4 shrink-0 ${
                          isMatched ? 'text-[#E5A13A]' : 'text-[#C27D16]'
                        }`}
                      />
                      <div>
                        <div className="font-mono text-xs font-semibold tracking-wider">
                          {arch.title}
                        </div>
                        <div
                          className={`text-xs ${
                            isMatched ? 'text-[#E5A13A]' : 'text-[#788092]'
                          }`}
                        >
                          {arch.subtitle}
                        </div>
                      </div>
                    </div>

                    {typeof scoreValue === 'number' && !showAssessment && (
                      <span
                        className={`font-mono text-sm font-semibold tabular-nums ${
                          isMatched ? 'text-[#E5A13A]' : 'text-[#101827]'
                        }`}
                      >
                        {scoreValue}/100
                      </span>
                    )}
                  </div>

                  <p
                    className={`text-xs leading-relaxed mt-3 ${
                      isMatched ? 'text-white/80' : 'text-[#788092]'
                    }`}
                  >
                    {arch.traits}
                  </p>

                  <div
                    className={`mt-4 pt-3 border-t text-[11px] leading-relaxed ${
                      isMatched
                        ? 'border-white/12 text-white/75'
                        : 'border-[#172033]/10 text-[#202A3A]'
                    }`}
                  >
                    <span
                      className={`font-semibold ${
                        isMatched ? 'text-[#E5A13A]' : 'text-[#101827]'
                      }`}
                    >
                      Matched Swadharma:{' '}
                    </span>
                    {arch.roles.join(' · ')}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* STEP 1: Strategic Scenario Assessment */}
      {showAssessment && (
        <section className="bg-white rounded-xl border border-[#172033]/10 p-6 sm:p-7 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 pb-4 border-b border-[#172033]/8">
            <div>
              <div className="text-xs font-semibold text-[#C27D16]">
                Step 1 · Strategic Scenario Assessment
              </div>
              <h2 className="font-serif text-xl sm:text-2xl font-semibold text-[#101827] mt-1">
                How Does Your Mind Respond Under Engineering Pressure?
              </h2>
              <p className="text-xs text-[#788092] mt-1">
                Choose the instinct that genuinely pulls your attention first—not what sounds most impressive.
              </p>
            </div>
            <div className="font-mono text-xs font-semibold text-[#101827] tabular-nums shrink-0">
              {answeredCount} / {STRATEGIC_SCENARIOS.length} answered
            </div>
          </div>

          {diagnosing ? (
            <LoadingPanel
              title="Evaluating Prakriti Wiring & Swadharma Alignment..."
              subtitle="Kautilya AI is analyzing your scenario instincts, academic profile, and baseline competencies to calculate your Triguna radar scores and Atmabala gaps."
            />
          ) : (
            <>
              <div className="space-y-6">
                {STRATEGIC_SCENARIOS.map((scenario) => {
                  const chosen = selections[scenario.id];
                  return (
                    <div
                      key={scenario.id}
                      className="pb-6 border-b border-[#172033]/8 last:border-b-0 last:pb-0"
                    >
                      <div className="text-xs font-semibold text-[#C27D16]">{scenario.title}</div>
                      <h3 className="font-serif text-base sm:text-lg font-semibold text-[#101827] mt-1">
                        {scenario.prompt}
                      </h3>

                      <div className="mt-3.5 grid grid-cols-1 gap-2.5">
                        {scenario.options.map((opt) => {
                          const isSelected = chosen === opt.letter;
                          return (
                            <button
                              key={opt.letter}
                              type="button"
                              onClick={() =>
                                setSelections((prev) => ({
                                  ...prev,
                                  [scenario.id]: opt.letter,
                                }))
                              }
                              className={`w-full text-left p-4 rounded-xl border transition-colors flex items-start gap-3.5 cursor-pointer ${
                                isSelected
                                  ? 'bg-[#101827] text-white border-[#101827]'
                                  : 'bg-[#F8F8F6] text-[#202A3A] border-[#172033]/12 hover:border-[#D99A32]'
                              }`}
                            >
                              <span
                                className={`font-mono text-xs font-semibold w-6 h-6 rounded-md flex items-center justify-center shrink-0 mt-0.5 ${
                                  isSelected
                                    ? 'bg-[#E5A13A] text-[#101827]'
                                    : 'bg-white text-[#101827] border border-[#172033]/15'
                                }`}
                              >
                                {opt.letter}
                              </span>
                              <div className="min-w-0 flex-1">
                                <div className="text-sm font-medium leading-snug">{opt.text}</div>
                                <div
                                  className={`text-[11px] mt-1 ${
                                    isSelected ? 'text-[#E5A13A]' : 'text-[#788092]'
                                  }`}
                                >
                                  {opt.instinctLabel} · Maps to {opt.archetype}
                                </div>
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Optional Personal Reflection */}
              <div className="pt-2">
                <label
                  htmlFor="prakriti-reflection"
                  className="block text-xs font-semibold text-[#101827]"
                >
                  Optional Context: Describe a technical bug, system, or project you genuinely enjoyed solving
                </label>
                <input
                  id="prakriti-reflection"
                  type="text"
                  maxLength={500}
                  value={reflection}
                  onChange={(e) => setReflection(e.target.value)}
                  placeholder="e.g., Optimizing a slow SQL query, designing an intuitive UI dashboard, or automating Docker deployments..."
                  className="mt-2 w-full px-4 py-2.5 text-sm bg-[#F8F8F6] border border-[#172033]/15 rounded-lg focus:outline-none focus:border-[#D99A32] focus:bg-white"
                />
              </div>

              {diagnoseError && (
                <ErrorBanner message={diagnoseError} onRetry={handleRunEngine} />
              )}

              <div className="pt-2 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <p className="text-xs text-[#788092]">
                  Uses live Gemini structured cognitive evaluation against your profile (
                  {workspace.profile.branch}, {workspace.profile.academicYear}).
                </p>
                <button
                  type="button"
                  disabled={!allScenariosAnswered || diagnosing}
                  onClick={handleRunEngine}
                  className="inline-flex items-center justify-center gap-2 px-6 py-3 text-sm font-semibold text-white bg-[#172033] hover:bg-[#101827] disabled:opacity-45 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Sparkles className="w-4 h-4 text-[#E5A13A]" />
                  Compute Prakriti &amp; Swadharma Profile
                </button>
              </div>
            </>
          )}
        </section>
      )}

      {/* STEP 2 & STEP 3: Swadharma Scoring, Target Role Selection & Automated Roadmap Generation */}
      {!showAssessment && existingDiagnosis && (
        <>
          {/* Step 2A: Radar Profile + Archetype Verdict */}
          <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
            {/* Radar Visualization */}
            <div className="lg:col-span-5 bg-white rounded-xl border border-[#172033]/10 p-6 flex flex-col justify-between">
              <div>
                <div className="text-xs font-semibold text-[#C27D16]">
                  Step 2 · Prakriti Cognitive Radar
                </div>
                <h2 className="font-serif text-lg font-semibold text-[#101827] mt-1">
                  Triguna Problem-Solving Profile
                </h2>
              </div>

              <div className="h-64 w-full my-2">
                <ResponsiveContainer width="100%" height="100%">
                  <RadarChart cx="50%" cy="50%" outerRadius="72%" data={radarData}>
                    <PolarGrid stroke="#172033" strokeOpacity={0.14} />
                    <PolarAngleAxis
                      dataKey="archetype"
                      tick={{ fontSize: 11, fill: '#202A3A', fontWeight: 600 }}
                    />
                    <PolarRadiusAxis
                      angle={30}
                      domain={[0, 100]}
                      tick={{ fontSize: 10, fill: '#788092' }}
                    />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#101827',
                        border: 'none',
                        borderRadius: '8px',
                        color: '#FFFFFF',
                        fontSize: '12px',
                      }}
                    />
                    <Radar
                      name="Prakriti Score"
                      dataKey="score"
                      stroke="#D99A32"
                      strokeWidth={2}
                      fill="#172033"
                      fillOpacity={0.22}
                    />
                  </RadarChart>
                </ResponsiveContainer>
              </div>

              {/* Clean Tabular Score Breakdown */}
              <div className="pt-4 border-t border-[#172033]/8 grid grid-cols-3 gap-3 text-center">
                {[
                  { label: 'Anvikshiki', val: existingDiagnosis.prakriti_profile.scores.anvikshiki },
                  { label: 'Srishti', val: existingDiagnosis.prakriti_profile.scores.srishti },
                  { label: 'Kriya', val: existingDiagnosis.prakriti_profile.scores.kriya },
                ].map((s) => (
                  <div key={s.label}>
                    <div className="text-[11px] text-[#788092]">{s.label}</div>
                    <div className="font-mono text-lg font-semibold text-[#101827] tabular-nums">
                      {s.val}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Archetype Verdict & Atmabala Preview */}
            <div className="lg:col-span-7 bg-white rounded-xl border border-[#172033]/10 p-6 sm:p-7 flex flex-col justify-between space-y-5">
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="font-semibold text-[#C27D16]">
                    Primary Archetype · Secondary: {existingDiagnosis.prakriti_profile.secondary_archetype}
                  </span>
                  <span className="font-mono text-[#788092] tabular-nums">
                    Atmabala Readiness: {existingDiagnosis.atmabala_gap_analysis.readiness_score}
                  </span>
                </div>

                <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-[#101827] mt-1.5">
                  {existingDiagnosis.prakriti_profile.archetype} —{' '}
                  <span className="text-[#C27D16]">{existingDiagnosis.prakriti_profile.title}</span>
                </h2>

                <p className="text-sm text-[#202A3A] leading-relaxed mt-3">
                  {existingDiagnosis.prakriti_profile.cognitive_summary}
                </p>

                <div className="mt-4 pt-4 border-t border-[#172033]/8">
                  <div className="text-xs font-semibold text-[#101827]">
                    Swadharma Alignment Rationale ({existingDiagnosis.swadharma_alignment.target_role})
                  </div>
                  <p className="text-xs text-[#788092] leading-relaxed mt-1">
                    {existingDiagnosis.swadharma_alignment.strategic_rationale}
                  </p>
                </div>
              </div>

              {/* Atmabala Baseline Snapshot */}
              <div className="pt-4 border-t border-[#172033]/8 grid grid-cols-1 sm:grid-cols-2 gap-5 text-xs">
                <div>
                  <div className="font-semibold text-[#269B72] mb-2">
                    Atmabala Strengths
                  </div>
                  <ul className="space-y-1.5 text-[#202A3A]">
                    {existingDiagnosis.atmabala_gap_analysis.strengths.map((st, idx) => (
                      <li key={idx} className="flex items-start gap-2">
                        <CheckCircle2 className="w-3.5 h-3.5 text-[#269B72] shrink-0 mt-0.5" />
                        <span>{st}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div>
                  <div className="font-semibold text-[#D85C5C] mb-2">
                    Critical Industry Gaps
                  </div>
                  <ul className="space-y-1.5 text-[#202A3A]">
                    {existingDiagnosis.atmabala_gap_analysis.critical_gaps.map((gap, idx) => (
                      <li key={idx} className="flex items-start gap-2">
                        <Compass className="w-3.5 h-3.5 text-[#D85C5C] shrink-0 mt-0.5" />
                        <span>{gap}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              {existingDiagnosis.atmabala_gap_analysis.immediate_directive && (
                <div className="pt-4 border-t border-[#172033]/8 text-xs">
                  <span className="font-semibold text-[#101827]">Immediate Directive: </span>
                  <span className="text-[#788092]">
                    {existingDiagnosis.atmabala_gap_analysis.immediate_directive}
                  </span>
                </div>
              )}
            </div>
          </section>

          {/* Step 2B: Top 2 Recommended Swadharma Career Paths */}
          <section className="bg-white rounded-xl border border-[#172033]/10 p-6 sm:p-7 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 pb-4 border-b border-[#172033]/8">
              <div>
                <div className="text-xs font-semibold text-[#C27D16]">
                  Step 2 · Top Recommended Swadharma Career Paths
                </div>
                <h2 className="font-serif text-xl font-semibold text-[#101827] mt-1">
                  Select Your Target Tech Calling
                </h2>
              </div>
              <span className="text-xs text-[#788092]">
                Choose a path below to auto-build your Skill Gap &amp; Strategic Milestones
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {existingDiagnosis.swadharma_alignment.top_recommendations.map((rec, idx) => {
                const isSelected = selectedTargetRole === rec.role;
                return (
                  <button
                    key={rec.role}
                    type="button"
                    onClick={() => setSelectedTargetRole(rec.role)}
                    className={`text-left rounded-xl border p-5 transition-colors flex flex-col justify-between cursor-pointer ${
                      isSelected
                        ? 'bg-[#101827] text-white border-[#D99A32]'
                        : 'bg-[#F8F8F6] text-[#101827] border-[#172033]/12 hover:border-[#D99A32]'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-3 text-xs">
                        <span
                          className={`font-semibold ${
                            isSelected ? 'text-[#E5A13A]' : 'text-[#C27D16]'
                          }`}
                        >
                          Path #{idx + 1} · {rec.archetype_fit}
                        </span>
                        <span className="font-mono font-semibold tabular-nums">
                          {rec.match_percentage}% match
                        </span>
                      </div>

                      <h3 className="font-serif text-xl font-semibold mt-2">{rec.role}</h3>

                      <p
                        className={`text-xs leading-relaxed mt-2.5 ${
                          isSelected ? 'text-white/80' : 'text-[#202A3A]'
                        }`}
                      >
                        {rec.strategic_reasoning}
                      </p>
                    </div>

                    <div
                      className={`mt-4 pt-3.5 border-t text-xs flex items-start justify-between gap-3 ${
                        isSelected
                          ? 'border-white/12 text-white/75'
                          : 'border-[#172033]/10 text-[#788092]'
                      }`}
                    >
                      <span>
                        <strong className={isSelected ? 'text-white' : 'text-[#101827]'}>
                          Low-Burnout Fit:{' '}
                        </strong>
                        {rec.why_low_burnout}
                      </span>
                      <span
                        className={`font-semibold whitespace-nowrap shrink-0 ${
                          isSelected ? 'text-[#E5A13A]' : 'text-[#172033]'
                        }`}
                      >
                        {isSelected ? 'Selected' : 'Select →'}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Step 3: Automated Gap Analysis & Milestone Generation Action Bar */}
            <div className="pt-5 border-t border-[#172033]/10">
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div>
                  <div className="text-xs font-semibold text-[#C27D16]">
                    Step 3 · Automated Gap Analysis &amp; Milestone Generation
                  </div>
                  <div className="text-sm font-semibold text-[#101827] mt-0.5">
                    Lock <span className="text-[#C27D16]">{selectedTargetRole}</span> and auto-generate
                    your Atmabala Gap Matrix &amp; 5-Phase Strategic Milestones
                  </div>
                  <p className="text-xs text-[#788092] mt-1">
                    Updates your target career across the workspace, runs live skill gap analysis,
                    generates a calibrated {workspace.profile.weeklyHours}h/wk roadmap, and opens
                    your Progress Dashboard.
                  </p>
                </div>

                <button
                  type="button"
                  disabled={automationStage !== 'idle'}
                  onClick={handleConfirmAndAutoGenerate}
                  className="inline-flex items-center justify-center gap-2 px-6 py-3 text-sm font-semibold text-white bg-[#172033] hover:bg-[#101827] disabled:opacity-55 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {automationStage !== 'idle' ? (
                    <>
                      <RefreshCw className="w-4 h-4 text-[#E5A13A] animate-spin" />
                      {automationStage === 'locking'
                        ? 'Locking Swadharma Role...'
                        : automationStage === 'gap'
                        ? 'Running Atmabala Gap Analysis...'
                        : 'Generating 5-Phase Milestones...'}
                    </>
                  ) : (
                    <>
                      Confirm Swadharma &amp; Build Roadmap
                      <ArrowRight className="w-4 h-4 text-[#E5A13A]" />
                    </>
                  )}
                </button>
              </div>

              {automationStage !== 'idle' && (
                <div className="mt-4 pt-4 border-t border-[#172033]/8 grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                  {[
                    { id: 'locking', label: '1. Locking Swadharma Target Role' },
                    { id: 'gap', label: '2. Computing Atmabala Skill Gaps' },
                    { id: 'roadmap', label: '3. Building Strategic Milestones Roadmap' },
                  ].map((st, idx) => {
                    const order = { idle: -1, locking: 0, gap: 1, roadmap: 2 }[automationStage];
                    const done = idx < order;
                    const active = idx === order;
                    return (
                      <div
                        key={st.id}
                        className={`flex items-center gap-2 ${
                          done
                            ? 'text-[#269B72] font-semibold'
                            : active
                            ? 'text-[#101827] font-semibold'
                            : 'text-[#788092]'
                        }`}
                      >
                        {done ? (
                          <CheckCircle2 className="w-4 h-4 shrink-0" />
                        ) : active ? (
                          <Cpu className="w-4 h-4 text-[#D99A32] shrink-0 animate-pulse" />
                        ) : (
                          <span className="w-4 h-4 rounded-full border border-[#172033]/20 shrink-0" />
                        )}
                        <span>{st.label}</span>
                      </div>
                    );
                  })}
                </div>
              )}

              {automationError && (
                <div className="mt-4">
                  <ErrorBanner
                    message={automationError}
                    onRetry={handleConfirmAndAutoGenerate}
                  />
                </div>
              )}
            </div>
          </section>

          {/* Structured Backend JSON Architecture Inspector */}
          <section className="bg-white rounded-xl border border-[#172033]/10 overflow-hidden">
            <button
              type="button"
              onClick={() => setShowJsonInspector((v) => !v)}
              className="w-full px-6 py-4 flex items-center justify-between gap-4 text-left hover:bg-[#F8F8F6] transition-colors cursor-pointer"
            >
              <div className="flex items-center gap-2.5">
                <Code2 className="w-4 h-4 text-[#C27D16] shrink-0" />
                <div>
                  <div className="text-xs font-semibold text-[#101827]">
                    AI Engine JSON Architecture · Live Structured Output
                  </div>
                  <div className="text-[11px] text-[#788092]">
                    Inspect the exact backend JSON payload powering your Prakriti radar, Swadharma
                    alignment, and Atmabala gap preview
                  </div>
                </div>
              </div>
              {showJsonInspector ? (
                <ChevronUp className="w-4 h-4 text-[#788092] shrink-0" />
              ) : (
                <ChevronDown className="w-4 h-4 text-[#788092] shrink-0" />
              )}
            </button>

            {showJsonInspector && (
              <div className="px-6 pb-6 border-t border-[#172033]/8 bg-[#101827] text-white">
                <div className="flex items-center justify-between py-3 border-b border-white/10">
                  <span className="font-mono text-[11px] text-[#E5A13A]">
                    POST /api/ai/prakriti-swadharma · application/json
                  </span>
                  <button
                    type="button"
                    onClick={handleCopyJson}
                    className="inline-flex items-center gap-1.5 text-xs text-white/75 hover:text-white cursor-pointer"
                  >
                    {copiedJson ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-[#269B72]" />
                        Copied
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        Copy JSON
                      </>
                    )}
                  </button>
                </div>
                <pre className="mt-4 text-xs font-mono text-white/85 overflow-x-auto leading-relaxed">
                  {engineJsonString}
                </pre>
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
}
