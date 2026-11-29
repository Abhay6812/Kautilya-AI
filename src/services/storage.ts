import type { StoredUserRecord, StudentProfile, WorkspaceState } from '../types';

const USERS_KEY = 'kautilya_ai_users_v1';
const ACTIVE_SESSION_KEY = 'kautilya_ai_active_session_v1';
const DEMO_WORKSPACE_KEY = 'kautilya_ai_demo_workspace_v1';

export function createEmptyProfile(fullName = '', email = ''): StudentProfile {
  return {
    fullName,
    email,
    college: '',
    degree: 'B.Tech',
    branch: 'Computer Science & Engineering',
    academicYear: '3rd Year',
    skills: [],
    programmingLanguages: [],
    frameworks: [],
    interests: [],
    targetCareer: 'AI/ML Engineer',
    previousProjects: '',
    internshipExperience: '',
    weeklyHours: 12,
    experienceLevel: 'Intermediate',
    targetTimeline: '6 months',
    learningStyle: 'Project-based & Applied',
    clarificationQAs: [],
    clarificationSummary: '',
    onboardingCompleted: false,
  };
}

export function createEmptyWorkspace(accountId: string, fullName: string, email: string): WorkspaceState {
  return {
    accountId,
    isDemo: false,
    profile: createEmptyProfile(fullName, email),
    dailySutras: {
      currentDay: 1,
      completedDays: [],
      deductions: {},
    },
    prakritiDiagnosis: null,
    arenaStats: {
      dilemmasCompleted: 0,
      bestNitiScore: null,
      aptitudeBattlesCompleted: 0,
      bestAptitudeScore: null,
      yogakshemaCompleted: 0,
      bestYogakshemaScore: null,
      totalArenaXp: 0,
    },
    careerRecommendations: null,
    assessmentHistory: [],
    latestSkillScores: {},
    skillGap: null,
    roadmap: null,
    projects: [],
    mentorMessages: [],
    interviewSessionsCompleted: 0,
    lastInterviewAverageScore: null,
    activityLog: [],
    dashboardInsight: null,
  };
}

function daysAgoIso(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() - days);
  return d.toISOString();
}

