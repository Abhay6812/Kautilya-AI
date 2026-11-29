export type AppView =
  | 'landing'
  | 'auth'
  | 'onboarding'
  | 'dashboard'
  | 'sutras'
  | 'prakriti'
  | 'careers'
  | 'assessment'
  | 'skill-gap'
  | 'roadmap'
  | 'projects'
  | 'mentor'
  | 'interview'
  | 'arena'
  | 'settings';

export type ExperienceLevel = 'Beginner' | 'Intermediate' | 'Advanced';
export type PriorityLevel = 'HIGH PRIORITY' | 'MEDIUM PRIORITY' | 'LOW PRIORITY';
export type ProjectDifficulty = 'BEGINNER' | 'INTERMEDIATE' | 'ADVANCED';

export interface ClarificationQA {
  id: string;
  question: string;
  rationale: string;
  placeholder: string;
  answer: string;
}

export interface StudentProfile {
  fullName: string;
  email: string;
  college: string;
  degree: string;
  branch: string;
  academicYear: string;
  skills: string[];
  programmingLanguages: string[];
  frameworks: string[];
  interests: string[];
  targetCareer: string;
  previousProjects: string;
  internshipExperience: string;
  weeklyHours: number;
  experienceLevel: ExperienceLevel;
  targetTimeline: string;
  learningStyle: string;
  clarificationQAs: ClarificationQA[];
  clarificationSummary: string;
  onboardingCompleted: boolean;
}

export interface CareerCatalogItem {
  id: string;
  title: string;
  category: string;
  description: string;
  requiredSkills: string[];
  recommendedTools: string[];
  responsibilities: string[];
  opportunities: string[];
  learningDirection: string;
  assessmentSkills: string[];
}

export interface CareerRecommendation {
  careerTitle: string;
  matchScore: number;
  whyMatches: string;
  existingRelevantSkills: string[];
  skillsToDevelop: string[];
  recommendedNextAction: string;
  marketOutlook: string;
}

export interface CareerRecommendationBundle {
  strategicSummary: string;
  recommendations: CareerRecommendation[];
  generatedAt: string;
}

export interface AssessmentQuestion {
  id: string;
  skill: string;
  difficulty: ExperienceLevel;
  questionType: string;
  prompt: string;
  codeSnippet?: string;
  options: string[];
  correctOptionIndex: number;
  explanation: string;
}

export interface GeneratedAssessment {
  careerRole: string;
  assessmentTitle: string;
  skillsCovered: string[];
  questions: AssessmentQuestion[];
}

export interface SkillScoreRecord {
  skill: string;
  score: number;
  level: ExperienceLevel;
  correctCount: number;
  totalCount: number;
  previousScore?: number;
  measuredAt: string;
}

export interface AssessmentAttempt {
  id: string;
  careerRole: string;
  completedAt: string;
  overallScore: number;
  correctAnswers: number;
  totalQuestions: number;
  skillBreakdown: SkillScoreRecord[];
}

export interface SkillGapItem {
  skill: string;
  currentScore: number;
  requiredScore: number;
  gap: number;
  scoreSource: 'measured' | 'estimated';
  priority: PriorityLevel;
  estimatedEffort: string;
  actionNote: string;
}

export interface SkillGapAnalysis {
  targetRole: string;
  readinessPercentage: number;
  strategicInsight: string;
  strengths: string[];
  missingSkills: string[];
  suggestedLearningOrder: string[];
  skills: SkillGapItem[];
  generatedAt: string;
}

export interface RoadmapResource {
  title: string;
  type: string;
}

export interface RoadmapTask {
  id: string;
  title: string;
  description: string;
  skill: string;
  estimatedHours: number;
  weekNumber: number;
  priority: PriorityLevel;
  resources: RoadmapResource[];
  completed: boolean;
  completedAt?: string;
}

export interface RoadmapPhase {
  phaseNumber: number;
  phaseName: string;
  objective: string;
  weekRange: string;
  tasks: RoadmapTask[];
}

export interface LearningRoadmap {
  title: string;
  summary: string;
  totalWeeks: number;
  weeklyHours: number;
  targetTimeline: string;
  targetCareer: string;
  phases: RoadmapPhase[];
  generatedAt: string;
}

export interface ProjectMilestone {
  id: string;
  title: string;
  completed: boolean;
}

export interface ProjectRecommendation {
  id: string;
  name: string;
  difficulty: ProjectDifficulty;
  problemStatement: string;
  technologies: string[];
  skillsDemonstrated: string[];
  milestones: ProjectMilestone[];
  expectedOutput: string;
  portfolioValue: string;
  estimatedHours: number;
  status: 'not_started' | 'in_progress' | 'completed';
  completedAt?: string;
}

export interface MentorMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
}

export type InterviewCategory =
  | 'Technical Interview'
  | 'Coding Interview'
  | 'HR Interview'
  | 'Behavioural Interview'
  | 'Project Discussion';

export interface InterviewQuestionItem {
  id: string;
  difficulty: string;
  focusArea: string;
  question: string;
  keyPointsExpected: string[];
  modelAnswer: string;
}

