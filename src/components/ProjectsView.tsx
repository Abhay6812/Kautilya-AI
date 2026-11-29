import React, { useState } from 'react';
import {
  Sparkles,
  RefreshCw,
  CheckSquare,
  Square,
  Plus,
  CheckCircle2,
  Clock,
} from 'lucide-react';
import { generateProjectRecommendations } from '../services/api';
import type { ProjectDifficulty, ProjectRecommendation, WorkspaceState } from '../types';
import { EmptyState, ErrorBanner, LoadingPanel } from './shared/UIPrimitives';

interface ProjectsViewProps {
  workspace: WorkspaceState;
  onReplaceProjects: (projects: ProjectRecommendation[]) => void;
  onAddProject: (project: ProjectRecommendation) => void;
  onToggleMilestone: (projectId: string, milestoneId: string) => void;
  onSetProjectStatus: (projectId: string, status: ProjectRecommendation['status']) => void;
}

const DIFFICULTY_TABS: Array<{ key: 'ALL' | ProjectDifficulty; label: string }> = [
  { key: 'ALL', label: 'All Projects' },
  { key: 'BEGINNER', label: 'Beginner Projects' },
  { key: 'INTERMEDIATE', label: 'Intermediate Projects' },
  { key: 'ADVANCED', label: 'Advanced Projects' },
];

