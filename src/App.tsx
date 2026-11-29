import React, { useEffect, useMemo, useState } from 'react';
import type {
  ActivityEvent,
  AppView,
  ArenaModuleId,
  AssessmentAttempt,
  CareerRecommendationBundle,
  DailySutrasState,
  DashboardInsight,
  InterviewCategory,
  LearningRoadmap,
  MentorMessage,
  PrakritiSwadharmaDiagnosis,
  ProjectRecommendation,
  SkillGapAnalysis,
  StudentProfile,
  WorkspaceState,
} from './types';
import { storageService } from './services/storage';
import { computeWorkspaceMetrics } from './services/analytics';
import LandingPage from './components/LandingPage';
import AuthView from './components/AuthView';
import OnboardingWizard from './components/OnboardingWizard';
import AppShell from './components/AppShell';
import DashboardView from './components/DashboardView';
import DailySutrasView from './components/DailySutrasView';
import PrakritiSwadharmaView from './components/PrakritiSwadharmaView';
import CareerExplorationView from './components/CareerExplorationView';
import SkillAssessmentView from './components/SkillAssessmentView';
import SkillGapView from './components/SkillGapView';
import RoadmapView from './components/RoadmapView';
import ProjectsView from './components/ProjectsView';
import MentorView from './components/MentorView';
import InterviewPrepView from './components/InterviewPrepView';
import StrategicArenaView from './components/StrategicArenaView';
import ProfileSettingsView from './components/ProfileSettingsView';

