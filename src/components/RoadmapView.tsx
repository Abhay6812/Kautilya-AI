import React, { useMemo, useState } from 'react';
import {
  CheckSquare,
  Square,
  Sparkles,
  RefreshCw,
  BookOpen,
  Clock,
  SlidersHorizontal,
} from 'lucide-react';
import { generateLearningRoadmap, normalizeRoadmapResponse } from '../services/api';
import type { LearningRoadmap, RoadmapTask, WorkspaceState } from '../types';
import {
  EmptyState,
  ErrorBanner,
  LoadingPanel,
  priorityTextStyle,
} from './shared/UIPrimitives';

interface RoadmapViewProps {
  workspace: WorkspaceState;
  onSaveRoadmap: (roadmap: LearningRoadmap, weeklyHours: number, targetTimeline: string) => void;
  onToggleTask: (phaseNumber: number, taskId: string) => void;
}

export default function RoadmapView({
  workspace,
  onSaveRoadmap,
  onToggleTask,
}: RoadmapViewProps) {
  const [viewMode, setViewMode] = useState<'phases' | 'timeline'>('phases');
  const [weeklyHours, setWeeklyHours] = useState(workspace.profile.weeklyHours);
  const [targetTimeline, setTargetTimeline] = useState(workspace.profile.targetTimeline);
  const [showCalibrator, setShowCalibrator] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const roadmap = workspace.roadmap;

  const handleGenerateRoadmap = async () => {
    setLoading(true);
    setError('');
    try {
      const raw = await generateLearningRoadmap(
        workspace.profile,
        workspace.skillGap,
        weeklyHours,
        targetTimeline
      );
      const normalized = normalizeRoadmapResponse(
        raw,
        weeklyHours,
        targetTimeline,
        workspace.profile.targetCareer
      );
      onSaveRoadmap(normalized, weeklyHours, targetTimeline);
      setShowCalibrator(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to generate adaptive roadmap.');
    } finally {
      setLoading(false);
    }
  };

  const timelineTasks = useMemo(() => {
    if (!roadmap) return [];
    const list: Array<RoadmapTask & { phaseNumber: number; phaseName: string }> = [];
    for (const p of roadmap.phases) {
      for (const t of p.tasks) {
        list.push({ ...t, phaseNumber: p.phaseNumber, phaseName: p.phaseName });
      }
    }
    return list.sort((a, b) => a.weekNumber - b.weekNumber);
  }, [roadmap]);

  const totalTasks = timelineTasks.length;
  const completedTasks = timelineTasks.filter((t) => t.completed).length;
  const completionPct = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold text-[#C27D16]">Niti &amp; Kriya · Sequenced Execution</p>
          <h1 className="font-serif text-2xl sm:text-3xl font-semibold text-[#101827] mt-1">
            Personalised Learning Roadmap
          </h1>
          <p className="text-sm text-[#788092] mt-1.5 max-w-2xl">
            Five structured phases calibrated to <strong className="text-[#101827]">{weeklyHours} hrs/week</strong>{' '}
            over <strong className="text-[#101827]">{targetTimeline}</strong> for {workspace.profile.targetCareer}.
            Checking off tasks updates your dashboard readiness and learning hours live.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => setShowCalibrator((v) => !v)}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-semibold text-[#202A3A] bg-white border border-[#172033]/15 hover:border-[#172033]/35 rounded-lg cursor-pointer whitespace-nowrap"
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            Adjust Hours &amp; Timeline
          </button>
          <button
            type="button"
            disabled={loading}
            onClick={handleGenerateRoadmap}
            className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-[#101827] bg-[#E5A13A] hover:bg-[#D99A32] disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
          >
            {loading ? (
              <RefreshCw className="w-4 h-4 animate-spin" />
            ) : (
              <Sparkles className="w-4 h-4" />
            )}
            {loading ? 'Architecting Plan...' : roadmap ? 'Regenerate Roadmap' : 'Generate AI Roadmap'}
          </button>
        </div>
      </div>

      {/* Hours & Timeline Adaptation Drawer */}
      {showCalibrator && (
        <div className="bg-white rounded-xl border border-[#D99A32]/40 p-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-6">
            <div className="flex-1 space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-[#101827]">Weekly Learning Bandwidth</span>
                <span className="font-mono font-semibold text-[#C27D16] tabular-nums">
                  {weeklyHours} hrs / week
                </span>
              </div>
              <input
                type="range"
                min={4}
                max={35}
                value={weeklyHours}
                onChange={(e) => setWeeklyHours(Number(e.target.value))}
                className="w-full accent-[#D99A32] cursor-pointer"
              />
            </div>

            <div className="sm:w-56">
              <label className="block text-xs font-semibold text-[#101827] mb-1.5">
                Target Timeline
              </label>
              <select
                value={targetTimeline}
                onChange={(e) => setTargetTimeline(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-white border border-[#172033]/15 rounded-lg"
              >
                <option value="3 months">3 months</option>
                <option value="6 months">6 months</option>
                <option value="9 months">9 months</option>
                <option value="12 months">12 months</option>
              </select>
            </div>

            <button
              type="button"
              disabled={loading}
              onClick={handleGenerateRoadmap}
              className="px-5 py-2.5 text-xs font-semibold text-white bg-[#172033] hover:bg-[#101827] rounded-lg whitespace-nowrap cursor-pointer"
            >
              Adapt &amp; Regenerate Plan
            </button>
          </div>
        </div>
      )}

      {error && <ErrorBanner message={error} onRetry={handleGenerateRoadmap} />}

      {loading ? (
        <LoadingPanel
          title="Architecting your 5-phase personalised learning roadmap"
          subtitle={`Sequencing concrete engineering tasks calibrated to ${weeklyHours} hours/week over ${targetTimeline}.`}
        />
      ) : !roadmap ? (
        <EmptyState
          title="Your Strategic Roadmap Awaits"
          description={`Generate a concrete 5-phase execution plan for ${workspace.profile.targetCareer} covering Foundation, Core Technical Skills, Advanced Learning, Practical Implementation, and Career Preparation.`}
          actionLabel="Generate My 5-Phase Roadmap"
          onAction={handleGenerateRoadmap}
        />
      ) : (
        <div className="space-y-6">
          {/* Summary & View Mode Bar */}
          <div className="bg-white rounded-xl border border-[#172033]/10 p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
            <div className="max-w-2xl">
              <h2 className="font-serif text-xl font-semibold text-[#101827]">{roadmap.title}</h2>
              <p className="text-sm text-[#788092] mt-1 leading-relaxed">{roadmap.summary}</p>
            </div>

            <div className="flex flex-wrap items-center gap-5 shrink-0">
              <div className="text-right">
                <div className="font-mono text-2xl font-semibold text-[#101827] tabular-nums">
                  {completionPct}%
                </div>
                <div className="text-xs text-[#788092] font-mono tabular-nums">
                  {completedTasks}/{totalTasks} tasks · {roadmap.totalWeeks} wks
                </div>
              </div>

              <div className="flex items-center p-1 bg-[#172033]/5 rounded-lg">
                <button
                  type="button"
                  onClick={() => setViewMode('phases')}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                    viewMode === 'phases'
                      ? 'bg-white text-[#101827] shadow-sm'
                      : 'text-[#788092] hover:text-[#101827]'
                  }`}
                >
                  5-Phase View
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('timeline')}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                    viewMode === 'timeline'
                      ? 'bg-white text-[#101827] shadow-sm'
                      : 'text-[#788092] hover:text-[#101827]'
                  }`}
                >
                  Week-by-Week Timeline
                </button>
              </div>
            </div>
          </div>

          {/* 5-PHASE VIEW */}
          {viewMode === 'phases' ? (
            <div className="space-y-6">
              {roadmap.phases.map((phase) => {
                const doneCount = phase.tasks.filter((t) => t.completed).length;
                const phasePct =
                  phase.tasks.length > 0
                    ? Math.round((doneCount / phase.tasks.length) * 100)
                    : 0;

                return (
                  <section
                    key={phase.phaseNumber}
                    className="bg-white rounded-xl border border-[#172033]/10 overflow-hidden"
                  >
                    <div className="p-6 bg-[#172033]/[0.02] border-b border-[#172033]/8 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div>
                        <div className="text-xs font-mono font-semibold text-[#C27D16]">
                          {phase.phaseName} · {phase.weekRange}
                        </div>
                        <p className="text-sm text-[#202A3A] mt-1">{phase.objective}</p>
                      </div>
                      <div className="text-right shrink-0">
                        <span className="font-mono text-sm font-semibold text-[#101827] tabular-nums">
                          {doneCount}/{phase.tasks.length} complete ({phasePct}%)
                        </span>
                      </div>
                    </div>

                    <div className="divide-y divide-[#172033]/8">
                      {phase.tasks.map((task) => (
                        <div
                          key={task.id}
                          className={`p-6 transition-colors ${
                            task.completed ? 'bg-[#269B72]/[0.03]' : 'bg-white'
                          }`}
                        >
                          <div className="flex items-start gap-4">
                            <button
                              type="button"
                              onClick={() => onToggleTask(phase.phaseNumber, task.id)}
                              aria-label={`Mark "${task.title}" as ${task.completed ? 'incomplete' : 'completed'}`}
                              className="mt-0.5 text-[#172033] hover:text-[#C27D16] transition-colors cursor-pointer shrink-0"
                            >
                              {task.completed ? (
                                <CheckSquare className="w-5 h-5 text-[#269B72]" />
                              ) : (
                                <Square className="w-5 h-5 text-[#788092]" />
                              )}
                            </button>

                            <div className="min-w-0 flex-1">
                              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#788092]">
                                <div className="flex flex-wrap items-center gap-2">
                                  <span className="font-mono tabular-nums text-[#101827] font-medium">
                                    Week {task.weekNumber}
                                  </span>
                                  <span aria-hidden="true">·</span>
                                  <span>{task.skill}</span>
                                  <span aria-hidden="true">·</span>
                                  <span className="inline-flex items-center gap-1 font-mono tabular-nums">
                                    <Clock className="w-3 h-3" />
                                    {task.estimatedHours} hrs
                                  </span>
                                </div>
                                <span className={priorityTextStyle(task.priority)}>
                                  {task.priority}
                                </span>
                              </div>

                              <h3
                                className={`text-base font-semibold mt-1.5 ${
                                  task.completed
                                    ? 'line-through text-[#788092]'
                                    : 'text-[#101827]'
                                }`}
                              >
                                {task.title}
                              </h3>
                              <p className="text-sm text-[#788092] mt-1 leading-relaxed">
                                {task.description}
                              </p>

                              {task.resources.length > 0 && (
                                <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-1.5 text-xs text-[#202A3A]">
                                  <span className="inline-flex items-center gap-1 font-semibold text-[#101827]">
                                    <BookOpen className="w-3.5 h-3.5 text-[#D99A32]" />
                                    Resources:
                                  </span>
                                  {task.resources.map((r, i) => (
                                    <span key={i} className="text-[#788092]">
                                      {r.title} ({r.type})
                                    </span>
                                  ))}
                                </div>
                              )}
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </section>
                );
              })}
            </div>
          ) : (
            /* WEEK-BY-WEEK TIMELINE VIEW */
            <div className="bg-white rounded-xl border border-[#172033]/10 p-6">
              <h3 className="font-serif text-lg font-semibold text-[#101827] mb-5">
                Chronological Week-by-Week Execution Schedule
              </h3>
              <div className="divide-y divide-[#172033]/8">
                {timelineTasks.map((task) => (
                  <div key={task.id} className="py-4 first:pt-0 last:pb-0 flex items-start gap-4">
                    <div className="w-20 shrink-0 pt-0.5">
                      <div className="font-mono text-xs font-semibold text-[#C27D16] tabular-nums">
                        Week {task.weekNumber}
                      </div>
                      <div className="font-mono text-[11px] text-[#788092] tabular-nums">
                        {task.estimatedHours} hrs
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => onToggleTask(task.phaseNumber, task.id)}
                      className="mt-0.5 shrink-0 cursor-pointer"
                    >
                      {task.completed ? (
                        <CheckSquare className="w-5 h-5 text-[#269B72]" />
                      ) : (
                        <Square className="w-5 h-5 text-[#788092]" />
                      )}
                    </button>

                    <div className="min-w-0 flex-1">
                      <div className="text-xs text-[#788092]">
                        {task.phaseName} · {task.skill} ·{' '}
                        <span className={priorityTextStyle(task.priority)}>{task.priority}</span>
                      </div>
                      <div
                        className={`text-sm font-semibold mt-0.5 ${
                          task.completed ? 'line-through text-[#788092]' : 'text-[#101827]'
                        }`}
                      >
                        {task.title}
                      </div>
                      <p className="text-xs text-[#788092] mt-1">{task.description}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
