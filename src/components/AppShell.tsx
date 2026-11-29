import React, { useState } from 'react';
import {
  LayoutDashboard,
  Compass,
  ClipboardCheck,
  BarChart3,
  Map,
  FolderKanban,
  MessageSquare,
  Mic,
  Settings,
  Bell,
  Menu,
  X,
  LogOut,
  ChevronRight,
  Home,
  Brain,
  Swords,
  BookOpen,
} from 'lucide-react';
import type { AppView, WorkspaceState } from '../types';
import type { ComputedDashboardMetrics } from '../services/analytics';
import { BrandLogo } from './shared/UIPrimitives';

interface AppShellProps {
  activeView: AppView;
  workspace: WorkspaceState;
  metrics: ComputedDashboardMetrics;
  onNavigate: (view: AppView) => void;
  onSignOut: () => void;
  onGoToLanding: () => void;
  children: React.ReactNode;
}

const NAV_ITEMS: Array<{
  id: AppView;
  label: string;
  principle: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'dashboard', label: 'Progress Dashboard', principle: 'Siddhi', icon: LayoutDashboard },
  { id: 'sutras', label: 'Daily Sutras', principle: '7-Day Niti', icon: BookOpen },
  { id: 'prakriti', label: 'Prakriti-Swadharma', principle: 'Triguna', icon: Brain },
  { id: 'careers', label: 'Career Discovery', principle: 'Dhyeya', icon: Compass },
  { id: 'assessment', label: 'Skill Assessment', principle: 'Anvikshiki', icon: ClipboardCheck },
  { id: 'skill-gap', label: 'Skill Gap Analysis', principle: 'Atmabala', icon: BarChart3 },
  { id: 'roadmap', label: 'Learning Roadmap', principle: 'Niti', icon: Map },
  { id: 'projects', label: 'Portfolio Projects', principle: 'Kriya', icon: FolderKanban },
  { id: 'mentor', label: 'Kautilya AI Mentor', principle: 'Advisor', icon: MessageSquare },
  { id: 'arena', label: 'Strategic Arena', principle: 'Karmaramah', icon: Swords },
  { id: 'interview', label: 'Interview Prep', principle: 'Readiness', icon: Mic },
  { id: 'settings', label: 'Profile & Settings', principle: 'Account', icon: Settings },
];

const VIEW_TITLES: Record<AppView, string> = {
  landing: 'Home',
  auth: 'Sign In',
  onboarding: 'Onboarding',
  dashboard: 'Progress Intelligence Dashboard',
  sutras: "Kautilya's Daily Sutras (7-Day Clues)",
  prakriti: 'Prakriti-Swadharma Alignment Engine',
  careers: 'Career Discovery & Matching',
  assessment: 'Adaptive Skill Assessment',
  'skill-gap': 'AI Skill Gap Analysis',
  roadmap: 'Personalised Learning Roadmap',
  projects: 'Portfolio Project Recommendations',
  mentor: 'Kautilya AI Mentor',
  arena: 'Strategic Arena · Gamified Simulations',
  interview: 'Interview Preparation Studio',
  settings: 'Student Profile & Settings',
};

