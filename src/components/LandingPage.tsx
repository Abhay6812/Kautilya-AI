import React, { useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Menu,
  X,
  BarChart3,
  Target,
  Layers,
  Code2,
  MessageSquare,
  Mic,
  TrendingUp,
  Brain,
  Swords,
  BookOpen,
} from 'lucide-react';
import { BRAND_ASSETS, CHANAKYA_PRINCIPLES } from '../data/careers';
import { BrandLogo, ImageWithFallback } from './shared/UIPrimitives';

interface LandingPageProps {
  hasActiveSession: boolean;
  onStartJourney: () => void;
  onSignIn: () => void;
  onEnterDemo: () => void;
  onResumeWorkspace: () => void;
}

const PROBLEMS = [
  {
    num: '01.',
    title: 'Directionless Learning',
    description:
      'Students learn technologies without knowing which skills matter for their desired careers—collecting certificates while missing core hiring requirements.',
  },
  {
    num: '02.',
    title: 'Invisible Skill Gaps',
    description:
      'Students cannot accurately identify the difference between their current abilities and industry expectations until they fail technical interviews.',
  },
  {
    num: '03.',
    title: 'No Execution Strategy',
    description:
      'Students consume courses and tutorials without measurable progress, structured sequencing, or demonstrable project proof.',
  },
];

const STEPS = [
  {
    step: '01',
    title: 'Discover Yourself',
    sanskrit: 'Dhyeya',
    description:
      'Map your academic background, existing skills, weekly bandwidth, and ambitions through a focused conversational onboarding.',
  },
  {
    step: '02',
    title: 'Assess Your Skills',
    sanskrit: 'Anvikshiki',
    description:
      'Take role-adapted diagnostic questions that measure real technical competence instead of relying on guesswork or self-ratings.',
  },
  {
    step: '03',
    title: 'Build Your Strategy',
    sanskrit: 'Atmabala & Niti',
    description:
      'Inspect ranked skill gaps against industry standards and generate a 5-phase learning roadmap tailored to your exact hours per week.',
  },
  {
    step: '04',
    title: 'Execute and Track',
    sanskrit: 'Kriya & Siddhi',
    description:
      'Ship portfolio projects, consult Kautilya AI Mentor, practice evaluated mock interviews, and watch readiness metrics rise.',
  },
];

const FEATURES = [
  {
    title: 'Prakriti-Swadharma Alignment Engine',
    detail: 'Diagnoses your natural cognitive wiring across Anvikshiki (Strategist), Srishti (Architect), and Kriya (Executor) before auto-building your gap matrix and roadmap.',
    icon: Brain,
    span: 'lg:col-span-2',
  },
  {
    title: "Kautilya's Daily Sutras",
    detail: '7-day statecraft-to-systems curriculum linking Arthashastra Morning Clues to Caching, SHA-256, Load Balancing, Circuit Breakers, Kafka, B-Trees, and ML Feedback Loops.',
    icon: BookOpen,
    span: 'lg:col-span-1',
  },
  {
    title: 'The Strategic Arena',
    detail: "Three gamified interview simulations: The Minister's Dilemma (Niti Score), 60-second Ānvīkṣikī Logic Battles, and 3-question Voice/Text Yogakshema STAR Mock Interviews.",
    icon: Swords,
    span: 'lg:col-span-2',
  },
  {
    title: 'Intelligent Skill Assessment',
    detail: 'Adaptive role-specific technical questions across Beginner, Intermediate, and Advanced tiers with per-skill scoring and reassessment history.',
    icon: Target,
    span: 'lg:col-span-1',
  },
  {
    title: 'Career Gap Analysis',
    detail: 'Contrasts measured scores against target role benchmarks using radar visualisations, priority rankings, and effort estimates.',
    icon: BarChart3,
    span: 'lg:col-span-1',
  },
  {
    title: 'Adaptive Learning Roadmaps',
    detail: 'Five structured execution phases from Foundation to Career Preparation—recalibrated instantly whenever your weekly hours or skills change.',
    icon: Layers,
    span: 'lg:col-span-2',
  },
  {
    title: 'Portfolio Project Recommendations',
    detail: 'Industry-grade Beginner, Intermediate, and Advanced engineering projects with checkable milestones instead of generic tutorial clones.',
    icon: Code2,
    span: 'lg:col-span-1',
  },
  {
    title: 'Progress Intelligence & Milestones',
    detail: 'Real-time readiness scoring, Strategic Milestones timeline, weekly learning activity, and one-click Quick Actions computed strictly from verified progress.',
    icon: TrendingUp,
    span: 'lg:col-span-1',
  },
  {
    title: 'Kautilya AI Mentor & Mock Studio',
    detail: 'Context-synced career advisor grounded in your Prakriti archetype and skill gaps, paired with a 5-turn evaluated interview studio.',
    icon: Mic,
    span: 'lg:col-span-1',
  },
];

