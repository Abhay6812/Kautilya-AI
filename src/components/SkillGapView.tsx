import React, { useState } from 'react';
import { ArrowRight, Sparkles, RefreshCw } from 'lucide-react';
import {
  ResponsiveContainer,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  Radar,
  Legend,
  Tooltip,
} from 'recharts';
import { generateSkillGapAnalysis } from '../services/api';
import type { AppView, SkillGapAnalysis, WorkspaceState } from '../types';
import {
  EmptyState,
  ErrorBanner,
  LoadingPanel,
  priorityTextStyle,
} from './shared/UIPrimitives';

interface SkillGapViewProps {
  workspace: WorkspaceState;
  onSaveSkillGap: (analysis: SkillGapAnalysis) => void;
  onNavigate: (view: AppView) => void;
}

export default function SkillGapView({
  workspace,
  onSaveSkillGap,
  onNavigate,
}: SkillGapViewProps) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleRunGapAnalysis = async () => {
    setLoading(true);
    setError('');
    try {
      const measuredSkills = Object.values(workspace.latestSkillScores);
      const res = await generateSkillGapAnalysis(workspace.profile, measuredSkills);
      onSaveSkillGap({
        ...res,
        generatedAt: new Date().toISOString(),
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to complete AI skill gap analysis.');
    } finally {
      setLoading(false);
    }
  };

  const gap = workspace.skillGap;
  const radarData = gap
    ? gap.skills.map((s) => ({
        skill: s.skill.length > 14 ? `${s.skill.slice(0, 13)}…` : s.skill,
        fullSkill: s.skill,
        Current: s.currentScore,
        Required: s.requiredScore,
      }))
    : [];

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold text-[#C27D16]">Atmabala · Current Ability vs Industry Standard</p>
          <h1 className="font-serif text-2xl sm:text-3xl font-semibold text-[#101827] mt-1">
            AI Skill Gap Analysis
          </h1>
          <p className="text-sm text-[#788092] mt-1.5 max-w-2xl">
            Objective comparison between your current competence and target benchmarks for{' '}
            <strong className="text-[#101827]">{workspace.profile.targetCareer}</strong>. Measured assessment
            scores are strictly separated from AI estimates.
          </p>
        </div>

        <button
          type="button"
          disabled={loading}
          onClick={handleRunGapAnalysis}
          className="inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-semibold text-[#101827] bg-[#E5A13A] hover:bg-[#D99A32] disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          {loading ? (
            <RefreshCw className="w-4 h-4 animate-spin" />
          ) : (
            <Sparkles className="w-4 h-4" />
          )}
          {loading
            ? 'Computing Gap Matrix...'
            : gap
            ? 'Recalculate Skill Gaps'
            : 'Run AI Skill Gap Analysis'}
        </button>
      </div>

      {error && <ErrorBanner message={error} onRetry={handleRunGapAnalysis} />}

      {loading ? (
        <LoadingPanel
          title="Benchmarking your skills against industry hiring standards"
          subtitle="Ranking high-priority gaps, estimating effort hours, and sequencing your optimal learning order."
        />
      ) : !gap ? (
        <EmptyState
          title="No Skill Gap Matrix Generated Yet"
          description={`Run Kautilya's AI Skill Gap Engine to compare your current ${
            Object.keys(workspace.latestSkillScores).length > 0
              ? 'measured assessment scores'
              : 'profile foundation'
          } against ${workspace.profile.targetCareer} hiring expectations.`}
          actionLabel="Generate Skill Gap Analysis"
          onAction={handleRunGapAnalysis}
        />
      ) : (
        <div className="space-y-6">
          {/* Strategic Insight Banner */}
          <div className="bg-[#101827] text-white rounded-xl p-6 sm:p-7 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="max-w-3xl">
              <div className="text-xs font-medium text-[#E5A13A]">
                Kautilya Strategic Insight · {gap.targetRole}
              </div>
              <p className="text-base text-white/95 leading-relaxed mt-2 font-medium">
                &ldquo;{gap.strategicInsight}&rdquo;
              </p>
            </div>
            <div className="flex lg:flex-col items-center lg:items-end justify-between gap-2 shrink-0 border-t lg:border-t-0 lg:border-l border-white/10 pt-4 lg:pt-0 lg:pl-6">
              <div className="text-xs text-white/60">Role Readiness</div>
              <div className="font-mono text-4xl font-semibold text-[#E5A13A] tabular-nums">
                {gap.readinessPercentage}%
              </div>
              <button
                type="button"
                onClick={() => onNavigate('roadmap')}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-white hover:text-[#E5A13A] cursor-pointer mt-1"
              >
                Convert to Roadmap
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Radar Chart + Horizontal Comparison Bars */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-5 bg-white rounded-xl border border-[#172033]/10 p-6">
              <h2 className="font-serif text-lg font-semibold text-[#101827]">
                Competency Radar
              </h2>
              <p className="text-xs text-[#788092] mt-0.5">
                Current capability footprint vs target role benchmark
              </p>

              <div className="h-80 w-full mt-2">
                <ResponsiveContainer width="100%" height="100%">
                  <RadarChart cx="50%" cy="50%" outerRadius="70%" data={radarData}>
                    <PolarGrid stroke="#172033" strokeOpacity={0.14} />
                    <PolarAngleAxis
                      dataKey="skill"
                      tick={{ fill: '#202A3A', fontSize: 11 }}
                    />
                    <PolarRadiusAxis
                      angle={30}
                      domain={[0, 100]}
                      tick={{ fill: '#788092', fontSize: 10 }}
                    />
                    <Radar
                      name="Target Role Required"
                      dataKey="Required"
                      stroke="#D99A32"
                      fill="#D99A32"
                      fillOpacity={0.18}
                      strokeWidth={2}
                    />
                    <Radar
                      name="Current Level"
                      dataKey="Current"
                      stroke="#172033"
                      fill="#172033"
                      fillOpacity={0.35}
                      strokeWidth={2}
                    />
                    <Legend wrapperStyle={{ fontSize: '12px' }} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#101827',
                        border: 'none',
                        borderRadius: '8px',
                        color: '#FFFFFF',
                        fontSize: '12px',
                      }}
                    />
                  </RadarChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Horizontal Skill Comparison Bars */}
            <div className="lg:col-span-7 bg-white rounded-xl border border-[#172033]/10 p-6">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-5">
                <div>
                  <h2 className="font-serif text-lg font-semibold text-[#101827]">
                    Skill-by-Skill Gap Breakdown
                  </h2>
                  <p className="text-xs text-[#788092] mt-0.5">
                    Ranked by urgency · Measured scores come directly from your assessments
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate('assessment')}
                  className="text-xs font-semibold text-[#C27D16] hover:text-[#101827] cursor-pointer"
                >
                  Reassess Skills →
                </button>
              </div>

              <div className="space-y-4">
                {gap.skills.map((item) => (
                  <div key={item.skill} className="pb-4 border-b border-[#172033]/8 last:border-b-0 last:pb-0">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-semibold text-[#101827]">{item.skill}</span>
                        <span className="text-[#788092]">
                          · {item.scoreSource === 'measured' ? 'Measured' : 'AI Estimated'}
                        </span>
                      </div>
                      <div className="flex items-center gap-2.5 font-mono tabular-nums">
                        <span className="text-[#101827] font-semibold">
                          {item.currentScore}% / {item.requiredScore}%
                        </span>
                        <span aria-hidden="true" className="text-[#788092]">·</span>
                        <span className={priorityTextStyle(item.priority)}>{item.priority}</span>
                      </div>
                    </div>

                    {/* Dual Layered Bar */}
                    <div className="mt-2 relative h-2 bg-[#172033]/8 rounded-full overflow-hidden">
                      <div
                        className="absolute inset-y-0 left-0 bg-[#D99A32]/30 rounded-full"
                        style={{ width: `${item.requiredScore}%` }}
                      />
                      <div
                        className="absolute inset-y-0 left-0 rounded-full"
                        style={{
                          width: `${item.currentScore}%`,
                          backgroundColor:
                            item.priority === 'HIGH PRIORITY'
                              ? '#D85C5C'
                              : item.priority === 'MEDIUM PRIORITY'
                              ? '#D99A32'
                              : '#269B72',
                        }}
                      />
                    </div>

                    <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2 text-xs text-[#788092]">
                      <span>{item.actionNote}</span>
                      <span className="font-mono shrink-0">Est. {item.estimatedEffort}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Strengths, Missing Skills & Suggested Learning Order */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="bg-white rounded-xl border border-[#172033]/10 p-6">
              <h3 className="font-serif text-lg font-semibold text-[#101827]">
                Existing Strengths
              </h3>
              <p className="text-xs text-[#269B72] font-medium mt-0.5">Leverage these foundations</p>
              <ul className="mt-4 space-y-2.5 text-sm text-[#202A3A]">
                {gap.strengths.map((str, i) => (
                  <li key={i} className="pb-2.5 border-b border-[#172033]/6 last:border-b-0 last:pb-0">
                    {str}
                  </li>
                ))}
              </ul>
            </div>

            <div className="bg-white rounded-xl border border-[#172033]/10 p-6">
              <h3 className="font-serif text-lg font-semibold text-[#101827]">
                Missing Critical Skills
              </h3>
              <p className="text-xs text-[#D85C5C] font-medium mt-0.5">Primary hiring blockers</p>
              <ul className="mt-4 space-y-2.5 text-sm text-[#202A3A]">
                {gap.missingSkills.map((ms, i) => (
                  <li key={i} className="pb-2.5 border-b border-[#172033]/6 last:border-b-0 last:pb-0">
                    {ms}
                  </li>
                ))}
              </ul>
            </div>

            <div className="bg-white rounded-xl border border-[#172033]/10 p-6">
              <h3 className="font-serif text-lg font-semibold text-[#101827]">
                Suggested Learning Order
              </h3>
              <p className="text-xs text-[#C27D16] font-medium mt-0.5">Optimal Niti sequence</p>
              <ol className="mt-4 space-y-2.5 text-sm text-[#202A3A]">
                {gap.suggestedLearningOrder.map((step, i) => (
                  <li key={i} className="flex items-start gap-2.5">
                    <span className="font-mono text-xs font-semibold text-[#D99A32] tabular-nums mt-0.5">
                      0{i + 1}.
                    </span>
                    <span>{step}</span>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
