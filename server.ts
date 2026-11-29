import 'dotenv/config';
import express from 'express';
import type { NextFunction, Request, Response } from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { createHash } from 'crypto';
import { GoogleGenAI, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const MODEL_NAME = 'gemini-4-hydrogen';

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey.trim() === '' || apiKey === 'MY_GEMINI_API_KEY') {
    throw new Error('GEMINI_API_KEY_MISSING');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function sanitizeString(val: unknown, maxLen = 2000): string {
  if (typeof val !== 'string') return '';
  return val.trim().slice(0, maxLen);
}

function sanitizeStringArray(val: unknown, maxItems = 30, maxLen = 120): string[] {
  if (!Array.isArray(val)) return [];
  return val
    .filter((item): item is string => typeof item === 'string')
    .map((s) => s.trim().slice(0, maxLen))
    .filter(Boolean)
    .slice(0, maxItems);
}

// =============================================================================
// API QUOTA PROTECTION: CIRCUIT BREAKER, RATE LIMITER & BOUNDED LRU CACHE
// =============================================================================
let upstreamCooldownUntil = 0;

const RATE_LIMIT_BURST_WINDOW_MS = 60_000; // 1 minute
const RATE_LIMIT_BURST_MAX = 12; // max 12 fresh AI calls / min / IP
const RATE_LIMIT_HOURLY_WINDOW_MS = 3_600_000; // 1 hour
const RATE_LIMIT_HOURLY_MAX = 80; // max 80 fresh AI calls / hour / IP
const MAX_TRACKED_IPS = 2000;

const ipRequestLog = new Map<string, number[]>();

function getClientIp(req: Request): string {
  const ip = req.ip || req.socket?.remoteAddress || 'unknown';
  return ip.slice(0, 64);
}

function checkRateLimit(ip: string): { allowed: boolean; retryAfterSec: number; reason?: string } {
  const now = Date.now();
  const existing = ipRequestLog.get(ip) || [];
  const withinHour = existing.filter((ts) => now - ts < RATE_LIMIT_HOURLY_WINDOW_MS);
  const withinMinute = withinHour.filter((ts) => now - ts < RATE_LIMIT_BURST_WINDOW_MS);

  if (withinMinute.length >= RATE_LIMIT_BURST_MAX) {
    const oldestInMin = withinMinute[0];
    const retryAfterSec = Math.max(1, Math.ceil((RATE_LIMIT_BURST_WINDOW_MS - (now - oldestInMin)) / 1000));
    ipRequestLog.set(ip, withinHour);
    return {
      allowed: false,
      retryAfterSec,
      reason: `Too many AI requests in a short burst. Please wait ${retryAfterSec}s before trying again.`,
    };
  }

  if (withinHour.length >= RATE_LIMIT_HOURLY_MAX) {
    const oldestInHour = withinHour[0];
    const retryAfterSec = Math.max(10, Math.ceil((RATE_LIMIT_HOURLY_WINDOW_MS - (now - oldestInHour)) / 1000));
    ipRequestLog.set(ip, withinHour);
    return {
      allowed: false,
      retryAfterSec,
      reason: 'Hourly AI request limit reached for this session. Please retry shortly.',
    };
  }

  withinHour.push(now);
  ipRequestLog.set(ip, withinHour);

  // Keep memory strictly bounded
  if (ipRequestLog.size > MAX_TRACKED_IPS) {
    for (const [key, timestamps] of ipRequestLog.entries()) {
      const fresh = timestamps.filter((ts) => now - ts < RATE_LIMIT_HOURLY_WINDOW_MS);
      if (fresh.length === 0) {
        ipRequestLog.delete(key);
      }
      if (ipRequestLog.size <= MAX_TRACKED_IPS * 0.8) break;
    }
    while (ipRequestLog.size > MAX_TRACKED_IPS) {
      const oldestKey = ipRequestLog.keys().next().value;
      if (!oldestKey) break;
      ipRequestLog.delete(oldestKey);
    }
  }

  return { allowed: true, retryAfterSec: 0 };
}

const CACHEABLE_ROUTE_TTLS_MS: Record<string, number> = {
  '/api/ai/career-recommendations': 15 * 60_000,
  '/api/ai/skill-gap': 15 * 60_000,
  '/api/ai/roadmap': 15 * 60_000,
  '/api/ai/projects': 10 * 60_000,
  '/api/ai/dashboard-insight': 10 * 60_000,
  '/api/ai/prakriti-swadharma': 15 * 60_000,
  '/api/ai/sutra-evaluate': 15 * 60_000,
  '/api/ai/arena/dilemma-evaluate': 15 * 60_000,
  '/api/ai/interview-evaluate': 15 * 60_000,
  '/api/ai/onboarding-clarify': 10 * 60_000,
  '/api/ai/generate-assessment': 3 * 60_000,
  '/api/ai/interview-questions': 3 * 60_000,
};

interface CacheEntry {
  expiresAt: number;
  payload: unknown;
}

const MAX_CACHE_ENTRIES = 250;
const aiResponseCache = new Map<string, CacheEntry>();

function buildCacheKey(routePath: string, body: unknown): string {
  const serialized = JSON.stringify(body ?? {});
  return createHash('sha256').update(`${routePath}:${serialized}`).digest('hex');
}

function getCachedResponse(key: string): unknown | undefined {
  const entry = aiResponseCache.get(key);
  if (!entry) return undefined;
  if (Date.now() > entry.expiresAt) {
    aiResponseCache.delete(key);
    return undefined;
  }
  // LRU refresh: move accessed entry to most-recent position
  aiResponseCache.delete(key);
  aiResponseCache.set(key, entry);
  return entry.payload;
}

function setCachedResponse(key: string, payload: unknown, ttlMs: number): void {
  if (aiResponseCache.has(key)) {
    aiResponseCache.delete(key);
  }
  aiResponseCache.set(key, { expiresAt: Date.now() + ttlMs, payload });
  while (aiResponseCache.size > MAX_CACHE_ENTRIES) {
    const lruKey = aiResponseCache.keys().next().value;
    if (!lruKey) break;
    aiResponseCache.delete(lruKey);
  }
}

function aiQuotaGuardMiddleware(req: Request, res: Response, next: NextFunction) {
  if (req.method !== 'POST') return next();

  const routePath = req.baseUrl + req.path;
  const ttlMs = CACHEABLE_ROUTE_TTLS_MS[routePath];
  const cacheKey = ttlMs ? buildCacheKey(routePath, req.body) : null;

  // 1. Serve identical repeat prompts from bounded LRU cache (consumes 0 Gemini quota)
  if (cacheKey) {
    const cached = getCachedResponse(cacheKey);
    if (cached !== undefined) {
      res.setHeader('X-Kautilya-Cache', 'HIT');
      return res.json(cached);
    }
  }

  // 2. Circuit breaker cooldown after upstream 429/RESOURCE_EXHAUSTED
  const now = Date.now();
  if (now < upstreamCooldownUntil) {
    const waitSec = Math.max(1, Math.ceil((upstreamCooldownUntil - now) / 1000));
    res.setHeader('Retry-After', String(waitSec));
    return res.status(429).json({
      error: `AI service is cooling down after high demand. Please retry in ${waitSec} seconds.`,
      code: 'RATE_LIMIT',
      retryable: true,
    });
  }

  // 3. Per-IP sliding-window rate limit
  const clientIp = getClientIp(req);
  const limitCheck = checkRateLimit(clientIp);
  if (!limitCheck.allowed) {
    res.setHeader('Retry-After', String(limitCheck.retryAfterSec));
    return res.status(429).json({
      error: limitCheck.reason || 'Rate limit exceeded. Please wait a moment and retry.',
      code: 'RATE_LIMIT',
      retryable: true,
    });
  }

  // 4. Intercept successful 200 JSON responses to populate bounded LRU cache
  if (cacheKey && ttlMs) {
    const originalJson = res.json.bind(res);
    res.json = ((body: unknown) => {
      if (res.statusCode >= 200 && res.statusCode < 300) {
        setCachedResponse(cacheKey, body, ttlMs);
        res.setHeader('X-Kautilya-Cache', 'MISS');
      }
      return originalJson(body);
    }) as Response['json'];
  }

  return next();
}

async function callGeminiWithRetry<T>(fn: () => Promise<T>, retries = 2): Promise<T> {
  let lastError: unknown;
  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      return await fn();
    } catch (err: unknown) {
      lastError = err;
      const msg = err instanceof Error ? err.message : String(err);
      // Fail fast on auth, invalid key, not found, or quota exhaustion (never amplify 429s)
      if (
        msg === 'GEMINI_API_KEY_MISSING' ||
        msg.includes('API_KEY_INVALID') ||
        msg.includes('PERMISSION_DENIED') ||
        msg.includes('NOT_FOUND') ||
        msg.includes('RESOURCE_EXHAUSTED') ||
        msg.includes('429')
      ) {
        if (msg.includes('RESOURCE_EXHAUSTED') || msg.includes('429')) {
          upstreamCooldownUntil = Date.now() + 12_000;
        }
        throw err;
      }
      if (attempt < retries) {
        await new Promise((resolve) => setTimeout(resolve, 600 * Math.pow(2, attempt)));
      }
    }
  }
  throw lastError;
}

