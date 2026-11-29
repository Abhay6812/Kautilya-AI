import React, { useState } from 'react';
import { ArrowLeft, ArrowRight, Check, Sparkles } from 'lucide-react';
import { CAREER_ROLE_OPTIONS } from '../data/careers';
import { fetchOnboardingQuestions, synthesizeOnboardingClarification } from '../services/api';
import type { ClarificationQA, ExperienceLevel, StudentProfile } from '../types';
import { BrandLogo, ErrorBanner } from './shared/UIPrimitives';

interface OnboardingWizardProps {
  initialProfile: StudentProfile;
  onComplete: (profile: StudentProfile) => void;
  onCancel?: () => void;
}

const STEP_LABELS = [
  'Personal Details',
  'Technical Profile',
  'Learning Preferences',
  'Career Aspiration',
  'Kautilya Clarification',
];

const QUICK_LANGUAGES = ['Python', 'JavaScript', 'TypeScript', 'Java', 'C++', 'SQL', 'Go', 'C'];
const QUICK_FRAMEWORKS = ['React', 'Node.js', 'PyTorch', 'Scikit-Learn', 'FastAPI', 'Docker', 'PostgreSQL', 'Tailwind CSS', 'AWS / GCP', 'Git'];
const QUICK_INTERESTS = ['Machine Learning', 'Web Systems', 'Data Engineering', 'Cloud & DevOps', 'Cybersecurity', 'Distributed Systems', 'Applied NLP', 'Product Engineering'];

function parseCommaList(raw: string): string[] {
  return raw
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
}