export function createInitialDemoWorkspace(): WorkspaceState {
  return {
    accountId: 'demo-aarav-sharma',
    isDemo: true,
    profile: {
      fullName: 'Aarav Sharma',
      email: 'aarav.sharma@demo.kautilya.ai',
      college: 'National Institute of Technology',
      degree: 'B.Tech',
      branch: 'Computer Science & Engineering',
      academicYear: '3rd Year',
      skills: ['Python', 'Data Structures', 'SQL', 'Git', 'Pandas', 'Basic Machine Learning'],
      programmingLanguages: ['Python', 'C++', 'SQL'],
      frameworks: ['NumPy', 'Pandas', 'Scikit-Learn', 'FastAPI'],
      interests: ['Machine Learning Systems', 'Applied NLP', 'Predictive Modelling'],
      targetCareer: 'AI/ML Engineer',
      previousProjects: 'Built a student attendance tracker in Python and a basic house price regression notebook.',
      internshipExperience: 'Completed a 6-week summer analytics project evaluating campus energy consumption.',
      weeklyHours: 14,
      experienceLevel: 'Intermediate',
      targetTimeline: '6 months',
      learningStyle: 'Project-based & Structured Implementation',
      clarificationQAs: [
        {
          id: 'q1',
          question: 'Are you aiming for applied product ML engineering roles or theoretical ML research?',
          rationale: 'Distinguishes whether your roadmap emphasizes production systems & deployment versus mathematical paper replication.',
          placeholder: 'e.g., Applied ML roles shipping production models',
          answer: 'Applied ML engineering roles where I build and deploy real-world intelligent systems.',
        },
        {
          id: 'q2',
          question: 'Which core foundation currently slows you down most when implementing ML algorithms from scratch?',
          rationale: 'Pinpoints the highest-leverage early bottleneck to eliminate in Phase 1.',
          placeholder: 'e.g., Probability, matrix calculus, or model evaluation',
          answer: 'Statistical inference, gradient-based optimization math, and evaluating models beyond raw accuracy.',
        },
      ],
      clarificationSummary:
        'Aarav is a 3rd-year CSE undergraduate targeting applied AI/ML Engineer roles within 6 months at 14 hrs/week. He has solid Python coding discipline but needs rigorous statistical foundations, structured PyTorch engineering, and production deployment depth.',
      onboardingCompleted: true,
    },
    dailySutras: {
      currentDay: 1,
      completedDays: [],
      deductions: {},
    },
    prakritiDiagnosis: {
      prakriti_profile: {
        archetype: 'Anvikshiki',
        title: 'The Logical Strategist',
        secondary_archetype: 'Srishti',
        cognitive_summary:
          'You instinctively decompose ambiguous failures into measurable data patterns and mathematical root causes before writing patches. Your secondary Srishti impulse drives you to convert analytical insights into working applied products.',
        scores: {
          anvikshiki: 78,
          srishti: 48,
          kriya: 36,
        },
      },
      swadharma_alignment: {
        target_role: 'AI/ML Engineer',
        strategic_rationale:
          'High natural affinity for statistical logic, algorithmic optimization, and applied Python engineering makes AI/ML Engineering your highest-leverage, lowest-burnout calling.',
        top_recommendations: [
          {
            role: 'AI/ML Engineer',
            archetype_fit: 'Primary Anvikshiki · Applied Systems',
            match_percentage: 92,
            strategic_reasoning:
              'Channels your mathematical curiosity and Python fluency directly into building, evaluating, and deploying production machine learning pipelines.',
            why_low_burnout:
              'Rewards structured hypothesis testing and iterative model improvement rather than repetitive UI styling or on-call firefighting.',
          },
          {
            role: 'Data Scientist',
            archetype_fit: 'Anvikshiki · Statistical Decisioning',
            match_percentage: 85,
            strategic_reasoning:
              'Builds on your SQL, Pandas, and energy telemetry analytics experience to drive experimental inference and forecasting decisions.',
            why_low_burnout:
              'Aligns tightly with your diagnostic root-cause mindset while giving immediate analytical ownership over business metrics.',
          },
        ],
      },
      atmabala_gap_analysis: {
        strengths: ['Python Engineering (80%)', 'Data Analysis & Pandas (72%)', 'SQL & Git Discipline'],
        critical_gaps: ['Statistical Inference', 'PyTorch Deep Learning', 'Model Deployment (FastAPI + Docker)', 'Vector Retrieval & Evaluation'],
        readiness_score: '54%',
        immediate_directive:
          'Close your Statistics & Probability gap (38% measured) and finish Week 3 gradient math before scaling into deep learning architectures.',
      },
      scenarioResponses: [
        {
          scenarioId: 'peak-crash',
          scenarioPrompt: 'A major platform crashes during a peak traffic sale. What is your immediate instinct?',
          selectedOption: 'A',
          mappedArchetype: 'Anvikshiki',
          optionText: 'Analyze server logs and traffic metrics to find the mathematical root cause of the bottleneck.',
        },
        {
          scenarioId: 'ai-feature-launch',
          scenarioPrompt: 'Your team has 6 weeks to ship a new AI-assisted student learning feature. Where do you gravitate first?',
          selectedOption: 'A',
          mappedArchetype: 'Anvikshiki',
          optionText: 'Design the evaluation benchmark, retrieval logic, and quantitative accuracy metrics before training or prompting.',
        },
        {
          scenarioId: 'legacy-codebase',
          scenarioPrompt: 'You inherit a sluggish legacy engineering platform with rising user complaints. What excites you most to fix?',
          selectedOption: 'B',
          mappedArchetype: 'Srishti',
          optionText: 'Redesign the confusing user workflows and prototype a cleaner end-to-end product experience.',
        },
      ],
      confirmedRole: 'AI/ML Engineer',
      generatedAt: daysAgoIso(4),
    },
    arenaStats: {
      dilemmasCompleted: 1,
      bestNitiScore: 86,
      aptitudeBattlesCompleted: 1,
      bestAptitudeScore: 80,
      yogakshemaCompleted: 1,
      bestYogakshemaScore: 78,
      totalArenaXp: 245,
    },
    careerRecommendations: {
      strategicSummary:
        'Your Python fluency and systems-oriented CSE background align strongest with Applied AI/ML Engineering, with Data Science and Backend ML Platform Engineering as high-leverage secondary tracks.',
      generatedAt: daysAgoIso(4),
      recommendations: [
        {
          careerTitle: 'AI/ML Engineer',
          matchScore: 91,
          whyMatches:
            'Combines your Python & C++ engineering discipline with your stated ambition to ship applied intelligent systems into production.',
          existingRelevantSkills: ['Python', 'Data Structures', 'Pandas', 'Scikit-Learn', 'SQL'],
          skillsToDevelop: ['Statistical Inference', 'PyTorch Deep Learning', 'Model Evaluation', 'Docker & Inference Deployment'],
          recommendedNextAction: 'Close your Statistics and Model Evaluation gaps before scaling into deep learning architectures.',
          marketOutlook: 'Strong demand for engineers who bridge modelling with reliable API deployment.',
        },
        {
          careerTitle: 'Data Scientist',
          matchScore: 84,
          whyMatches:
            'Leverages your SQL, Pandas, and campus energy analytics experience toward statistical experimentation and forecasting.',
          existingRelevantSkills: ['Python', 'SQL', 'Pandas', 'Exploratory Data Analysis'],
          skillsToDevelop: ['Hypothesis Testing', 'A/B Experimentation', 'Causal Inference', 'Executive Visualisation'],
          recommendedNextAction: 'Design an end-to-end A/B test simulation and statistical analysis portfolio case study.',
          marketOutlook: 'Consistent hiring across FinTech, SaaS, and e-commerce decision teams.',
        },
        {
          careerTitle: 'Backend Developer',
          matchScore: 78,
          whyMatches:
            'Your C++, Python, FastAPI, and SQL base provides a direct path into high-throughput API and data service engineering.',
          existingRelevantSkills: ['Python', 'SQL', 'FastAPI', 'Git', 'Data Structures'],
          skillsToDevelop: ['PostgreSQL Indexing', 'Redis Caching', 'Distributed Queues', 'System Design'],
          recommendedNextAction: 'Build a rate-limited, containerized FastAPI service with automated load testing.',
          marketOutlook: 'Broadest early-career hiring volume with direct mobility into ML infrastructure.',
        },
      ],
    },
    assessmentHistory: [
      {
        id: 'attempt-demo-1',
        careerRole: 'AI/ML Engineer',
        completedAt: daysAgoIso(3),
        overallScore: 54,
        correctAnswers: 5,
        totalQuestions: 8,
        skillBreakdown: [
          { skill: 'Python', score: 80, level: 'Advanced', correctCount: 2, totalCount: 2, previousScore: 68, measuredAt: daysAgoIso(3) },
          { skill: 'Data Analysis', score: 72, level: 'Intermediate', correctCount: 1, totalCount: 1, previousScore: 60, measuredAt: daysAgoIso(3) },
          { skill: 'Mathematics', score: 52, level: 'Intermediate', correctCount: 1, totalCount: 2, measuredAt: daysAgoIso(3) },
          { skill: 'Statistics', score: 38, level: 'Beginner', correctCount: 1, totalCount: 2, measuredAt: daysAgoIso(3) },
          { skill: 'Machine Learning', score: 40, level: 'Beginner', correctCount: 0, totalCount: 1, measuredAt: daysAgoIso(3) },
        ],
      },
    ],
    latestSkillScores: {
      Python: { skill: 'Python', score: 80, level: 'Advanced', correctCount: 2, totalCount: 2, previousScore: 68, measuredAt: daysAgoIso(3) },
      'Data Analysis': { skill: 'Data Analysis', score: 72, level: 'Intermediate', correctCount: 1, totalCount: 1, previousScore: 60, measuredAt: daysAgoIso(3) },
      Mathematics: { skill: 'Mathematics', score: 52, level: 'Intermediate', correctCount: 1, totalCount: 2, measuredAt: daysAgoIso(3) },
      Statistics: { skill: 'Statistics', score: 38, level: 'Beginner', correctCount: 1, totalCount: 2, measuredAt: daysAgoIso(3) },
      'Machine Learning': { skill: 'Machine Learning', score: 40, level: 'Beginner', correctCount: 0, totalCount: 1, measuredAt: daysAgoIso(3) },
    },
    skillGap: {
      targetRole: 'AI/ML Engineer',
      readinessPercentage: 54,
      generatedAt: daysAgoIso(3),
      strategicInsight:
        'Your Python (80%) and Data Analysis (72%) foundations are relatively strong. However, Statistics (38%), Machine Learning fundamentals (40%), and production Deployment (25% estimated) create your primary hiring bottleneck—strengthen statistical validation and classical ML before scaling into deep learning.',
      strengths: ['Python Engineering (80% measured)', 'Data Analysis & Pandas (72% measured)', 'SQL & Git Discipline'],
      missingSkills: ['Deep Learning (PyTorch)', 'Model Evaluation & Cross-Validation', 'Containerized Model Deployment (FastAPI + Docker)'],
      suggestedLearningOrder: [
        'Statistics & Probability',
        'Mathematics for ML',
        'Classical Machine Learning',
        'Model Evaluation & Experiment Tracking',
        'Deep Learning (PyTorch)',
        'Production Deployment & MLOps',
      ],
      skills: [
        {
          skill: 'Python',
          currentScore: 80,
          requiredScore: 85,
          gap: 5,
          scoreSource: 'measured',
          priority: 'LOW PRIORITY',
          estimatedEffort: '1 week (6 hrs)',
          actionNote: 'Maintain fluency via vectorized NumPy/PyTorch code and typing discipline.',
        },
        {
          skill: 'Data Analysis',
          currentScore: 72,
          requiredScore: 80,
          gap: 8,
          scoreSource: 'measured',
          priority: 'LOW PRIORITY',
          estimatedEffort: '1 week (8 hrs)',
          actionNote: 'Practice leak-free feature pipelines on imbalanced tabular datasets.',
        },
        {
          skill: 'Mathematics',
          currentScore: 52,
          requiredScore: 75,
          gap: 23,
          scoreSource: 'measured',
          priority: 'MEDIUM PRIORITY',
          estimatedEffort: '3 weeks (22 hrs)',
          actionNote: 'Solidify matrix operations, eigenvalues, and multivariate chain rule gradients.',
        },
        {
          skill: 'Statistics',
          currentScore: 38,
          requiredScore: 80,
          gap: 42,
          scoreSource: 'measured',
          priority: 'HIGH PRIORITY',
          estimatedEffort: '3 weeks (28 hrs)',
          actionNote: 'Master distributions, confidence intervals, hypothesis tests, and Bayesian updates.',
        },
        {
          skill: 'Machine Learning',
          currentScore: 40,
          requiredScore: 85,
          gap: 45,
          scoreSource: 'measured',
          priority: 'HIGH PRIORITY',
          estimatedEffort: '4 weeks (38 hrs)',
          actionNote: 'Implement regularized linear models, tree ensembles, and bias-variance diagnostics.',
        },
        {
          skill: 'Model Evaluation',
          currentScore: 30,
          requiredScore: 80,
          gap: 50,
          scoreSource: 'estimated',
          priority: 'HIGH PRIORITY',
          estimatedEffort: '2 weeks (16 hrs)',
          actionNote: 'Master stratified CV, PR-AUC, calibration curves, and data leakage prevention.',
        },
        {
          skill: 'Deep Learning',
          currentScore: 20,
          requiredScore: 75,
          gap: 55,
          scoreSource: 'estimated',
          priority: 'MEDIUM PRIORITY',
          estimatedEffort: '5 weeks (45 hrs)',
          actionNote: 'Build modular PyTorch training loops, CNNs, and Transformer fine-tuning pipelines.',
        },
        {
          skill: 'Deployment',
          currentScore: 25,
          requiredScore: 75,
          gap: 50,
          scoreSource: 'estimated',
          priority: 'MEDIUM PRIORITY',
          estimatedEffort: '3 weeks (24 hrs)',
          actionNote: 'Package models behind FastAPI + Docker with schema validation and latency benchmarks.',
        },
      ],
    },
    roadmap: {
      title: 'Applied AI/ML Engineer Strategic Execution Plan',
      summary: 'A 20-week disciplined sequence calibrated to 14 hrs/week—closing Statistics & Classical ML bottlenecks first before PyTorch and production inference.',
      totalWeeks: 20,
      weeklyHours: 14,
      targetTimeline: '6 months',
      targetCareer: 'AI/ML Engineer',
      generatedAt: daysAgoIso(3),
      phases: [
        {
          phaseNumber: 1,
          phaseName: 'PHASE 1: FOUNDATION',
          objective: 'Eliminate mathematical and statistical ambiguity so every model decision is defensible.',
          weekRange: 'Weeks 1–4',
          tasks: [
            {
              id: 'demo-t1',
              title: 'Build a leak-free Pandas & NumPy data cleaning CLI pipeline',
              description: 'Process a multi-file messy CSV dataset with automated missing-value diagnostics, outlier flags, and unit tests.',
              skill: 'Python',
              estimatedHours: 6,
              weekNumber: 1,
              priority: 'LOW PRIORITY',
              resources: [
                { title: 'Pandas Official User Guide: Reshaping & Pipelines', type: 'Documentation' },
                { title: 'Effective Pandas Patterns', type: 'Practice' },
              ],
              completed: true,
              completedAt: daysAgoIso(5),
            },
            {
              id: 'demo-t2',
              title: 'Implement probability distributions & hypothesis testing suite from scratch',
              description: 'Write Python simulations for t-tests, chi-square tests, bootstrap confidence intervals, and Type I/II error analysis.',
              skill: 'Statistics',
              estimatedHours: 10,
              weekNumber: 2,
              priority: 'HIGH PRIORITY',
              resources: [
                { title: 'StatQuest: Probability & Hypothesis Testing', type: 'Video' },
                { title: 'Think Stats (Allen Downey)', type: 'Book' },
              ],
              completed: true,
              completedAt: daysAgoIso(2),
            },
            {
              id: 'demo-t3',
              title: 'Code linear regression & gradient descent using pure NumPy matrix calculus',
              description: 'Derive analytical gradients, compare batch vs stochastic updates, and plot loss contours without scikit-learn.',
              skill: 'Mathematics',
              estimatedHours: 10,
              weekNumber: 3,
              priority: 'MEDIUM PRIORITY',
              resources: [
                { title: '3Blue1Brown: Essence of Linear Algebra', type: 'Video' },
                { title: 'Mathematics for Machine Learning (Deisenroth)', type: 'Book' },
              ],
              completed: false,
            },
          ],
        },
        {
          phaseNumber: 2,
          phaseName: 'PHASE 2: CORE TECHNICAL SKILLS',
          objective: 'Master classical supervised learning, feature engineering, and leakage-free evaluation.',
          weekRange: 'Weeks 5–9',
          tasks: [
            {
              id: 'demo-t4',
              title: 'Build a scikit-learn Pipeline benchmark across 5 tabular classifiers',
              description: 'Compare Logistic Regression, Random Forest, XGBoost, and LightGBM on an imbalanced fraud dataset using ColumnTransformer.',
              skill: 'Machine Learning',
              estimatedHours: 12,
              weekNumber: 5,
              priority: 'HIGH PRIORITY',
              resources: [
                { title: 'Scikit-Learn Official Pipelines & Composite Estimators', type: 'Documentation' },
                { title: 'Hands-On Machine Learning (Aurélien Géron)', type: 'Book' },
              ],
              completed: false,
            },
            {
              id: 'demo-t5',
              title: 'Conduct a rigorous Model Evaluation & Calibration audit',
              description: 'Implement Stratified K-Fold CV, Precision-Recall threshold tuning, SHAP feature attribution, and calibration plots.',
              skill: 'Model Evaluation',
              estimatedHours: 10,
              weekNumber: 7,
              priority: 'HIGH PRIORITY',
              resources: [
                { title: 'Scikit-Learn Model Evaluation & Metrics Guide', type: 'Documentation' },
                { title: 'SHAP Explainability Practical Notebook', type: 'Practice' },
              ],
              completed: false,
            },
            {
              id: 'demo-t6',
              title: 'Track 15 systematic hyperparameter experiments in MLflow',
              description: 'Log metrics, artifacts, data hashes, and model versions to reproduce the best performing experiment deterministically.',
              skill: 'Model Evaluation',
              estimatedHours: 8,
              weekNumber: 9,
              priority: 'MEDIUM PRIORITY',
              resources: [
                { title: 'MLflow Tracking Quickstart', type: 'Documentation' },
                { title: 'Made With ML: Experiment Tracking', type: 'Course' },
              ],
              completed: false,
            },
          ],
        },
        {
          phaseNumber: 3,
          phaseName: 'PHASE 3: ADVANCED LEARNING',
          objective: 'Transition from tabular models to custom PyTorch neural architectures and LLM retrieval.',
          weekRange: 'Weeks 10–14',
          tasks: [
            {
              id: 'demo-t7',
              title: 'Build a reusable PyTorch training engine with mixed precision & early stopping',
              description: 'Implement Dataset, DataLoader, gradient clipping, learning rate scheduling, and checkpointing cleanly.',
              skill: 'Deep Learning',
              estimatedHours: 14,
              weekNumber: 10,
              priority: 'MEDIUM PRIORITY',
              resources: [
                { title: 'PyTorch Official Tutorials: Learn the Basics', type: 'Documentation' },
                { title: 'Andrej Karpathy: Neural Networks Zero to Hero', type: 'Video' },
              ],
              completed: false,
            },
            {
              id: 'demo-t8',
              title: 'Fine-tune a domain-specific Transformer classifier with error analysis',
              description: 'Fine-tune a compact pretrained encoder on technical support tickets and inspect top-20 misclassified failure modes.',
              skill: 'Deep Learning',
              estimatedHours: 14,
              weekNumber: 12,
              priority: 'MEDIUM PRIORITY',
              resources: [
                { title: 'Hugging Face NLP Course', type: 'Course' },
                { title: 'Illustrated Transformer Architecture', type: 'Documentation' },
              ],
              completed: false,
            },
            {
              id: 'demo-t9',
              title: 'Build a grounded RAG evaluation harness with retrieval recall metrics',
              description: 'Compare chunking strategies, hybrid dense+BM25 retrieval, and measure Recall@5 and groundedness systematically.',
              skill: 'Machine Learning',
              estimatedHours: 12,
              weekNumber: 14,
              priority: 'MEDIUM PRIORITY',
              resources: [
                { title: 'Information Retrieval Evaluation Benchmarks', type: 'Documentation' },
                { title: 'Vector Search & Hybrid Ranking Guide', type: 'Practice' },
              ],
              completed: false,
            },
          ],
        },
        {
          phaseNumber: 4,
          phaseName: 'PHASE 4: PRACTICAL IMPLEMENTATION',
          objective: 'Deploy end-to-end production ML services with containerized reliability and monitoring.',
          weekRange: 'Weeks 15–17',
          tasks: [
            {
              id: 'demo-t10',
              title: 'Serve your trained model via FastAPI with Pydantic validation & Docker',
              description: 'Containerize inference with health endpoints, structured latency logging, and automated pytest API tests.',
              skill: 'Deployment',
              estimatedHours: 12,
              weekNumber: 15,
              priority: 'MEDIUM PRIORITY',
              resources: [
                { title: 'FastAPI Official Production Deployment Guide', type: 'Documentation' },
                { title: 'Docker Multi-Stage Builds for Python', type: 'Documentation' },
              ],
              completed: false,
            },
            {
              id: 'demo-t11',
              title: 'Add automated input drift detection & latency load benchmarking',
              description: 'Simulate production traffic with Locust and report p95 latency plus feature distribution shift alerts.',
              skill: 'Deployment',
              estimatedHours: 10,
              weekNumber: 17,
              priority: 'LOW PRIORITY',
              resources: [
                { title: 'Evidently AI Drift Monitoring Concepts', type: 'Documentation' },
                { title: 'Locust Load Testing Documentation', type: 'Practice' },
              ],
              completed: false,
            },
          ],
        },
        {
          phaseNumber: 5,
          phaseName: 'PHASE 5: CAREER PREPARATION',
          objective: 'Convert technical capability into interview execution and recruiter-ready proof.',
          weekRange: 'Weeks 18–20',
          tasks: [
            {
              id: 'demo-t12',
              title: 'Write crisp architecture READMEs & ablation tables for 2 flagship projects',
              description: 'Document problem framing, baseline vs final metrics, failure modes, and live architecture diagrams.',
              skill: 'Model Evaluation',
              estimatedHours: 8,
              weekNumber: 18,
              priority: 'HIGH PRIORITY',
              resources: [
                { title: 'ML Engineering Portfolio Standards', type: 'Practice' },
                { title: 'Technical Architecture Writing Guide', type: 'Documentation' },
              ],
              completed: false,
            },
            {
              id: 'demo-t13',
              title: 'Complete 4 full-length ML Systems & Coding mock interviews',
              description: 'Practice bias-variance tradeoffs, SQL/Python coding under time pressure, and deep project defence.',
              skill: 'Machine Learning',
              estimatedHours: 10,
              weekNumber: 20,
              priority: 'HIGH PRIORITY',
              resources: [
                { title: 'Kautilya AI Mock Interview Studio', type: 'Practice' },
                { title: 'Chip Huyen: ML Interviews Book', type: 'Book' },
              ],
              completed: false,
            },
          ],
        },
      ],
    },
    projects: [
      {
        id: 'demo-proj-1',
        name: 'Telemetry Anomaly & Energy Forecast Pipeline',
        difficulty: 'BEGINNER',
        problemStatement:
          'Campus buildings waste 15–25% electricity due to undetected HVAC faults. Build a statistical baseline and time-series anomaly detector that flags abnormal consumption intervals with low false positives.',
        technologies: ['Python', 'Pandas', 'SciPy', 'Scikit-Learn', 'Matplotlib'],
        skillsDemonstrated: ['Statistical Inference', 'Time-Series Cleaning', 'Baseline Evaluation'],
        milestones: [
          { id: 'm1', title: 'Ingest & clean hourly meter data with missing-interval handling', completed: true },
          { id: 'm2', title: 'Implement rolling Z-score and STL seasonal residual detector', completed: true },
          { id: 'm3', title: 'Quantify precision/recall against synthetic injected faults', completed: true },
        ],
        expectedOutput: 'Reproducible CLI + evaluation report showing precision/recall tradeoff curves.',
        portfolioValue: 'Demonstrates statistical discipline beyond copy-paste notebooks.',
        estimatedHours: 14,
        status: 'completed',
        completedAt: daysAgoIso(1),
      },
      {
        id: 'demo-proj-2',
        name: 'Calibrated Credit Default Risk Engine with SHAP Explainability',
        difficulty: 'INTERMEDIATE',
        problemStatement:
          'Raw classifier probabilities mislead lending decisions under severe class imbalance. Build a leak-free gradient boosted pipeline with probability calibration, cost-sensitive thresholds, and per-applicant SHAP explanations.',
        technologies: ['Python', 'Scikit-Learn', 'LightGBM', 'SHAP', 'MLflow', 'FastAPI'],
        skillsDemonstrated: ['Class Imbalance Handling', 'Model Evaluation', 'Explainability', 'API Serving'],
        milestones: [
          { id: 'm4', title: 'Build stratified CV pipeline with zero target leakage', completed: true },
          { id: 'm5', title: 'Compare ROC-AUC, PR-AUC, and Brier Score after isotonic calibration', completed: false },
          { id: 'm6', title: 'Expose /predict and /explain endpoints via FastAPI + Docker', completed: false },
        ],
        expectedOutput: 'Containerized risk scoring API with calibrated probabilities and audit report.',
        portfolioValue: 'Directly addresses high-priority evaluation and deployment gaps recruiters test for.',
        estimatedHours: 24,
        status: 'in_progress',
      },
      {
        id: 'demo-proj-3',
        name: 'Production Hybrid-RAG Engineering Documentation Assistant with Eval Harness',
        difficulty: 'ADVANCED',
        problemStatement:
          'Standard vector-only RAG misses exact error codes and API symbols. Engineer a hybrid BM25 + dense embedding retrieval pipeline with reranking, latency profiling, and an automated retrieval benchmark.',
        technologies: ['Python', 'PyTorch', 'FastAPI', 'Docker', 'BM25', 'Vector Indexing'],
        skillsDemonstrated: ['Deep Learning', 'Retrieval Evaluation', 'Production Deployment', 'System Latency'],
        milestones: [
          { id: 'm7', title: 'Build chunking & hybrid BM25 + dense index over 1,000+ technical docs', completed: false },
          { id: 'm8', title: 'Construct 50-query golden evaluation set measuring Recall@5 and MRR', completed: false },
          { id: 'm9', title: 'Deploy containerized API and benchmark p95 latency under concurrent load', completed: false },
        ],
        expectedOutput: 'Benchmark table proving hybrid gain over naive RAG plus deployable Docker service.',
        portfolioValue: 'Flagship interview anchor demonstrating modern applied AI engineering rigor.',
        estimatedHours: 36,
        status: 'not_started',
      },
    ],
    mentorMessages: [
      {
        id: 'demo-m1',
        role: 'assistant',
        content:
          'Welcome, Aarav. I have reviewed your measured assessment and target role (**AI/ML Engineer**).\n\nYour **Anvikshiki** diagnosis is clear:\n1. Your Python (80%) and Data Analysis (72%) foundations are dependable.\n2. Your immediate bottlenecks are **Statistics (38%)** and **Machine Learning fundamentals (40%)**.\n3. Jumping straight to complex Deep Learning tutorials now will create fragile understanding that collapses in technical interviews.\n\n**Your Immediate Action:** Complete Week 3\'s NumPy gradient descent derivation and verify your analytical gradients numerically before starting Phase 2.\n\nAsk me anything about your strategy, roadmap, projects, or upcoming interviews.',
        timestamp: daysAgoIso(1),
      },
    ],
    interviewSessionsCompleted: 1,
    lastInterviewAverageScore: 74,
    activityLog: [
      {
        id: 'act-1',
        type: 'task_completed',
        title: 'Completed: Build a leak-free Pandas & NumPy data cleaning CLI pipeline',
        detail: 'PHASE 1: FOUNDATION · Python',
        hoursLogged: 6,
        timestamp: daysAgoIso(5),
      },
      {
        id: 'act-2',
        type: 'assessment_completed',
        title: 'Completed AI/ML Engineer Skill Assessment',
        detail: 'Overall score: 54% across 5 core skills',
        hoursLogged: 1,
        timestamp: daysAgoIso(3),
      },
      {
        id: 'act-3',
        type: 'task_completed',
        title: 'Completed: Implement probability distributions & hypothesis testing suite',
        detail: 'PHASE 1: FOUNDATION · Statistics',
        hoursLogged: 10,
        timestamp: daysAgoIso(2),
      },
      {
        id: 'act-4',
        type: 'project_completed',
        title: 'Shipped Project: Telemetry Anomaly & Energy Forecast Pipeline',
        detail: 'BEGINNER · All 3 milestones verified',
        hoursLogged: 14,
        timestamp: daysAgoIso(1),
      },
    ],
    dashboardInsight: {
      principle: 'Atmabala',
      headline: 'Close Statistics before scaling to Deep Learning',
      observation:
        'Your Python foundation (80%) and completed anomaly detection project prove strong execution discipline. Prioritize Week 3 gradient math and Phase 2 model evaluation next—closing your 42-point Statistics gap is the fastest lever to push readiness past 70%.',
      generatedAt: daysAgoIso(1),
    },
  };
}

