import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  RefreshCw,
  CheckCircle2,
  Clock,
  Target,
  Sparkles,
  Zap,
  X,
  FolderKanban,
  BarChart3,
  Mic,
  AlertCircle,
  ChevronDown,
  ChevronUp,
  Shield,
  Brain,
  Swords,
  BookOpen,
  Sun,
  Moon,
  Lightbulb,
  Eye,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  AreaChart,
  Area,
} from 'recharts';
import type {
  AppView,
  ArenaModuleId,
  DailySutrasState,
  DashboardInsight,
  ProjectRecommendation,
  SkillGapAnalysis,
  SutraDeductionRecord,
  WorkspaceState,
} from '../types';
import type { ComputedDashboardMetrics } from '../services/analytics';
import { DAILY_SUTRAS } from '../data/dailySutras';
import {
  evaluateDailySutraGuess,
  fetchDashboardInsight,
  generateProjectRecommendations,
  generateSkillGapAnalysis,
} from '../services/api';
import { BrandLogo, ErrorBanner } from './shared/UIPrimitives';

interface DashboardViewProps {
  workspace: WorkspaceState;
  metrics: ComputedDashboardMetrics;
  onNavigate: (view: AppView) => void;
  onUpdateInsight: (insight: DashboardInsight) => void;
  onAddProject: (project: ProjectRecommendation) => void;
  onSaveSkillGap: (analysis: SkillGapAnalysis) => void;
  onLaunchMockInterview: () => void;
  onLaunchArenaModule: (module: ArenaModuleId) => void;
  onUpdateSutras: (
    nextState: DailySutrasState,
    activityLogEntry?: { title: string; detail: string }
  ) => void;
}