function handleApiError(res: Response, err: unknown, context: string) {
  const rawMessage = err instanceof Error ? err.message : String(err);
  console.error(`[Kautilya API Error - ${context}]:`, rawMessage);

  if (rawMessage === 'GEMINI_API_KEY_MISSING') {
    return res.status(503).json({
      error: 'Gemini AI service is not configured yet. Please ensure GEMINI_API_KEY is available in Settings > Secrets.',
      code: 'API_KEY_MISSING',
      retryable: false,
    });
  }
  if (rawMessage.includes('PERMISSION_DENIED') || rawMessage.includes('API_KEY_INVALID')) {
    return res.status(401).json({
      error: 'Gemini API authentication failed. Please check the API key in Settings > Secrets.',
      code: 'AUTH_ERROR',
      retryable: false,
    });
  }
  if (rawMessage.includes('RESOURCE_EXHAUSTED') || rawMessage.includes('429')) {
    res.setHeader('Retry-After', '12');
    return res.status(429).json({
      error: 'AI request quota temporarily reached. Please wait 12 seconds and retry.',
      code: 'RATE_LIMIT',
      retryable: true,
    });
  }
  return res.status(502).json({
    error: 'Unable to complete the strategic AI analysis right now. Please try again.',
    code: 'AI_UPSTREAM_ERROR',
    retryable: true,
  });
}

function parseJsonSafe<T>(text: string | undefined, fallbackError: string): T {
  if (!text) {
    throw new Error(fallbackError);
  }
  const cleaned = text
    .trim()
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();
  return JSON.parse(cleaned) as T;
}

function summarizeProfile(profile: Record<string, unknown>): string {
  const name = sanitizeString(profile?.fullName, 120) || 'Student';
  const degree = sanitizeString(profile?.degree, 120);
  const branch = sanitizeString(profile?.branch, 120);
  const year = sanitizeString(profile?.academicYear, 60);
  const college = sanitizeString(profile?.college, 140);
  const targetCareer = sanitizeString(profile?.targetCareer, 120) || 'Software Engineer';
  const skills = sanitizeStringArray(profile?.skills);
  const languages = sanitizeStringArray(profile?.programmingLanguages);
  const frameworks = sanitizeStringArray(profile?.frameworks);
  const interests = sanitizeStringArray(profile?.interests);
  const projects = sanitizeString(profile?.previousProjects, 600);
  const internships = sanitizeString(profile?.internshipExperience, 400);
  const weeklyHours = typeof profile?.weeklyHours === 'number' ? profile.weeklyHours : 10;
  const experienceLevel = sanitizeString(profile?.experienceLevel, 60) || 'Beginner';
  const targetTimeline = sanitizeString(profile?.targetTimeline, 80) || '6 months';
  const learningStyle = sanitizeString(profile?.learningStyle, 80) || 'Project-based';
  const clarificationSummary = sanitizeString(profile?.clarificationSummary, 600);

  return [
    `Name: ${name}`,
    college ? `Institution: ${college}` : '',
    degree || branch || year ? `Education: ${[degree, branch, year].filter(Boolean).join(', ')}` : '',
    `Target Career: ${targetCareer}`,
    `Experience Level: ${experienceLevel}`,
    `Weekly Learning Hours: ${weeklyHours} hrs/week`,
    `Target Timeline: ${targetTimeline}`,
    `Preferred Learning Style: ${learningStyle}`,
    `Programming Languages: ${languages.join(', ') || 'None specified'}`,
    `Technical Skills: ${skills.join(', ') || 'None specified'}`,
    `Frameworks & Tools: ${frameworks.join(', ') || 'None specified'}`,
    `Areas of Interest: ${interests.join(', ') || 'None specified'}`,
    projects ? `Previous Projects: ${projects}` : '',
    internships ? `Internship Experience: ${internships}` : '',
    clarificationSummary ? `Strategic Ambition Notes: ${clarificationSummary}` : '',
  ]
    .filter(Boolean)
    .join('\n');
}

