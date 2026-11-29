import type { AppView, RoadmapTask, WorkspaceState } from '../types';

export interface StrategicMilestoneItem {
  id: string;
  stepNumber: string;
  source: 'onboarding' | 'roadmap' | 'project';
  sourceLabel: string;
  principle: string;
  title: string;
  targetWindow: string;
  detail: string;
  progress: number;
  status: 'achieved' | 'in_progress' | 'planned';
  completedDate?: string;
  deliverables: Array<{ label: string; done: boolean }>;
  targetView: AppView;
  actionLabel: string;
}

export interface ComputedDashboardMetrics {
  readinessScore: number;
  skillsAssessed: number;
  skillsImproved: number;
  roadmapCompletion: number;
  completedTasks: number;
  totalTasks: number;
  completedProjects: number;
  inProgressProjects: number;
  learningHours: number;
  nextAction: {
    title: string;
    subtitle: string;
    ctaLabel: string;
    targetView: 'assessment' | 'skill-gap' | 'roadmap' | 'projects' | 'interview';
    task?: RoadmapTask;
  };
  weakestSkill: string;
  weeklyActivityData: Array<{ day: string; hours: number; tasks: number }>;
  phaseProgressData: Array<{ phase: string; shortLabel: string; completed: number; total: number; percent: number }>;
  skillChartData: Array<{ skill: string; current: number; target: number; source: 'measured' | 'estimated' }>;
  upcomingMilestones: Array<{ id: string; title: string; phase: string; week: number; priority: string; hours: number }>;
  strategicMilestones: StrategicMilestoneItem[];
  overallTrajectoryProgress: number;
}