export default function ProjectsView({
  workspace,
  onReplaceProjects,
  onAddProject,
  onToggleMilestone,
  onSetProjectStatus,
}: ProjectsViewProps) {
  const [filter, setFilter] = useState<'ALL' | ProjectDifficulty>('ALL');
  const [loadingMode, setLoadingMode] = useState<'none' | 'all' | 'next'>('none');
  const [error, setError] = useState('');

  const handleGenerate = async (mode: 'all' | 'next') => {
    setLoadingMode(mode);
    setError('');
    try {
      const existingTitles = workspace.projects.map((p) => p.name);
      const res = await generateProjectRecommendations(
        workspace.profile,
        workspace.skillGap,
        mode,
        existingTitles
      );
      const normalized: ProjectRecommendation[] = (res.projects || []).map((p, idx) => ({
        ...p,
        id: p.id || `proj-${Date.now()}-${idx}`,
        status: 'not_started',
        milestones: (p.milestones || []).map((m, mIdx) => ({
          id: m.id || `ms-${Date.now()}-${idx}-${mIdx}`,
          title: m.title,
          completed: false,
        })),
      }));

      if (mode === 'next' && normalized.length > 0) {
        onAddProject(normalized[0]);
      } else if (normalized.length > 0) {
        onReplaceProjects(normalized);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to generate project recommendations.');
    } finally {
      setLoadingMode('none');
    }
  };

  const visibleProjects = workspace.projects.filter(
    (p) => filter === 'ALL' || p.difficulty === filter
  );

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold text-[#C27D16]">Kriya · Proof of Engineering Capability</p>
          <h1 className="font-serif text-2xl sm:text-3xl font-semibold text-[#101827] mt-1">
            Practical Portfolio Projects
          </h1>
          <p className="text-sm text-[#788092] mt-1.5 max-w-2xl">
            Build industry-grade projects tailored to close your {workspace.profile.targetCareer} skill
            gaps—not recycled tutorial clones. Completing milestones updates your dashboard live.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            disabled={loadingMode !== 'none'}
            onClick={() => handleGenerate('next')}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-[#101827] bg-[#E5A13A] hover:bg-[#D99A32] disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
          >
            {loadingMode === 'next' ? (
              <RefreshCw className="w-4 h-4 animate-spin" />
            ) : (
              <Plus className="w-4 h-4" />
            )}
            {loadingMode === 'next' ? 'Designing Project...' : 'Generate My Next Project'}
          </button>
          <button
            type="button"
            disabled={loadingMode !== 'none'}
            onClick={() => handleGenerate('all')}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-semibold text-white bg-[#172033] hover:bg-[#101827] disabled:opacity-60 rounded-lg whitespace-nowrap cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5" />
            {loadingMode === 'all' ? 'Generating Full Suite...' : 'Regenerate All Tiers'}
          </button>
        </div>
      </div>

      {error && <ErrorBanner message={error} onRetry={() => handleGenerate(workspace.projects.length > 0 ? 'next' : 'all')} />}

      {loadingMode !== 'none' && (
        <LoadingPanel
          title={
            loadingMode === 'next'
              ? 'Designing your next high-impact portfolio project'
              : 'Generating Beginner, Intermediate, and Advanced portfolio projects'
          }
          subtitle="Aligning problem statements, architecture milestones, and portfolio value to your highest-priority gaps."
        />
      )}

      {loadingMode === 'none' && workspace.projects.length === 0 ? (
        <EmptyState
          title="No Portfolio Projects Recommended Yet"
          description={`Let Kautilya AI generate Beginner, Intermediate, and Advanced engineering projects specifically built around your ${workspace.profile.targetCareer} goals.`}
          actionLabel="Generate Portfolio Projects"
          onAction={() => handleGenerate('all')}
        />
      ) : (
        <div className="space-y-6">
          {/* Interactive Tier Filter */}
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-1 p-1 bg-[#172033]/5 rounded-lg">
              {DIFFICULTY_TABS.map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setFilter(tab.key)}
                  className={`px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                    filter === tab.key
                      ? 'bg-white text-[#101827] shadow-sm'
                      : 'text-[#788092] hover:text-[#101827]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="text-xs text-[#788092] font-mono tabular-nums">
              {workspace.projects.filter((p) => p.status === 'completed').length} completed ·{' '}
              {workspace.projects.filter((p) => p.status === 'in_progress').length} in progress
            </div>
          </div>

          {/* Project Cards */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {visibleProjects.map((project) => {
              const doneMs = project.milestones.filter((m) => m.completed).length;
              const totalMs = project.milestones.length;
              const msPct = totalMs > 0 ? Math.round((doneMs / totalMs) * 100) : 0;

              return (
                <article
                  key={project.id}
                  className={`bg-white rounded-xl border p-6 flex flex-col justify-between ${
                    project.status === 'completed'
                      ? 'border-[#269B72]/40'
                      : project.status === 'in_progress'
                      ? 'border-[#D99A32]/50'
                      : 'border-[#172033]/10'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-3 text-xs">
                      <span className="font-mono font-semibold text-[#C27D16]">
                        {project.difficulty} PROJECT
                      </span>
                      <span className="inline-flex items-center gap-2 text-[#788092] font-mono tabular-nums">
                        <span className="inline-flex items-center gap-1">
                          <Clock className="w-3 h-3" />
                          {project.estimatedHours}h
                        </span>
                        <span aria-hidden="true">·</span>
                        <span
                          className={
                            project.status === 'completed'
                              ? 'text-[#269B72] font-semibold'
                              : project.status === 'in_progress'
                              ? 'text-[#C27D16] font-semibold'
                              : 'text-[#788092]'
                          }
                        >
                          {project.status === 'completed'
                            ? 'Completed'
                            : project.status === 'in_progress'
                            ? 'In Progress'
                            : 'Not Started'}
                        </span>
                      </span>
                    </div>

                    <h2 className="font-serif text-xl font-semibold text-[#101827] mt-2">
                      {project.name}
                    </h2>
                    <p className="text-sm text-[#202A3A] mt-2 leading-relaxed">
                      {project.problemStatement}
                    </p>

                    <div className="mt-4 pt-4 border-t border-[#172033]/8 space-y-2.5 text-xs">
                      <div>
                        <span className="font-semibold text-[#101827]">Technologies: </span>
                        <span className="text-[#788092]">{project.technologies.join(' · ')}</span>
                      </div>
                      <div>
                        <span className="font-semibold text-[#101827]">Skills Demonstrated: </span>
                        <span className="text-[#202A3A]">{project.skillsDemonstrated.join(' · ')}</span>
                      </div>
                      <div>
                        <span className="font-semibold text-[#101827]">Expected Output: </span>
                        <span className="text-[#788092]">{project.expectedOutput}</span>
                      </div>
                      <div>
                        <span className="font-semibold text-[#101827]">Portfolio Value: </span>
                        <span className="text-[#202A3A]">{project.portfolioValue}</span>
                      </div>
                    </div>

                    {/* Interactive Milestones */}
                    <div className="mt-5 pt-4 border-t border-[#172033]/8">
                      <div className="flex items-center justify-between text-xs mb-2.5">
                        <span className="font-semibold text-[#101827]">Implementation Milestones</span>
                        <span className="font-mono text-[#788092] tabular-nums">
                          {doneMs}/{totalMs} ({msPct}%)
                        </span>
                      </div>
                      <div className="space-y-2">
                        {project.milestones.map((m) => (
                          <button
                            key={m.id}
                            type="button"
                            onClick={() => onToggleMilestone(project.id, m.id)}
                            className="w-full text-left flex items-start gap-2.5 text-xs py-1 hover:text-[#101827] cursor-pointer"
                          >
                            {m.completed ? (
                              <CheckSquare className="w-4 h-4 text-[#269B72] shrink-0 mt-0.5" />
                            ) : (
                              <Square className="w-4 h-4 text-[#788092] shrink-0 mt-0.5" />
                            )}
                            <span
                              className={
                                m.completed ? 'line-through text-[#788092]' : 'text-[#202A3A]'
                              }
                            >
                              {m.title}
                            </span>
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Action Footer */}
                  <div className="mt-6 pt-4 border-t border-[#172033]/8 flex items-center justify-between gap-3">
                    {project.status === 'not_started' && (
                      <button
                        type="button"
                        onClick={() => onSetProjectStatus(project.id, 'in_progress')}
                        className="px-4 py-2 text-xs font-semibold text-white bg-[#172033] hover:bg-[#101827] rounded-lg cursor-pointer"
                      >
                        Start Building Project
                      </button>
                    )}
                    {project.status === 'in_progress' && (
                      <button
                        type="button"
                        onClick={() => onSetProjectStatus(project.id, 'completed')}
                        className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#269B72] hover:bg-[#1E825E] rounded-lg cursor-pointer"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Mark Project Completed
                      </button>
                    )}
                    {project.status === 'completed' && (
                      <div className="flex items-center justify-between w-full">
                        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#269B72]">
                          <CheckCircle2 className="w-4 h-4" />
                          Verified in Portfolio Progress
                        </span>
                        <button
                          type="button"
                          onClick={() => onSetProjectStatus(project.id, 'in_progress')}
                          className="text-xs text-[#788092] hover:text-[#101827] cursor-pointer"
                        >
                          Reopen
                        </button>
                      </div>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