const PREVIEW_SKILLS = [
  { name: 'Python Engineering', current: 80, target: 85, priority: 'On Track' },
  { name: 'Data Analysis', current: 72, target: 80, priority: 'Medium Priority' },
  { name: 'Statistics & Probability', current: 38, target: 80, priority: 'High Priority' },
  { name: 'Machine Learning Core', current: 40, target: 85, priority: 'High Priority' },
];

export default function LandingPage({
  hasActiveSession,
  onStartJourney,
  onSignIn,
  onEnterDemo,
  onResumeWorkspace,
}: LandingPageProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <div id="home" className="min-h-screen bg-[#F8F8F6] text-[#202A3A]">
      {/* Top Bar Contract: 3 clean zones */}
      <header className="sticky top-0 z-40 bg-[#F8F8F6]/95 backdrop-blur-sm border-b border-[#172033]/10">
        <div className="max-w-[1200px] mx-auto px-6 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Brand Wordmark & Logo */}
          <a
            href="#home"
            aria-label="Kautilya AI Home"
            className="inline-flex items-center whitespace-nowrap shrink-0"
          >
            <BrandLogo surface="light" size="md" showWordmark={false} />
          </a>

          {/* Zone 2: Concise single-line nav links */}
          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-[#202A3A]/80">
            <a href="#home" className="hover:text-[#101827] transition-colors whitespace-nowrap shrink-0">
              Home
            </a>
            <a href="#how-it-works" className="hover:text-[#101827] transition-colors whitespace-nowrap shrink-0">
              How It Works
            </a>
            <a href="#features" className="hover:text-[#101827] transition-colors whitespace-nowrap shrink-0">
              Features
            </a>
            <a href="#philosophy" className="hover:text-[#101827] transition-colors whitespace-nowrap shrink-0">
              Philosophy
            </a>
            <button
              type="button"
              onClick={hasActiveSession ? onResumeWorkspace : onSignIn}
              className="hover:text-[#101827] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {hasActiveSession ? 'Open Workspace' : 'Sign In'}
            </button>
          </nav>

          {/* Zone 3: Single primary action */}
          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={hasActiveSession ? onResumeWorkspace : onStartJourney}
              className="hidden sm:inline-flex items-center justify-center px-4 py-2 text-xs font-semibold text-white bg-[#172033] hover:bg-[#101827] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Build My Career Strategy
            </button>
            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label="Toggle navigation menu"
              className="md:hidden p-2 text-[#172033] hover:bg-[#172033]/5 rounded-lg cursor-pointer"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Nav Drawer */}
        {mobileMenuOpen && (
          <div className="md:hidden border-t border-[#172033]/10 bg-white px-6 py-4 space-y-3">
            <a href="#home" onClick={() => setMobileMenuOpen(false)} className="block py-1.5 text-sm font-medium text-[#202A3A]">
              Home
            </a>
            <a href="#how-it-works" onClick={() => setMobileMenuOpen(false)} className="block py-1.5 text-sm font-medium text-[#202A3A]">
              How It Works
            </a>
            <a href="#features" onClick={() => setMobileMenuOpen(false)} className="block py-1.5 text-sm font-medium text-[#202A3A]">
              Features
            </a>
            <a href="#philosophy" onClick={() => setMobileMenuOpen(false)} className="block py-1.5 text-sm font-medium text-[#202A3A]">
              Philosophy
            </a>
            <div className="pt-2 border-t border-[#172033]/10 flex flex-col gap-2">
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  onSignIn();
                }}
                className="w-full py-2.5 text-sm font-medium text-[#172033] border border-[#172033]/20 rounded-lg cursor-pointer"
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  onStartJourney();
                }}
                className="w-full py-2.5 text-sm font-semibold text-white bg-[#172033] rounded-lg cursor-pointer"
              >
                Build My Career Strategy
              </button>
            </div>
          </div>
        )}
      </header>

      {/* HERO SECTION */}
      <section className="bg-[#101827] text-white relative overflow-hidden">
        <div className="absolute inset-0 opacity-25 pointer-events-none">
          <ImageWithFallback
            src={BRAND_ASSETS.heroStrategy}
            alt="Strategic manuscript and constellation geometry"
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#101827] via-[#101827]/90 to-[#101827]/70" />
        </div>

        <div className="relative max-w-[1200px] mx-auto px-6 py-16 lg:py-24">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-stretch">
            {/* Hero Copy */}
            <div className="lg:col-span-6 flex flex-col justify-center">
              <p className="text-xs font-medium tracking-wider text-[#E5A13A] mb-4">
                Think Strategically · Build Relentlessly
              </p>
              <h1
                className="font-serif font-semibold text-white leading-[1.12] tracking-tight"
                style={{ fontSize: 'clamp(2.25rem, 4vw, 3.6rem)' }}
              >
                Your Career Needs a Strategy. Not Another Random Roadmap.
              </h1>
              <p className="mt-6 text-base text-white/75 leading-relaxed max-w-xl">
                Meet Kautilya AI — your intelligent career strategist. Discover your strengths, identify
                skill gaps, build a personalised learning strategy and become industry-ready.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-4">
                <button
                  type="button"
                  onClick={onStartJourney}
                  className="inline-flex items-center gap-2.5 px-6 py-3 text-sm font-semibold text-[#101827] bg-[#E5A13A] hover:bg-[#D99A32] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Start My Journey
                  <ArrowRight className="w-4 h-4" />
                </button>
                <a
                  href="#how-it-works"
                  className="inline-flex items-center gap-2 px-5 py-3 text-sm font-medium text-white border border-white/20 hover:border-white/40 hover:bg-white/5 rounded-lg transition-colors whitespace-nowrap shrink-0"
                >
                  Explore How It Works
                </a>
              </div>

              <div className="mt-7 pt-6 border-t border-white/10 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-white/65">
                <span>Where do I stand?</span>
                <span aria-hidden="true">·</span>
                <span>Where do I want to go?</span>
                <span aria-hidden="true">·</span>
                <span>What exactly must I do next?</span>
                <button
                  type="button"
                  onClick={onEnterDemo}
                  className="text-[#E5A13A] hover:underline font-medium cursor-pointer ml-auto"
                >
                  Inspect Live Demo Workspace →
                </button>
              </div>
            </div>

            {/* Hero Dashboard Preview Card */}
            <div className="lg:col-span-6 flex">
              <div className="w-full rounded-xl bg-[#172033]/95 border border-white/12 p-6 lg:p-7 flex flex-col justify-between shadow-2xl">
                {/* Preview Top Header */}
                <div className="flex items-start justify-between gap-4 pb-5 border-b border-white/10">
                  <div>
                    <div className="text-xs text-white/60">Sample Strategy Dossier · AI/ML Engineer Track</div>
                    <h2 className="font-serif text-xl font-semibold text-white mt-1">
                      Career Readiness &amp; Gap Intelligence
                    </h2>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="font-mono text-2xl font-semibold text-[#E5A13A] tabular-nums">54%</div>
                    <div className="text-[11px] text-white/60">Measured Readiness</div>
                  </div>
                </div>

                {/* Skill Bars Preview */}
                <div className="py-5 space-y-3.5">
                  {PREVIEW_SKILLS.map((skill) => (
                    <div key={skill.name}>
                      <div className="flex items-center justify-between text-xs mb-1.5">
                        <span className="text-white/90 font-medium">{skill.name}</span>
                        <span className="text-white/60 font-mono tabular-nums">
                          {skill.current}% / {skill.target}% ·{' '}
                          <span
                            className={
                              skill.priority === 'High Priority'
                                ? 'text-[#E5A13A]'
                                : skill.priority === 'On Track'
                                ? 'text-[#269B72]'
                                : 'text-white/75'
                            }
                          >
                            {skill.priority}
                          </span>
                        </span>
                      </div>
                      <div className="h-1.5 bg-white/10 rounded-full overflow-hidden">
                        <div
                          className="h-full rounded-full"
                          style={{
                            width: `${skill.current}%`,
                            backgroundColor:
                              skill.current >= 70 ? '#269B72' : skill.current >= 50 ? '#E5A13A' : '#D99A32',
                          }}
                        />
                      </div>
                    </div>
                  ))}
                </div>

                {/* Roadmap Milestone & Mentor Insight Preview */}
                <div className="pt-5 border-t border-white/10 grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="bg-[#101827]/70 rounded-lg p-3.5 border border-white/8">
                    <div className="text-[11px] text-[#E5A13A] font-medium mb-1">Active Phase · Week 3</div>
                    <div className="text-xs font-medium text-white leading-snug">
                      Derive &amp; implement gradient descent in pure NumPy
                    </div>
                    <div className="text-[11px] text-white/55 mt-1.5">Phase 1: Foundation · 10 hrs</div>
                  </div>
                  <div className="bg-[#101827]/70 rounded-lg p-3.5 border border-white/8">
                    <div className="flex items-center gap-1.5 text-[11px] text-[#E5A13A] font-medium mb-1">
                      <MessageSquare className="w-3.5 h-3.5" />
                      <span>Kautilya Mentor Brief</span>
                    </div>
                    <p className="text-xs text-white/80 leading-relaxed">
                      Python is reliable (80%). Close Statistics (38%) before advancing to deep learning.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION: THE PROBLEM */}
      <section className="max-w-[1200px] mx-auto px-6 py-20 lg:py-24">
        <div className="max-w-2xl">
          <p className="text-xs font-semibold text-[#C27D16] mb-3">The Problem</p>
          <h2 className="font-serif text-3xl lg:text-4xl font-semibold text-[#101827] leading-tight">
            Most Students Learn. Very Few Have a Strategy.
          </h2>
          <p className="mt-4 text-base text-[#788092] leading-relaxed">
            Don&apos;t learn randomly. Build strategically. Hard work without diagnostic clarity produces
            scattered knowledge and interview rejections.
          </p>
        </div>

        <div className="mt-12 grid grid-cols-1 md:grid-cols-3 gap-6">
          {PROBLEMS.map((item) => (
            <div
              key={item.num}
              className="bg-white rounded-xl border border-[#172033]/10 p-7 flex flex-col justify-between"
            >
              <div>
                <span className="font-mono text-sm font-semibold text-[#D99A32] tabular-nums">
                  {item.num}
                </span>
                <h3 className="font-serif text-xl font-semibold text-[#101827] mt-3">
                  {item.title}
                </h3>
                <p className="mt-3 text-sm text-[#788092] leading-relaxed">{item.description}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* SECTION: THE SOLUTION / PHILOSOPHY */}
      <section id="philosophy" className="bg-white border-y border-[#172033]/10">
        <div className="max-w-[1200px] mx-auto px-6 py-20 lg:py-24">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
            <div className="lg:col-span-5">
              <p className="text-xs font-semibold text-[#C27D16] mb-3">The Kautilya Framework</p>
              <h2 className="font-serif text-3xl lg:text-4xl font-semibold text-[#101827] leading-tight">
                An Ancient Philosophy. A Modern Career Intelligence System.
              </h2>
              <p className="mt-4 text-sm text-[#788092] leading-relaxed">
                Inspired by Acharya Chanakya&apos;s systematic doctrine of statecraft and self-mastery,
                Kautilya AI converts timeless analytical principles into concrete software workflows.
              </p>

              <div className="mt-8 rounded-xl overflow-hidden border border-[#172033]/10 aspect-[4/3]">
                <ImageWithFallback
                  src={BRAND_ASSETS.philosophyCompass}
                  alt="Brass compass and geometric strategy stones on travertine and navy linen"
                  className="w-full h-full object-cover"
                  fallbackTitle="Arthashastra Strategic System"
                />
              </div>
            </div>

            <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-5">
              {CHANAKYA_PRINCIPLES.map((p, idx) => (
                <div
                  key={p.sanskrit}
                  className="rounded-xl bg-[#F8F8F6] border border-[#172033]/8 p-6 flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center justify-between text-xs text-[#788092] mb-2">
                      <span className="font-mono font-semibold text-[#172033] tracking-wide">
                        0{idx + 1}. {p.sanskrit}
                      </span>
                      <span>{p.english}</span>
                    </div>
                    <h3 className="font-serif text-lg font-semibold text-[#101827]">{p.headline}</h3>
                    <p className="mt-2 text-sm text-[#788092] leading-relaxed">{p.description}</p>
                  </div>
                  <div className="mt-4 pt-3 border-t border-[#172033]/8 text-xs font-medium text-[#172033]">
                    {p.platformMapping}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* SECTION: HOW IT WORKS */}
      <section id="how-it-works" className="max-w-[1200px] mx-auto px-6 py-20 lg:py-24">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold text-[#C27D16] mb-3">How It Works</p>
            <h2 className="font-serif text-3xl lg:text-4xl font-semibold text-[#101827] leading-tight">
              Four Disciplined Steps from Confusion to Readiness.
            </h2>
          </div>
          <button
            type="button"
            onClick={onStartJourney}
            className="inline-flex items-center gap-2 text-sm font-semibold text-[#172033] hover:text-[#C27D16] transition-colors cursor-pointer shrink-0"
          >
            Begin Step 01
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        <div className="mt-12 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {STEPS.map((item) => (
            <div
              key={item.step}
              className="bg-white rounded-xl border border-[#172033]/10 p-6 flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between text-xs mb-4">
                  <span className="font-mono font-semibold text-[#D99A32] text-base tabular-nums">
                    {item.step}
                  </span>
                  <span className="text-[#788092]">{item.sanskrit}</span>
                </div>
                <h3 className="font-serif text-xl font-semibold text-[#101827]">{item.title}</h3>
                <p className="mt-2.5 text-sm text-[#788092] leading-relaxed">{item.description}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* SECTION: FEATURES */}
      <section id="features" className="bg-white border-t border-[#172033]/10">
        <div className="max-w-[1200px] mx-auto px-6 py-20 lg:py-24">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold text-[#C27D16] mb-3">Platform Capabilities</p>
            <h2 className="font-serif text-3xl lg:text-4xl font-semibold text-[#101827] leading-tight">
              Every Tool Needed to Plan, Build, and Prove Industry Readiness.
            </h2>
          </div>

          <div className="mt-12 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {FEATURES.map((feat) => {
              const Icon = feat.icon;
              return (
                <div
                  key={feat.title}
                  className={`${feat.span} rounded-xl bg-[#F8F8F6] border border-[#172033]/10 p-7 flex flex-col justify-between`}
                >
                  <div>
                    <div className="w-10 h-10 rounded-lg bg-[#172033] text-[#E5A13A] flex items-center justify-center mb-5">
                      <Icon className="w-5 h-5" />
                    </div>
                    <h3 className="font-serif text-xl font-semibold text-[#101827]">{feat.title}</h3>
                    <p className="mt-2.5 text-sm text-[#788092] leading-relaxed max-w-xl">
                      {feat.detail}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* SECTION: FINAL CTA */}
      <section className="bg-[#172033] text-white">
        <div className="max-w-[1200px] mx-auto px-6 py-20 lg:py-24 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-10">
          <div className="max-w-xl">
            <h2 className="font-serif text-3xl lg:text-4xl font-semibold text-white leading-tight">
              Stop Guessing. Start Executing.
            </h2>
            <p className="mt-4 text-base text-white/75 leading-relaxed">
              Create your profile, measure your baseline across real engineering competencies, and let
              Kautilya AI architect your personal path to industry readiness.
            </p>
            <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-white/65">
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-[#E5A13A]" />
                Prakriti-Swadharma Diagnostic
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-[#E5A13A]" />
                7-Day Daily Sutras &amp; Strategic Arena
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-[#E5A13A]" />
                5-Phase Roadmap &amp; AI Career Mentor
              </span>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={onStartJourney}
              className="inline-flex items-center justify-center gap-2 px-6 py-3.5 text-sm font-semibold text-[#101827] bg-[#E5A13A] hover:bg-[#D99A32] rounded-lg transition-colors whitespace-nowrap cursor-pointer"
            >
              Create My Career Strategy
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={onEnterDemo}
              className="inline-flex items-center justify-center px-5 py-3.5 text-sm font-medium text-white border border-white/20 hover:bg-white/5 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
            >
              Explore Demo Mode
            </button>
          </div>
        </div>
      </section>

      {/* QUIET FOOTER */}
      <footer className="bg-[#101827] text-white/60 border-t border-white/10">
        <div className="max-w-[1200px] mx-auto px-6 py-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs">
          <BrandLogo surface="dark" size="sm" showWordmark={false} />
          <div>Think Strategically. Build Relentlessly.</div>
          <div className="flex items-center gap-5">
            <a href="#philosophy" className="hover:text-white transition-colors">
              Philosophy
            </a>
            <a href="#features" className="hover:text-white transition-colors">
              Features
            </a>
            <button type="button" onClick={onSignIn} className="hover:text-white transition-colors cursor-pointer">
              Sign In
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