export default function OnboardingWizard({
  initialProfile,
  onComplete,
  onCancel,
}: OnboardingWizardProps) {
  const [step, setStep] = useState(1);
  const [form, setForm] = useState<StudentProfile>({ ...initialProfile });
  const [customCareer, setCustomCareer] = useState(
    CAREER_ROLE_OPTIONS.includes(initialProfile.targetCareer) ? '' : initialProfile.targetCareer
  );
  const [selectedRoleOption, setSelectedRoleOption] = useState(
    CAREER_ROLE_OPTIONS.includes(initialProfile.targetCareer) ? initialProfile.targetCareer : 'Other'
  );
  const [skillsInput, setSkillsInput] = useState(initialProfile.skills.join(', '));
  const [validationError, setValidationError] = useState('');

  // Step 5 AI clarification state
  const [loadingQuestions, setLoadingQuestions] = useState(false);
  const [clarifyGreeting, setClarifyGreeting] = useState('');
  const [questions, setQuestions] = useState<ClarificationQA[]>(initialProfile.clarificationQAs || []);
  const [aiError, setAiError] = useState('');
  const [synthesizing, setSynthesizing] = useState(false);

  const toggleItem = (field: 'programmingLanguages' | 'frameworks' | 'interests', item: string) => {
    setForm((prev) => {
      const current = prev[field];
      const next = current.includes(item)
        ? current.filter((x) => x !== item)
        : [...current, item];
      return { ...prev, [field]: next };
    });
  };

  const getEffectiveProfile = (): StudentProfile => {
    const resolvedCareer =
      selectedRoleOption === 'Other' ? customCareer.trim() || 'Software Engineer' : selectedRoleOption;
    const parsedSkills = parseCommaList(skillsInput);
    const mergedSkills = Array.from(
      new Set([...parsedSkills, ...form.programmingLanguages, ...form.frameworks])
    );
    return {
      ...form,
      skills: mergedSkills,
      targetCareer: resolvedCareer,
    };
  };

  const validateCurrentStep = (): boolean => {
    setValidationError('');
    if (step === 1) {
      if (!form.fullName.trim()) {
        setValidationError('Please enter your full name.');
        return false;
      }
      if (!form.email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
        setValidationError('Please provide a valid email address.');
        return false;
      }
      if (!form.college.trim()) {
        setValidationError('Please enter your college or university name.');
        return false;
      }
    }
    if (step === 4) {
      if (selectedRoleOption === 'Other' && customCareer.trim().length < 2) {
        setValidationError('Please specify your custom career goal.');
        return false;
      }
    }
    return true;
  };

  const loadClarificationQuestions = async (profileSnapshot: StudentProfile) => {
    setLoadingQuestions(true);
    setAiError('');
    try {
      const res = await fetchOnboardingQuestions(profileSnapshot);
      setClarifyGreeting(res.greeting);
      setQuestions(
        res.questions.slice(0, 2).map((q) => ({
          ...q,
          answer: '',
        }))
      );
    } catch (err) {
      setAiError(
        err instanceof Error
          ? err.message
          : 'Could not reach Kautilya AI for clarification questions.'
      );
    } finally {
      setLoadingQuestions(false);
    }
  };

  const handleNext = async () => {
    if (!validateCurrentStep()) return;

    if (step === 4) {
      const snapshot = getEffectiveProfile();
      setForm(snapshot);
      setStep(5);
      if (questions.length === 0) {
        await loadClarificationQuestions(snapshot);
      }
      return;
    }

    setStep((s) => Math.min(5, s + 1));
  };

  const handleFinish = async (skipAiSynthesis = false) => {
    const snapshot = getEffectiveProfile();
    const answered = questions.filter((q) => q.answer.trim().length > 0);

    if (!skipAiSynthesis && questions.length > 0 && answered.length === 0) {
      setValidationError('Please answer at least one strategic question so Kautilya can tailor your plan.');
      return;
    }

    setValidationError('');
    if (!skipAiSynthesis && answered.length > 0) {
      setSynthesizing(true);
      setAiError('');
      try {
        const synthesis = await synthesizeOnboardingClarification(
          snapshot,
          answered.map((q) => ({ question: q.question, answer: q.answer }))
        );
        onComplete({
          ...snapshot,
          clarificationQAs: questions,
          clarificationSummary: `${synthesis.summary} Immediate priority: ${synthesis.primaryFocus}`,
          onboardingCompleted: true,
        });
        return;
      } catch (err) {
        setAiError(err instanceof Error ? err.message : 'Unable to synthesize clarification right now.');
        setSynthesizing(false);
        return;
      }
    }

    onComplete({
      ...snapshot,
      clarificationQAs: questions,
      clarificationSummary:
        snapshot.clarificationSummary ||
        `${snapshot.fullName} is targeting ${snapshot.targetCareer} over ${snapshot.targetTimeline} at ${snapshot.weeklyHours} hrs/week.`,
      onboardingCompleted: true,
    });
  };

  return (
    <div className="min-h-screen bg-[#F8F8F6] py-10 px-4 sm:px-6">
      <div className="max-w-3xl mx-auto">
        {/* Top Brand & Step Counter */}
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            <BrandLogo surface="light" size="md" showWordmark={false} />
            <div className="hidden sm:block pl-3 border-l border-[#172033]/12 text-xs text-[#788092]">
              Student Strategy Onboarding
            </div>
          </div>
          <div className="flex items-center gap-4">
            <span className="font-mono text-xs text-[#788092] tabular-nums">
              Step {step} of 5
            </span>
            {onCancel && (
              <button
                type="button"
                onClick={onCancel}
                className="text-xs font-medium text-[#788092] hover:text-[#101827] cursor-pointer"
              >
                Return to Workspace
              </button>
            )}
          </div>
        </div>

        {/* Stepper Indicator */}
        <div className="grid grid-cols-5 gap-2 mb-8">
          {STEP_LABELS.map((label, idx) => {
            const num = idx + 1;
            const active = num === step;
            const done = num < step;
            return (
              <div key={label} className="space-y-1.5">
                <div
                  className={`h-1.5 rounded-full transition-colors ${
                    done ? 'bg-[#269B72]' : active ? 'bg-[#D99A32]' : 'bg-[#172033]/12'
                  }`}
                />
                <div
                  className={`text-[11px] truncate ${
                    active ? 'font-semibold text-[#101827]' : 'text-[#788092]'
                  }`}
                >
                  {num}. {label}
                </div>
              </div>
            );
          })}
        </div>

        {/* Main Card */}
        <div className="bg-white rounded-xl border border-[#172033]/10 p-6 sm:p-9">
          {validationError && (
            <div className="mb-5 rounded-lg border border-[#D85C5C]/30 bg-[#D85C5C]/5 px-4 py-3 text-xs text-[#D85C5C]">
              {validationError}
            </div>
          )}

          {/* STEP 1: PERSONAL DETAILS */}
          {step === 1 && (
            <div>
              <p className="text-xs font-semibold text-[#C27D16]">Step 01 · Personal Details</p>
              <h2 className="font-serif text-2xl font-semibold text-[#101827] mt-1">
                Establish Your Academic &amp; Personal Profile
              </h2>
              <p className="text-sm text-[#788092] mt-1.5">
                Kautilya uses your academic timeline and discipline to pace your learning roadmap realistically.
              </p>

              <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-[#202A3A] mb-1.5">Full Name *</label>
                  <input
                    type="text"
                    value={form.fullName}
                    onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                    placeholder="e.g., Rohan Kulkarni"
                    className="w-full px-3.5 py-2.5 text-sm border border-[#172033]/15 rounded-lg focus:outline-none focus:border-[#D99A32]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#202A3A] mb-1.5">Email Address *</label>
                  <input
                    type="email"
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    placeholder="rohan@university.edu"
                    className="w-full px-3.5 py-2.5 text-sm border border-[#172033]/15 rounded-lg focus:outline-none focus:border-[#D99A32]"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-[#202A3A] mb-1.5">College / University *</label>
                  <input
                    type="text"
                    value={form.college}
                    onChange={(e) => setForm({ ...form, college: e.target.value })}
                    placeholder="e.g., Indian Institute of Information Technology"
                    className="w-full px-3.5 py-2.5 text-sm border border-[#172033]/15 rounded-lg focus:outline-none focus:border-[#D99A32]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#202A3A] mb-1.5">Degree</label>
                  <select
                    value={form.degree}
                    onChange={(e) => setForm({ ...form, degree: e.target.value })}
                    className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#172033]/15 rounded-lg focus:outline-none focus:border-[#D99A32]"
                  >
                    <option value="B.Tech">B.Tech / B.E.</option>
                    <option value="B.Sc">B.Sc</option>
                    <option value="BCA">BCA</option>
                    <option value="M.Tech">M.Tech / M.S.</option>
                    <option value="MCA">MCA</option>
                    <option value="Self-Taught / Bootcamp">Self-Taught / Other</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#202A3A] mb-1.5">Branch / Major</label>
                  <input
                    type="text"
                    value={form.branch}
                    onChange={(e) => setForm({ ...form, branch: e.target.value })}
                    placeholder="e.g., Computer Science, Electronics, Data Science"
                    className="w-full px-3.5 py-2.5 text-sm border border-[#172033]/15 rounded-lg focus:outline-none focus:border-[#D99A32]"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-[#202A3A] mb-1.5">Current Academic Year</label>
                  <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                    {['1st Year', '2nd Year', '3rd Year', 'Final Year', 'Graduate'].map((yr) => (
                      <button
                        key={yr}
                        type="button"
                        onClick={() => setForm({ ...form, academicYear: yr })}
                        className={`px-3 py-2 text-xs font-medium rounded-lg border transition-colors cursor-pointer ${
                          form.academicYear === yr
                            ? 'bg-[#172033] text-white border-[#172033]'
                            : 'bg-white text-[#202A3A] border-[#172033]/15 hover:border-[#172033]/40'
                        }`}
                      >
                        {yr}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* STEP 2: CAREER INFORMATION & TECHNICAL SKILLS */}
          {step === 2 && (
            <div>
              <p className="text-xs font-semibold text-[#C27D16]">Step 02 · Technical Profile</p>
              <h2 className="font-serif text-2xl font-semibold text-[#101827] mt-1">
                Map Your Current Technical Foundation
              </h2>
              <p className="text-sm text-[#788092] mt-1.5">
                Select what you have hands-on familiarity with today. Honest inputs yield a sharper strategy.
              </p>

              <div className="mt-6 space-y-5">
                <div>
                  <label className="block text-xs font-semibold text-[#202A3A] mb-2">
                    Programming Languages
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {QUICK_LANGUAGES.map((lang) => {
                      const active = form.programmingLanguages.includes(lang);
                      return (
                        <button
                          key={lang}
                          type="button"
                          onClick={() => toggleItem('programmingLanguages', lang)}
                          className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors cursor-pointer ${
                            active
                              ? 'bg-[#172033] text-white border-[#172033]'
                              : 'bg-[#F8F8F6] text-[#202A3A] border-[#172033]/12 hover:border-[#172033]/35'
                          }`}
                        >
                          {lang}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#202A3A] mb-2">
                    Technologies &amp; Frameworks
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {QUICK_FRAMEWORKS.map((fw) => {
                      const active = form.frameworks.includes(fw);
                      return (
                        <button
                          key={fw}
                          type="button"
                          onClick={() => toggleItem('frameworks', fw)}
                          className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors cursor-pointer ${
                            active
                              ? 'bg-[#172033] text-white border-[#172033]'
                              : 'bg-[#F8F8F6] text-[#202A3A] border-[#172033]/12 hover:border-[#172033]/35'
                          }`}
                        >
                          {fw}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#202A3A] mb-1.5">
                    Additional Technical Skills (comma-separated)
                  </label>
                  <input
                    type="text"
                    value={skillsInput}
                    onChange={(e) => setSkillsInput(e.target.value)}
                    placeholder="e.g., Data Structures, Linux, REST APIs, Statistics"
                    className="w-full px-3.5 py-2.5 text-sm border border-[#172033]/15 rounded-lg focus:outline-none focus:border-[#D99A32]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#202A3A] mb-2">
                    Areas of Technical Interest
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {QUICK_INTERESTS.map((area) => {
                      const active = form.interests.includes(area);
                      return (
                        <button
                          key={area}
                          type="button"
                          onClick={() => toggleItem('interests', area)}
                          className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors cursor-pointer ${
                            active
                              ? 'bg-[#D99A32] text-[#101827] border-[#D99A32] font-semibold'
                              : 'bg-[#F8F8F6] text-[#202A3A] border-[#172033]/12 hover:border-[#172033]/35'
                          }`}
                        >
                          {area}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-[#202A3A] mb-1.5">
                      Previous Projects (brief summary)
                    </label>
                    <textarea
                      rows={2}
                      value={form.previousProjects}
                      onChange={(e) => setForm({ ...form, previousProjects: e.target.value })}
                      placeholder="e.g., Built a REST API in Express and a campus attendance dashboard"
                      className="w-full px-3.5 py-2 text-sm border border-[#172033]/15 rounded-lg focus:outline-none focus:border-[#D99A32]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#202A3A] mb-1.5">
                      Internship / Practical Experience
                    </label>
                    <textarea
                      rows={2}
                      value={form.internshipExperience}
                      onChange={(e) => setForm({ ...form, internshipExperience: e.target.value })}
                      placeholder="e.g., None yet, or 2-month web internship at local startup"
                      className="w-full px-3.5 py-2 text-sm border border-[#172033]/15 rounded-lg focus:outline-none focus:border-[#D99A32]"
                    />
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* STEP 3: LEARNING PREFERENCES */}
          {step === 3 && (
            <div>
              <p className="text-xs font-semibold text-[#C27D16]">Step 03 · Execution Bandwidth</p>
              <h2 className="font-serif text-2xl font-semibold text-[#101827] mt-1">
                Calibrate Your Weekly Capacity &amp; Timeline
              </h2>
              <p className="text-sm text-[#788092] mt-1.5">
                Every roadmap task and weekly milestone will be sized strictly to these constraints.
              </p>

              <div className="mt-6 space-y-6">
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <label className="text-xs font-semibold text-[#202A3A]">
                      Available Learning Hours per Week
                    </label>
                    <span className="font-mono text-sm font-semibold text-[#101827] tabular-nums">
                      {form.weeklyHours} hrs / week
                    </span>
                  </div>
                  <input
                    type="range"
                    min={4}
                    max={35}
                    step={1}
                    value={form.weeklyHours}
                    onChange={(e) => setForm({ ...form, weeklyHours: Number(e.target.value) })}
                    className="w-full accent-[#D99A32] cursor-pointer"
                  />
                  <div className="flex justify-between text-[11px] text-[#788092] mt-1">
                    <span>4 hrs (Light alongside exams)</span>
                    <span>15 hrs (Disciplined pace)</span>
                    <span>35 hrs (Intensive sprint)</span>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#202A3A] mb-2">
                    Current Experience Level
                  </label>
                  <div className="grid grid-cols-3 gap-3">
                    {(['Beginner', 'Intermediate', 'Advanced'] as ExperienceLevel[]).map((lvl) => (
                      <button
                        key={lvl}
                        type="button"
                        onClick={() => setForm({ ...form, experienceLevel: lvl })}
                        className={`p-3.5 text-left rounded-lg border transition-colors cursor-pointer ${
                          form.experienceLevel === lvl
                            ? 'bg-[#172033] text-white border-[#172033]'
                            : 'bg-white text-[#202A3A] border-[#172033]/15 hover:border-[#172033]/40'
                        }`}
                      >
                        <div className="text-sm font-semibold">{lvl}</div>
                        <div
                          className={`text-[11px] mt-1 ${
                            form.experienceLevel === lvl ? 'text-white/70' : 'text-[#788092]'
                          }`}
                        >
                          {lvl === 'Beginner'
                            ? 'Building core syntax & fundamentals'
                            : lvl === 'Intermediate'
                            ? 'Built small projects, closing gaps'
                            : 'Ready for systems & production depth'}
                        </div>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-[#202A3A] mb-1.5">
                      Target Timeline to Readiness
                    </label>
                    <select
                      value={form.targetTimeline}
                      onChange={(e) => setForm({ ...form, targetTimeline: e.target.value })}
                      className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#172033]/15 rounded-lg focus:outline-none focus:border-[#D99A32]"
                    >
                      <option value="3 months">3 Months (Intensive Placement Prep)</option>
                      <option value="6 months">6 Months (Structured Career Readiness)</option>
                      <option value="9 months">9 Months (Deep Mastery + Portfolio)</option>
                      <option value="12 months">12 Months (Long-Term Engineering Track)</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#202A3A] mb-1.5">
                      Preferred Learning Style
                    </label>
                    <select
                      value={form.learningStyle}
                      onChange={(e) => setForm({ ...form, learningStyle: e.target.value })}
                      className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#172033]/15 rounded-lg focus:outline-none focus:border-[#D99A32]"
                    >
                      <option value="Project-based & Applied">Project-based &amp; Applied</option>
                      <option value="Documentation & First Principles">Documentation &amp; First Principles</option>
                      <option value="Structured Video + Practice Labs">Structured Video + Practice Labs</option>
                      <option value="Problem-Solving & Coding Drills">Problem-Solving &amp; Coding Drills</option>
                    </select>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* STEP 4: CAREER ASPIRATIONS */}
          {step === 4 && (
            <div>
              <p className="text-xs font-semibold text-[#C27D16]">Step 04 · Dhyeya (Ultimate Destination)</p>
              <h2 className="font-serif text-2xl font-semibold text-[#101827] mt-1">
                What do you ultimately want to become?
              </h2>
              <p className="text-sm text-[#788092] mt-1.5">
                Choose your primary target role. You can compare alternatives and refine this anytime in Career Discovery.
              </p>

              <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-3">
                {CAREER_ROLE_OPTIONS.map((role) => {
                  const selected = selectedRoleOption === role;
                  return (
                    <button
                      key={role}
                      type="button"
                      onClick={() => setSelectedRoleOption(role)}
                      className={`px-4 py-3 text-left rounded-lg border flex items-center justify-between transition-colors cursor-pointer ${
                        selected
                          ? 'bg-[#172033] text-white border-[#172033]'
                          : 'bg-white text-[#202A3A] border-[#172033]/15 hover:border-[#172033]/40'
                      }`}
                    >
                      <span className="text-sm font-medium">{role}</span>
                      {selected && <Check className="w-4 h-4 text-[#E5A13A]" />}
                    </button>
                  );
                })}
              </div>

              {selectedRoleOption === 'Other' && (
                <div className="mt-4">
                  <label className="block text-xs font-semibold text-[#202A3A] mb-1.5">
                    Specify Your Custom Career Goal *
                  </label>
                  <input
                    type="text"
                    value={customCareer}
                    onChange={(e) => setCustomCareer(e.target.value)}
                    placeholder="e.g., Robotics Software Engineer, Quantitative Developer, Embedded Systems Engineer"
                    className="w-full px-3.5 py-2.5 text-sm border border-[#172033]/15 rounded-lg focus:outline-none focus:border-[#D99A32]"
                  />
                </div>
              )}
            </div>
          )}

          {/* STEP 5: AI CONVERSATIONAL CLARIFICATION */}
          {step === 5 && (
            <div>
              <div className="flex items-center gap-2 text-xs font-semibold text-[#C27D16]">
                <Sparkles className="w-3.5 h-3.5" />
                <span>Step 05 · Kautilya Conversational Clarification</span>
              </div>
              <h2 className="font-serif text-2xl font-semibold text-[#101827] mt-1">
                Two Sharp Questions Before Architecting Your Strategy
              </h2>

              {loadingQuestions ? (
                <div className="py-12 text-center">
                  <div className="w-9 h-9 rounded-full border-2 border-[#172033]/15 border-t-[#D99A32] animate-spin mx-auto mb-4" />
                  <p className="text-sm font-medium text-[#172033]">
                    Kautilya is analysing your profile to formulate two clarifying questions...
                  </p>
                </div>
              ) : (
                <div className="mt-5 space-y-5">
                  {aiError && (
                    <ErrorBanner
                      message={aiError}
                      onRetry={() => loadClarificationQuestions(getEffectiveProfile())}
                    />
                  )}

                  {clarifyGreeting && (
                    <div className="rounded-lg bg-[#172033] text-white p-4 text-sm leading-relaxed">
                      {clarifyGreeting}
                    </div>
                  )}

                  {questions.map((q, idx) => (
                    <div
                      key={q.id}
                      className="rounded-xl bg-[#F8F8F6] border border-[#172033]/10 p-5"
                    >
                      <div className="text-xs font-mono font-semibold text-[#C27D16] mb-1">
                        Question 0{idx + 1}
                      </div>
                      <label className="block text-sm font-semibold text-[#101827] leading-snug">
                        {q.question}
                      </label>
                      <p className="text-xs text-[#788092] mt-1">{q.rationale}</p>
                      <textarea
                        rows={3}
                        value={q.answer}
                        onChange={(e) => {
                          const val = e.target.value;
                          setQuestions((prev) =>
                            prev.map((item, i) => (i === idx ? { ...item, answer: val } : item))
                          );
                        }}
                        placeholder={q.placeholder}
                        className="mt-3 w-full px-3.5 py-2.5 text-sm bg-white border border-[#172033]/15 rounded-lg focus:outline-none focus:border-[#D99A32]"
                      />
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Footer Navigation */}
          <div className="mt-8 pt-6 border-t border-[#172033]/10 flex items-center justify-between gap-4">
            <button
              type="button"
              onClick={() => setStep((s) => Math.max(1, s - 1))}
              disabled={step === 1 || synthesizing}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-[#202A3A] hover:text-[#101827] disabled:opacity-40 cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              Previous
            </button>

            {step < 5 ? (
              <button
                type="button"
                onClick={handleNext}
                className="inline-flex items-center gap-2 px-6 py-2.5 text-sm font-semibold text-white bg-[#172033] hover:bg-[#101827] rounded-lg transition-colors cursor-pointer"
              >
                Continue
                <ArrowRight className="w-4 h-4" />
              </button>
            ) : (
              <div className="flex items-center gap-3">
                {aiError && (
                  <button
                    type="button"
                    onClick={() => handleFinish(true)}
                    className="px-4 py-2.5 text-xs font-medium text-[#788092] hover:text-[#101827] cursor-pointer"
                  >
                    Save Profile Without Synthesis
                  </button>
                )}
                <button
                  type="button"
                  disabled={loadingQuestions || synthesizing}
                  onClick={() => handleFinish(false)}
                  className="inline-flex items-center gap-2 px-6 py-2.5 text-sm font-semibold text-[#101827] bg-[#E5A13A] hover:bg-[#D99A32] disabled:opacity-60 rounded-lg transition-colors cursor-pointer"
                >
                  {synthesizing ? 'Synthesizing Strategy...' : 'Save Profile & Enter Workspace'}
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