export function computeWorkspaceMetrics(state: WorkspaceState): ComputedDashboardMetrics {
  const allTasks = state.roadmap
    ? state.roadmap.phases.flatMap((p) =>
        p.tasks.map((t) => ({ ...t, phaseName: p.phaseName }))
      )
    : [];

  const totalTasks = allTasks.length;
  const completedTasks = allTasks.filter((t) => t.completed).length;
  const roadmapCompletion = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

  const completedProjects = state.projects.filter((p) => p.status === 'completed').length;
  const inProgressProjects = state.projects.filter((p) => p.status === 'in_progress').length;

  const measuredEntries = Object.values(state.latestSkillScores);
  const skillsAssessed = measuredEntries.length;

  // Count skills whose latest measured score improved over a prior assessment OR via completed roadmap tasks targeting that skill
  const improvedSkillSet = new Set<string>();
  for (const s of measuredEntries) {
    if (typeof s.previousScore === 'number' && s.score > s.previousScore) {
      improvedSkillSet.add(s.skill.toLowerCase());
    }
  }
  for (const t of allTasks) {
    if (t.completed && t.skill) {
      improvedSkillSet.add(t.skill.toLowerCase());
    }
  }
  const skillsImproved = improvedSkillSet.size;

  // Compute learning hours strictly from real completed tasks, completed project milestones, assessments, and logged activities
  const hoursFromTasks = allTasks
    .filter((t) => t.completed)
    .reduce((sum, t) => sum + (t.estimatedHours || 2), 0);

  const hoursFromProjects = state.projects.reduce((sum, proj) => {
    if (proj.status === 'completed') return sum + (proj.estimatedHours || 10);
    const doneMilestones = proj.milestones.filter((m) => m.completed).length;
    if (doneMilestones === 0 || proj.milestones.length === 0) return sum;
    return sum + Math.round(((proj.estimatedHours || 10) * doneMilestones) / proj.milestones.length);
  }, 0);

  const hoursFromAssessments = state.assessmentHistory.length * 1;
  const hoursFromInterviews = state.interviewSessionsCompleted * 1;
  const learningHours = hoursFromTasks + hoursFromProjects + hoursFromAssessments + hoursFromInterviews;

  // Compute Career Readiness Score strictly from real state components:
  // - Base skill proficiency (from skillGap or measured scores): 50% weight
  // - Roadmap execution completion: 30% weight
  // - Practical project delivery: 15% weight
  // - Interview readiness bonus: 5% weight
  let skillComponent = 0;
  if (state.skillGap && state.skillGap.skills.length > 0) {
    const avgRatio =
      state.skillGap.skills.reduce((acc, s) => {
        const req = Math.max(s.requiredScore, 1);
        return acc + Math.min(1, s.currentScore / req);
      }, 0) / state.skillGap.skills.length;
    skillComponent = Math.round(avgRatio * 100);
  } else if (measuredEntries.length > 0) {
    skillComponent = Math.round(
      measuredEntries.reduce((acc, s) => acc + s.score, 0) / measuredEntries.length
    );
  } else {
    // Baseline from profile declared skills before formal assessment
    const declaredCount =
      state.profile.skills.length +
      state.profile.programmingLanguages.length +
      state.profile.frameworks.length;
    skillComponent = Math.min(35, declaredCount * 4);
  }

  const projectScore = Math.min(100, completedProjects * 40 + inProgressProjects * 15);
  const interviewScore = state.lastInterviewAverageScore ?? (state.interviewSessionsCompleted > 0 ? 60 : 0);

  const readinessScore = Math.min(
    100,
    Math.round(
      skillComponent * 0.5 +
        roadmapCompletion * 0.3 +
        projectScore * 0.15 +
        interviewScore * 0.05
    )
  );

  // Weakest priority skill
  let weakestSkill = 'Not yet assessed';
  if (state.skillGap && state.skillGap.skills.length > 0) {
    const sorted = [...state.skillGap.skills].sort((a, b) => b.gap - a.gap);
    weakestSkill = `${sorted[0].skill} (${sorted[0].currentScore}% vs ${sorted[0].requiredScore}% target)`;
  } else if (measuredEntries.length > 0) {
    const sorted = [...measuredEntries].sort((a, b) => a.score - b.score);
    weakestSkill = `${sorted[0].skill} (${sorted[0].score}%)`;
  }

  // Determine most important next action dynamically
  let nextAction: ComputedDashboardMetrics['nextAction'];
  const firstPendingTask = allTasks.find((t) => !t.completed);
  if (skillsAssessed === 0) {
    nextAction = {
      title: `Take the ${state.profile.targetCareer} Diagnostic Assessment`,
      subtitle: 'Establish measured baseline scores across your core role competencies before locking in your roadmap.',
      ctaLabel: 'Start Skill Assessment',
      targetView: 'assessment',
    };
  } else if (!state.skillGap) {
    nextAction = {
      title: 'Run Your AI Skill Gap Analysis',
      subtitle: 'Compare your measured assessment scores against industry expectations to rank high-priority gaps.',
      ctaLabel: 'Analyse Skill Gaps',
      targetView: 'skill-gap',
    };
  } else if (!state.roadmap) {
    nextAction = {
      title: 'Generate Your 5-Phase Learning Roadmap',
      subtitle: `Turn your skill gaps into a week-by-week plan calibrated to ${state.profile.weeklyHours} hrs/week.`,
      ctaLabel: 'Build Roadmap',
      targetView: 'roadmap',
    };
  } else if (firstPendingTask) {
    nextAction = {
      title: firstPendingTask.title,
      subtitle: `${firstPendingTask.phaseName} · Week ${firstPendingTask.weekNumber} · ${firstPendingTask.skill} · ${firstPendingTask.estimatedHours} hrs`,
      ctaLabel: 'Open Roadmap',
      targetView: 'roadmap',
      task: firstPendingTask,
    };
  } else if (completedProjects === 0) {
    nextAction = {
      title: 'Ship Your First Portfolio Project',
      subtitle: 'Translate your completed roadmap skills into demonstrable industry-grade project proof.',
      ctaLabel: 'View Projects',
      targetView: 'projects',
    };
  } else {
    nextAction = {
      title: `Run a ${state.profile.targetCareer} Mock Interview`,
      subtitle: 'Stress-test your technical explanations and project storytelling with live AI evaluation.',
      ctaLabel: 'Start Mock Interview',
      targetView: 'interview',
    };
  }

  // Weekly learning activity built strictly from activityLog timestamps over the last 7 days
  const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const now = new Date();
  const weeklyActivityData: Array<{ day: string; hours: number; tasks: number }> = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date(now);
    d.setDate(now.getDate() - i);
    const dayKey = d.toISOString().slice(0, 10);
    const matching = state.activityLog.filter((ev) => ev.timestamp.slice(0, 10) === dayKey);
    const dayHours = matching.reduce((sum, ev) => sum + (ev.hoursLogged || 0), 0);
    weeklyActivityData.push({
      day: days[d.getDay()],
      hours: Number(dayHours.toFixed(1)),
      tasks: matching.length,
    });
  }

  // Phase progress data
  const phaseProgressData = state.roadmap
    ? state.roadmap.phases.map((p) => {
        const done = p.tasks.filter((t) => t.completed).length;
        const tot = p.tasks.length;
        return {
          phase: p.phaseName,
          shortLabel: `Phase ${p.phaseNumber}`,
          completed: done,
          total: tot,
          percent: tot > 0 ? Math.round((done / tot) * 100) : 0,
        };
      })
    : [];

  // Skill chart data
  const skillChartData: ComputedDashboardMetrics['skillChartData'] = state.skillGap
    ? state.skillGap.skills.map((s) => ({
        skill: s.skill,
        current: s.currentScore,
        target: s.requiredScore,
        source: s.scoreSource,
      }))
    : measuredEntries.map((s) => ({
        skill: s.skill,
        current: s.score,
        target: 80,
        source: 'measured',
      }));

  // Upcoming milestones (next 4 incomplete tasks)
  const upcomingMilestones = allTasks
    .filter((t) => !t.completed)
    .slice(0, 4)
    .map((t) => ({
      id: t.id,
      title: t.title,
      phase: t.phaseName,
      week: t.weekNumber,
      priority: t.priority,
      hours: t.estimatedHours,
    }));

  // Compute Strategic Milestones timeline directly derived from onboarding goals, roadmap phases, and project history
  const parseMonths = (timeline: string): number => {
    const match = timeline.match(/(\d+)/);
    return match ? Math.max(3, Math.min(24, Number(match[1]))) : 6;
  };
  const totalMonths = parseMonths(state.profile.targetTimeline || '6 months');

  const formatShortDate = (iso?: string): string | undefined => {
    if (!iso) return undefined;
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return undefined;
    return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  };

  const statusFromPct = (pct: number): StrategicMilestoneItem['status'] => {
    if (pct >= 100) return 'achieved';
    if (pct > 0) return 'in_progress';
    return 'planned';
  };

  const rawMilestones: Array<Omit<StrategicMilestoneItem, 'stepNumber'>> = [];

  // 1. Onboarding Goal & Baseline Anchor
  const baselineProgress = state.profile.onboardingCompleted
    ? skillsAssessed > 0
      ? 100
      : 60
    : 20;
  const firstAssessmentDate =
    state.assessmentHistory.length > 0
      ? formatShortDate(state.assessmentHistory[state.assessmentHistory.length - 1].completedAt)
      : undefined;

  rawMilestones.push({
    id: 'ms-onboarding-goal',
    source: 'onboarding',
    sourceLabel: 'Onboarding Goal',
    principle: 'Dhyeya & Anvikshiki',
    title: `Target Defined: ${state.profile.targetCareer}`,
    targetWindow: 'Start · Baseline',
    detail:
      skillsAssessed > 0
        ? `Onboarding completed (${state.profile.weeklyHours}h/wk, ${state.profile.targetTimeline}) · ${skillsAssessed} core skills diagnostically verified.`
        : `Onboarding completed (${state.profile.weeklyHours}h/wk, ${state.profile.targetTimeline}) · take your first skill assessment to verify baseline.`,
    progress: baselineProgress,
    status: statusFromPct(baselineProgress),
    completedDate: baselineProgress >= 100 ? firstAssessmentDate : undefined,
    deliverables: [
      { label: `Career goal locked: ${state.profile.targetCareer}`, done: state.profile.onboardingCompleted },
      { label: `Diagnostic skill baseline (${skillsAssessed} measured)`, done: skillsAssessed > 0 },
      { label: 'AI Skill Gap benchmark generated', done: Boolean(state.skillGap) },
    ],
    targetView: skillsAssessed > 0 ? 'skill-gap' : 'assessment',
    actionLabel: skillsAssessed > 0 ? 'Inspect Gap Matrix' : 'Take Assessment',
  });

  // 2. Roadmap Phase Milestones derived directly from workspace.roadmap.phases
  const phasePrinciples = ['Niti · Phase 1', 'Niti · Phase 2', 'Kriya · Phase 3', 'Kriya · Phase 4', 'Siddhi · Phase 5'];
  if (state.roadmap && state.roadmap.phases.length > 0) {
    state.roadmap.phases.forEach((phase, idx) => {
      const doneTasks = phase.tasks.filter((t) => t.completed);
      const pct =
        phase.tasks.length > 0
          ? Math.round((doneTasks.length / phase.tasks.length) * 100)
          : 0;
      const latestCompletedIso = doneTasks
        .map((t) => t.completedAt)
        .filter((d): d is string => Boolean(d))
        .sort()
        .pop();

      const cleanPhaseTitle = phase.phaseName.replace(/^PHASE\s*\d+\s*:\s*/i, '');
      const formattedTitle =
        cleanPhaseTitle.charAt(0).toUpperCase() + cleanPhaseTitle.slice(1).toLowerCase();

      rawMilestones.push({
        id: `ms-roadmap-phase-${phase.phaseNumber}`,
        source: 'roadmap',
        sourceLabel: `Roadmap · Phase ${phase.phaseNumber}`,
        principle: phasePrinciples[idx] || `Niti · Phase ${phase.phaseNumber}`,
        title: formattedTitle,
        targetWindow: phase.weekRange || `Phase ${phase.phaseNumber}`,
        detail: `${phase.objective} (${doneTasks.length}/${phase.tasks.length} tasks done)`,
        progress: pct,
        status: statusFromPct(pct),
        completedDate: pct >= 100 ? formatShortDate(latestCompletedIso) : undefined,
        deliverables: phase.tasks.map((t) => ({
          label: `Wk ${t.weekNumber}: ${t.title}`,
          done: t.completed,
        })),
        targetView: 'roadmap',
        actionLabel: 'Open Roadmap Phase',
      });
    });
  } else {
    rawMilestones.push({
      id: 'ms-roadmap-pending',
      source: 'roadmap',
      sourceLabel: 'Roadmap',
      principle: 'Niti',
      title: 'Generate 5-Phase Adaptive Roadmap',
      targetWindow: `Months 1–${Math.max(2, totalMonths - 1)}`,
      detail: `Sequence Foundation through Career Preparation calibrated to ${state.profile.weeklyHours} hrs/week.`,
      progress: 0,
      status: 'planned',
      deliverables: [
        { label: 'Generate personalised 5-phase learning roadmap', done: false },
      ],
      targetView: 'roadmap',
      actionLabel: 'Build Roadmap',
    });
  }

  // 3. Project History Milestones derived directly from workspace.projects
  if (state.projects.length > 0) {
    const difficultyOrder: Record<string, number> = {
      BEGINNER: 1,
      INTERMEDIATE: 2,
      ADVANCED: 3,
    };
    const sortedProjects = [...state.projects].sort((a, b) => {
      const statusWeight = (s: string) => (s === 'completed' ? 0 : s === 'in_progress' ? 1 : 2);
      const diff = statusWeight(a.status) - statusWeight(b.status);
      if (diff !== 0) return diff;
      return (difficultyOrder[a.difficulty] || 2) - (difficultyOrder[b.difficulty] || 2);
    });

    sortedProjects.forEach((proj) => {
      const doneMs = proj.milestones.filter((m) => m.completed).length;
      const totalMs = proj.milestones.length;
      const pct =
        proj.status === 'completed'
          ? 100
          : totalMs > 0
          ? Math.round((doneMs / totalMs) * 100)
          : proj.status === 'in_progress'
          ? 25
          : 0;

      rawMilestones.push({
        id: `ms-project-${proj.id}`,
        source: 'project',
        sourceLabel: `Project · ${proj.difficulty}`,
        principle: 'Kriya · Portfolio Proof',
        title: proj.name,
        targetWindow:
          proj.status === 'completed' && proj.completedAt
            ? `Shipped ${formatShortDate(proj.completedAt)}`
            : `${proj.estimatedHours}h build`,
        detail: `${doneMs}/${totalMs} implementation milestones verified · ${proj.skillsDemonstrated.slice(0, 3).join(', ')}`,
        progress: pct,
        status: statusFromPct(pct),
        completedDate: proj.status === 'completed' ? formatShortDate(proj.completedAt) : undefined,
        deliverables: proj.milestones.map((m) => ({
          label: m.title,
          done: m.completed,
        })),
        targetView: 'projects',
        actionLabel: proj.status === 'completed' ? 'Review Build' : 'Continue Project',
      });
    });
  } else {
    rawMilestones.push({
      id: 'ms-project-pending',
      source: 'project',
      sourceLabel: 'Project History',
      principle: 'Kriya · Portfolio Proof',
      title: 'Ship Practical Portfolio Projects',
      targetWindow: `Months 2–${totalMonths}`,
      detail: 'Build Beginner, Intermediate, and Advanced engineering proof aligned to your target role.',
      progress: 0,
      status: 'planned',
      deliverables: [
        { label: 'Generate & ship portfolio project recommendations', done: false },
      ],
      targetView: 'projects',
      actionLabel: 'Explore Projects',
    });
  }

  // 4. Long-Term Career Destination Milestone (Siddhi)
  const interviewReadiness =
    state.lastInterviewAverageScore !== null
      ? state.lastInterviewAverageScore
      : state.interviewSessionsCompleted > 0
      ? 60
      : 0;
  const finalGoalProgress = Math.min(
    100,
    Math.round(readinessScore * 0.7 + interviewReadiness * 0.3)
  );

  rawMilestones.push({
    id: 'ms-long-term-destination',
    source: 'onboarding',
    sourceLabel: 'Long-Term Goal',
    principle: 'Siddhi · Industry Readiness',
    title: `Industry-Ready ${state.profile.targetCareer}`,
    targetWindow: `Month ${totalMonths} Horizon`,
    detail: `Overall readiness ${readinessScore}% · ${completedTasks}/${totalTasks} roadmap tasks · ${completedProjects} project${completedProjects === 1 ? '' : 's'} shipped · ${state.interviewSessionsCompleted} interview eval${state.interviewSessionsCompleted === 1 ? '' : 's'}.`,
    progress: finalGoalProgress,
    status: statusFromPct(finalGoalProgress),
    deliverables: [
      { label: 'Career readiness benchmark >= 80%', done: readinessScore >= 80 },
      { label: 'At least 2 portfolio projects shipped', done: completedProjects >= 2 },
      { label: 'Verified mock interview evaluation completed', done: state.interviewSessionsCompleted > 0 },
    ],
    targetView: 'interview',
    actionLabel: 'Run Mock Interview',
  });

  const strategicMilestones: StrategicMilestoneItem[] = rawMilestones.map((item, idx) => ({
    ...item,
    stepNumber: String(idx + 1).padStart(2, '0'),
  }));

  const overallTrajectoryProgress = Math.round(
    strategicMilestones.reduce((sum, item) => sum + item.progress, 0) /
      Math.max(strategicMilestones.length, 1)
  );

  return {
    readinessScore,
    skillsAssessed,
    skillsImproved,
    roadmapCompletion,
    completedTasks,
    totalTasks,
    completedProjects,
    inProgressProjects,
    learningHours,
    nextAction,
    weakestSkill,
    weeklyActivityData,
    phaseProgressData,
    skillChartData,
    upcomingMilestones,
    strategicMilestones,
    overallTrajectoryProgress,
  };
}