export default function AppShell({
  activeView,
  workspace,
  metrics,
  onNavigate,
  onSignOut,
  onGoToLanding,
  children,
}: AppShellProps) {
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);

  const initials = workspace.profile.fullName
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((s) => s[0].toUpperCase())
    .join('') || 'ST';

  // Real contextual alerts derived from student state
  const notifications: Array<{ title: string; detail: string; view: AppView }> = [];
  if (metrics.skillsAssessed === 0) {
    notifications.push({
      title: 'Diagnostic Assessment Pending',
      detail: `Measure your baseline for ${workspace.profile.targetCareer} to unlock verified gap scores.`,
      view: 'assessment',
    });
  }
  if (!workspace.skillGap && metrics.skillsAssessed > 0) {
    notifications.push({
      title: 'Skill Gap Analysis Ready',
      detail: 'Run Kautilya AI to rank your high-priority missing skills.',
      view: 'skill-gap',
    });
  }
  if (metrics.upcomingMilestones.length > 0) {
    const next = metrics.upcomingMilestones[0];
    notifications.push({
      title: `Next Milestone · Week ${next.week}`,
      detail: next.title,
      view: 'roadmap',
    });
  }
  if (workspace.projects.filter((p) => p.status === 'in_progress').length > 0) {
    const proj = workspace.projects.find((p) => p.status === 'in_progress');
    if (proj) {
      notifications.push({
        title: 'Active Portfolio Build',
        detail: `${proj.name} — ${proj.milestones.filter((m) => m.completed).length}/${proj.milestones.length} milestones done.`,
        view: 'projects',
      });
    }
  }

  const handleNavClick = (view: AppView) => {
    onNavigate(view);
    setMobileNavOpen(false);
    setNotificationsOpen(false);
  };

  return (
    <div className="min-h-screen bg-[#F8F8F6] flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:fixed lg:inset-y-0 bg-[#101827] text-white border-r border-white/8 z-30">
        <div className="px-5 py-4 flex items-center justify-between gap-2 border-b border-white/10">
          <button
            type="button"
            onClick={onGoToLanding}
            aria-label="Kautilya AI Home"
            className="inline-flex items-center hover:opacity-95 transition-opacity cursor-pointer whitespace-nowrap"
          >
            <BrandLogo surface="dark" size="md" showWordmark={false} />
          </button>
          <button
            type="button"
            onClick={onGoToLanding}
            title="View Landing Page"
            className="p-1.5 text-white/50 hover:text-white rounded-md transition-colors cursor-pointer shrink-0"
          >
            <Home className="w-4 h-4" />
          </button>
        </div>

        {/* Target Career Context */}
        <div className="px-6 py-4 border-b border-white/10">
          <div className="text-[11px] text-white/50">Active Target Track</div>
          <div className="text-sm font-semibold text-white truncate mt-0.5">
            {workspace.profile.targetCareer}
          </div>
          <div className="mt-2 flex items-center justify-between text-xs text-white/65">
            <span>Readiness</span>
            <span className="font-mono font-semibold text-[#E5A13A] tabular-nums">
              {metrics.readinessScore}%
            </span>
          </div>
          <div className="mt-1.5 h-1 bg-white/10 rounded-full overflow-hidden">
            <div
              className="h-full bg-[#E5A13A] rounded-full transition-all duration-300"
              style={{ width: `${metrics.readinessScore}%` }}
            />
          </div>
        </div>

        {/* Navigation Links */}
        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavClick(item.id)}
                className={`w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-sm transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#172033] text-white font-semibold border border-white/10'
                    : 'text-white/70 hover:text-white hover:bg-white/5 font-medium'
                }`}
              >
                <span className="flex items-center gap-3 truncate">
                  <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-[#E5A13A]' : 'text-white/55'}`} />
                  <span className="truncate">{item.label}</span>
                </span>
                <span className="text-[10px] text-white/40 font-normal shrink-0 ml-2">
                  {item.principle}
                </span>
              </button>
            );
          })}
        </nav>

        {/* Account Footer */}
        <div className="p-4 border-t border-white/10">
          {workspace.isDemo && (
            <div className="mb-3 px-3 py-2 rounded-lg bg-[#D99A32]/15 border border-[#D99A32]/30 text-[11px] text-[#E5A13A]">
              Demo Mode Active · Local edits saved
            </div>
          )}
          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => handleNavClick('settings')}
              className="flex items-center gap-2.5 min-w-0 text-left cursor-pointer group"
            >
              <div className="w-8 h-8 rounded-lg bg-[#172033] border border-white/15 flex items-center justify-center text-xs font-semibold text-[#E5A13A] shrink-0">
                {initials}
              </div>
              <div className="min-w-0">
                <div className="text-xs font-semibold text-white truncate group-hover:text-[#E5A13A]">
                  {workspace.profile.fullName}
                </div>
                <div className="text-[11px] text-white/50 truncate">
                  {workspace.profile.academicYear} · {workspace.profile.weeklyHours}h/wk
                </div>
              </div>
            </button>
            <button
              type="button"
              onClick={onSignOut}
              title="Sign Out"
              className="p-2 text-white/55 hover:text-white hover:bg-white/5 rounded-lg transition-colors cursor-pointer shrink-0"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* Mobile Drawer Overlay */}
      {mobileNavOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-[#101827]/60"
            onClick={() => setMobileNavOpen(false)}
          />
          <aside className="relative w-72 max-w-[85vw] bg-[#101827] text-white flex flex-col h-full z-10">
            <div className="h-14 px-5 flex items-center justify-between border-b border-white/10">
              <BrandLogo surface="dark" size="sm" showWordmark={false} />
              <button
                type="button"
                onClick={() => setMobileNavOpen(false)}
                aria-label="Close navigation"
                className="p-2 text-white/70 hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = activeView === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleNavClick(item.id)}
                    className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm cursor-pointer ${
                      active
                        ? 'bg-[#172033] text-white font-semibold'
                        : 'text-white/75 hover:bg-white/5'
                    }`}
                  >
                    <Icon className={`w-4 h-4 ${active ? 'text-[#E5A13A]' : 'text-white/55'}`} />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>
            <div className="p-4 border-t border-white/10 flex items-center justify-between">
              <button
                type="button"
                onClick={onGoToLanding}
                className="text-xs text-white/70 hover:text-white cursor-pointer"
              >
                Landing Page
              </button>
              <button
                type="button"
                onClick={onSignOut}
                className="inline-flex items-center gap-1.5 text-xs text-[#E5A13A] font-medium cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                Sign Out
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 lg:pl-64 flex flex-col min-w-0">
        {/* Top Bar */}
        <header className="sticky top-0 z-20 h-14 sm:h-16 bg-[#F8F8F6]/95 backdrop-blur-sm border-b border-[#172033]/10 px-4 sm:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden p-2 -ml-2 text-[#172033] hover:bg-[#172033]/5 rounded-lg cursor-pointer"
            >
              <Menu className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={() => handleNavClick('dashboard')}
              aria-label="Kautilya AI Dashboard"
              className="lg:hidden inline-flex items-center shrink-0 cursor-pointer"
            >
              <BrandLogo surface="light" size="sm" showWordmark={false} />
            </button>
            <div className="min-w-0 flex items-center gap-2 text-sm">
              <span className="hidden sm:inline text-[#788092] whitespace-nowrap">Workspace</span>
              <ChevronRight className="hidden sm:inline w-3.5 h-3.5 text-[#788092]/70 shrink-0" />
              <span className="font-semibold text-[#101827] truncate">
                {VIEW_TITLES[activeView]}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <div className="hidden md:flex items-center gap-2 text-xs text-[#788092] pr-2 border-r border-[#172033]/10">
              <span>{workspace.profile.targetCareer}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono font-semibold text-[#101827] tabular-nums">
                {metrics.readinessScore}% ready
              </span>
            </div>

            {/* Functional Notifications Popover */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setNotificationsOpen((v) => !v)}
                aria-label="Strategic notifications"
                className="relative p-2 text-[#202A3A] hover:bg-[#172033]/5 rounded-lg transition-colors cursor-pointer"
              >
                <Bell className="w-4 h-4" />
                {notifications.length > 0 && (
                  <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-[#D99A32]" />
                )}
              </button>

              {notificationsOpen && (
                <>
                  <div
                    className="fixed inset-0 z-10"
                    onClick={() => setNotificationsOpen(false)}
                  />
                  <div className="absolute right-0 mt-2 w-80 bg-white rounded-xl border border-[#172033]/12 shadow-lg z-20 p-4">
                    <div className="flex items-center justify-between pb-2.5 border-b border-[#172033]/8">
                      <span className="text-xs font-semibold text-[#101827]">
                        Strategic Priorities ({notifications.length})
                      </span>
                      <button
                        type="button"
                        onClick={() => setNotificationsOpen(false)}
                        className="text-xs text-[#788092] hover:text-[#101827] cursor-pointer"
                      >
                        Close
                      </button>
                    </div>
                    {notifications.length === 0 ? (
                      <p className="py-5 text-xs text-[#788092] text-center">
                        All immediate milestones are up to date.
                      </p>
                    ) : (
                      <div className="mt-2 space-y-2">
                        {notifications.map((n, idx) => (
                          <button
                            key={idx}
                            type="button"
                            onClick={() => handleNavClick(n.view)}
                            className="w-full text-left p-2.5 rounded-lg hover:bg-[#F8F8F6] transition-colors cursor-pointer"
                          >
                            <div className="text-xs font-semibold text-[#101827]">{n.title}</div>
                            <div className="text-xs text-[#788092] mt-0.5 line-clamp-2">{n.detail}</div>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </>
              )}
            </div>

            <button
              type="button"
              onClick={() => handleNavClick('mentor')}
              className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[#172033] hover:bg-[#101827] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Ask Kautilya
            </button>

            <button
              type="button"
              onClick={() => handleNavClick('settings')}
              className="w-8 h-8 rounded-lg bg-[#172033] text-[#E5A13A] text-xs font-semibold flex items-center justify-center hover:bg-[#101827] transition-colors cursor-pointer shrink-0"
              title={workspace.profile.fullName}
            >
              {initials}
            </button>
          </div>
        </header>

        {/* Viewport Body */}
        <main className="flex-1 max-w-[1220px] w-full mx-auto px-4 sm:px-8 py-6 sm:py-8">
          {children}
        </main>
      </div>
    </div>
  );
}
