import React, { useMemo, useState } from 'react';
import {
  Check,
  Search,
  Sparkles,
  ArrowRight,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import { CAREER_CATALOG } from '../data/careers';
import { fetchCareerRecommendations } from '../services/api';
import type { AppView, CareerRecommendationBundle, WorkspaceState } from '../types';
import { ErrorBanner, LoadingPanel } from './shared/UIPrimitives';

interface CareerExplorationViewProps {
  workspace: WorkspaceState;
  onSelectTargetCareer: (careerTitle: string) => void;
  onSaveRecommendations: (bundle: CareerRecommendationBundle) => void;
  onNavigate: (view: AppView) => void;
}

export default function CareerExplorationView({
  workspace,
  onSelectTargetCareer,
  onSaveRecommendations,
  onNavigate,
}: CareerExplorationViewProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [expandedId, setExpandedId] = useState<string | null>(
    CAREER_CATALOG.find((c) => c.title === workspace.profile.targetCareer)?.id || CAREER_CATALOG[0].id
  );
  const [loadingAi, setLoadingAi] = useState(false);
  const [aiError, setAiError] = useState('');

  const categories = useMemo(
    () => ['All', ...Array.from(new Set(CAREER_CATALOG.map((c) => c.category)))],
    []
  );

  const filteredCareers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return CAREER_CATALOG.filter((c) => {
      const catOk = selectedCategory === 'All' || c.category === selectedCategory;
      const textOk =
        !q ||
        c.title.toLowerCase().includes(q) ||
        c.description.toLowerCase().includes(q) ||
        c.requiredSkills.some((s) => s.toLowerCase().includes(q));
      return catOk && textOk;
    });
  }, [searchQuery, selectedCategory]);

  const handleRunRecommendations = async () => {
    setLoadingAi(true);
    setAiError('');
    try {
      const res = await fetchCareerRecommendations(workspace.profile);
      onSaveRecommendations({
        ...res,
        generatedAt: new Date().toISOString(),
      });
    } catch (err) {
      setAiError(err instanceof Error ? err.message : 'Unable to generate career recommendations.');
    } finally {
      setLoadingAi(false);
    }
  };

  const bundle = workspace.careerRecommendations;

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold text-[#C27D16]">Dhyeya · Define Your Destination</p>
          <h1 className="font-serif text-2xl sm:text-3xl font-semibold text-[#101827] mt-1">
            Career Discovery &amp; Strategic Alignment
          </h1>
          <p className="text-sm text-[#788092] mt-1.5 max-w-2xl">
            Evaluate structured technology career paths or let Kautilya AI analyse your background
            to recommend the highest-leverage tracks for your strengths.
          </p>
        </div>

        <button
          type="button"
          disabled={loadingAi}
          onClick={handleRunRecommendations}
          className="inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-semibold text-[#101827] bg-[#E5A13A] hover:bg-[#D99A32] disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Sparkles className="w-4 h-4" />
          {loadingAi
            ? 'Analysing Your Profile...'
            : bundle
            ? 'Refresh AI Career Match'
            : 'Analyse My Best Career Paths'}
        </button>
      </div>

      {aiError && <ErrorBanner message={aiError} onRetry={handleRunRecommendations} />}

      {/* AI Recommendations Section */}
      {loadingAi ? (
        <LoadingPanel
          title="Kautilya AI is evaluating your profile across career tracks"
          subtitle="Comparing your languages, technical skills, projects, and ambitions against current industry roles."
        />
      ) : bundle ? (
        <section className="space-y-4">
          <div className="bg-[#101827] text-white rounded-xl p-6">
            <div className="text-xs font-medium text-[#E5A13A]">Kautilya AI Career Match Analysis</div>
            <p className="text-sm text-white/90 leading-relaxed mt-2">{bundle.strategicSummary}</p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            {bundle.recommendations.map((rec, idx) => {
              const isSelected =
                workspace.profile.targetCareer.toLowerCase() === rec.careerTitle.toLowerCase();
              return (
                <div
                  key={`${rec.careerTitle}-${idx}`}
                  className={`bg-white rounded-xl border p-6 flex flex-col justify-between ${
                    isSelected ? 'border-[#D99A32]' : 'border-[#172033]/10'
                  }`}
                >
                  <div>
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <div className="text-xs text-[#788092]">
                          Recommendation 0{idx + 1} · {isSelected ? 'Active Target' : 'Suggested Track'}
                        </div>
                        <h3 className="font-serif text-xl font-semibold text-[#101827] mt-1">
                          {rec.careerTitle}
                        </h3>
                      </div>
                      <div className="text-right shrink-0">
                        <div className="font-mono text-xl font-semibold text-[#C27D16] tabular-nums">
                          {rec.matchScore}%
                        </div>
                        <div className="text-[11px] text-[#788092]">Fit</div>
                      </div>
                    </div>

                    <p className="text-sm text-[#202A3A] leading-relaxed mt-4">{rec.whyMatches}</p>

                    <div className="mt-4 pt-4 border-t border-[#172033]/8 space-y-3 text-xs">
                      <div>
                        <div className="font-semibold text-[#269B72] mb-1">Existing Relevant Skills</div>
                        <div className="text-[#202A3A] leading-relaxed">
                          {rec.existingRelevantSkills.join(' · ')}
                        </div>
                      </div>
                      <div>
                        <div className="font-semibold text-[#C27D16] mb-1">Skills to Develop</div>
                        <div className="text-[#788092] leading-relaxed">
                          {rec.skillsToDevelop.join(' · ')}
                        </div>
                      </div>
                      <div>
                        <div className="font-semibold text-[#101827] mb-1">Recommended Next Action</div>
                        <div className="text-[#202A3A] leading-relaxed">{rec.recommendedNextAction}</div>
                      </div>
                    </div>
                  </div>

                  <div className="mt-6 pt-4 border-t border-[#172033]/8 flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => onSelectTargetCareer(rec.careerTitle)}
                      className={`flex-1 inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                        isSelected
                          ? 'bg-[#269B72]/10 text-[#269B72]'
                          : 'bg-[#172033] text-white hover:bg-[#101827]'
                      }`}
                    >
                      {isSelected ? (
                        <>
                          <Check className="w-3.5 h-3.5" />
                          Selected Target Career
                        </>
                      ) : (
                        'Select as Target Career'
                      )}
                    </button>
                    {isSelected && (
                      <button
                        type="button"
                        onClick={() => onNavigate('assessment')}
                        className="px-3 py-2 text-xs font-semibold text-[#101827] hover:text-[#C27D16] cursor-pointer whitespace-nowrap"
                      >
                        Assess →
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      ) : (
        <div className="bg-white rounded-xl border border-[#172033]/10 p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="font-serif text-lg font-semibold text-[#101827]">
              Get Personalised AI Career Recommendations
            </h2>
            <p className="text-sm text-[#788092] mt-1">
              Let Gemini evaluate your existing technical stack and recommend 3 tailored paths with clear next steps.
            </p>
          </div>
          <button
            type="button"
            onClick={handleRunRecommendations}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-[#172033] hover:bg-[#101827] rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
          >
            Run AI Match Analysis
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Curated Career Path Directory */}
      <section className="space-y-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pt-2">
          <div>
            <h2 className="font-serif text-2xl font-semibold text-[#101827]">
              Technology Career Path Directory
            </h2>
            <p className="text-xs text-[#788092] mt-1">
              Inspect required technical depth, tooling, responsibilities, and learning trajectories across 9 core tracks.
            </p>
          </div>

          <div className="relative w-full md:w-72">
            <Search className="w-4 h-4 text-[#788092] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search role or skill..."
              className="w-full pl-9 pr-3.5 py-2 text-sm bg-white border border-[#172033]/15 rounded-lg focus:outline-none focus:border-[#D99A32]"
            />
          </div>
        </div>

        {/* Interactive Filter Tabs */}
        <div className="flex flex-wrap items-center gap-1.5 p-1 bg-[#172033]/5 rounded-lg w-fit">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                selectedCategory === cat
                  ? 'bg-white text-[#101827] shadow-sm font-semibold'
                  : 'text-[#788092] hover:text-[#101827]'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        {/* Career Cards */}
        <div className="space-y-4">
          {filteredCareers.map((career) => {
            const isTarget =
              workspace.profile.targetCareer.toLowerCase() === career.title.toLowerCase();
            const isExpanded = expandedId === career.id;

            return (
              <div
                key={career.id}
                className={`bg-white rounded-xl border transition-colors ${
                  isTarget ? 'border-[#D99A32]' : 'border-[#172033]/10'
                }`}
              >
                <div className="p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-[#788092]">
                      <span>{career.category}</span>
                      {isTarget && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="font-semibold text-[#C27D16]">Current Target Career</span>
                        </>
                      )}
                    </div>
                    <h3 className="font-serif text-xl font-semibold text-[#101827] mt-1">
                      {career.title}
                    </h3>
                    <p className="text-sm text-[#788092] mt-1.5 leading-relaxed max-w-3xl">
                      {career.description}
                    </p>
                  </div>

                  <div className="flex items-center gap-3 shrink-0">
                    <button
                      type="button"
                      onClick={() => onSelectTargetCareer(career.title)}
                      className={`px-4 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                        isTarget
                          ? 'bg-[#269B72]/10 text-[#269B72]'
                          : 'bg-[#172033] text-white hover:bg-[#101827]'
                      }`}
                    >
                      {isTarget ? 'Active Target' : 'Select Target'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setExpandedId(isExpanded ? null : career.id)}
                      className="inline-flex items-center gap-1 px-3 py-2 text-xs font-medium text-[#202A3A] border border-[#172033]/15 hover:bg-[#F8F8F6] rounded-lg whitespace-nowrap cursor-pointer"
                    >
                      {isExpanded ? 'Hide Details' : 'Inspect Dossier'}
                      {isExpanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                    </button>
                  </div>
                </div>

                {isExpanded && (
                  <div className="px-6 pb-6 pt-5 border-t border-[#172033]/8 grid grid-cols-1 md:grid-cols-2 gap-6 text-sm">
                    <div className="space-y-4">
                      <div>
                        <h4 className="text-xs font-semibold text-[#101827] mb-1.5">
                          Required Technical Skills
                        </h4>
                        <p className="text-xs text-[#202A3A] leading-relaxed">
                          {career.requiredSkills.join(' · ')}
                        </p>
                      </div>
                      <div>
                        <h4 className="text-xs font-semibold text-[#101827] mb-1.5">
                          Recommended Tools &amp; Stack
                        </h4>
                        <p className="text-xs text-[#788092] leading-relaxed">
                          {career.recommendedTools.join(' · ')}
                        </p>
                      </div>
                      <div>
                        <h4 className="text-xs font-semibold text-[#101827] mb-1.5">
                          Recommended Learning Direction
                        </h4>
                        <p className="text-xs text-[#202A3A] leading-relaxed">
                          {career.learningDirection}
                        </p>
                      </div>
                    </div>

                    <div className="space-y-4">
                      <div>
                        <h4 className="text-xs font-semibold text-[#101827] mb-1.5">
                          Core Responsibilities
                        </h4>
                        <ul className="list-disc pl-4 space-y-1 text-xs text-[#202A3A] leading-relaxed">
                          {career.responsibilities.map((r, i) => (
                            <li key={i}>{r}</li>
                          ))}
                        </ul>
                      </div>
                      <div>
                        <h4 className="text-xs font-semibold text-[#101827] mb-1.5">
                          Career Opportunities
                        </h4>
                        <ul className="list-disc pl-4 space-y-1 text-xs text-[#788092] leading-relaxed">
                          {career.opportunities.map((o, i) => (
                            <li key={i}>{o}</li>
                          ))}
                        </ul>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
