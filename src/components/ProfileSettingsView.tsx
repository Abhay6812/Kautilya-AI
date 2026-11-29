import React, { useState } from 'react';
import { CheckCircle2, Download, RotateCcw, Compass, LogOut } from 'lucide-react';
import { CAREER_ROLE_OPTIONS } from '../data/careers';
import type { ExperienceLevel, StudentProfile, WorkspaceState } from '../types';

interface ProfileSettingsViewProps {
  workspace: WorkspaceState;
  onSaveProfile: (profile: StudentProfile) => void;
  onRerunOnboarding: () => void;
  onResetDemo: () => void;
  onSignOut: () => void;
}

export default function ProfileSettingsView({
  workspace,
  onSaveProfile,
  onRerunOnboarding,
  onResetDemo,
  onSignOut,
}: ProfileSettingsViewProps) {
  const [form, setForm] = useState<StudentProfile>({ ...workspace.profile });
  const [skillsText, setSkillsText] = useState(workspace.profile.skills.join(', '));
  const [languagesText, setLanguagesText] = useState(
    workspace.profile.programmingLanguages.join(', ')
  );
  const [frameworksText, setFrameworksText] = useState(workspace.profile.frameworks.join(', '));
  const [savedNotice, setSavedNotice] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const parseList = (s: string) =>
      s
        .split(',')
        .map((x) => x.trim())
        .filter(Boolean);

    onSaveProfile({
      ...form,
      skills: parseList(skillsText),
      programmingLanguages: parseList(languagesText),
      frameworks: parseList(frameworksText),
    });
    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 3000);
  };

  const handleExportDossier = () => {
    const blob = new Blob([JSON.stringify(workspace, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `kautilya-strategy-${workspace.profile.fullName.toLowerCase().replace(/\s+/g, '-') || 'profile'}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-8 max-w-4xl">
      <div>
        <p className="text-xs font-semibold text-[#C27D16]">Student Dossier &amp; Preferences</p>
        <h1 className="font-serif text-2xl sm:text-3xl font-semibold text-[#101827] mt-1">
          Profile &amp; Workspace Settings
        </h1>
        <p className="text-sm text-[#788092] mt-1.5">
          Updating your target career, weekly hours, or technical background immediately updates the
          context used by Kautilya Mentor, Skill Gap Analysis, and Roadmap Generation.
        </p>
      </div>

      {workspace.isDemo && (
        <div className="rounded-xl bg-[#101827] text-white p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="text-xs font-semibold text-[#E5A13A]">Demo Mode Active</div>
            <p className="text-xs text-white/75 mt-1">
              You are currently exploring the pre-populated demo profile. All changes save locally,
              and you can reset to default demo state or create your own personal account anytime.
            </p>
          </div>
          <button
            type="button"
            onClick={onResetDemo}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-[#101827] bg-[#E5A13A] hover:bg-[#D99A32] rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset Demo Data
          </button>
        </div>
      )}

      <form
        onSubmit={handleSubmit}
        className="bg-white rounded-xl border border-[#172033]/10 p-6 sm:p-8 space-y-6"
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-[#202A3A] mb-1.5">Full Name</label>
            <input
              type="text"
              required
              value={form.fullName}
              onChange={(e) => setForm({ ...form, fullName: e.target.value })}
              className="w-full px-3.5 py-2.5 text-sm border border-[#172033]/15 rounded-lg focus:outline-none focus:border-[#D99A32]"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#202A3A] mb-1.5">Email</label>
            <input
              type="email"
              required
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              className="w-full px-3.5 py-2.5 text-sm border border-[#172033]/15 rounded-lg focus:outline-none focus:border-[#D99A32]"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#202A3A] mb-1.5">
              College / University
            </label>
            <input
              type="text"
              value={form.college}
              onChange={(e) => setForm({ ...form, college: e.target.value })}
              className="w-full px-3.5 py-2.5 text-sm border border-[#172033]/15 rounded-lg focus:outline-none focus:border-[#D99A32]"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#202A3A] mb-1.5">
              Degree &amp; Branch
            </label>
            <div className="grid grid-cols-2 gap-2">
              <input
                type="text"
                value={form.degree}
                onChange={(e) => setForm({ ...form, degree: e.target.value })}
                placeholder="Degree"
                className="w-full px-3 py-2.5 text-sm border border-[#172033]/15 rounded-lg focus:outline-none focus:border-[#D99A32]"
              />
              <input
                type="text"
                value={form.branch}
                onChange={(e) => setForm({ ...form, branch: e.target.value })}
                placeholder="Branch"
                className="w-full px-3 py-2.5 text-sm border border-[#172033]/15 rounded-lg focus:outline-none focus:border-[#D99A32]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#202A3A] mb-1.5">
              Target Career Role
            </label>
            <input
              list="kautilya-career-roles"
              type="text"
              value={form.targetCareer}
              onChange={(e) => setForm({ ...form, targetCareer: e.target.value })}
              className="w-full px-3.5 py-2.5 text-sm border border-[#172033]/15 rounded-lg focus:outline-none focus:border-[#D99A32]"
            />
            <datalist id="kautilya-career-roles">
              {CAREER_ROLE_OPTIONS.filter((r) => r !== 'Other').map((r) => (
                <option key={r} value={r} />
              ))}
            </datalist>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#202A3A] mb-1.5">
              Experience Level
            </label>
            <select
              value={form.experienceLevel}
              onChange={(e) =>
                setForm({ ...form, experienceLevel: e.target.value as ExperienceLevel })
              }
              className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#172033]/15 rounded-lg focus:outline-none focus:border-[#D99A32]"
            >
              <option value="Beginner">Beginner</option>
              <option value="Intermediate">Intermediate</option>
              <option value="Advanced">Advanced</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#202A3A] mb-1.5">
              Weekly Learning Hours ({form.weeklyHours} hrs/wk)
            </label>
            <input
              type="range"
              min={4}
              max={35}
              value={form.weeklyHours}
              onChange={(e) => setForm({ ...form, weeklyHours: Number(e.target.value) })}
              className="w-full accent-[#D99A32] mt-2 cursor-pointer"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#202A3A] mb-1.5">
              Target Timeline
            </label>
            <select
              value={form.targetTimeline}
              onChange={(e) => setForm({ ...form, targetTimeline: e.target.value })}
              className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#172033]/15 rounded-lg focus:outline-none focus:border-[#D99A32]"
            >
              <option value="3 months">3 months</option>
              <option value="6 months">6 months</option>
              <option value="9 months">9 months</option>
              <option value="12 months">12 months</option>
            </select>
          </div>

          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-[#202A3A] mb-1.5">
              Programming Languages (comma-separated)
            </label>
            <input
              type="text"
              value={languagesText}
              onChange={(e) => setLanguagesText(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm border border-[#172033]/15 rounded-lg focus:outline-none focus:border-[#D99A32]"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-[#202A3A] mb-1.5">
              Frameworks &amp; Tools (comma-separated)
            </label>
            <input
              type="text"
              value={frameworksText}
              onChange={(e) => setFrameworksText(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm border border-[#172033]/15 rounded-lg focus:outline-none focus:border-[#D99A32]"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-[#202A3A] mb-1.5">
              Core Technical Skills (comma-separated)
            </label>
            <input
              type="text"
              value={skillsText}
              onChange={(e) => setSkillsText(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm border border-[#172033]/15 rounded-lg focus:outline-none focus:border-[#D99A32]"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-[#202A3A] mb-1.5">
              Strategic Ambition Summary
            </label>
            <textarea
              rows={3}
              value={form.clarificationSummary}
              onChange={(e) => setForm({ ...form, clarificationSummary: e.target.value })}
              className="w-full px-3.5 py-2.5 text-sm border border-[#172033]/15 rounded-lg focus:outline-none focus:border-[#D99A32]"
            />
          </div>
        </div>

        <div className="pt-4 border-t border-[#172033]/10 flex flex-wrap items-center justify-between gap-4">
          <button
            type="submit"
            className="px-6 py-2.5 text-sm font-semibold text-white bg-[#172033] hover:bg-[#101827] rounded-lg transition-colors cursor-pointer"
          >
            Save Profile Changes
          </button>

          {savedNotice && (
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#269B72]">
              <CheckCircle2 className="w-4 h-4" />
              Profile saved and persisted locally
            </span>
          )}
        </div>
      </form>

      {/* Secondary Workspace Actions */}
      <div className="bg-white rounded-xl border border-[#172033]/10 p-6 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={onRerunOnboarding}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-[#101827] border border-[#172033]/15 hover:bg-[#F8F8F6] rounded-lg cursor-pointer"
          >
            <Compass className="w-3.5 h-3.5 text-[#D99A32]" />
            Re-Run Guided Onboarding
          </button>
          <button
            type="button"
            onClick={handleExportDossier}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-[#101827] border border-[#172033]/15 hover:bg-[#F8F8F6] rounded-lg cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            Export Career Dossier (JSON)
          </button>
        </div>

        <button
          type="button"
          onClick={onSignOut}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-[#D85C5C] hover:bg-[#D85C5C]/5 rounded-lg cursor-pointer"
        >
          <LogOut className="w-3.5 h-3.5" />
          Sign Out
        </button>
      </div>
    </div>
  );
}