export interface InterviewEvaluation {
  score: number;
  verdict: string;
  strengths: string[];
  gaps: string[];
  improvements: string[];
  refinedModelAnswer: string;
  nextMockQuestion: string;
}

export interface MockInterviewTurn {
  turnNumber: number;
  question: string;
  answer: string;
  evaluation: InterviewEvaluation;
}

export interface ActivityEvent {
  id: string;
  type: 'task_completed' | 'assessment_completed' | 'project_completed' | 'milestone_completed' | 'interview_completed' | 'strategy_updated';
  title: string;
  detail: string;
  hoursLogged: number;
  timestamp: string;
}

export interface DashboardInsight {
  principle: string;
  headline: string;
  observation: string;
  generatedAt: string;
}

export type PrakritiArchetype = 'Anvikshiki' | 'Srishti' | 'Kriya';

export interface PrakritiScenarioAnswer {
  scenarioId: string;
  scenarioPrompt: string;
  selectedOption: 'A' | 'B' | 'C';
  mappedArchetype: PrakritiArchetype;
  optionText: string;
}

export interface SwadharmaRecommendationItem {
  role: string;
  archetype_fit: string;
  match_percentage: number;
  strategic_reasoning: string;
  why_low_burnout: string;
}

export interface PrakritiSwadharmaDiagnosis {
  prakriti_profile: {
    archetype: PrakritiArchetype;
    title: string;
    secondary_archetype: PrakritiArchetype;
    cognitive_summary: string;
    scores: {
      anvikshiki: number;
      srishti: number;
      kriya: number;
    };
  };
  swadharma_alignment: {
    target_role: string;
    strategic_rationale: string;
    top_recommendations: SwadharmaRecommendationItem[];
  };
  atmabala_gap_analysis: {
    strengths: string[];
    critical_gaps: string[];
    readiness_score: string;
    immediate_directive: string;
  };
  scenarioResponses: PrakritiScenarioAnswer[];
  reflection?: string;
  confirmedRole?: string;
  generatedAt: string;
}

export type ArenaModuleId = 'dilemma' | 'aptitude' | 'yogakshema';

export interface DilemmaOption {
  letter: 'A' | 'B' | 'C';
  headline: string;
  detail: string;
  tradeoffNote: string;
}

export interface DilemmaScenario {
  id: string;
  title: string;
  timeWindowLabel: string;
  crisisPrompt: string;
  contextMetrics: string[];
  options: DilemmaOption[];
}

export interface DilemmaEvaluation {
  nitiStrategyScore: number;
  verdict: string;
  architectureAnalysis: string;
  karmaramahBreakdown: {
    objectiveAlignment: string;
    resourceAllocation: string;
    contingencyReadiness: string;
  };
  missedEdgeCases: string[];
  planBContingency: string;
  optimalTradeoffSummary: string;
}

export interface AptitudePuzzle {
  id: string;
  category: string;
  prompt: string;
  options: string[];
  correctIndex: number;
  rootCauseExplanation: string;
}

export interface YogakshemaEvaluation {
  overallScore: number;
  verdict: string;
  starScores: {
    situation: number;
    task: number;
    action: number;
    result: number;
  };
  yogakshemaInsight: string;
  strengths: string[];
  blindspots: string[];
  chanakyaReframe: string;
  nextQuestion: string;
}

export interface YogakshemaTurn {
  turnNumber: number;
  theme: string;
  question: string;
  answer: string;
  inputMode: 'voice' | 'text';
  evaluation: YogakshemaEvaluation;
}

export interface ArenaStats {
  dilemmasCompleted: number;
  bestNitiScore: number | null;
  aptitudeBattlesCompleted: number;
  bestAptitudeScore: number | null;
  yogakshemaCompleted: number;
  bestYogakshemaScore: number | null;
  totalArenaXp: number;
}

export interface SutraDeductionRecord {
  guess: string;
  matched: boolean;
  clarityScore: number;
  verdict: string;
  feedback: string;
  engineeringBridge: string;
  evaluatedAt: string;
}

export interface DailySutrasState {
  currentDay: number;
  completedDays: number[];
  deductions: Record<number, SutraDeductionRecord>;
}

export interface WorkspaceState {
  accountId: string;
  isDemo: boolean;
  profile: StudentProfile;
  dailySutras?: DailySutrasState;
  prakritiDiagnosis?: PrakritiSwadharmaDiagnosis | null;
  arenaStats?: ArenaStats;
  careerRecommendations: CareerRecommendationBundle | null;
  assessmentHistory: AssessmentAttempt[];
  latestSkillScores: Record<string, SkillScoreRecord>;
  skillGap: SkillGapAnalysis | null;
  roadmap: LearningRoadmap | null;
  projects: ProjectRecommendation[];
  mentorMessages: MentorMessage[];
  interviewSessionsCompleted: number;
  lastInterviewAverageScore: number | null;
  activityLog: ActivityEvent[];
  dashboardInsight: DashboardInsight | null;
}

export interface StoredUserRecord {
  id: string;
  email: string;
  passwordHash: string;
  salt: string;
  createdAt: string;
  workspace: WorkspaceState;
}