export default function DashboardView({
  workspace,
  metrics,
  onNavigate,
  onUpdateInsight,
  onAddProject,
  onSaveSkillGap,
  onLaunchMockInterview,
  onLaunchArenaModule,
  onUpdateSutras,
}: DashboardViewProps) {
  const [refreshingInsight, setRefreshingInsight] = useState(false);
  const [insightError, setInsightError] = useState('');

  // Kautilya's Daily Sutra inline dashboard state (starts at Day 1)
  const [sutraGuess, setSutraGuess] = useState('');
  const [checkingSutra, setCheckingSutra] = useState(false);
  const [sutraError, setSutraError] = useState('');

  // Quick Actions floating menu state
  const [quickMenuOpen, setQuickMenuOpen] = useState(false);
  const [runningAction, setRunningAction] = useState<'none' | 'project' | 'gap'>('none');
  const [quickActionError, setQuickActionError] = useState('');

  // Strategic Milestones timeline filter & expanded node state
  const [milestoneFilter, setMilestoneFilter] = useState<'all' | 'roadmap' | 'project'>('all');
  const [expandedMilestoneId, setExpandedMilestoneId] = useState<string | null>(null);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && runningAction === 'none') {
        setQuickMenuOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [runningAction]);

  const handleQuickSuggestProject = async () => {
    if (runningAction !== 'none') return;
    setRunningAction('project');
    setQuickActionError('');
    try {
      const existingTitles = workspace.projects.map((p) => p.name);
      const res = await generateProjectRecommendations(
        workspace.profile,
        workspace.skillGap,
        'next',
        existingTitles
      );
      const item = res.projects?.[0];
      if (!item) {
        throw new Error('No project recommendation was returned. Please retry.');
      }
      const normalized: ProjectRecommendation = {
        ...item,
        id: item.id || `proj-${Date.now()}`,
        status: 'not_started',
        milestones: (item.milestones || []).map((m, idx) => ({
          id: m.id || `ms-${Date.now()}-${idx}`,
          title: m.title,
          completed: false,
        })),
      };
      onAddProject(normalized);
      setQuickMenuOpen(false);
      onNavigate('projects');
    } catch (err) {
      setQuickActionError(
        err instanceof Error ? err.message : 'Unable to suggest next project right now.'
      );
    } finally {
      setRunningAction('none');
    }
  };

  const handleQuickRerunSkillGap = async () => {
    if (runningAction !== 'none') return;
    setRunningAction('gap');
    setQuickActionError('');
    try {
      const measuredSkills = Object.values(workspace.latestSkillScores);
      const res = await generateSkillGapAnalysis(workspace.profile, measuredSkills);
      onSaveSkillGap({
        ...res,
        generatedAt: new Date().toISOString(),
      });
      setQuickMenuOpen(false);
      onNavigate('skill-gap');
    } catch (err) {
      setQuickActionError(
        err instanceof Error ? err.message : 'Unable to rerun skill gap analysis right now.'
      );
    } finally {
      setRunningAction('none');
    }
  };

  const handleQuickMockInterview = () => {
    if (runningAction !== 'none') return;
    setQuickMenuOpen(false);
    onLaunchMockInterview();
  };

  const handleRefreshInsight = async () => {
    setRefreshingInsight(true);
    setInsightError('');
    try {
      const res = await fetchDashboardInsight({
        profile: workspace.profile,
        metrics: {
          readinessScore: metrics.readinessScore,
          skillsAssessed: metrics.skillsAssessed,
          roadmapCompletion: metrics.roadmapCompletion,
          completedProjects: metrics.completedProjects,
          learningHours: metrics.learningHours,
        },
        weakestSkill: metrics.weakestSkill,
        nextTask: metrics.nextAction.title,
      });
      onUpdateInsight({
        ...res,
        generatedAt: new Date().toISOString(),
      });
    } catch (err) {
      setInsightError(err instanceof Error ? err.message : 'Unable to refresh Kautilya insight.');
    } finally {
      setRefreshingInsight(false);
    }
  };

  const firstName = workspace.profile.fullName.split(' ')[0] || 'Student';

  const kpis = [
    {
      label: 'Career Readiness',
      value: `${metrics.readinessScore}%`,
      sub: workspace.profile.targetCareer,
      accent: true,
    },
    {
      label: 'Skills Assessed',
      value: `${metrics.skillsAssessed}`,
      sub: `${workspace.assessmentHistory.length} diagnostic${workspace.assessmentHistory.length === 1 ? '' : 's'} logged`,
    },
    {
      label: 'Skills Improved',
      value: `${metrics.skillsImproved}`,
      sub: 'Via reassessments & tasks',
    },
    {
      label: 'Roadmap Completion',
      value: `${metrics.roadmapCompletion}%`,
      sub: `${metrics.completedTasks} of ${metrics.totalTasks} tasks`,
    },
    {
      label: 'Completed Projects',
      value: `${metrics.completedProjects}`,
      sub: `${metrics.inProgressProjects} in progress`,
    },
    {
      label: 'Learning Hours',
      value: `${metrics.learningHours}h`,
      sub: `Target ${workspace.profile.weeklyHours}h / week`,
    },
  ];

  const sutraState: DailySutrasState = workspace.dailySutras ?? {
    currentDay: 1,
    completedDays: [],
    deductions: {},
  };
  const activeSutraDay = Math.max(1, Math.min(7, sutraState.currentDay || 1));
  const activeSutra = DAILY_SUTRAS.find((s) => s.day === activeSutraDay) || DAILY_SUTRAS[0];
  const activeSutraUnraveled = sutraState.completedDays.includes(activeSutraDay);
  const activeSutraDeduction = sutraState.deductions[activeSutraDay];

  const handleSelectSutraDay = (day: number) => {
    setSutraGuess('');
    setSutraError('');
    onUpdateSutras({ ...sutraState, currentDay: day });
  };

  const handleRevealSutra = () => {
    const alreadyDone = sutraState.completedDays.includes(activeSutraDay);
    const nextCompleted = alreadyDone
      ? sutraState.completedDays
      : [...sutraState.completedDays, activeSutraDay].sort((a, b) => a - b);
    onUpdateSutras(
      { ...sutraState, completedDays: nextCompleted },
      alreadyDone
        ? undefined
        : {
            title: `Unraveled Day ${activeSutraDay} Sutra: ${activeSutra.title}`,
            detail: activeSutra.hiddenConcept,
          }
    );
  };

  const handleCheckSutraDeduction = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = sutraGuess.trim();
    if (!cleaned || checkingSutra) return;
    setCheckingSutra(true);
    setSutraError('');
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
      const alreadyDone = sutraState.completedDays.includes(activeSutraDay);
      const nextCompleted = alreadyDone
        ? sutraState.completedDays
        : [...sutraState.completedDays, activeSutraDay].sort((a, b) => a - b);
      onUpdateSutras(
        {
          ...sutraState,
          completedDays: nextCompleted,
          deductions: {
            ...sutraState.deductions,
            [activeSutraDay]: record,
          },
        },
        {
          title: `Solved Day ${activeSutraDay} Sutra: ${activeSutra.title}`,
          detail: `${res.verdict} (${res.clarityScore}/100) · ${activeSutra.hiddenConcept}`,
        }
      );
      setSutraGuess('');
    } catch (err) {
      setSutraError(
        err instanceof Error ? err.message : 'Unable to verify deduction right now.'
      );
    } finally {
      setCheckingSutra(false);
    }
  };

  return (
    <div className="space-y-8">
      {/* Kautilya's Daily Sutras — Placed at the Very Beginning (Starts at Day 1) */}
      <section className="bg-white rounded-xl border border-[#172033]/12 p-6 sm:p-7 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-[#172033]/8">
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#C27D16]">
              <BookOpen className="w-3.5 h-3.5" />
              <span>
                Kautilya&rsquo;s Daily Sutras · Day {activeSutra.day} of 7 · {activeSutra.principle}
              </span>
            </div>
            <h2 className="font-serif text-xl sm:text-2xl font-semibold text-[#101827] mt-1">
              Day {activeSutra.day}: {activeSutra.title}
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <div className="flex items-center gap-1 p-1 bg-[#172033]/5 rounded-lg">
              {DAILY_SUTRAS.map((s) => {
                const isSelected = s.day === activeSutraDay;
                const isDone = sutraState.completedDays.includes(s.day);
                return (
                  <button
                    key={s.day}
                    type="button"
                    onClick={() => handleSelectSutraDay(s.day)}
                    title={`Day ${s.day}: ${s.title}`}
                    className={`w-7 h-7 rounded-md font-mono text-xs font-semibold tabular-nums transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-[#101827] text-[#E5A13A]'
                        : isDone
                        ? 'bg-[#269B72]/15 text-[#269B72] hover:bg-[#269B72]/25'
                        : 'text-[#788092] hover:text-[#101827] hover:bg-white'
                    }`}
                  >
                    {s.day}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => onNavigate('sutras')}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#172033] hover:text-[#C27D16] transition-colors whitespace-nowrap cursor-pointer"
            >
              All 7 Sutras ({sutraState.completedDays.length}/7)
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Morning Clue */}
        <div className="rounded-xl bg-[#F8F8F6] border border-[#172033]/10 p-5">
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#C27D16] mb-1.5">
            <Sun className="w-3.5 h-3.5" />
            <span>Morning Clue</span>
          </div>
          <p className="font-serif text-base sm:text-lg text-[#101827] leading-relaxed">
            &ldquo;{activeSutra.morningClue}&rdquo;
          </p>
        </div>

        {/* Guess Input OR Evening Unraveling */}
        {!activeSutraUnraveled ? (
          <form onSubmit={handleCheckSutraDeduction} className="space-y-3">
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
              <input
                type="text"
                maxLength={500}
                value={sutraGuess}
                onChange={(e) => setSutraGuess(e.target.value)}
                disabled={checkingSutra}
                placeholder={activeSutra.guessPlaceholder}
                className="flex-1 px-4 py-2.5 text-sm bg-[#F8F8F6] border border-[#172033]/15 rounded-lg focus:outline-none focus:border-[#D99A32] focus:bg-white"
              />
              <button
                type="submit"
                disabled={checkingSutra || !sutraGuess.trim()}
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 text-xs font-semibold text-white bg-[#172033] hover:bg-[#101827] disabled:opacity-45 rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
              >
                {checkingSutra ? (
                  <RefreshCw className="w-3.5 h-3.5 text-[#E5A13A] animate-spin" />
                ) : (
                  <Sparkles className="w-3.5 h-3.5 text-[#E5A13A]" />
                )}
                {checkingSutra ? 'Checking...' : 'Check Deduction'}
              </button>
              <button
                type="button"
                disabled={checkingSutra}
                onClick={handleRevealSutra}
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 text-xs font-semibold text-[#101827] bg-[#F8F8F6] hover:bg-[#172033]/5 border border-[#172033]/15 rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Eye className="w-3.5 h-3.5 text-[#C27D16]" />
                Reveal Evening Unraveling
              </button>
            </div>
            {sutraError && <p className="text-xs text-[#D85C5C]">{sutraError}</p>}
          </form>
        ) : (
          <div className="rounded-xl bg-[#101827] text-white p-5 space-y-3">
            {activeSutraDeduction && (
              <div className="pb-3 border-b border-white/12 flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="text-white/85">
                  <strong className="text-[#E5A13A]">{activeSutraDeduction.verdict}:</strong>{' '}
                  {activeSutraDeduction.feedback}
                </span>
                <span className="font-mono font-semibold text-[#269B72] tabular-nums shrink-0">
                  {activeSutraDeduction.clarityScore}/100
                </span>
              </div>
            )}
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
              <div className="space-y-1.5">
                <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#E5A13A]">
                  <Lightbulb className="w-3.5 h-3.5" />
                  <span>Hidden Tech Concept: {activeSutra.hiddenConcept}</span>
                </div>
                <p className="text-xs sm:text-sm text-white/85 leading-relaxed">
                  <span className="inline-flex items-center gap-1 text-[#E5A13A] font-semibold mr-1.5">
                    <Moon className="w-3 h-3" />
                    Evening Unraveling:
                  </span>
                  &ldquo;{activeSutra.eveningUnraveling}&rdquo;
                </p>
              </div>
              {activeSutraDay < 7 && (
                <button
                  type="button"
                  onClick={() => handleSelectSutraDay(activeSutraDay + 1)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-[#101827] bg-[#E5A13A] hover:bg-[#D99A32] rounded-lg whitespace-nowrap shrink-0 self-start cursor-pointer"
                >
                  Day {activeSutraDay + 1} Clue
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>
        )}
      </section>

      {/* Welcome & Strategic Insight Header */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-7 bg-[#101827] text-white rounded-xl p-6 sm:p-7 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-4">
              <div className="flex items-center gap-3 min-w-0">
                <BrandLogo surface="dark" size="sm" showWordmark={false} />
                <span className="text-xs font-medium text-[#E5A13A] truncate">
                  {workspace.dashboardInsight?.principle || 'Siddhi'} · Strategic Briefing
                </span>
              </div>
              <button
                type="button"
                disabled={refreshingInsight}
                onClick={handleRefreshInsight}
                className="inline-flex items-center gap-1.5 text-xs text-white/70 hover:text-white disabled:opacity-50 transition-colors cursor-pointer shrink-0"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${refreshingInsight ? 'animate-spin' : ''}`} />
                {refreshingInsight ? 'Analysing...' : 'Refresh AI Insight'}
              </button>
            </div>
            <h1 className="font-serif text-2xl sm:text-3xl font-semibold text-white mt-3">
              Welcome back, {firstName}.
            </h1>
            {workspace.dashboardInsight ? (
              <div className="mt-4">
                <div className="text-sm font-semibold text-[#E5A13A]">
                  {workspace.dashboardInsight.headline}
                </div>
                <p className="text-sm text-white/80 leading-relaxed mt-1.5">
                  {workspace.dashboardInsight.observation}
                </p>
              </div>
            ) : (
              <p className="mt-3 text-sm text-white/80 leading-relaxed">
                Your target is <strong className="text-white">{workspace.profile.targetCareer}</strong>.
                Complete your diagnostic skill assessment and request a live Kautilya briefing to
                calibrate your next execution sprint.
              </p>
            )}
          </div>

          {insightError && (
            <div className="mt-4 text-xs text-[#F29C9C] bg-[#D85C5C]/15 rounded-lg px-3 py-2">
              {insightError}
            </div>
          )}

          <div className="mt-6 pt-4 border-t border-white/10 flex flex-wrap items-center justify-between gap-3 text-xs text-white/65">
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
              <span>Primary Bottleneck: {metrics.weakestSkill}</span>
              <span aria-hidden="true">·</span>
              <button
                type="button"
                onClick={() => onNavigate('prakriti')}
                className="text-white/85 hover:text-[#E5A13A] transition-colors cursor-pointer"
              >
                {workspace.prakritiDiagnosis
                  ? `Prakriti: ${workspace.prakritiDiagnosis.prakriti_profile.archetype} (${workspace.prakritiDiagnosis.prakriti_profile.title})`
                  : 'Run Prakriti-Swadharma Diagnostic →'}
              </button>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('mentor')}
              className="inline-flex items-center gap-1.5 text-[#E5A13A] font-semibold hover:underline cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5" />
              Consult Kautilya Mentor
            </button>
          </div>
        </div>

        {/* Most Important Next Action Card */}
        <div className="lg:col-span-5 bg-white rounded-xl border border-[#172033]/10 p-6 sm:p-7 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between text-xs text-[#788092]">
              <span className="font-semibold text-[#C27D16]">Immediate Next Action</span>
              <span>Kriya</span>
            </div>
            <h2 className="font-serif text-xl font-semibold text-[#101827] mt-2 leading-snug">
              {metrics.nextAction.title}
            </h2>
            <p className="text-sm text-[#788092] mt-2 leading-relaxed">
              {metrics.nextAction.subtitle}
            </p>
          </div>

          <div className="mt-6 pt-5 border-t border-[#172033]/8 flex items-center justify-between gap-4">
            <button
              type="button"
              onClick={() => onNavigate(metrics.nextAction.targetView)}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#172033] hover:bg-[#101827] rounded-lg transition-colors cursor-pointer"
            >
              {metrics.nextAction.ctaLabel}
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => onNavigate('skill-gap')}
              className="text-xs font-medium text-[#788092] hover:text-[#101827] cursor-pointer"
            >
              View Gap Matrix
            </button>
          </div>
        </div>
      </div>

      {/* KPI Strip — Tabular Numerals, Zero-Pill Clean Grid */}
      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-4">
        {kpis.map((kpi) => (
          <div
            key={kpi.label}
            className="bg-white rounded-xl border border-[#172033]/10 p-4 flex flex-col justify-between"
          >
            <div className="text-xs font-medium text-[#788092]">{kpi.label}</div>
            <div
              className={`font-mono text-2xl font-semibold tabular-nums mt-2 ${
                kpi.accent ? 'text-[#C27D16]' : 'text-[#101827]'
              }`}
            >
              {kpi.value}
            </div>
            <div className="text-[11px] text-[#788092] mt-1 truncate">{kpi.sub}</div>
          </div>
        ))}
      </div>

      {/* Interactive Strategic Arena — 3 Gamified Interview Modules */}
      <section className="bg-white rounded-xl border border-[#172033]/10 p-6 sm:p-7">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-[#172033]/8">
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#C27D16]">
              <Swords className="w-3.5 h-3.5" />
              <span>Interactive Strategic Arena · 3 Gamified Interview Modules</span>
            </div>
            <h2 className="font-serif text-xl sm:text-2xl font-semibold text-[#101827] mt-1">
              Train Under Real Engineering Pressure
            </h2>
            <p className="text-xs text-[#788092] mt-1">
              Build system design instinct, 60-second root-cause agility, and Chanakya Niti STAR
              leadership poise.
            </p>
          </div>
          <div className="flex items-center gap-4 shrink-0">
            <div className="text-left sm:text-right">
              <div className="text-[11px] text-[#788092]">Arena XP</div>
              <div className="font-mono text-base font-semibold text-[#C27D16] tabular-nums">
                {workspace.arenaStats?.totalArenaXp ?? 0} XP
              </div>
            </div>
            <button
              type="button"
              onClick={() => onLaunchArenaModule('dilemma')}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#172033] hover:bg-[#101827] rounded-lg transition-colors whitespace-nowrap cursor-pointer"
            >
              Enter Arena
              <ArrowRight className="w-3.5 h-3.5 text-[#E5A13A]" />
            </button>
          </div>
        </div>

        <div className="mt-5 grid grid-cols-1 md:grid-cols-3 gap-5">
          {[
            {
              id: 'dilemma' as ArenaModuleId,
              principle: 'Karmaramah · System Design',
              title: "The Minister's Dilemma",
              description:
                'Resolve a 3-minute flash-sale database crisis and receive a live Niti Strategy Score with missed edge cases.',
              metricLabel: 'Best Niti Score',
              metricValue:
                workspace.arenaStats?.bestNitiScore != null
                  ? `${workspace.arenaStats.bestNitiScore}/100`
                  : 'Unplayed',
              cta: 'Play Dilemma',
              icon: Shield,
            },
            {
              id: 'aptitude' as ArenaModuleId,
              principle: 'Ānvīkṣikī · 60-Sec Sprint',
              title: 'Ānvīkṣikī Logic Battle',
              description:
                'Rapid-fire 60-second puzzles testing algorithmic speed, root-cause filtering, and resource probability.',
              metricLabel: 'Best Sprint',
              metricValue:
                workspace.arenaStats?.bestAptitudeScore != null
                  ? `${workspace.arenaStats.bestAptitudeScore}%`
                  : 'Unplayed',
              cta: 'Start 60s Battle',
              icon: Brain,
            },
            {
              id: 'yogakshema' as ArenaModuleId,
              principle: 'Yogakshema · Voice or Text',
              title: 'Kautilya AI Mock Interviewer',
              description:
                '3-question interactive STAR simulation testing team conflict, tight deadlines, and ethical trade-offs.',
              metricLabel: 'Best STAR Score',
              metricValue:
                workspace.arenaStats?.bestYogakshemaScore != null
                  ? `${workspace.arenaStats.bestYogakshemaScore}/100`
                  : 'Unplayed',
              cta: 'Begin 3-Q Mock',
              icon: Mic,
            },
          ].map((card) => {
            const Icon = card.icon;
            return (
              <div
                key={card.id}
                className="rounded-xl bg-[#F8F8F6] border border-[#172033]/10 p-5 flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-semibold text-[#C27D16]">{card.principle}</span>
                    <Icon className="w-4 h-4 text-[#172033]/70 shrink-0" />
                  </div>
                  <h3 className="font-serif text-lg font-semibold text-[#101827] mt-2">
                    {card.title}
                  </h3>
                  <p className="text-xs text-[#788092] leading-relaxed mt-1.5">
                    {card.description}
                  </p>
                </div>

                <div className="mt-5 pt-3.5 border-t border-[#172033]/10 flex items-center justify-between gap-3">
                  <div className="text-[11px] text-[#788092]">
                    {card.metricLabel}:{' '}
                    <span className="font-mono font-semibold text-[#101827] tabular-nums">
                      {card.metricValue}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => onLaunchArenaModule(card.id)}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#172033] hover:text-[#C27D16] transition-colors whitespace-nowrap cursor-pointer"
                  >
                    {card.cta}
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Dedicated Strategic Milestones Timeline */}
      <section className="bg-white rounded-xl border border-[#172033]/10 p-6 sm:p-7">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-5 border-b border-[#172033]/8">
          <div>
            <div className="text-xs font-semibold text-[#C27D16]">
              Dhyeya to Siddhi · Onboarding, Roadmap &amp; Project Timeline
            </div>
            <h2 className="font-serif text-xl sm:text-2xl font-semibold text-[#101827] mt-1">
              Strategic Milestones
            </h2>
            <p className="text-xs text-[#788092] mt-1">
              Derived live from your 5-phase roadmap and project history toward{' '}
              <span className="font-semibold text-[#101827]">{workspace.profile.targetCareer}</span>{' '}
              <span aria-hidden="true">·</span> {workspace.profile.targetTimeline} horizon{' '}
              <span aria-hidden="true">·</span> {workspace.profile.weeklyHours} hrs/week
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-4 shrink-0">
            <div className="flex items-center p-1 bg-[#172033]/5 rounded-lg">
              {(
                [
                  { id: 'all', label: 'Full Timeline' },
                  { id: 'roadmap', label: 'Roadmap Phases' },
                  { id: 'project', label: 'Project History' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setMilestoneFilter(tab.id)}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                    milestoneFilter === tab.id
                      ? 'bg-white text-[#101827] shadow-sm'
                      : 'text-[#788092] hover:text-[#101827]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="text-left lg:text-right">
              <div className="font-mono text-base font-semibold text-[#101827] tabular-nums">
                {metrics.overallTrajectoryProgress}% trajectory
              </div>
              <div className="text-[11px] text-[#788092] font-mono tabular-nums">
                {metrics.strategicMilestones.filter((m) => m.status === 'achieved').length} of{' '}
                {metrics.strategicMilestones.length} achieved
              </div>
            </div>
          </div>
        </div>

        {/* Onboarding Long-Term Objective Context Strip */}
        <div className="py-4 border-b border-[#172033]/8 flex flex-col md:flex-row md:items-baseline justify-between gap-3 text-xs">
          <div className="flex flex-col sm:flex-row sm:items-baseline gap-1.5 sm:gap-3 min-w-0">
            <span className="font-semibold text-[#101827] shrink-0">Onboarding Goal</span>
            <p className="text-[#788092] leading-relaxed">
              {workspace.profile.clarificationSummary ||
                `Targeting ${workspace.profile.targetCareer} within ${workspace.profile.targetTimeline} (${workspace.profile.experienceLevel} level, ${workspace.profile.learningStyle}).`}
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('settings')}
            className="text-xs font-semibold text-[#C27D16] hover:text-[#101827] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Refine Onboarding Goals →
          </button>
        </div>

        {/* Chronological Timeline View */}
        {(() => {
          const visibleMilestones = metrics.strategicMilestones.filter((m) => {
            if (milestoneFilter === 'all') return true;
            return m.source === milestoneFilter;
          });

          return (
            <ol className="mt-6 relative space-y-0">
              {visibleMilestones.map((item, idx) => {
                const isAchieved = item.status === 'achieved';
                const isInProgress = item.status === 'in_progress';
                const isLast = idx === visibleMilestones.length - 1;
                const isExpanded = expandedMilestoneId === item.id;

                return (
                  <li key={item.id} className="relative flex gap-4 sm:gap-5 pb-6 last:pb-0">
                    {/* Vertical timeline connector */}
                    {!isLast && (
                      <div
                        aria-hidden="true"
                        className={`absolute left-[15px] top-9 bottom-0 w-px ${
                          isAchieved ? 'bg-[#269B72]/45' : 'bg-[#172033]/12'
                        }`}
                      />
                    )}

                    {/* Timeline Node */}
                    <div className="relative z-10 shrink-0 pt-0.5">
                      <div
                        className={`w-8 h-8 rounded-full flex items-center justify-center font-mono text-xs font-semibold tabular-nums ${
                          isAchieved
                            ? 'bg-[#269B72] text-white'
                            : isInProgress
                            ? 'bg-[#101827] text-[#E5A13A] ring-4 ring-[#D99A32]/20'
                            : 'bg-[#F8F8F6] text-[#788092] border border-[#172033]/20'
                        }`}
                      >
                        {isAchieved ? <CheckCircle2 className="w-4 h-4" /> : item.stepNumber}
                      </div>
                    </div>

                    {/* Timeline Row Body */}
                    <div className="flex-1 min-w-0 pb-5 border-b border-[#172033]/8 last:border-b-0">
                      <div className="flex flex-col md:flex-row md:items-start justify-between gap-3">
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-[#788092]">
                            <span className="font-semibold text-[#172033]">{item.sourceLabel}</span>
                            <span aria-hidden="true">·</span>
                            <span>{item.principle}</span>
                            <span aria-hidden="true">·</span>
                            <span className="font-mono tabular-nums">{item.targetWindow}</span>
                            {item.completedDate && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span className="text-[#269B72] font-medium">
                                  Verified {item.completedDate}
                                </span>
                              </>
                            )}
                          </div>

                          <h3 className="text-sm sm:text-base font-semibold text-[#101827] mt-1 leading-snug">
                            {item.title}
                          </h3>
                          <p className="text-xs text-[#788092] mt-1 leading-relaxed">
                            {item.detail}
                          </p>
                        </div>

                        {/* Right-side Progress Metric & Controls */}
                        <div className="md:w-52 shrink-0 flex flex-col gap-1.5">
                          <div className="flex items-center justify-between text-xs">
                            <span
                              className={
                                isAchieved
                                  ? 'text-[#269B72] font-semibold'
                                  : isInProgress
                                  ? 'text-[#C27D16] font-semibold'
                                  : 'text-[#788092]'
                              }
                            >
                              {isAchieved ? 'Achieved' : isInProgress ? 'In Progress' : 'Planned'}
                            </span>
                            <span className="font-mono font-semibold text-[#101827] tabular-nums">
                              {item.progress}%
                            </span>
                          </div>

                          <div className="h-1.5 bg-[#172033]/8 rounded-full overflow-hidden">
                            <div
                              className="h-full rounded-full transition-all duration-300"
                              style={{
                                width: `${item.progress}%`,
                                backgroundColor: isAchieved
                                  ? '#269B72'
                                  : isInProgress
                                  ? '#D99A32'
                                  : '#788092',
                              }}
                            />
                          </div>

                          <div className="flex items-center justify-between gap-2 pt-1">
                            {item.deliverables.length > 0 ? (
                              <button
                                type="button"
                                onClick={() =>
                                  setExpandedMilestoneId(isExpanded ? null : item.id)
                                }
                                className="inline-flex items-center gap-1 text-[11px] font-medium text-[#788092] hover:text-[#101827] cursor-pointer whitespace-nowrap"
                              >
                                {isExpanded ? (
                                  <>
                                    Hide deliverables
                                    <ChevronUp className="w-3 h-3" />
                                  </>
                                ) : (
                                  <>
                                    Deliverables ({item.deliverables.filter((d) => d.done).length}/
                                    {item.deliverables.length})
                                    <ChevronDown className="w-3 h-3" />
                                  </>
                                )}
                              </button>
                            ) : (
                              <span />
                            )}

                            <button
                              type="button"
                              onClick={() => onNavigate(item.targetView)}
                              className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#172033] hover:text-[#C27D16] transition-colors cursor-pointer whitespace-nowrap"
                            >
                              {item.actionLabel}
                              <ArrowRight className="w-3 h-3" />
                            </button>
                          </div>
                        </div>
                      </div>

                      {/* Expandable Deliverables Derived from Roadmap Tasks / Project Milestones */}
                      {isExpanded && item.deliverables.length > 0 && (
                        <ul className="mt-3.5 pt-3 border-t border-[#172033]/6 grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-1.5 text-xs">
                          {item.deliverables.map((deliv, dIdx) => (
                            <li
                              key={dIdx}
                              className="flex items-start gap-2 text-[#202A3A]"
                            >
                              <CheckCircle2
                                className={`w-3.5 h-3.5 shrink-0 mt-0.5 ${
                                  deliv.done ? 'text-[#269B72]' : 'text-[#788092]/40'
                                }`}
                              />
                              <span className={deliv.done ? 'line-through text-[#788092]' : ''}>
                                {deliv.label}
                              </span>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  </li>
                );
              })}
            </ol>
          );
        })()}
      </section>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Skill Development Comparison Chart */}
        <div className="lg:col-span-7 bg-white rounded-xl border border-[#172033]/10 p-6">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-5">
            <div>
              <h2 className="font-serif text-lg font-semibold text-[#101827]">
                Skill Development vs Target Benchmark
              </h2>
              <p className="text-xs text-[#788092] mt-0.5">
                Current proficiency compared against industry expectations for {workspace.profile.targetCareer}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('skill-gap')}
              className="text-xs font-semibold text-[#C27D16] hover:text-[#101827] cursor-pointer"
            >
              Full Analysis →
            </button>
          </div>

          {metrics.skillChartData.length === 0 ? (
            <div className="h-64 flex flex-col items-center justify-center text-center border border-dashed border-[#172033]/15 rounded-lg p-6">
              <Target className="w-7 h-7 text-[#D99A32] mb-2" />
              <div className="text-sm font-semibold text-[#101827]">No Measured Skills Yet</div>
              <p className="text-xs text-[#788092] mt-1 max-w-xs">
                Take your adaptive assessment to plot real measured competency scores here.
              </p>
              <button
                type="button"
                onClick={() => onNavigate('assessment')}
                className="mt-4 px-4 py-2 text-xs font-semibold text-white bg-[#172033] rounded-lg cursor-pointer"
              >
                Start Skill Assessment
              </button>
            </div>
          ) : (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={metrics.skillChartData}
                  margin={{ top: 8, right: 12, left: -16, bottom: 4 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#172033" strokeOpacity={0.08} vertical={false} />
                  <XAxis
                    dataKey="skill"
                    tick={{ fontSize: 11, fill: '#788092' }}
                    axisLine={{ stroke: '#172033', strokeOpacity: 0.12 }}
                    tickLine={false}
                    interval={0}
                    angle={-15}
                    textAnchor="end"
                    height={46}
                  />
                  <YAxis
                    domain={[0, 100]}
                    tick={{ fontSize: 11, fill: '#788092' }}
                    axisLine={false}
                    tickLine={false}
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
                  <Bar dataKey="current" name="Current %" fill="#172033" radius={[4, 4, 0, 0]} maxBarSize={26} />
                  <Bar dataKey="target" name="Target %" fill="#D99A32" fillOpacity={0.45} radius={[4, 4, 0, 0]} maxBarSize={26} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        {/* Weekly Learning Activity */}
        <div className="lg:col-span-5 bg-white rounded-xl border border-[#172033]/10 p-6">
          <div className="flex items-center justify-between mb-5">
            <div>
              <h2 className="font-serif text-lg font-semibold text-[#101827]">
                Weekly Learning Activity
              </h2>
              <p className="text-xs text-[#788092] mt-0.5">
                Logged execution hours over the last 7 days
              </p>
            </div>
            <span className="font-mono text-xs text-[#788092] tabular-nums">
              {metrics.weeklyActivityData.reduce((s, d) => s + d.hours, 0)}h / 7d
            </span>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart
                data={metrics.weeklyActivityData}
                margin={{ top: 8, right: 10, left: -20, bottom: 4 }}
              >
                <defs>
                  <linearGradient id="kautilyaGoldFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#D99A32" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#D99A32" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#172033" strokeOpacity={0.08} vertical={false} />
                <XAxis
                  dataKey="day"
                  tick={{ fontSize: 11, fill: '#788092' }}
                  axisLine={{ stroke: '#172033', strokeOpacity: 0.12 }}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fontSize: 11, fill: '#788092' }}
                  axisLine={false}
                  tickLine={false}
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
                <Area
                  type="monotone"
                  dataKey="hours"
                  name="Hours Logged"
                  stroke="#D99A32"
                  strokeWidth={2}
                  fill="url(#kautilyaGoldFill)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Bottom Row: Roadmap Phases + Upcoming Milestones + Recent Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Phase Progress */}
        <div className="lg:col-span-4 bg-white rounded-xl border border-[#172033]/10 p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-serif text-lg font-semibold text-[#101827]">Roadmap Phases</h2>
            <button
              type="button"
              onClick={() => onNavigate('roadmap')}
              className="text-xs font-semibold text-[#C27D16] hover:text-[#101827] cursor-pointer"
            >
              Manage →
            </button>
          </div>

          {metrics.phaseProgressData.length === 0 ? (
            <div className="py-8 text-center">
              <p className="text-xs text-[#788092]">No roadmap generated yet.</p>
              <button
                type="button"
                onClick={() => onNavigate('roadmap')}
                className="mt-3 px-4 py-2 text-xs font-semibold text-white bg-[#172033] rounded-lg cursor-pointer"
              >
                Generate 5-Phase Roadmap
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              {metrics.phaseProgressData.map((p) => (
                <div key={p.phase}>
                  <div className="flex items-center justify-between text-xs mb-1.5">
                    <span className="font-medium text-[#202A3A] truncate pr-2">{p.phase}</span>
                    <span className="font-mono text-[#788092] tabular-nums shrink-0">
                      {p.completed}/{p.total} · {p.percent}%
                    </span>
                  </div>
                  <div className="h-1.5 bg-[#172033]/8 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-[#269B72] rounded-full transition-all duration-300"
                      style={{ width: `${p.percent}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Upcoming Milestones */}
        <div className="lg:col-span-4 bg-white rounded-xl border border-[#172033]/10 p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-serif text-lg font-semibold text-[#101827]">Upcoming Milestones</h2>
            <span className="text-xs text-[#788092]">Next up</span>
          </div>

          {metrics.upcomingMilestones.length === 0 ? (
            <p className="text-xs text-[#788092] py-6">
              {workspace.roadmap
                ? 'All scheduled roadmap tasks are completed.'
                : 'Generate your roadmap to populate week-by-week milestones.'}
            </p>
          ) : (
            <div className="divide-y divide-[#172033]/8">
              {metrics.upcomingMilestones.map((m) => (
                <div key={m.id} className="py-3 first:pt-0 last:pb-0">
                  <div className="flex items-center justify-between text-[11px] text-[#788092]">
                    <span className="font-mono tabular-nums">Week {m.week} · {m.hours}h</span>
                    <span
                      className={
                        m.priority === 'HIGH PRIORITY'
                          ? 'text-[#D85C5C] font-semibold'
                          : 'text-[#788092]'
                      }
                    >
                      {m.priority}
                    </span>
                  </div>
                  <div className="text-sm font-medium text-[#101827] mt-1 leading-snug">
                    {m.title}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Recent Activity */}
        <div className="lg:col-span-4 bg-white rounded-xl border border-[#172033]/10 p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-serif text-lg font-semibold text-[#101827]">Recent Activity</h2>
            <span className="text-xs text-[#788092] font-mono tabular-nums">
              {workspace.activityLog.length} logged
            </span>
          </div>

          {workspace.activityLog.length === 0 ? (
            <p className="text-xs text-[#788092] py-6">
              Complete an assessment, roadmap task, or project milestone to start tracking verified progress.
            </p>
          ) : (
            <div className="space-y-3.5">
              {workspace.activityLog.slice(0, 5).map((ev) => (
                <div key={ev.id} className="flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-[#269B72] shrink-0 mt-0.5" />
                  <div className="min-w-0">
                    <div className="text-xs font-medium text-[#101827] leading-snug">{ev.title}</div>
                    <div className="text-[11px] text-[#788092] mt-0.5 flex items-center gap-1.5">
                      <span>{ev.detail}</span>
                      {ev.hoursLogged > 0 && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="inline-flex items-center gap-0.5 font-mono tabular-nums">
                            <Clock className="w-3 h-3" />
                            {ev.hoursLogged}h
                          </span>
                        </>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {insightError && <ErrorBanner message={insightError} onRetry={handleRefreshInsight} />}

      {/* Floating Quick Actions Menu */}
      <div className="fixed bottom-5 right-5 sm:bottom-6 sm:right-6 z-30 flex flex-col items-end">
        {quickMenuOpen && (
          <>
            <div
              className="fixed inset-0 z-10"
              onClick={() => {
                if (runningAction === 'none') setQuickMenuOpen(false);
              }}
            />
            <div
              role="menu"
              aria-label="Quick Actions"
              className="relative z-20 mb-3 w-80 max-w-[calc(100vw-2.5rem)] bg-white rounded-xl border border-[#172033]/15 shadow-xl overflow-hidden"
            >
              <div className="px-4 py-3 bg-[#101827] text-white flex items-center justify-between">
                <div>
                  <div className="text-xs font-semibold text-white">Quick Actions</div>
                  <div className="text-[11px] text-white/60">One-click AI career workflows</div>
                </div>
                <button
                  type="button"
                  disabled={runningAction !== 'none'}
                  onClick={() => setQuickMenuOpen(false)}
                  aria-label="Close Quick Actions"
                  className="p-1 text-white/65 hover:text-white disabled:opacity-40 rounded-md cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {quickActionError && (
                <div
                  role="alert"
                  className="mx-3 mt-3 rounded-lg border border-[#D85C5C]/30 bg-[#D85C5C]/5 px-3 py-2 text-xs text-[#D85C5C] flex items-start gap-2"
                >
                  <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                  <span>{quickActionError}</span>
                </div>
              )}

              <div className="p-2 divide-y divide-[#172033]/8">
                <button
                  type="button"
                  role="menuitem"
                  disabled={runningAction !== 'none'}
                  onClick={handleQuickSuggestProject}
                  className="w-full text-left px-3 py-3 hover:bg-[#F8F8F6] disabled:opacity-60 rounded-lg transition-colors flex items-start gap-3 cursor-pointer"
                >
                  <div className="w-8 h-8 rounded-lg bg-[#172033]/5 text-[#172033] flex items-center justify-center shrink-0 mt-0.5">
                    {runningAction === 'project' ? (
                      <RefreshCw className="w-4 h-4 text-[#D99A32] animate-spin" />
                    ) : (
                      <FolderKanban className="w-4 h-4 text-[#C27D16]" />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="text-xs font-semibold text-[#101827]">
                      {runningAction === 'project'
                        ? 'Generating Next Project...'
                        : 'Suggest Next Project'}
                    </div>
                    <div className="text-[11px] text-[#788092] mt-0.5 leading-snug">
                      Design a tailored portfolio build for your top skill gap
                    </div>
                  </div>
                </button>

                <button
                  type="button"
                  role="menuitem"
                  disabled={runningAction !== 'none'}
                  onClick={handleQuickRerunSkillGap}
                  className="w-full text-left px-3 py-3 hover:bg-[#F8F8F6] disabled:opacity-60 rounded-lg transition-colors flex items-start gap-3 cursor-pointer"
                >
                  <div className="w-8 h-8 rounded-lg bg-[#172033]/5 text-[#172033] flex items-center justify-center shrink-0 mt-0.5">
                    {runningAction === 'gap' ? (
                      <RefreshCw className="w-4 h-4 text-[#D99A32] animate-spin" />
                    ) : (
                      <BarChart3 className="w-4 h-4 text-[#C27D16]" />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="text-xs font-semibold text-[#101827]">
                      {runningAction === 'gap'
                        ? 'Recalculating Skill Gaps...'
                        : 'Rerun Skill Gap Analysis'}
                    </div>
                    <div className="text-[11px] text-[#788092] mt-0.5 leading-snug">
                      Refresh readiness score &amp; ranked gaps with Gemini
                    </div>
                  </div>
                </button>

                <button
                  type="button"
                  role="menuitem"
                  disabled={runningAction !== 'none'}
                  onClick={handleQuickMockInterview}
                  className="w-full text-left px-3 py-3 hover:bg-[#F8F8F6] disabled:opacity-60 rounded-lg transition-colors flex items-start gap-3 cursor-pointer"
                >
                  <div className="w-8 h-8 rounded-lg bg-[#172033]/5 text-[#172033] flex items-center justify-center shrink-0 mt-0.5">
                    <Mic className="w-4 h-4 text-[#C27D16]" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="text-xs font-semibold text-[#101827]">Mock Interview</div>
                    <div className="text-[11px] text-[#788092] mt-0.5 leading-snug">
                      Start a live 5-turn evaluated {workspace.profile.targetCareer} mock
                    </div>
                  </div>
                </button>
              </div>
            </div>
          </>
        )}

        <button
          type="button"
          onClick={() => {
            setQuickActionError('');
            setQuickMenuOpen((v) => !v);
          }}
          aria-expanded={quickMenuOpen}
          aria-haspopup="menu"
          className="relative z-20 inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-[#101827] hover:bg-[#172033] border border-[#D99A32]/40 rounded-lg shadow-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          {runningAction !== 'none' ? (
            <RefreshCw className="w-4 h-4 text-[#E5A13A] animate-spin" />
          ) : quickMenuOpen ? (
            <X className="w-4 h-4 text-[#E5A13A]" />
          ) : (
            <Zap className="w-4 h-4 text-[#E5A13A]" />
          )}
          <span>Quick Actions</span>
        </button>
      </div>
    </div>
  );
}
