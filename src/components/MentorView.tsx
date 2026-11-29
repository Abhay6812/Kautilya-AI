import React, { useEffect, useRef, useState } from 'react';
import { Send, Trash2, Sparkles } from 'lucide-react';
import { BRAND_ASSETS } from '../data/careers';
import { sendMentorMessage } from '../services/api';
import type { ComputedDashboardMetrics } from '../services/analytics';
import type { MentorMessage, WorkspaceState } from '../types';
import { ErrorBanner, ImageWithFallback, SafeMarkdown } from './shared/UIPrimitives';

interface MentorViewProps {
  workspace: WorkspaceState;
  metrics: ComputedDashboardMetrics;
  onUpdateMessages: (messages: MentorMessage[]) => void;
}

const SUGGESTED_PROMPTS = [
  'Analyse My Career',
  'Identify My Weaknesses',
  'Improve My Roadmap',
  'What Should I Learn Today?',
  'Prepare Me for Interviews',
];

export default function MentorView({
  workspace,
  metrics,
  onUpdateMessages,
}: MentorViewProps) {
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const [lastFailedPrompt, setLastFailedPrompt] = useState('');
  const scrollEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    scrollEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [workspace.mentorMessages.length, sending]);

  const handleSend = async (promptText?: string) => {
    const content = (promptText ?? input).trim();
    if (!content || sending) return;

    setError('');
    setLastFailedPrompt('');
    if (!promptText) setInput('');

    const userMsg: MentorMessage = {
      id: `msg-u-${Date.now()}`,
      role: 'user',
      content,
      timestamp: new Date().toISOString(),
    };

    const nextHistory = [...workspace.mentorMessages, userMsg];
    onUpdateMessages(nextHistory);
    setSending(true);

    try {
      const roadmapStats = workspace.roadmap
        ? `Roadmap "${workspace.roadmap.title}": ${metrics.completedTasks}/${metrics.totalTasks} tasks completed (${metrics.roadmapCompletion}%). Next pending task: ${metrics.nextAction.title}.`
        : 'No learning roadmap generated yet.';

      const projectsSummary =
        workspace.projects.length > 0
          ? `Projects: ${metrics.completedProjects} completed, ${metrics.inProgressProjects} in progress (${workspace.projects.map((p) => `${p.name} [${p.status}]`).join(', ')}).`
          : 'No portfolio projects started yet.';

      const res = await sendMentorMessage({
        profile: workspace.profile,
        skillGap: workspace.skillGap,
        prakritiDiagnosis: workspace.prakritiDiagnosis ?? null,
        roadmapStats,
        projectsSummary,
        history: workspace.mentorMessages,
        message: content,
      });

      const assistantMsg: MentorMessage = {
        id: `msg-a-${Date.now()}`,
        role: 'assistant',
        content: res.reply,
        timestamp: new Date().toISOString(),
      };
      onUpdateMessages([...nextHistory, assistantMsg]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to reach Kautilya AI Mentor.');
      setLastFailedPrompt(content);
      // Roll back optimistic user message so retry doesn't duplicate
      onUpdateMessages(workspace.mentorMessages);
    } finally {
      setSending(false);
    }
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    handleSend();
  };

  const handleClearChat = () => {
    onUpdateMessages([]);
    setError('');
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Main Chat Column */}
      <div className="lg:col-span-8 bg-white rounded-xl border border-[#172033]/10 flex flex-col h-[calc(100vh-11rem)] min-h-[540px]">
        {/* Mentor Header */}
        <div className="px-6 py-4 bg-[#101827] text-white rounded-t-xl flex items-center justify-between gap-4">
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="h-11 px-2 py-1 rounded-lg bg-[#FAF9F6] border border-[#D99A32]/40 flex items-center justify-center shrink-0">
              <ImageWithFallback
                src={BRAND_ASSETS.logo}
                alt="Kautilya AI Logo"
                className="h-full w-auto object-contain"
              />
            </div>
            <div className="min-w-0">
              <h1 className="font-serif text-lg font-semibold text-white leading-tight truncate">
                Kautilya AI Mentor
              </h1>
              <p className="text-xs text-white/65 truncate">
                Strategic Career Advisor · Context synced to {workspace.profile.targetCareer}
              </p>
            </div>
          </div>

          {workspace.mentorMessages.length > 0 && (
            <button
              type="button"
              onClick={handleClearChat}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs text-white/70 hover:text-white hover:bg-white/10 rounded-lg transition-colors cursor-pointer shrink-0"
            >
              <Trash2 className="w-3.5 h-3.5" />
              New Session
            </button>
          )}
        </div>

        {/* Conversation Transcript */}
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5">
          {workspace.mentorMessages.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center max-w-lg mx-auto py-8">
              <div className="mb-4">
                <ImageWithFallback
                  src={BRAND_ASSETS.logo}
                  alt="Kautilya AI Mentor"
                  className="h-20 w-auto object-contain mix-blend-multiply mx-auto"
                />
              </div>
              <h2 className="font-serif text-xl font-semibold text-[#101827]">
                Consult Your Career Strategist
              </h2>
              <p className="text-sm text-[#788092] mt-2 leading-relaxed">
                Kautilya analyses your saved profile, measured skill gaps, active roadmap, and
                projects—delivering direct, disciplined strategy rather than vague motivation.
              </p>
              <div className="mt-5 flex flex-wrap justify-center gap-2">
                {SUGGESTED_PROMPTS.map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => handleSend(p)}
                    className="px-3.5 py-2 text-xs font-semibold text-[#101827] bg-[#F8F8F6] border border-[#172033]/12 hover:border-[#D99A32] rounded-lg transition-colors cursor-pointer"
                  >
                    {p}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            workspace.mentorMessages.map((msg) => {
              const isUser = msg.role === 'user';
              return (
                <div
                  key={msg.id}
                  className={`flex ${isUser ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-[85%] rounded-xl px-5 py-3.5 ${
                      isUser
                        ? 'bg-[#172033] text-white'
                        : 'bg-[#F8F8F6] border border-[#172033]/10 text-[#202A3A]'
                    }`}
                  >
                    <div
                      className={`text-[11px] font-medium mb-1 ${
                        isUser ? 'text-white/60' : 'text-[#C27D16]'
                      }`}
                    >
                      {isUser ? workspace.profile.fullName : 'Kautilya AI'}
                    </div>
                    {isUser ? (
                      <p className="text-sm leading-relaxed whitespace-pre-wrap">{msg.content}</p>
                    ) : (
                      <SafeMarkdown content={msg.content} />
                    )}
                  </div>
                </div>
              );
            })
          )}

          {sending && (
            <div className="flex justify-start">
              <div className="rounded-xl px-5 py-3.5 bg-[#F8F8F6] border border-[#172033]/10 text-xs text-[#788092] flex items-center gap-2.5">
                <div className="w-3.5 h-3.5 rounded-full border-2 border-[#172033]/20 border-t-[#D99A32] animate-spin" />
                <span>Kautilya is formulating your strategic counsel...</span>
              </div>
            </div>
          )}

          <div ref={scrollEndRef} />
        </div>

        {/* Error Retry Strip */}
        {error && (
          <div className="px-6 pb-3">
            <ErrorBanner
              message={error}
              onRetry={lastFailedPrompt ? () => handleSend(lastFailedPrompt) : undefined}
            />
          </div>
        )}

        {/* Quick Prompts + Composer */}
        <div className="p-4 border-t border-[#172033]/10 bg-[#F8F8F6]/60 rounded-b-xl space-y-3">
          {workspace.mentorMessages.length > 0 && (
            <div className="flex items-center gap-2 overflow-x-auto pb-1">
              {SUGGESTED_PROMPTS.map((p) => (
                <button
                  key={p}
                  type="button"
                  disabled={sending}
                  onClick={() => handleSend(p)}
                  className="px-3 py-1.5 text-xs font-medium text-[#202A3A] bg-white border border-[#172033]/12 hover:border-[#D99A32] disabled:opacity-50 rounded-lg whitespace-nowrap shrink-0 transition-colors cursor-pointer"
                >
                  {p}
                </button>
              ))}
            </div>
          )}

          <form onSubmit={handleFormSubmit} className="flex items-center gap-2.5">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              disabled={sending}
              placeholder="Ask about career tradeoffs, skill gaps, study schedule, projects, or interviews..."
              className="flex-1 px-4 py-2.5 text-sm bg-white border border-[#172033]/15 rounded-lg focus:outline-none focus:border-[#D99A32]"
            />
            <button
              type="submit"
              disabled={sending || !input.trim()}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#172033] hover:bg-[#101827] disabled:opacity-50 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Send className="w-4 h-4" />
              Send
            </button>
          </form>
        </div>
      </div>

      {/* Right Context Dossier Sidebar */}
      <aside className="lg:col-span-4 space-y-5">
        <div className="bg-white rounded-xl border border-[#172033]/10 p-6">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#C27D16]">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Active Context Injected into Mentor</span>
          </div>
          <h2 className="font-serif text-lg font-semibold text-[#101827] mt-1">
            Student Strategic Dossier
          </h2>
          <p className="text-xs text-[#788092] mt-1 leading-relaxed">
            Every reply is grounded in your real saved data rather than generic templates.
          </p>

          <dl className="mt-4 pt-4 border-t border-[#172033]/8 space-y-3 text-xs">
            <div className="flex justify-between gap-2">
              <dt className="text-[#788092]">Prakriti Archetype</dt>
              <dd className="font-semibold text-[#101827] text-right">
                {workspace.prakritiDiagnosis
                  ? `${workspace.prakritiDiagnosis.prakriti_profile.archetype} · ${workspace.prakritiDiagnosis.prakriti_profile.title}`
                  : 'Not yet diagnosed'}
              </dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-[#788092]">Target Career</dt>
              <dd className="font-semibold text-[#101827] text-right">{workspace.profile.targetCareer}</dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-[#788092]">Readiness Score</dt>
              <dd className="font-mono font-semibold text-[#C27D16] tabular-nums">{metrics.readinessScore}%</dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-[#788092]">Weekly Bandwidth</dt>
              <dd className="font-mono text-[#101827] tabular-nums">{workspace.profile.weeklyHours} hrs/wk</dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-[#788092]">Roadmap Progress</dt>
              <dd className="font-mono text-[#101827] tabular-nums">
                {metrics.completedTasks}/{metrics.totalTasks} ({metrics.roadmapCompletion}%)
              </dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-[#788092]">Projects Shipped</dt>
              <dd className="font-mono text-[#101827] tabular-nums">{metrics.completedProjects}</dd>
            </div>
            <div className="pt-2 border-t border-[#172033]/8">
              <dt className="text-[#788092] mb-1">Primary Bottleneck</dt>
              <dd className="font-semibold text-[#D85C5C]">{metrics.weakestSkill}</dd>
            </div>
          </dl>
        </div>

        <div className="bg-[#172033] text-white rounded-xl p-6">
          <div className="text-xs font-semibold text-[#E5A13A]">Kautilya Counsel Doctrine</div>
          <p className="text-xs text-white/80 leading-relaxed mt-2">
            &ldquo;First measure where you stand. Confront the weakest link in your foundation,
            sequence your effort, and finish one measurable deliverable today.&rdquo;
          </p>
        </div>
      </aside>
    </div>
  );
}