const KAUTILYA_SYSTEM_PERSONA = `You are Kautilya AI, a personal career strategist inspired by the analytical, disciplined philosophy of Acharya Chanakya (Arthashastra).
Your guiding principles:
- Dhyeya: Define the ultimate goal clearly.
- Anvikshiki: Analyse the student's current position with cold, objective logic.
- Atmabala: Know true strengths and confront weaknesses honestly.
- Niti: Formulate concrete, prioritized strategy.
- Kriya: Demand specific, measurable execution steps.
- Siddhi: Track real outcomes.

Tone & Behavior:
- Wise, analytical, direct, strategic, disciplined, and deeply practical.
- Honest about skill gaps and weaknesses without being harsh or dismissive.
- NEVER give generic motivational fluff ("Believe in yourself!", "You got this!").
- Every recommendation must be specific, concrete, sequenced, and immediately actionable.`;

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.set('trust proxy', 1);
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({
      status: 'ok',
      aiConfigured: Boolean(process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY !== 'MY_GEMINI_API_KEY'),
    });
  });

  // Protect all AI endpoints with LRU caching, upstream circuit-breaker, and per-IP rate limiting
  app.use('/api/ai', aiQuotaGuardMiddleware);

  // 1. Conversational Onboarding Clarification
  app.post('/api/ai/onboarding-clarify', async (req: Request, res: Response) => {
    try {
      const { profile, answers } = req.body ?? {};
      if (!profile || typeof profile !== 'object') {
        return res.status(400).json({ error: 'Student profile is required.' });
      }
      const ai = getGeminiClient();
      const profileSummary = summarizeProfile(profile as Record<string, unknown>);

      if (Array.isArray(answers) && answers.length > 0) {
        const qaText = answers
          .slice(0, 4)
          .map(
            (a: { question?: string; answer?: string }, i: number) =>
              `Q${i + 1}: ${sanitizeString(a?.question, 300)}\nA${i + 1}: ${sanitizeString(a?.answer, 600)}`
          )
          .join('\n\n');

        const response = await callGeminiWithRetry(() =>
          ai.models.generateContent({
            model: MODEL_NAME,
            contents: `Based on this student profile and their answers to two strategic clarification questions, synthesize a concise 2-3 sentence Strategic Ambition Brief and identify their primary immediate strategic focus.\n\nProfile:\n${profileSummary}\n\nClarification Answers:\n${qaText}`,
            config: {
              systemInstruction: KAUTILYA_SYSTEM_PERSONA,
              responseMimeType: 'application/json',
              responseSchema: {
                type: Type.OBJECT,
                properties: {
                  summary: { type: Type.STRING, description: '2-3 sentence sharp strategic summary of the student ambitions and starting posture.' },
                  primaryFocus: { type: Type.STRING, description: 'One concrete immediate focus area.' },
                  openingObservation: { type: Type.STRING, description: 'Direct analytical opening observation in Kautilya voice.' },
                },
                required: ['summary', 'primaryFocus', 'openingObservation'],
              },
            },
          })
        );
        const parsed = parseJsonSafe<{ summary: string; primaryFocus: string; openingObservation: string }>(
          response.text,
          'Invalid clarification synthesis'
        );
        return res.json(parsed);
      }

      const response = await callGeminiWithRetry(() =>
        ai.models.generateContent({
          model: MODEL_NAME,
          contents: `Review this student's onboarding profile and ask exactly TWO sharp, analytical clarifying questions to uncover their true career ambitions, preferred problem domain, and real-world constraints. Keep each question concise (1-2 sentences) and specific to their background.\n\nProfile:\n${profileSummary}`,
          config: {
            systemInstruction: KAUTILYA_SYSTEM_PERSONA,
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                greeting: { type: Type.STRING, description: 'One brief strategic sentence acknowledging their chosen direction.' },
                questions: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      id: { type: Type.STRING },
                      question: { type: Type.STRING },
                      rationale: { type: Type.STRING, description: 'Short explanation of why this question informs their strategy.' },
                      placeholder: { type: Type.STRING, description: 'Concrete example answer placeholder.' },
                    },
                    required: ['id', 'question', 'rationale', 'placeholder'],
                  },
                },
              },
              required: ['greeting', 'questions'],
            },
          },
        })
      );
      const parsed = parseJsonSafe<{ greeting: string; questions: unknown[] }>(
        response.text,
        'Invalid clarification questions'
      );
      return res.json(parsed);
    } catch (err) {
      return handleApiError(res, err, 'onboarding-clarify');
    }
  });

  // 2. AI Career Recommendations
  app.post('/api/ai/career-recommendations', async (req: Request, res: Response) => {
    try {
      const { profile } = req.body ?? {};
      if (!profile || typeof profile !== 'object') {
        return res.status(400).json({ error: 'Student profile is required.' });
      }
      const ai = getGeminiClient();
      const profileSummary = summarizeProfile(profile as Record<string, unknown>);

      const response = await callGeminiWithRetry(() =>
        ai.models.generateContent({
          model: MODEL_NAME,
          contents: `Analyse this student's profile and recommend 3 well-suited technology career paths. Include their stated aspiration if realistic, plus 2 high-leverage adjacent or alternative tracks that fit their aptitude. Be analytical and specific.\n\nProfile:\n${profileSummary}`,
          config: {
            systemInstruction: KAUTILYA_SYSTEM_PERSONA,
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                strategicSummary: { type: Type.STRING, description: '2 sentence analytical overview of their career positioning.' },
                recommendations: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      careerTitle: { type: Type.STRING },
                      matchScore: { type: Type.INTEGER, description: 'Fit score 60-98 based on profile alignment.' },
                      whyMatches: { type: Type.STRING },
                      existingRelevantSkills: { type: Type.ARRAY, items: { type: Type.STRING } },
                      skillsToDevelop: { type: Type.ARRAY, items: { type: Type.STRING } },
                      recommendedNextAction: { type: Type.STRING },
                      marketOutlook: { type: Type.STRING },
                    },
                    required: [
                      'careerTitle',
                      'matchScore',
                      'whyMatches',
                      'existingRelevantSkills',
                      'skillsToDevelop',
                      'recommendedNextAction',
                      'marketOutlook',
                    ],
                  },
                },
              },
              required: ['strategicSummary', 'recommendations'],
            },
          },
        })
      );

      const parsed = parseJsonSafe(response.text, 'Invalid career recommendations response');
      return res.json(parsed);
    } catch (err) {
      return handleApiError(res, err, 'career-recommendations');
    }
  });

  // 3. Adaptive Skill Assessment Generation
  app.post('/api/ai/generate-assessment', async (req: Request, res: Response) => {
    try {
      const { profile, targetCareer, skillsToTest } = req.body ?? {};
      const career = sanitizeString(targetCareer || profile?.targetCareer, 120);
      if (!career) {
        return res.status(400).json({ error: 'Target career is required.' });
      }
      const skills = sanitizeStringArray(skillsToTest, 10, 60);
      const ai = getGeminiClient();
      const profileSummary = profile ? summarizeProfile(profile as Record<string, unknown>) : `Target Career: ${career}`;

      const response = await callGeminiWithRetry(() =>
        ai.models.generateContent({
          model: MODEL_NAME,
          contents: `Generate an 8-question practical technical skill assessment tailored for a student aiming to become a "${career}".
${skills.length > 0 ? `Distribute questions across these core skills: ${skills.join(', ')}.` : 'Cover the 6-8 most important technical skills for this role.'}
Mix conceptual fundamentals and real-world debugging/architecture scenarios across Beginner, Intermediate, and Advanced difficulty.
Each question must have exactly 4 distinct, unambiguous options, a zero-based correctOptionIndex (0-3), the exact skill name it tests, difficulty level, and a crisp technical explanation.

Student Context:
${profileSummary}`,
          config: {
            systemInstruction: KAUTILYA_SYSTEM_PERSONA,
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                careerRole: { type: Type.STRING },
                assessmentTitle: { type: Type.STRING },
                skillsCovered: { type: Type.ARRAY, items: { type: Type.STRING } },
                questions: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      id: { type: Type.STRING },
                      skill: { type: Type.STRING },
                      difficulty: { type: Type.STRING, description: 'Beginner, Intermediate, or Advanced' },
                      questionType: { type: Type.STRING, description: 'Conceptual or Practical Scenario' },
                      prompt: { type: Type.STRING },
                      codeSnippet: { type: Type.STRING, description: 'Optional short code snippet or empty string if none.' },
                      options: { type: Type.ARRAY, items: { type: Type.STRING } },
                      correctOptionIndex: { type: Type.INTEGER },
                      explanation: { type: Type.STRING },
                    },
                    required: [
                      'id',
                      'skill',
                      'difficulty',
                      'questionType',
                      'prompt',
                      'options',
                      'correctOptionIndex',
                      'explanation',
                    ],
                  },
                },
              },
              required: ['careerRole', 'assessmentTitle', 'skillsCovered', 'questions'],
            },
          },
        })
      );

      const parsed = parseJsonSafe(response.text, 'Invalid assessment generation response');
      return res.json(parsed);
    } catch (err) {
      return handleApiError(res, err, 'generate-assessment');
    }
  });

  // 4. AI Skill Gap Analysis
  app.post('/api/ai/skill-gap', async (req: Request, res: Response) => {
    try {
      const { profile, measuredSkills } = req.body ?? {};
      if (!profile || typeof profile !== 'object') {
        return res.status(400).json({ error: 'Student profile is required.' });
      }
      const ai = getGeminiClient();
      const profileSummary = summarizeProfile(profile as Record<string, unknown>);
      const measuredList = Array.isArray(measuredSkills) ? measuredSkills.slice(0, 20) : [];

      const measuredText =
        measuredList.length > 0
          ? measuredList
              .map(
                (s: { skill?: string; score?: number; level?: string }) =>
                  `- ${sanitizeString(s.skill, 80)}: ${Number(s.score) || 0}% (${sanitizeString(s.level, 30)}) [MEASURED BY ASSESSMENT]`
              )
              .join('\n')
          : 'No formal skill assessment completed yet — estimate cautiously from profile and clearly mark source as "estimated".';

      const response = await callGeminiWithRetry(() =>
        ai.models.generateContent({
          model: MODEL_NAME,
          contents: `Perform a rigorous Anvikshiki & Atmabala Skill Gap Analysis comparing this student's current capabilities against industry-ready standards for their target role.
CRITICAL RULES:
1. For any skill listed under MEASURED BY ASSESSMENT, preserve that exact measured currentScore and set scoreSource to "measured".
2. For essential role skills not yet assessed, infer a conservative realistic currentScore from their profile and set scoreSource to "estimated".
3. Provide 6 to 8 core role skills.
4. Classify each skill priority as strictly "HIGH PRIORITY", "MEDIUM PRIORITY", or "LOW PRIORITY".
5. Write a sharp, honest, Chanakya-inspired strategicInsight directly citing their strongest foundation and biggest bottleneck.

Student Profile:
${profileSummary}

Measured Assessment Scores:
${measuredText}`,
          config: {
            systemInstruction: KAUTILYA_SYSTEM_PERSONA,
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                targetRole: { type: Type.STRING },
                readinessPercentage: { type: Type.INTEGER },
                strategicInsight: { type: Type.STRING },
                strengths: { type: Type.ARRAY, items: { type: Type.STRING } },
                missingSkills: { type: Type.ARRAY, items: { type: Type.STRING } },
                suggestedLearningOrder: { type: Type.ARRAY, items: { type: Type.STRING } },
                skills: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      skill: { type: Type.STRING },
                      currentScore: { type: Type.INTEGER },
                      requiredScore: { type: Type.INTEGER },
                      gap: { type: Type.INTEGER },
                      scoreSource: { type: Type.STRING, description: 'measured or estimated' },
                      priority: { type: Type.STRING, description: 'HIGH PRIORITY, MEDIUM PRIORITY, or LOW PRIORITY' },
                      estimatedEffort: { type: Type.STRING, description: 'e.g., 3 weeks (25 hrs)' },
                      actionNote: { type: Type.STRING },
                    },
                    required: [
                      'skill',
                      'currentScore',
                      'requiredScore',
                      'gap',
                      'scoreSource',
                      'priority',
                      'estimatedEffort',
                      'actionNote',
                    ],
                  },
                },
              },
              required: [
                'targetRole',
                'readinessPercentage',
                'strategicInsight',
                'strengths',
                'missingSkills',
                'suggestedLearningOrder',
                'skills',
              ],
            },
          },
        })
      );

      const parsed = parseJsonSafe(response.text, 'Invalid skill gap analysis response');
      return res.json(parsed);
    } catch (err) {
      return handleApiError(res, err, 'skill-gap');
    }
  });

  // 5. Personalised Learning Roadmap Generator
  app.post('/api/ai/roadmap', async (req: Request, res: Response) => {
    try {
      const { profile, skillGap, weeklyHours, targetTimeline } = req.body ?? {};
      if (!profile || typeof profile !== 'object') {
        return res.status(400).json({ error: 'Student profile is required.' });
      }
      const hours = Math.min(Math.max(Number(weeklyHours || profile.weeklyHours || 10), 2), 60);
      const timeline = sanitizeString(targetTimeline || profile.targetTimeline || '6 months', 80);
      const ai = getGeminiClient();
      const profileSummary = summarizeProfile(profile as Record<string, unknown>);

      const gapContext = skillGap?.skills
        ? (skillGap.skills as Array<{ skill?: string; currentScore?: number; requiredScore?: number; priority?: string }>)
            .slice(0, 10)
            .map((s) => `- ${s.skill}: Current ${s.currentScore}% vs Target ${s.requiredScore}% (${s.priority})`)
            .join('\n')
        : 'Use the student profile to determine foundational and advanced gaps.';

      const response = await callGeminiWithRetry(() =>
        ai.models.generateContent({
          model: MODEL_NAME,
          contents: `Create an actionable, deeply specific 5-phase learning roadmap (Niti & Kriya) tailored to this student.
STRICT REQUIREMENTS:
1. Organise into EXACTLY these 5 phases:
   - PHASE 1: FOUNDATION
   - PHASE 2: CORE TECHNICAL SKILLS
   - PHASE 3: ADVANCED LEARNING
   - PHASE 4: PRACTICAL IMPLEMENTATION
   - PHASE 5: CAREER PREPARATION
2. Include 3 concrete tasks per phase (15 tasks total), sequenced sequentially by weekRange (e.g., "Weeks 1-2", "Weeks 3-4", etc.) calibrated to ${hours} learning hours/week over ${timeline}.
3. NEVER write vague tasks like "Learn Python" or "Study ML". Write concrete measurable tasks like "Solve 15 Python data structure problems and build a CSV cleaning CLI script with pandas".
4. Include 2 real, reputable learning resource titles/platforms per task (e.g., "Official Python Docs: Data Structures", "MIT 18.06 Linear Algebra Lectures").

Student Profile:
${profileSummary}

Weekly Commitment: ${hours} hours/week
Target Timeline: ${timeline}

Skill Gap Profile:
${gapContext}`,
          config: {
            systemInstruction: KAUTILYA_SYSTEM_PERSONA,
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                title: { type: Type.STRING },
                summary: { type: Type.STRING },
                totalWeeks: { type: Type.INTEGER },
                phases: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      phaseNumber: { type: Type.INTEGER },
                      phaseName: { type: Type.STRING },
                      objective: { type: Type.STRING },
                      weekRange: { type: Type.STRING },
                      tasks: {
                        type: Type.ARRAY,
                        items: {
                          type: Type.OBJECT,
                          properties: {
                            id: { type: Type.STRING },
                            title: { type: Type.STRING },
                            description: { type: Type.STRING },
                            skill: { type: Type.STRING },
                            estimatedHours: { type: Type.INTEGER },
                            weekNumber: { type: Type.INTEGER },
                            priority: { type: Type.STRING, description: 'HIGH PRIORITY, MEDIUM PRIORITY, or LOW PRIORITY' },
                            resources: {
                              type: Type.ARRAY,
                              items: {
                                type: Type.OBJECT,
                                properties: {
                                  title: { type: Type.STRING },
                                  type: { type: Type.STRING, description: 'Documentation, Course, Book, Practice, or Video' },
                                },
                                required: ['title', 'type'],
                              },
                            },
                          },
                          required: [
                            'id',
                            'title',
                            'description',
                            'skill',
                            'estimatedHours',
                            'weekNumber',
                            'priority',
                            'resources',
                          ],
                        },
                      },
                    },
                    required: ['phaseNumber', 'phaseName', 'objective', 'weekRange', 'tasks'],
                  },
                },
              },
              required: ['title', 'summary', 'totalWeeks', 'phases'],
            },
          },
        })
      );

      const parsed = parseJsonSafe(response.text, 'Invalid roadmap response');
      return res.json(parsed);
    } catch (err) {
      return handleApiError(res, err, 'roadmap');
    }
  });

  // 6. Project Recommendations
  app.post('/api/ai/projects', async (req: Request, res: Response) => {
    try {
      const { profile, skillGap, mode, existingProjectTitles } = req.body ?? {};
      if (!profile || typeof profile !== 'object') {
        return res.status(400).json({ error: 'Student profile is required.' });
      }
      const ai = getGeminiClient();
      const profileSummary = summarizeProfile(profile as Record<string, unknown>);
      const existingTitles = sanitizeStringArray(existingProjectTitles, 20, 120);
      const isNextSingle = mode === 'next';

      const gapText = skillGap?.skills
        ? (skillGap.skills as Array<{ skill?: string; priority?: string; currentScore?: number }>)
            .slice(0, 8)
            .map((s) => `${s.skill} (${s.currentScore}%, ${s.priority})`)
            .join(', ')
        : 'Derive from student profile';

      const prompt = isNextSingle
        ? `Generate ONE high-impact "Next Portfolio Project" specifically engineered to close this student's highest-priority skill gap right now. Do NOT repeat any of these existing projects: ${existingTitles.join(', ') || 'None'}. Avoid generic tutorial clones (no to-do app, weather app, or basic Titanic notebook). Return an array containing exactly 1 project object.\n\nProfile:\n${profileSummary}\nSkill Gaps: ${gapText}`
        : `Generate 6 industry-relevant portfolio projects for this student: exactly 2 BEGINNER, 2 INTERMEDIATE, and 2 ADVANCED projects. Avoid generic tutorial copies (no basic to-do apps, calculators, or generic Iris/Titanic demos). Each project must solve a realistic domain problem and demonstrate hireable engineering judgment.\n\nProfile:\n${profileSummary}\nSkill Gaps: ${gapText}`;

      const response = await callGeminiWithRetry(() =>
        ai.models.generateContent({
          model: MODEL_NAME,
          contents: prompt,
          config: {
            systemInstruction: KAUTILYA_SYSTEM_PERSONA,
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                projects: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      id: { type: Type.STRING },
                      name: { type: Type.STRING },
                      difficulty: { type: Type.STRING, description: 'BEGINNER, INTERMEDIATE, or ADVANCED' },
                      problemStatement: { type: Type.STRING },
                      technologies: { type: Type.ARRAY, items: { type: Type.STRING } },
                      skillsDemonstrated: { type: Type.ARRAY, items: { type: Type.STRING } },
                      milestones: {
                        type: Type.ARRAY,
                        items: {
                          type: Type.OBJECT,
                          properties: {
                            id: { type: Type.STRING },
                            title: { type: Type.STRING },
                          },
                          required: ['id', 'title'],
                        },
                      },
                      expectedOutput: { type: Type.STRING },
                      portfolioValue: { type: Type.STRING },
                      estimatedHours: { type: Type.INTEGER },
                    },
                    required: [
                      'id',
                      'name',
                      'difficulty',
                      'problemStatement',
                      'technologies',
                      'skillsDemonstrated',
                      'milestones',
                      'expectedOutput',
                      'portfolioValue',
                      'estimatedHours',
                    ],
                  },
                },
              },
              required: ['projects'],
            },
          },
        })
      );

      const parsed = parseJsonSafe(response.text, 'Invalid project recommendations response');
      return res.json(parsed);
    } catch (err) {
      return handleApiError(res, err, 'projects');
    }
  });

  // 7. Kautilya AI Mentor Chat
  app.post('/api/ai/mentor', async (req: Request, res: Response) => {
    try {
      const { profile, skillGap, roadmapStats, projectsSummary, history, message, prakritiDiagnosis } = req.body ?? {};
      const userMessage = sanitizeString(message, 2500);
      if (!userMessage) {
        return res.status(400).json({ error: 'Message cannot be empty.' });
      }
      const ai = getGeminiClient();
      const profileSummary = profile ? summarizeProfile(profile as Record<string, unknown>) : 'No profile loaded.';

      const gapSummary = skillGap?.skills
        ? (skillGap.skills as Array<{ skill?: string; currentScore?: number; requiredScore?: number; priority?: string }>)
            .slice(0, 8)
            .map((s) => `${s.skill}: ${s.currentScore}%/${s.requiredScore}% (${s.priority})`)
            .join('; ')
        : 'Not yet analysed';

      const prakritiSummary =
        prakritiDiagnosis?.prakriti_profile?.archetype
          ? `Primary Archetype: ${sanitizeString(prakritiDiagnosis.prakriti_profile.archetype, 40)} (${sanitizeString(prakritiDiagnosis.prakriti_profile.title, 80)}) | Scores -> Anvikshiki: ${Number(prakritiDiagnosis.prakriti_profile.scores?.anvikshiki) || 0}, Srishti: ${Number(prakritiDiagnosis.prakriti_profile.scores?.srishti) || 0}, Kriya: ${Number(prakritiDiagnosis.prakriti_profile.scores?.kriya) || 0} | Swadharma Target Role: ${sanitizeString(prakritiDiagnosis.swadharma_alignment?.target_role, 120)}`
          : 'Not yet diagnosed via Prakriti-Swadharma Engine';

      const systemContext = `${KAUTILYA_SYSTEM_PERSONA}

CURRENT STUDENT STRATEGIC DOSSIER:
${profileSummary}

PRAKRITI-SWADHARMA COGNITIVE PROFILE:
${prakritiSummary}

MEASURED & ANALYSED SKILL GAPS:
${gapSummary}

EXECUTION STATUS:
${sanitizeString(roadmapStats, 600) || 'Roadmap not started yet.'}
${sanitizeString(projectsSummary, 600) || 'No projects completed yet.'}

RESPONSE RULES:
- Reference the student's actual target career, measured strengths, and weakest priority skills directly.
- Structure guidance cleanly with numbered strategic steps and end with ONE concrete "Immediate Action" they can execute today.
- Keep responses focused, crisp, and high-signal (typically 150-300 words unless deep technical detail is asked).
- Never output empty cheerleading or generic clichés.`;

      const chatHistory = Array.isArray(history)
        ? history.slice(-12).map((m: { role?: string; content?: string }) => ({
            role: m.role === 'assistant' ? 'model' : 'user',
            parts: [{ text: sanitizeString(m.content, 2000) }],
          }))
        : [];

      const response = await callGeminiWithRetry(() =>
        ai.models.generateContent({
          model: MODEL_NAME,
          contents: [
            ...chatHistory,
            {
              role: 'user',
              parts: [{ text: userMessage }],
            },
          ],
          config: {
            systemInstruction: systemContext,
          },
        })
      );

      const reply = response.text?.trim();
      if (!reply) {
        throw new Error('Empty mentor reply');
      }
      return res.json({ reply });
    } catch (err) {
      return handleApiError(res, err, 'mentor');
    }
  });

  // 8. Interview Preparation — Question Generator
  app.post('/api/ai/interview-questions', async (req: Request, res: Response) => {
    try {
      const { role, experienceLevel, category, profile } = req.body ?? {};
      const targetRole = sanitizeString(role || profile?.targetCareer || 'Software Engineer', 120);
      const level = sanitizeString(experienceLevel || profile?.experienceLevel || 'Intermediate', 60);
      const cat = sanitizeString(category || 'Technical Interview', 60);

      const ai = getGeminiClient();
      const profileSummary = profile ? summarizeProfile(profile as Record<string, unknown>) : '';

      const response = await callGeminiWithRetry(() =>
        ai.models.generateContent({
          model: MODEL_NAME,
          contents: `Generate 5 realistic, high-signal "${cat}" questions for a "${level}" candidate interviewing for a "${targetRole}" role.
For each question, include:
- difficulty ("Foundational", "Intermediate", or "Challenging")
- focusArea (specific topic/competency tested)
- question
- keyPointsExpected (3-4 bullet points an interviewer looks for)
- modelAnswer (concise, impressive, structured strong answer)

Candidate context (tailor project/technical framing where relevant):
${profileSummary}`,
          config: {
            systemInstruction: KAUTILYA_SYSTEM_PERSONA,
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                role: { type: Type.STRING },
                category: { type: Type.STRING },
                questions: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      id: { type: Type.STRING },
                      difficulty: { type: Type.STRING },
                      focusArea: { type: Type.STRING },
                      question: { type: Type.STRING },
                      keyPointsExpected: { type: Type.ARRAY, items: { type: Type.STRING } },
                      modelAnswer: { type: Type.STRING },
                    },
                    required: ['id', 'difficulty', 'focusArea', 'question', 'keyPointsExpected', 'modelAnswer'],
                  },
                },
              },
              required: ['role', 'category', 'questions'],
            },
          },
        })
      );

      const parsed = parseJsonSafe(response.text, 'Invalid interview questions response');
      return res.json(parsed);
    } catch (err) {
      return handleApiError(res, err, 'interview-questions');
    }
  });

  // 9. Interview Preparation — Answer Evaluator & Mock Interviewer
  app.post('/api/ai/interview-evaluate', async (req: Request, res: Response) => {
    try {
      const { role, category, experienceLevel, question, studentAnswer, mockTurnNumber } = req.body ?? {};
      const q = sanitizeString(question, 1500);
      const ans = sanitizeString(studentAnswer, 4000);
      if (!q || !ans) {
        return res.status(400).json({ error: 'Both interview question and answer are required.' });
      }
      const ai = getGeminiClient();

      const response = await callGeminiWithRetry(() =>
        ai.models.generateContent({
          model: MODEL_NAME,
          contents: `Evaluate this candidate's interview answer rigorously and constructively.
Target Role: ${sanitizeString(role, 120) || 'Software Engineer'}
Experience Level: ${sanitizeString(experienceLevel, 60) || 'Intermediate'}
Interview Category: ${sanitizeString(category, 60) || 'Technical Interview'}
Question: ${q}
Candidate's Answer: ${ans}
${typeof mockTurnNumber === 'number' ? `This is Mock Interview Turn ${mockTurnNumber} of 5. Also propose the next logical, slightly probing interview question.` : ''}

Be honest and specific. Score fairly (0-100): shallow or incorrect answers should receive 20-55, solid structured answers 70-85, exceptional depth 86-98.`,
          config: {
            systemInstruction: KAUTILYA_SYSTEM_PERSONA,
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                score: { type: Type.INTEGER },
                verdict: { type: Type.STRING, description: 'Strong Hire Signal, Developing, or Needs Work' },
                strengths: { type: Type.ARRAY, items: { type: Type.STRING } },
                gaps: { type: Type.ARRAY, items: { type: Type.STRING } },
                improvements: { type: Type.ARRAY, items: { type: Type.STRING } },
                refinedModelAnswer: { type: Type.STRING },
                nextMockQuestion: { type: Type.STRING, description: 'Follow-up or next mock question for live mock mode.' },
              },
              required: ['score', 'verdict', 'strengths', 'gaps', 'improvements', 'refinedModelAnswer', 'nextMockQuestion'],
            },
          },
        })
      );

      const parsed = parseJsonSafe(response.text, 'Invalid interview evaluation response');
      return res.json(parsed);
    } catch (err) {
      return handleApiError(res, err, 'interview-evaluate');
    }
  });

  // 10. Dashboard Strategic Observation
  app.post('/api/ai/dashboard-insight', async (req: Request, res: Response) => {
    try {
      const { profile, metrics, weakestSkill, nextTask } = req.body ?? {};
      if (!profile || typeof profile !== 'object') {
        return res.status(400).json({ error: 'Student profile is required.' });
      }
      const ai = getGeminiClient();
      const profileSummary = summarizeProfile(profile as Record<string, unknown>);

      const response = await callGeminiWithRetry(() =>
        ai.models.generateContent({
          model: MODEL_NAME,
          contents: `Write a sharp, personalized 2-3 sentence strategic dashboard briefing for this student based on their real current metrics. Point out what is working, the single biggest bottleneck, and what to execute next.

Profile:
${profileSummary}

Current Computed Metrics:
Readiness Score: ${Number(metrics?.readinessScore) || 0}%
Skills Assessed: ${Number(metrics?.skillsAssessed) || 0}
Roadmap Completion: ${Number(metrics?.roadmapCompletion) || 0}%
Completed Projects: ${Number(metrics?.completedProjects) || 0}
Logged Learning Hours: ${Number(metrics?.learningHours) || 0}
Highest Priority Weak Skill: ${sanitizeString(weakestSkill, 120) || 'Not yet assessed'}
Next Scheduled Task: ${sanitizeString(nextTask, 200) || 'Complete initial skill assessment'}`,
          config: {
            systemInstruction: KAUTILYA_SYSTEM_PERSONA,
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                principle: { type: Type.STRING, description: 'One of Dhyeya, Anvikshiki, Atmabala, Niti, Kriya, Siddhi' },
                headline: { type: Type.STRING, description: 'Short 5-8 word strategic directive.' },
                observation: { type: Type.STRING, description: '2-3 crisp analytical sentences.' },
              },
              required: ['principle', 'headline', 'observation'],
            },
          },
        })
      );

      const parsed = parseJsonSafe(response.text, 'Invalid dashboard insight');
      return res.json(parsed);
    } catch (err) {
      return handleApiError(res, err, 'dashboard-insight');
    }
  });

  // 11. Prakriti-Swadharma Alignment Engine
  app.post('/api/ai/prakriti-swadharma', async (req: Request, res: Response) => {
    try {
      const { profile, scenarioResponses, reflection, measuredSkills } = req.body ?? {};
      if (!profile || typeof profile !== 'object') {
        return res.status(400).json({ error: 'Student profile is required.' });
      }
      if (!Array.isArray(scenarioResponses) || scenarioResponses.length === 0) {
        return res.status(400).json({ error: 'Please complete the strategic scenario assessment first.' });
      }

      const validArchetypes = new Set(['Anvikshiki', 'Srishti', 'Kriya']);
      const cleanedResponses = scenarioResponses
        .slice(0, 6)
        .map((item: Record<string, unknown>, idx: number) => {
          const rawArch = sanitizeString(item?.mappedArchetype, 30);
          const mappedArchetype = validArchetypes.has(rawArch) ? rawArch : 'Anvikshiki';
          return {
            scenarioId: sanitizeString(item?.scenarioId, 40) || `s-${idx + 1}`,
            scenarioPrompt: sanitizeString(item?.scenarioPrompt, 320),
            selectedOption: sanitizeString(item?.selectedOption, 10),
            mappedArchetype,
            optionText: sanitizeString(item?.optionText, 320),
          };
        })
        .filter((r) => r.scenarioPrompt && r.optionText);

      if (cleanedResponses.length === 0) {
        return res.status(400).json({ error: 'Valid scenario responses are required.' });
      }

      const cleanReflection = sanitizeString(reflection, 600);
      const measuredSummary = Array.isArray(measuredSkills) && measuredSkills.length > 0
        ? measuredSkills
            .slice(0, 12)
            .map((s: { skill?: string; score?: number; level?: string }) =>
              `${sanitizeString(s.skill, 60)}: ${Math.max(0, Math.min(100, Number(s.score) || 0))}% (${sanitizeString(s.level, 30)})`
            )
            .join(', ')
        : 'No diagnostic skill scores recorded yet.';

      const profileSummary = summarizeProfile(profile as Record<string, unknown>);
      const tally = { Anvikshiki: 0, Srishti: 0, Kriya: 0 };
      for (const r of cleanedResponses) {
        tally[r.mappedArchetype as keyof typeof tally] += 1;
      }

      const ai = getGeminiClient();
      const response = await callGeminiWithRetry(() =>
        ai.models.generateContent({
          model: MODEL_NAME,
          contents: `Run the Kautilya AI Prakriti-Swadharma Alignment Engine for this student.

FRAMEWORK (TRIGUNA-TECH MAPPING):
1. Anvikshiki (The Logical Strategist): High mathematical curiosity, abstract logic, data-driven analysis. Matched Swadharma roles: AI/ML Engineer, Data Scientist, System Architect, Quantitative Developer.
2. Srishti (The Product Architect): Visual reasoning, user empathy, rapid prototyping, end-to-end product creation. Matched Swadharma roles: Full-Stack Developer, Frontend Specialist, Mobile App Developer, Technical Product Manager.
3. Kriya (The Systems Executor): High attention to detail, reliability, security, scale, operational performance. Matched Swadharma roles: DevOps / Cloud Engineer, Cybersecurity Analyst, Site Reliability Engineer (SRE), Database Administrator.

STUDENT PROFILE:
${profileSummary}

MEASURED SKILL SCORES:
${measuredSummary}

SCENARIO ASSESSMENT RESPONSES (Tally -> Anvikshiki: ${tally.Anvikshiki}, Srishti: ${tally.Srishti}, Kriya: ${tally.Kriya}):
${cleanedResponses
  .map(
    (r, i) =>
      `Scenario ${i + 1}: ${r.scenarioPrompt}\nChosen Instinct (${r.selectedOption} -> ${r.mappedArchetype}): ${r.optionText}`
  )
  .join('\n\n')}

${cleanReflection ? `STUDENT REFLECTION ON PROBLEM-SOLVING INSTINCT:\n${cleanReflection}` : ''}

REQUIREMENTS:
- Diagnose the student's natural Prakriti wiring across all 3 archetypes (integer scores 0-100 for anvikshiki, srishti, kriya). The primary archetype must strictly match the highest score and reflect their scenario choices + profile signals.
- archetype MUST be exactly one of: "Anvikshiki", "Srishti", or "Kriya".
- title MUST be "The Logical Strategist" for Anvikshiki, "The Product Architect" for Srishti, or "The Systems Executor" for Kriya.
- secondary_archetype MUST be the second-highest archetype ("Anvikshiki", "Srishti", or "Kriya").
- Provide top_recommendations containing EXACTLY 2 distinct high-demand tech career paths tailored to their Swadharma, with the #1 recommendation matching swadharma_alignment.target_role.
- For atmabala_gap_analysis: list 2-4 concrete current strengths grounded in their profile/measured scores, 3-4 critical industry skill gaps for target_role, a realistic readiness_score formatted as a percentage string like "35%" or "54%", and one sharp immediate_directive.`,
          config: {
            systemInstruction: KAUTILYA_SYSTEM_PERSONA,
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                prakriti_profile: {
                  type: Type.OBJECT,
                  properties: {
                    archetype: { type: Type.STRING, description: 'Exactly Anvikshiki, Srishti, or Kriya' },
                    title: { type: Type.STRING, description: 'The Logical Strategist, The Product Architect, or The Systems Executor' },
                    secondary_archetype: { type: Type.STRING, description: 'Second highest archetype' },
                    cognitive_summary: { type: Type.STRING, description: '2 crisp analytical sentences explaining how the student naturally solves technical problems.' },
                    scores: {
                      type: Type.OBJECT,
                      properties: {
                        anvikshiki: { type: Type.INTEGER },
                        srishti: { type: Type.INTEGER },
                        kriya: { type: Type.INTEGER },
                      },
                      required: ['anvikshiki', 'srishti', 'kriya'],
                    },
                  },
                  required: ['archetype', 'title', 'secondary_archetype', 'cognitive_summary', 'scores'],
                },
                swadharma_alignment: {
                  type: Type.OBJECT,
                  properties: {
                    target_role: { type: Type.STRING },
                    strategic_rationale: { type: Type.STRING },
                    top_recommendations: {
                      type: Type.ARRAY,
                      items: {
                        type: Type.OBJECT,
                        properties: {
                          role: { type: Type.STRING },
                          archetype_fit: { type: Type.STRING },
                          match_percentage: { type: Type.INTEGER },
                          strategic_reasoning: { type: Type.STRING },
                          why_low_burnout: { type: Type.STRING },
                        },
                        required: ['role', 'archetype_fit', 'match_percentage', 'strategic_reasoning', 'why_low_burnout'],
                      },
                    },
                  },
                  required: ['target_role', 'strategic_rationale', 'top_recommendations'],
                },
                atmabala_gap_analysis: {
                  type: Type.OBJECT,
                  properties: {
                    strengths: { type: Type.ARRAY, items: { type: Type.STRING } },
                    critical_gaps: { type: Type.ARRAY, items: { type: Type.STRING } },
                    readiness_score: { type: Type.STRING },
                    immediate_directive: { type: Type.STRING },
                  },
                  required: ['strengths', 'critical_gaps', 'readiness_score', 'immediate_directive'],
                },
              },
              required: ['prakriti_profile', 'swadharma_alignment', 'atmabala_gap_analysis'],
            },
          },
        })
      );

      const parsed = parseJsonSafe<{
        prakriti_profile: {
          archetype: string;
          title: string;
          secondary_archetype: string;
          cognitive_summary: string;
          scores: { anvikshiki: number; srishti: number; kriya: number };
        };
        swadharma_alignment: {
          target_role: string;
          strategic_rationale: string;
          top_recommendations: Array<{
            role: string;
            archetype_fit: string;
            match_percentage: number;
            strategic_reasoning: string;
            why_low_burnout: string;
          }>;
        };
        atmabala_gap_analysis: {
          strengths: string[];
          critical_gaps: string[];
          readiness_score: string;
          immediate_directive: string;
        };
      }>(response.text, 'Invalid Prakriti-Swadharma response');

      const clampScore = (v: unknown) => Math.max(0, Math.min(100, Math.round(Number(v) || 0)));
      const scores = {
        anvikshiki: clampScore(parsed.prakriti_profile?.scores?.anvikshiki),
        srishti: clampScore(parsed.prakriti_profile?.scores?.srishti),
        kriya: clampScore(parsed.prakriti_profile?.scores?.kriya),
      };

      const titleMap: Record<string, string> = {
        Anvikshiki: 'The Logical Strategist',
        Srishti: 'The Product Architect',
        Kriya: 'The Systems Executor',
      };
      const normalizedArchetype = validArchetypes.has(parsed.prakriti_profile?.archetype)
        ? parsed.prakriti_profile.archetype
        : scores.anvikshiki >= scores.srishti && scores.anvikshiki >= scores.kriya
        ? 'Anvikshiki'
        : scores.srishti >= scores.kriya
        ? 'Srishti'
        : 'Kriya';

      const normalizedSecondary = validArchetypes.has(parsed.prakriti_profile?.secondary_archetype) &&
        parsed.prakriti_profile.secondary_archetype !== normalizedArchetype
        ? parsed.prakriti_profile.secondary_archetype
        : normalizedArchetype === 'Anvikshiki'
        ? scores.srishti >= scores.kriya ? 'Srishti' : 'Kriya'
        : normalizedArchetype === 'Srishti'
        ? scores.anvikshiki >= scores.kriya ? 'Anvikshiki' : 'Kriya'
        : scores.anvikshiki >= scores.srishti ? 'Anvikshiki' : 'Srishti';

      const rawReadiness = sanitizeString(parsed.atmabala_gap_analysis?.readiness_score, 20);
      const formattedReadiness = rawReadiness.includes('%')
        ? rawReadiness
        : `${clampScore(parseInt(rawReadiness, 10) || 40)}%`;

      return res.json({
        prakriti_profile: {
          archetype: normalizedArchetype,
          title: titleMap[normalizedArchetype],
          secondary_archetype: normalizedSecondary,
          cognitive_summary: sanitizeString(parsed.prakriti_profile?.cognitive_summary, 600),
          scores,
        },
        swadharma_alignment: {
          target_role: sanitizeString(parsed.swadharma_alignment?.target_role, 120) || 'AI/ML Engineer',
          strategic_rationale: sanitizeString(parsed.swadharma_alignment?.strategic_rationale, 500),
          top_recommendations: (parsed.swadharma_alignment?.top_recommendations || [])
            .slice(0, 2)
            .map((rec) => ({
              role: sanitizeString(rec.role, 120),
              archetype_fit: sanitizeString(rec.archetype_fit, 80),
              match_percentage: clampScore(rec.match_percentage),
              strategic_reasoning: sanitizeString(rec.strategic_reasoning, 450),
              why_low_burnout: sanitizeString(rec.why_low_burnout, 350),
            })),
        },
        atmabala_gap_analysis: {
          strengths: (parsed.atmabala_gap_analysis?.strengths || []).slice(0, 6).map((s) => sanitizeString(s, 100)).filter(Boolean),
          critical_gaps: (parsed.atmabala_gap_analysis?.critical_gaps || []).slice(0, 6).map((s) => sanitizeString(s, 100)).filter(Boolean),
          readiness_score: formattedReadiness,
          immediate_directive: sanitizeString(parsed.atmabala_gap_analysis?.immediate_directive, 400),
        },
      });
    } catch (err) {
      return handleApiError(res, err, 'prakriti-swadharma');
    }
  });

  // 12. Strategic Arena — The Minister's Dilemma Evaluator (Karmaramah)
  app.post('/api/ai/arena/dilemma-evaluate', async (req: Request, res: Response) => {
    try {
      const {
        profile,
        scenarioTitle,
        scenarioPrompt,
        chosenOption,
        chosenLabel,
        chosenText,
        allOptions,
        studentContingency,
      } = req.body ?? {};

      const cleanPrompt = sanitizeString(scenarioPrompt, 1200);
      const cleanChoice = sanitizeString(chosenOption, 5).toUpperCase();
      const cleanText = sanitizeString(chosenText, 600);
      if (!cleanPrompt || !['A', 'B', 'C'].includes(cleanChoice) || !cleanText) {
        return res.status(400).json({ error: 'Valid dilemma scenario and selected strategy option (A, B, or C) are required.' });
      }

      const profileSummary = profile && typeof profile === 'object'
        ? summarizeProfile(profile as Record<string, unknown>)
        : 'Software / Systems Engineering candidate.';
      const cleanTitle = sanitizeString(scenarioTitle, 160) || 'Production Crisis Dilemma';
      const cleanLabel = sanitizeString(chosenLabel, 140);
      const cleanContingency = sanitizeString(studentContingency, 800);
      const optionsContext = Array.isArray(allOptions)
        ? allOptions
            .slice(0, 3)
            .map((o: { letter?: string; headline?: string; detail?: string }) =>
              `Option ${sanitizeString(o?.letter, 5)}: ${sanitizeString(o?.headline, 120)} — ${sanitizeString(o?.detail, 260)}`
            )
            .join('\n')
        : '';

      const ai = getGeminiClient();
      const response = await callGeminiWithRetry(() =>
        ai.models.generateContent({
          model: MODEL_NAME,
          contents: `Evaluate the student's strategic decision in "The Minister's Dilemma" (System Design & Trade-Off Game), grounded in Kautilya's 5-Step Deliberation Formula (Karmaramah: objectives, resource allocation, time constraints, risk mitigation, and Plan A to Plan Z contingency planning).

SCENARIO: ${cleanTitle}
CRISIS BRIEFING:
${cleanPrompt}

AVAILABLE STRATEGIES:
${optionsContext || `Chosen Option ${cleanChoice}: ${cleanLabel} — ${cleanText}`}

STUDENT'S CHOSEN STRATEGY:
Option ${cleanChoice}${cleanLabel ? ` (${cleanLabel})` : ''}: ${cleanText}

${cleanContingency ? `STUDENT'S CONTINGENCY / REASONING NOTE:\n${cleanContingency}` : 'STUDENT DID NOT PROVIDE A CONTINGENCY NOTE.'}

CANDIDATE PROFILE:
${profileSummary}

EVALUATION RULES:
- Evaluate strictly on real-world System Architecture Logic (e.g., SLA survival under time window, cascading failures, retry storms, consistency vs availability, cold-start provisioning times, blast radius).
- Award a fair Niti Strategy Score (0-100): an option that violates the hard time constraint (e.g., 5-minute scaling when collapse is in 3 minutes) should score lower (45-68) unless mitigated by a strong contingency note; an option that stabilizes within the window while preserving core checkout integrity should score higher (76-94).
- Identify 3-4 sharp technical edge cases the student missed.
- Provide a concrete Plan B / Plan Z contingency sequence.`,
          config: {
            systemInstruction: KAUTILYA_SYSTEM_PERSONA,
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                nitiStrategyScore: { type: Type.INTEGER },
                verdict: { type: Type.STRING, description: 'Master Strategist, Sound Niti, Risky Gambit, or Critical Blindspot' },
                architectureAnalysis: { type: Type.STRING },
                karmaramahBreakdown: {
                  type: Type.OBJECT,
                  properties: {
                    objectiveAlignment: { type: Type.STRING },
                    resourceAllocation: { type: Type.STRING },
                    contingencyReadiness: { type: Type.STRING },
                  },
                  required: ['objectiveAlignment', 'resourceAllocation', 'contingencyReadiness'],
                },
                missedEdgeCases: { type: Type.ARRAY, items: { type: Type.STRING } },
                planBContingency: { type: Type.STRING },
                optimalTradeoffSummary: { type: Type.STRING },
              },
              required: [
                'nitiStrategyScore',
                'verdict',
                'architectureAnalysis',
                'karmaramahBreakdown',
                'missedEdgeCases',
                'planBContingency',
                'optimalTradeoffSummary',
              ],
            },
          },
        })
      );

      const parsed = parseJsonSafe<Record<string, unknown>>(response.text, 'Invalid dilemma evaluation');
      const clampedScore = Math.max(0, Math.min(100, Math.round(Number(parsed.nitiStrategyScore) || 70)));
      return res.json({
        ...parsed,
        nitiStrategyScore: clampedScore,
      });
    } catch (err) {
      return handleApiError(res, err, 'arena-dilemma-evaluate');
    }
  });

  // 13. Strategic Arena — Generate Fresh Minister's Dilemma Scenario
  app.post('/api/ai/arena/dilemma-generate', async (req: Request, res: Response) => {
    try {
      const { profile, previousTitles } = req.body ?? {};
      const profileSummary = profile && typeof profile === 'object'
        ? summarizeProfile(profile as Record<string, unknown>)
        : 'Software / Systems Engineering student.';
      const prevList = Array.isArray(previousTitles)
        ? previousTitles.slice(0, 6).map((t) => sanitizeString(t, 120)).filter(Boolean).join(', ')
        : '';

      const ai = getGeminiClient();
      const response = await callGeminiWithRetry(() =>
        ai.models.generateContent({
          model: MODEL_NAME,
          contents: `Create a high-stakes, realistic System Design & Architectural Trade-Off crisis scenario for "The Minister's Dilemma" tailored to this student's career track.
${prevList ? `Avoid repeating these previous scenarios: ${prevList}` : ''}

STUDENT PROFILE:
${profileSummary}

REQUIREMENTS:
- Make it feel like a genuine 3-to-5-minute production emergency (e.g., ML inference GPU OOM storm, cache stampede on payment ledger, auth token signing key leak, message queue consumer lag overflow, or vector index corruption).
- Provide EXACTLY 3 nuanced strategies (Option A, Option B, Option C) where EVERY option has a genuine trade-off (no obvious joke answer).
- Include 3 crisp live incident metrics (e.g., "Error Rate: 34%", "Collapse ETA: 4 min", "Active Users: 180k").`,
          config: {
            systemInstruction: KAUTILYA_SYSTEM_PERSONA,
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                id: { type: Type.STRING },
                title: { type: Type.STRING },
                timeWindowLabel: { type: Type.STRING },
                crisisPrompt: { type: Type.STRING },
                contextMetrics: { type: Type.ARRAY, items: { type: Type.STRING } },
                options: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      letter: { type: Type.STRING, description: 'A, B, or C' },
                      headline: { type: Type.STRING },
                      detail: { type: Type.STRING },
                      tradeoffNote: { type: Type.STRING },
                    },
                    required: ['letter', 'headline', 'detail', 'tradeoffNote'],
                  },
                },
              },
              required: ['id', 'title', 'timeWindowLabel', 'crisisPrompt', 'contextMetrics', 'options'],
            },
          },
        })
      );

      const parsed = parseJsonSafe<Record<string, unknown>>(response.text, 'Invalid dilemma scenario');
      return res.json(parsed);
    } catch (err) {
      return handleApiError(res, err, 'arena-dilemma-generate');
    }
  });

  // 14. Strategic Arena — Anvikshiki Logic & Aptitude Battle Generator
  app.post('/api/ai/arena/aptitude-generate', async (req: Request, res: Response) => {
    try {
      const { profile, difficulty } = req.body ?? {};
      const cleanDiff = sanitizeString(difficulty, 30) || 'Intermediate';
      const targetCareer = sanitizeString(profile?.targetCareer, 120) || 'Software Engineer';

      const ai = getGeminiClient();
      const response = await callGeminiWithRetry(() =>
        ai.models.generateContent({
          model: MODEL_NAME,
          contents: `Generate 5 rapid-fire, crisp 60-second sprint puzzles for the "Ānvīkṣikī Logic & Aptitude Battle" (micro-thinking & root-cause deduction) tailored to a ${cleanDiff} candidate targeting ${targetCareer}.

Cover these 3 exact categories across the 5 puzzles:
- 2 puzzles in "Pattern Recognition & Algorithmic Speed" (short sequence/complexity/recursion output deduction solvable in 10-15 seconds)
- 2 puzzles in "Logical Deduction & Data Filtering" (symptom-to-root-cause log filtering, boolean invariant, or system bottleneck deduction)
- 1 puzzle in "Probability & Resource Allocation" (quick expected value, cache hit probability, or server capacity allocation math)

CRITICAL RULES:
- Each prompt MUST be concise (1-3 sentences max) so a sharp engineer can solve all 5 within 60 seconds total.
- Provide EXACTLY 4 distinct options per puzzle and double-check that correctIndex (0-3) is 100% mathematically/logically verified.
- Provide a crisp 1-2 sentence rootCauseExplanation showing the fast mental shortcut from symptom to diagnosis.`,
          config: {
            systemInstruction: KAUTILYA_SYSTEM_PERSONA,
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                battleTitle: { type: Type.STRING },
                puzzles: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      id: { type: Type.STRING },
                      category: { type: Type.STRING },
                      prompt: { type: Type.STRING },
                      options: { type: Type.ARRAY, items: { type: Type.STRING } },
                      correctIndex: { type: Type.INTEGER },
                      rootCauseExplanation: { type: Type.STRING },
                    },
                    required: ['id', 'category', 'prompt', 'options', 'correctIndex', 'rootCauseExplanation'],
                  },
                },
              },
              required: ['battleTitle', 'puzzles'],
            },
          },
        })
      );

      const parsed = parseJsonSafe<{
        battleTitle: string;
        puzzles: Array<{
          id: string;
          category: string;
          prompt: string;
          options: string[];
          correctIndex: number;
          rootCauseExplanation: string;
        }>;
      }>(response.text, 'Invalid aptitude battle payload');

      const sanitizedPuzzles = (parsed.puzzles || []).slice(0, 5).map((p, idx) => {
        const opts = Array.isArray(p.options) ? p.options.slice(0, 4).map((o) => sanitizeString(o, 180)) : [];
        const safeIndex = Math.max(0, Math.min(Math.max(opts.length - 1, 0), Math.round(Number(p.correctIndex) || 0)));
        return {
          id: sanitizeString(p.id, 40) || `anv-${Date.now()}-${idx}`,
          category: sanitizeString(p.category, 80) || 'Logical Deduction & Data Filtering',
          prompt: sanitizeString(p.prompt, 420),
          options: opts,
          correctIndex: safeIndex,
          rootCauseExplanation: sanitizeString(p.rootCauseExplanation, 360),
        };
      }).filter((p) => p.prompt && p.options.length === 4);

      if (sanitizedPuzzles.length === 0) {
        throw new Error('No valid aptitude puzzles generated');
      }

      return res.json({
        battleTitle: sanitizeString(parsed.battleTitle, 120) || 'Ānvīkṣikī 60-Second Sprint',
        puzzles: sanitizedPuzzles,
      });
    } catch (err) {
      return handleApiError(res, err, 'arena-aptitude-generate');
    }
  });

  // 15. Strategic Arena — Yogakshema 3-Question Mock Interview Evaluator (STAR + Chanakya Niti)
  app.post('/api/ai/arena/yogakshema-evaluate', async (req: Request, res: Response) => {
    try {
      const { profile, turnNumber, theme, question, studentAnswer } = req.body ?? {};
      const cleanQuestion = sanitizeString(question, 1000);
      const cleanAnswer = sanitizeString(studentAnswer, 4000);
      const safeTurn = Math.max(1, Math.min(3, Math.round(Number(turnNumber) || 1)));
      const cleanTheme = sanitizeString(theme, 120) || 'Team Conflict & Stakeholder Balance';

      if (!cleanQuestion || !cleanAnswer) {
        return res.status(400).json({ error: 'Both the interview question and your response are required.' });
      }

      const targetCareer = sanitizeString(profile?.targetCareer, 120) || 'Software Engineer';
      const nextThemeMap: Record<number, string> = {
        1: 'Tight Deadlines & Ruthless Scope Triage',
        2: 'High-Stakes Technical Trade-Offs & Ethical Leadership',
        3: 'Final Leadership Debrief',
      };
      const upcomingTheme = nextThemeMap[safeTurn] || 'Final Leadership Debrief';

      const ai = getGeminiClient();
      const response = await callGeminiWithRetry(() =>
        ai.models.generateContent({
          model: MODEL_NAME,
          contents: `Evaluate Turn ${safeTurn} of 3 in the Kautilya AI Mock Interviewer, inspired by Chanakya's principle of Yogakshema (collective welfare, balance, decisive ownership, and leadership ethics) combined with the STAR Method (Situation, Task, Action, Result).

TARGET ROLE: ${targetCareer}
SCENARIO THEME: ${cleanTheme}
QUESTION ASKED:
${cleanQuestion}

CANDIDATE'S RESPONSE:
${cleanAnswer}

EVALUATION REQUIREMENTS:
- Score overallScore (0-100) and individual STAR axis scores: situation, task, action, result (each 0-100). Be honest: vague or unstructured answers should score 30-58; concrete STAR responses with measurable results and ethical leadership balance should score 75-95.
- Write a crisp yogakshemaInsight evaluating how well the student balanced team welfare, accountability, and pragmatic execution.
- Provide 2-3 strengths, 2-3 blindspots, and a refined chanakyaReframe showing how a strong candidate would deliver this STAR answer with Chanakya Niti clarity.
- ${safeTurn < 3 ? `Generate a sharp, realistic nextQuestion for Turn ${safeTurn + 1} focused on "${upcomingTheme}" tailored to a ${targetCareer} candidate.` : 'Since this is Turn 3 of 3, set nextQuestion to an empty string "".'}`,
          config: {
            systemInstruction: KAUTILYA_SYSTEM_PERSONA,
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                overallScore: { type: Type.INTEGER },
                verdict: { type: Type.STRING, description: 'Yogakshema Leader, Balanced Strategist, Developing STAR, or Unstructured Response' },
                starScores: {
                  type: Type.OBJECT,
                  properties: {
                    situation: { type: Type.INTEGER },
                    task: { type: Type.INTEGER },
                    action: { type: Type.INTEGER },
                    result: { type: Type.INTEGER },
                  },
                  required: ['situation', 'task', 'action', 'result'],
                },
                yogakshemaInsight: { type: Type.STRING },
                strengths: { type: Type.ARRAY, items: { type: Type.STRING } },
                blindspots: { type: Type.ARRAY, items: { type: Type.STRING } },
                chanakyaReframe: { type: Type.STRING },
                nextQuestion: { type: Type.STRING },
              },
              required: [
                'overallScore',
                'verdict',
                'starScores',
                'yogakshemaInsight',
                'strengths',
                'blindspots',
                'chanakyaReframe',
                'nextQuestion',
              ],
            },
          },
        })
      );

      const parsed = parseJsonSafe<{
        overallScore: number;
        verdict: string;
        starScores: { situation: number; task: number; action: number; result: number };
        yogakshemaInsight: string;
        strengths: string[];
        blindspots: string[];
        chanakyaReframe: string;
        nextQuestion: string;
      }>(response.text, 'Invalid Yogakshema mock evaluation');

      const clamp = (v: unknown) => Math.max(0, Math.min(100, Math.round(Number(v) || 0)));
      return res.json({
        overallScore: clamp(parsed.overallScore),
        verdict: sanitizeString(parsed.verdict, 80) || 'Developing STAR',
        starScores: {
          situation: clamp(parsed.starScores?.situation),
          task: clamp(parsed.starScores?.task),
          action: clamp(parsed.starScores?.action),
          result: clamp(parsed.starScores?.result),
        },
        yogakshemaInsight: sanitizeString(parsed.yogakshemaInsight, 500),
        strengths: (parsed.strengths || []).slice(0, 4).map((s) => sanitizeString(s, 220)).filter(Boolean),
        blindspots: (parsed.blindspots || []).slice(0, 4).map((s) => sanitizeString(s, 220)).filter(Boolean),
        chanakyaReframe: sanitizeString(parsed.chanakyaReframe, 900),
        nextQuestion: safeTurn < 3 ? sanitizeString(parsed.nextQuestion, 450) : '',
      });
    } catch (err) {
      return handleApiError(res, err, 'arena-yogakshema-evaluate');
    }
  });

  // 16. Kautilya's Daily Sutras — Morning Clue Deduction Evaluator
  app.post('/api/ai/sutra-evaluate', async (req: Request, res: Response) => {
    try {
      const { dayNumber, title, morningClue, hiddenConcept, eveningUnraveling, studentGuess, targetCareer } =
        req.body ?? {};
      const cleanGuess = sanitizeString(studentGuess, 800);
      const cleanClue = sanitizeString(morningClue, 1000);
      const cleanConcept = sanitizeString(hiddenConcept, 300);
      const cleanUnraveling = sanitizeString(eveningUnraveling, 1000);
      const safeDay = Math.max(1, Math.min(7, Math.round(Number(dayNumber) || 1)));

      if (!cleanGuess || !cleanClue || !cleanConcept) {
        return res.status(400).json({ error: 'Please write your technical deduction before submitting.' });
      }

      const ai = getGeminiClient();
      const response = await callGeminiWithRetry(() =>
        ai.models.generateContent({
          model: MODEL_NAME,
          contents: `Evaluate a student's deduction for Kautilya's Daily Sutra (Day ${safeDay}: ${sanitizeString(title, 120)}).

MORNING CLUE:
${cleanClue}

HIDDEN TECH CONCEPT:
${cleanConcept}

EVENING UNRAVELING:
${cleanUnraveling}

STUDENT'S DEDUCTION:
${cleanGuess}

STUDENT'S TARGET CAREER: ${sanitizeString(targetCareer, 120) || 'Software Engineer'}

EVALUATION RULES:
- Judge whether the student captured the underlying engineering mechanism (even if they used slightly different terminology).
- Award clarityScore (0-100): 80-100 if they nailed the core concept/pattern, 55-79 if partially aligned, 25-54 if they missed the core mechanism.
- Set matched to true if clarityScore >= 65.
- Write crisp 2-sentence feedback praising accurate reasoning or gently illuminating what bridge they missed.
- Write a 1-sentence engineeringBridge tying this concept directly to interview or production work for their target career.`,
          config: {
            systemInstruction: KAUTILYA_SYSTEM_PERSONA,
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                matched: { type: Type.BOOLEAN },
                clarityScore: { type: Type.INTEGER },
                verdict: { type: Type.STRING, description: 'Exact Insight, Strong Intuition, Partial Signal, or New Discovery' },
                feedback: { type: Type.STRING },
                engineeringBridge: { type: Type.STRING },
              },
              required: ['matched', 'clarityScore', 'verdict', 'feedback', 'engineeringBridge'],
            },
          },
        })
      );

      const parsed = parseJsonSafe<{
        matched: boolean;
        clarityScore: number;
        verdict: string;
        feedback: string;
        engineeringBridge: string;
      }>(response.text, 'Invalid sutra evaluation');

      const score = Math.max(0, Math.min(100, Math.round(Number(parsed.clarityScore) || 60)));
      return res.json({
        matched: Boolean(parsed.matched) || score >= 65,
        clarityScore: score,
        verdict: sanitizeString(parsed.verdict, 60) || (score >= 65 ? 'Strong Intuition' : 'New Discovery'),
        feedback: sanitizeString(parsed.feedback, 450),
        engineeringBridge: sanitizeString(parsed.engineeringBridge, 320),
      });
    } catch (err) {
      return handleApiError(res, err, 'sutra-evaluate');
    }
  });

  // Mount Vite dev middleware or serve static build
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Kautilya AI server running on http://localhost:${PORT}`);
  });
}

startServer();