export default function App() {
  const [workspace, setWorkspace] = useState<WorkspaceState | null>(() =>
    storageService.loadActiveWorkspace()
  );
  const [activeView, setActiveView] = useState<AppView>(() => {
    const existing = storageService.loadActiveWorkspace();
    if (!existing) return 'landing';
    return existing.profile.onboardingCompleted ? 'dashboard' : 'onboarding';
  });
  const [authInitialMode, setAuthInitialMode] = useState<'signin' | 'signup'>('signup');
  const [autoStartMockInterview, setAutoStartMockInterview] = useState(false);
  const [arenaInitialModule, setArenaInitialModule] = useState<ArenaModuleId>('dilemma');

  useEffect(() => {
    if (workspace) {
      storageService.saveWorkspace(workspace);
    }
  }, [workspace]);

  const metrics = useMemo(() => {
    if (!workspace) return null;
    return computeWorkspaceMetrics(workspace);
  }, [workspace]);

  const updateWorkspace = (updater: (prev: WorkspaceState) => WorkspaceState) => {
    setWorkspace((prev) => {
      if (!prev) return prev;
      return updater(prev);
    });
  };

  const appendActivity = (
    prev: WorkspaceState,
    event: Omit<ActivityEvent, 'id' | 'timestamp'>
  ): ActivityEvent[] => {
    const item: ActivityEvent = {
      ...event,
      id: `act-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      timestamp: new Date().toISOString(),
    };
    return [item, ...prev.activityLog].slice(0, 60);
  };

  const handleEnterDemo = () => {
    storageService.setActiveSession({ mode: 'demo', userId: 'demo-aarav-sharma' });
    const demo = storageService.loadDemoWorkspace();
    setWorkspace(demo);
    setActiveView('dashboard');
  };

  const handleAuthenticated = (loaded: WorkspaceState) => {
    setWorkspace(loaded);
    setActiveView(loaded.profile.onboardingCompleted ? 'dashboard' : 'onboarding');
  };

  const handleSignOut = () => {
    storageService.signOut();
    setWorkspace(null);
    setActiveView('landing');
  };

  const handleOnboardingComplete = (completedProfile: StudentProfile) => {
    updateWorkspace((prev) => ({
      ...prev,
      profile: completedProfile,
      activityLog: appendActivity(prev, {
        type: 'strategy_updated',
        title: `Completed Strategy Profile for ${completedProfile.targetCareer}`,
        detail: `${completedProfile.weeklyHours} hrs/week · ${completedProfile.targetTimeline}`,
        hoursLogged: 0,
      }),
    }));
    setActiveView('dashboard');
  };

  const handleSelectTargetCareer = (careerTitle: string) => {
    updateWorkspace((prev) => ({
      ...prev,
      profile: {
        ...prev.profile,
        targetCareer: careerTitle,
      },
      activityLog: appendActivity(prev, {
        type: 'strategy_updated',
        title: `Selected Target Career: ${careerTitle}`,
        detail: 'Dhyeya updated across workspace',
        hoursLogged: 0,
      }),
    }));
  };

  const handleSaveRecommendations = (bundle: CareerRecommendationBundle) => {
    updateWorkspace((prev) => ({
      ...prev,
      careerRecommendations: bundle,
    }));
  };

  const handleSavePrakritiDiagnosis = (diagnosis: PrakritiSwadharmaDiagnosis) => {
    updateWorkspace((prev) => ({
      ...prev,
      prakritiDiagnosis: diagnosis,
      activityLog: appendActivity(prev, {
        type: 'strategy_updated',
        title: `Prakriti Diagnosed: ${diagnosis.prakriti_profile.archetype} (${diagnosis.prakriti_profile.title})`,
        detail: `Top Swadharma Match: ${diagnosis.swadharma_alignment.target_role}`,
        hoursLogged: 0,
      }),
    }));
  };

  const handleConfirmSwadharmaStrategy = ({
    targetRole,
    skillGap,
    roadmap,
  }: {
    targetRole: string;
    skillGap: SkillGapAnalysis;
    roadmap: LearningRoadmap;
  }) => {
    updateWorkspace((prev) => ({
      ...prev,
      profile: {
        ...prev.profile,
        targetCareer: targetRole,
      },
      prakritiDiagnosis: prev.prakritiDiagnosis
        ? {
            ...prev.prakritiDiagnosis,
            confirmedRole: targetRole,
          }
        : prev.prakritiDiagnosis,
      skillGap,
      roadmap,
      activityLog: appendActivity(prev, {
        type: 'strategy_updated',
        title: `Confirmed Swadharma Path: ${targetRole}`,
        detail: `Auto-built Atmabala Gap (${skillGap.readinessPercentage}%) & ${roadmap.totalWeeks}-week Roadmap`,
        hoursLogged: 0,
      }),
    }));
  };

  const handleCompleteAssessment = (attempt: AssessmentAttempt) => {
    updateWorkspace((prev) => {
      const nextScores = { ...prev.latestSkillScores };
      for (const s of attempt.skillBreakdown) {
        nextScores[s.skill] = s;
      }
      return {
        ...prev,
        assessmentHistory: [attempt, ...prev.assessmentHistory],
        latestSkillScores: nextScores,
        activityLog: appendActivity(prev, {
          type: 'assessment_completed',
          title: `Completed ${attempt.careerRole} Diagnostic Assessment`,
          detail: `Scored ${attempt.overallScore}% (${attempt.correctAnswers}/${attempt.totalQuestions})`,
          hoursLogged: 1,
        }),
      };
    });
  };

  const handleSaveSkillGap = (analysis: SkillGapAnalysis) => {
    updateWorkspace((prev) => ({
      ...prev,
      skillGap: analysis,
      activityLog: appendActivity(prev, {
        type: 'strategy_updated',
        title: `Generated AI Skill Gap Analysis for ${analysis.targetRole}`,
        detail: `Readiness evaluated at ${analysis.readinessPercentage}%`,
        hoursLogged: 0,
      }),
    }));
  };

  const handleSaveRoadmap = (
    roadmap: LearningRoadmap,
    weeklyHours: number,
    targetTimeline: string
  ) => {
    updateWorkspace((prev) => ({
      ...prev,
      profile: {
        ...prev.profile,
        weeklyHours,
        targetTimeline,
      },
      roadmap,
      activityLog: appendActivity(prev, {
        type: 'strategy_updated',
        title: `Generated 5-Phase Roadmap (${roadmap.totalWeeks} weeks)`,
        detail: `${weeklyHours} hrs/week · ${targetTimeline}`,
        hoursLogged: 0,
      }),
    }));
  };

  const handleToggleRoadmapTask = (phaseNumber: number, taskId: string) => {
    updateWorkspace((prev) => {
      if (!prev.roadmap) return prev;
      let toggledTitle = '';
      let toggledSkill = '';
      let toggledHours = 0;
      let nowCompleted = false;

      const nextPhases = prev.roadmap.phases.map((p) => {
        if (p.phaseNumber !== phaseNumber) return p;
        return {
          ...p,
          tasks: p.tasks.map((t) => {
            if (t.id !== taskId) return t;
            nowCompleted = !t.completed;
            toggledTitle = t.title;
            toggledSkill = t.skill;
            toggledHours = t.estimatedHours;
            return {
              ...t,
              completed: nowCompleted,
              completedAt: nowCompleted ? new Date().toISOString() : undefined,
            };
          }),
        };
      });

      return {
        ...prev,
        roadmap: { ...prev.roadmap, phases: nextPhases },
        activityLog: nowCompleted
          ? appendActivity(prev, {
              type: 'task_completed',
              title: `Completed: ${toggledTitle}`,
              detail: `Phase ${phaseNumber} · ${toggledSkill}`,
              hoursLogged: toggledHours,
            })
          : prev.activityLog,
      };
    });
  };

  const handleReplaceProjects = (projects: ProjectRecommendation[]) => {
    updateWorkspace((prev) => ({
      ...prev,
      projects,
    }));
  };

  const handleAddProject = (project: ProjectRecommendation) => {
    updateWorkspace((prev) => ({
      ...prev,
      projects: [project, ...prev.projects],
    }));
  };

  const handleToggleProjectMilestone = (projectId: string, milestoneId: string) => {
    updateWorkspace((prev) => {
      let loggedEvent: Omit<ActivityEvent, 'id' | 'timestamp'> | null = null;
      const nextProjects = prev.projects.map((proj) => {
        if (proj.id !== projectId) return proj;
        const nextMilestones = proj.milestones.map((m) => {
          if (m.id !== milestoneId) return m;
          const nextDone = !m.completed;
          if (nextDone) {
            loggedEvent = {
              type: 'milestone_completed',
              title: `Milestone Verified: ${m.title}`,
              detail: proj.name,
              hoursLogged: Math.max(1, Math.round(proj.estimatedHours / Math.max(proj.milestones.length, 1))),
            };
          }
          return { ...m, completed: nextDone };
        });

        const allDone = nextMilestones.length > 0 && nextMilestones.every((m) => m.completed);
        const anyDone = nextMilestones.some((m) => m.completed);
        const nextStatus: ProjectRecommendation['status'] = allDone
          ? 'completed'
          : anyDone
          ? 'in_progress'
          : proj.status;

        return {
          ...proj,
          milestones: nextMilestones,
          status: nextStatus,
          completedAt: allDone ? new Date().toISOString() : proj.completedAt,
        };
      });

      return {
        ...prev,
        projects: nextProjects,
        activityLog: loggedEvent ? appendActivity(prev, loggedEvent) : prev.activityLog,
      };
    });
  };

  const handleSetProjectStatus = (
    projectId: string,
    status: ProjectRecommendation['status']
  ) => {
    updateWorkspace((prev) => {
      let completedProj: ProjectRecommendation | null = null;
      const nextProjects = prev.projects.map((p) => {
        if (p.id !== projectId) return p;
        const updated: ProjectRecommendation = {
          ...p,
          status,
          completedAt: status === 'completed' ? new Date().toISOString() : undefined,
          milestones:
            status === 'completed'
              ? p.milestones.map((m) => ({ ...m, completed: true }))
              : p.milestones,
        };
        if (status === 'completed' && p.status !== 'completed') {
          completedProj = updated;
        }
        return updated;
      });

      return {
        ...prev,
        projects: nextProjects,
        activityLog: completedProj
          ? appendActivity(prev, {
              type: 'project_completed',
              title: `Shipped Project: ${(completedProj as ProjectRecommendation).name}`,
              detail: `${(completedProj as ProjectRecommendation).difficulty} · Portfolio verified`,
              hoursLogged: (completedProj as ProjectRecommendation).estimatedHours,
            })
          : prev.activityLog,
      };
    });
  };

  const handleUpdateMentorMessages = (messages: MentorMessage[]) => {
    updateWorkspace((prev) => ({
      ...prev,
      mentorMessages: messages,
    }));
  };

  const handleRecordInterviewCompletion = (
    averageScore: number,
    category: InterviewCategory,
    role: string
  ) => {
    updateWorkspace((prev) => ({
      ...prev,
      interviewSessionsCompleted: prev.interviewSessionsCompleted + 1,
      lastInterviewAverageScore: averageScore,
      activityLog: appendActivity(prev, {
        type: 'interview_completed',
        title: `Evaluated ${category} Practice (${role})`,
        detail: `Score: ${averageScore}/100`,
        hoursLogged: 1,
      }),
    }));
  };

  const handleRecordArenaResult = ({
    module,
    score,
    xpEarned,
    title,
    detail,
  }: {
    module: ArenaModuleId;
    score: number;
    xpEarned: number;
    title: string;
    detail: string;
  }) => {
    updateWorkspace((prev) => {
      const current = prev.arenaStats ?? {
        dilemmasCompleted: 0,
        bestNitiScore: null,
        aptitudeBattlesCompleted: 0,
        bestAptitudeScore: null,
        yogakshemaCompleted: 0,
        bestYogakshemaScore: null,
        totalArenaXp: 0,
      };
      const nextArena = {
        ...current,
        totalArenaXp: current.totalArenaXp + xpEarned,
        dilemmasCompleted:
          module === 'dilemma' ? current.dilemmasCompleted + 1 : current.dilemmasCompleted,
        bestNitiScore:
          module === 'dilemma'
            ? Math.max(current.bestNitiScore ?? 0, score)
            : current.bestNitiScore,
        aptitudeBattlesCompleted:
          module === 'aptitude'
            ? current.aptitudeBattlesCompleted + 1
            : current.aptitudeBattlesCompleted,
        bestAptitudeScore:
          module === 'aptitude'
            ? Math.max(current.bestAptitudeScore ?? 0, score)
            : current.bestAptitudeScore,
        yogakshemaCompleted:
          module === 'yogakshema' ? current.yogakshemaCompleted + 1 : current.yogakshemaCompleted,
        bestYogakshemaScore:
          module === 'yogakshema'
            ? Math.max(current.bestYogakshemaScore ?? 0, score)
            : current.bestYogakshemaScore,
      };
      return {
        ...prev,
        arenaStats: nextArena,
        interviewSessionsCompleted:
          module === 'yogakshema'
            ? prev.interviewSessionsCompleted + 1
            : prev.interviewSessionsCompleted,
        lastInterviewAverageScore:
          module === 'yogakshema' ? score : prev.lastInterviewAverageScore,
        activityLog: appendActivity(prev, {
          type: 'interview_completed',
          title,
          detail: `${detail} · +${xpEarned} Arena XP`,
          hoursLogged: 0.5,
        }),
      };
    });
  };

  const handleUpdateDashboardInsight = (insight: DashboardInsight) => {
    updateWorkspace((prev) => ({
      ...prev,
      dashboardInsight: insight,
    }));
  };

  const handleUpdateSutras = (
    nextState: DailySutrasState,
    activityLogEntry?: { title: string; detail: string }
  ) => {
    updateWorkspace((prev) => ({
      ...prev,
      dailySutras: nextState,
      activityLog: activityLogEntry
        ? appendActivity(prev, {
            type: 'strategy_updated',
            title: activityLogEntry.title,
            detail: activityLogEntry.detail,
            hoursLogged: 0.25,
          })
        : prev.activityLog,
    }));
  };

  const handleSaveProfile = (profile: StudentProfile) => {
    updateWorkspace((prev) => ({
      ...prev,
      profile,
    }));
  };

  const handleResetDemo = () => {
    const fresh = storageService.resetDemoWorkspace();
    setWorkspace(fresh);
  };

  // ROUTE DISPATCH
  if (activeView === 'landing') {
    return (
      <LandingPage
        hasActiveSession={Boolean(workspace)}
        onStartJourney={() => {
          if (workspace) {
            setActiveView(workspace.profile.onboardingCompleted ? 'dashboard' : 'onboarding');
          } else {
            setAuthInitialMode('signup');
            setActiveView('auth');
          }
        }}
        onSignIn={() => {
          setAuthInitialMode('signin');
          setActiveView('auth');
        }}
        onEnterDemo={handleEnterDemo}
        onResumeWorkspace={() => {
          if (workspace) {
            setActiveView(workspace.profile.onboardingCompleted ? 'dashboard' : 'onboarding');
          } else {
            setActiveView('auth');
          }
        }}
      />
    );
  }

  if (activeView === 'auth' || !workspace || !metrics) {
    return (
      <AuthView
        initialMode={authInitialMode}
        onAuthenticated={handleAuthenticated}
        onEnterDemo={handleEnterDemo}
        onBackToLanding={() => setActiveView('landing')}
      />
    );
  }

  if (activeView === 'onboarding') {
    return (
      <OnboardingWizard
        initialProfile={workspace.profile}
        onComplete={handleOnboardingComplete}
        onCancel={
          workspace.profile.onboardingCompleted ? () => setActiveView('dashboard') : undefined
        }
      />
    );
  }

  return (
    <AppShell
      activeView={activeView}
      workspace={workspace}
      metrics={metrics}
      onNavigate={setActiveView}
      onSignOut={handleSignOut}
      onGoToLanding={() => setActiveView('landing')}
    >
      {activeView === 'dashboard' && (
        <DashboardView
          workspace={workspace}
          metrics={metrics}
          onNavigate={setActiveView}
          onUpdateInsight={handleUpdateDashboardInsight}
          onAddProject={handleAddProject}
          onSaveSkillGap={handleSaveSkillGap}
          onLaunchMockInterview={() => {
            setAutoStartMockInterview(true);
            setActiveView('interview');
          }}
          onLaunchArenaModule={(mod) => {
            setArenaInitialModule(mod);
            setActiveView('arena');
          }}
          onUpdateSutras={handleUpdateSutras}
        />
      )}
      {activeView === 'sutras' && (
        <DailySutrasView
          workspace={workspace}
          onUpdateSutras={handleUpdateSutras}
        />
      )}
      {activeView === 'prakriti' && (
        <PrakritiSwadharmaView
          workspace={workspace}
          onSaveDiagnosis={handleSavePrakritiDiagnosis}
          onConfirmSwadharmaStrategy={handleConfirmSwadharmaStrategy}
          onNavigate={setActiveView}
        />
      )}
      {activeView === 'careers' && (
        <CareerExplorationView
          workspace={workspace}
          onSelectTargetCareer={handleSelectTargetCareer}
          onSaveRecommendations={handleSaveRecommendations}
          onNavigate={setActiveView}
        />
      )}
      {activeView === 'assessment' && (
        <SkillAssessmentView
          workspace={workspace}
          onCompleteAssessment={handleCompleteAssessment}
          onNavigate={setActiveView}
        />
      )}
      {activeView === 'skill-gap' && (
        <SkillGapView
          workspace={workspace}
          onSaveSkillGap={handleSaveSkillGap}
          onNavigate={setActiveView}
        />
      )}
      {activeView === 'roadmap' && (
        <RoadmapView
          workspace={workspace}
          onSaveRoadmap={handleSaveRoadmap}
          onToggleTask={handleToggleRoadmapTask}
        />
      )}
      {activeView === 'projects' && (
        <ProjectsView
          workspace={workspace}
          onReplaceProjects={handleReplaceProjects}
          onAddProject={handleAddProject}
          onToggleMilestone={handleToggleProjectMilestone}
          onSetProjectStatus={handleSetProjectStatus}
        />
      )}
      {activeView === 'mentor' && (
        <MentorView
          workspace={workspace}
          metrics={metrics}
          onUpdateMessages={handleUpdateMentorMessages}
        />
      )}
      {activeView === 'arena' && (
        <StrategicArenaView
          workspace={workspace}
          initialModule={arenaInitialModule}
          onRecordArenaResult={handleRecordArenaResult}
        />
      )}
      {activeView === 'interview' && (
        <InterviewPrepView
          workspace={workspace}
          initialMode={autoStartMockInterview ? 'mock' : 'practice'}
          autoStartMock={autoStartMockInterview}
          onConsumeAutoStart={() => setAutoStartMockInterview(false)}
          onRecordInterviewCompletion={handleRecordInterviewCompletion}
        />
      )}
      {activeView === 'settings' && (
        <ProfileSettingsView
          workspace={workspace}
          onSaveProfile={handleSaveProfile}
          onRerunOnboarding={() => setActiveView('onboarding')}
          onResetDemo={handleResetDemo}
          onSignOut={handleSignOut}
        />
      )}
    </AppShell>
  );
}
