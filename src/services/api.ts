import type {
  AptitudePuzzle,
  CareerRecommendationBundle,
  DashboardInsight,
  DilemmaEvaluation,
  DilemmaOption,
  DilemmaScenario,
  GeneratedAssessment,
  InterviewCategory,
  InterviewEvaluation,
  InterviewQuestionItem,
  LearningRoadmap,
  MentorMessage,
  PrakritiScenarioAnswer,
  PrakritiSwadharmaDiagnosis,
  ProjectRecommendation,
  SkillGapAnalysis,
  SkillScoreRecord,
  StudentProfile,
  SutraDeductionRecord,
  YogakshemaEvaluation,
} from '../types';

export class ApiClientError extends Error {
  code: string;
  retryable: boolean;
  status: number;

  constructor(message: string, code = 'UNKNOWN', retryable = true, status = 500) {
    super(message);
    this.name = 'ApiClientError';
    this.code = code;
    this.retryable = retryable;
    this.status = status;
  }
}

async function postJson<T>(url: string, body: unknown): Promise<T> {
  const controller = new AbortController();
  const timeout = window.setTimeout(() => controller.abort(), 55000);

  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      signal: controller.signal,
    });

    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new ApiClientError(
        typeof data?.error === 'string'
          ? data.error
          : `Request failed with status ${res.status}`,
        typeof data?.code === 'string' ? data.code : 'HTTP_ERROR',
        typeof data?.retryable === 'boolean' ? data.retryable : res.status >= 500 || res.status === 429,
        res.status
      );
    }
    return data as T;
  } catch (err) {
    if (err instanceof ApiClientError) throw err;
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw new ApiClientError(
        'The AI analysis took too long to respond. Please retry.',
        'TIMEOUT',
        true,
        408
      );
    }
    throw new ApiClientError(
      'Network error while reaching the Kautilya AI server. Please check your connection and retry.',
      'NETWORK_ERROR',
      true,
      0
    );
  } finally {
    window.clearTimeout(timeout);
  }
}

export async function fetchOnboardingQuestions(profile: Partial<StudentProfile>): Promise<{
  greeting: string;
  questions: Array<{ id: string; question: string; rationale: string; placeholder: string }>;
}> {
  return postJson('/api/ai/onboarding-clarify', { profile });
}

export async function synthesizeOnboardingClarification(
  profile: Partial<StudentProfile>,
  answers: Array<{ question: string; answer: string }>
): Promise<{
  summary: string;
  primaryFocus: string;
  openingObservation: string;
}> {
  return postJson('/api/ai/onboarding-clarify', { profile, answers });
}

export async function fetchCareerRecommendations(
  profile: StudentProfile
): Promise<Omit<CareerRecommendationBundle, 'generatedAt'>> {
  return postJson('/api/ai/career-recommendations', { profile });
}

export async function generateAdaptiveAssessment(
  profile: StudentProfile,
  targetCareer: string,
  skillsToTest: string[]
): Promise<GeneratedAssessment> {
  return postJson('/api/ai/generate-assessment', {
    profile,
    targetCareer,
    skillsToTest,
  });
}

export async function generateSkillGapAnalysis(
  profile: StudentProfile,
  measuredSkills: SkillScoreRecord[]
): Promise<Omit<SkillGapAnalysis, 'generatedAt'>> {
  return postJson('/api/ai/skill-gap', { profile, measuredSkills });
}

export async function generateLearningRoadmap(
  profile: StudentProfile,
  skillGap: SkillGapAnalysis | null,
  weeklyHours: number,
  targetTimeline: string
): Promise<{
  title: string;
  summary: string;
  totalWeeks: number;
  phases: Array<{
    phaseNumber: number;
    phaseName: string;
    objective: string;
    weekRange: string;
    tasks: Array<{
      id: string;
      title: string;
      description: string;
      skill: string;
      estimatedHours: number;
      weekNumber: number;
      priority: 'HIGH PRIORITY' | 'MEDIUM PRIORITY' | 'LOW PRIORITY';
      resources: Array<{ title: string; type: string }>;
    }>;
  }>;
}> {
  return postJson('/api/ai/roadmap', {
    profile,
    skillGap,
    weeklyHours,
    targetTimeline,
  });
}

export async function generateProjectRecommendations(
  profile: StudentProfile,
  skillGap: SkillGapAnalysis | null,
  mode: 'all' | 'next' = 'all',
  existingProjectTitles: string[] = []
): Promise<{
  projects: Array<Omit<ProjectRecommendation, 'status' | 'milestones'> & {
    milestones: Array<{ id: string; title: string }>;
  }>;
}> {
  return postJson('/api/ai/projects', {
    profile,
    skillGap,
    mode,
    existingProjectTitles,
  });
}