async function hashPassword(password: string, salt: string): Promise<string> {
  const data = new TextEncoder().encode(`${salt}:${password}`);
  const digest = await crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function generateSalt(): string {
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function loadUsersMap(): Record<string, StoredUserRecord> {
  try {
    const raw = localStorage.getItem(USERS_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function saveUsersMap(map: Record<string, StoredUserRecord>): void {
  localStorage.setItem(USERS_KEY, JSON.stringify(map));
}

export const storageService = {
  getActiveSession(): { mode: 'demo' | 'user'; userId: string } | null {
    try {
      const raw = localStorage.getItem(ACTIVE_SESSION_KEY);
      if (!raw) return null;
      return JSON.parse(raw);
    } catch {
      return null;
    }
  },

  setActiveSession(session: { mode: 'demo' | 'user'; userId: string } | null): void {
    if (!session) {
      localStorage.removeItem(ACTIVE_SESSION_KEY);
    } else {
      localStorage.setItem(ACTIVE_SESSION_KEY, JSON.stringify(session));
    }
  },

  loadDemoWorkspace(): WorkspaceState {
    try {
      const raw = localStorage.getItem(DEMO_WORKSPACE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as WorkspaceState;
        let mutated = false;
        if (parsed.prakritiDiagnosis === undefined) {
          const fresh = createInitialDemoWorkspace();
          parsed.prakritiDiagnosis = fresh.prakritiDiagnosis;
          mutated = true;
        }
        if (parsed.arenaStats === undefined) {
          const fresh = createInitialDemoWorkspace();
          parsed.arenaStats = fresh.arenaStats;
          mutated = true;
        }
        if (parsed.dailySutras === undefined) {
          parsed.dailySutras = {
            currentDay: 1,
            completedDays: [],
            deductions: {},
          };
          mutated = true;
        }
        if (mutated) {
          localStorage.setItem(DEMO_WORKSPACE_KEY, JSON.stringify(parsed));
        }
        return parsed;
      }
    } catch {
      // ignore corrupt storage
    }
    const fresh = createInitialDemoWorkspace();
    localStorage.setItem(DEMO_WORKSPACE_KEY, JSON.stringify(fresh));
    return fresh;
  },

  resetDemoWorkspace(): WorkspaceState {
    const fresh = createInitialDemoWorkspace();
    localStorage.setItem(DEMO_WORKSPACE_KEY, JSON.stringify(fresh));
    return fresh;
  },

  async registerUser(fullName: string, email: string, password: string): Promise<WorkspaceState> {
    const normalizedEmail = email.trim().toLowerCase();
    const users = loadUsersMap();
    const existing = Object.values(users).find((u) => u.email === normalizedEmail);
    if (existing) {
      throw new Error('An account with this email already exists. Please sign in instead.');
    }
    const id = `usr-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    const salt = generateSalt();
    const passwordHash = await hashPassword(password, salt);
    const workspace = createEmptyWorkspace(id, fullName.trim(), normalizedEmail);

    users[id] = {
      id,
      email: normalizedEmail,
      passwordHash,
      salt,
      createdAt: new Date().toISOString(),
      workspace,
    };
    saveUsersMap(users);
    this.setActiveSession({ mode: 'user', userId: id });
    return workspace;
  },

  async signInUser(email: string, password: string): Promise<WorkspaceState> {
    const normalizedEmail = email.trim().toLowerCase();
    const users = loadUsersMap();
    const record = Object.values(users).find((u) => u.email === normalizedEmail);
    if (!record) {
      throw new Error('No account found for this email. Create an account or try Demo Mode.');
    }
    const candidateHash = await hashPassword(password, record.salt);
    if (candidateHash !== record.passwordHash) {
      throw new Error('Incorrect password. Please try again.');
    }
    this.setActiveSession({ mode: 'user', userId: record.id });
    return record.workspace;
  },

  loadActiveWorkspace(): WorkspaceState | null {
    const session = this.getActiveSession();
    if (!session) return null;
    if (session.mode === 'demo') {
      return this.loadDemoWorkspace();
    }
    const users = loadUsersMap();
    const record = users[session.userId];
    return record ? record.workspace : null;
  },

  saveWorkspace(workspace: WorkspaceState): void {
    if (workspace.isDemo) {
      localStorage.setItem(DEMO_WORKSPACE_KEY, JSON.stringify(workspace));
      return;
    }
    const users = loadUsersMap();
    if (users[workspace.accountId]) {
      users[workspace.accountId].workspace = workspace;
      saveUsersMap(users);
    }
  },

  signOut(): void {
    this.setActiveSession(null);
  },
};