export async function sendMentorMessage(params: {
  profile: StudentProfile;
  skillGap: SkillGapAnalysis | null;
  prakritiDiagnosis?: PrakritiSwadharmaDiagnosis | null;
  roadmapStats: string;
  projectsSummary: string;
  history: MentorMessage[];
  message: string;
}): Promise<{ reply: string }> {
  return postJson('/api/ai/mentor', params);
}

export async function runPrakritiSwadharmaEngine(params: {
  profile: StudentProfile;
  scenarioResponses: PrakritiScenarioAnswer[];
  reflection?: string;
  measuredSkills: SkillScoreRecord[];
}): Promise<
  Pick<
    PrakritiSwadharmaDiagnosis,
    'prakriti_profile' | 'swadharma_alignment' | 'atmabala_gap_analysis'
  >
> {
  return postJson('/api/ai/prakriti-swadharma', params);
}

export async function generateInterviewQuestions(params: {
  role: string;
  experienceLevel: string;
  category: InterviewCategory;
  profile: StudentProfile;
}): Promise<{
  role: string;
  category: string;
  questions: InterviewQuestionItem[];
}> {
  return postJson('/api/ai/interview-questions', params);
}

export async function evaluateInterviewAnswer(params: {
  role: string;
  category: InterviewCategory;
  experienceLevel: string;
  question: string;
  studentAnswer: string;
  mockTurnNumber?: number;
}): Promise<InterviewEvaluation> {
  return postJson('/api/ai/interview-evaluate', params);
}

export async function fetchDashboardInsight(params: {
  profile: StudentProfile;
  metrics: {
    readinessScore: number;
    skillsAssessed: number;
    roadmapCompletion: number;
    completedProjects: number;
    learningHours: number;
  };
  weakestSkill: string;
  nextTask: string;
}): Promise<Omit<DashboardInsight, 'generatedAt'>> {
  return postJson('/api/ai/dashboard-insight', params);
}

export async function evaluateMinistersDilemma(params: {
  profile: StudentProfile;
  scenarioTitle: string;
  scenarioPrompt: string;
  chosenOption: 'A' | 'B' | 'C';
  chosenLabel: string;
  chosenText: string;
  allOptions: DilemmaOption[];
  studentContingency?: string;
}): Promise<DilemmaEvaluation> {
  return postJson('/api/ai/arena/dilemma-evaluate', params);
}

export async function generateMinistersDilemma(params: {
  profile: StudentProfile;
  previousTitles: string[];
}): Promise<DilemmaScenario> {
  return postJson('/api/ai/arena/dilemma-generate', params);
}

export async function generateAptitudeBattle(params: {
  profile: StudentProfile;
  difficulty: string;
}): Promise<{ battleTitle: string; puzzles: AptitudePuzzle[] }> {
  return postJson('/api/ai/arena/aptitude-generate', params);
}

export async function evaluateYogakshemaAnswer(params: {
  profile: StudentProfile;
  turnNumber: number;
  theme: string;
  question: string;
  studentAnswer: string;
}): Promise<YogakshemaEvaluation> {
  return postJson('/api/ai/arena/yogakshema-evaluate', params);
}

export async function evaluateDailySutraGuess(params: {
  dayNumber: number;
  title: string;
  morningClue: string;
  hiddenConcept: string;
  eveningUnraveling: string;
  studentGuess: string;
  targetCareer: string;
}): Promise<Omit<SutraDeductionRecord, 'guess' | 'evaluatedAt'>> {
  return postJson('/api/ai/sutra-evaluate', params);
}

export function normalizeRoadmapResponse(
  raw: Awaited<ReturnType<typeof generateLearningRoadmap>>,
  weeklyHours: number,
  targetTimeline: string,
  targetCareer: string
): LearningRoadmap {
  return {
    title: raw.title,
    summary: raw.summary,
    totalWeeks: raw.totalWeeks,
    weeklyHours,
    targetTimeline,
    targetCareer,
    generatedAt: new Date().toISOString(),
    phases: (raw.phases || []).map((phase, pIdx) => ({
      phaseNumber: phase.phaseNumber || pIdx + 1,
      phaseName: phase.phaseName,
      objective: phase.objective,
      weekRange: phase.weekRange,
      tasks: (phase.tasks || []).map((t, tIdx) => ({
        ...t,
        id: t.id || `task-${pIdx + 1}-${tIdx + 1}-${Date.now()}`,
        completed: false,
      })),
    })),
  };
}
