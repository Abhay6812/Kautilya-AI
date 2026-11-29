<p align="center">
  <img src="public/assets/aistudio/image_f50ee453.png" alt="Kautilya AI Logo" width="240" />
</p>

# Kautilya AI

### *Think Strategically. Build Relentlessly.*

> **Don't learn randomly. Build strategically.**

**Kautilya AI** is an AI-powered career strategy, cognitive diagnostic, and interview training platform inspired by the statecraft and analytical philosophy of Acharya Chanakya (*Arthashastra*). Rather than acting as a generic chatbot, Kautilya AI acts as a structured personal career strategist that helps students answer three critical questions:

1. **Where do I stand?** — Measured via diagnostic skill assessments and cognitive problem-solving profiling.
2. **Where do I want to go?** — Aligned via the Prakriti-Swadharma engine and low-burnout role matching.
3. **What exactly must I do next?** — Executed through a calibrated 5-phase roadmap, portfolio projects, daily systems clues, and gamified interview simulations.

---

## Screen Recording & Live Demo

- **Working Project Screen Recording (Google Drive):** `[Paste Your Google Drive Link Here — ensure sharing is set to "Anyone with the link can view"]`
- **live project link:** https://kautilya-ai.ai.studio/
- **Instant Walkthrough:** Launch the app and click **Try Demo Mode** on the landing page to explore a pre-populated student workspace (`Aarav Sharma — AI/ML Engineer`) with live Gemini integrations enabled.

---

## Core Modules & Capabilities

### 1. Kautilya's Daily Sutras (7-Day Statecraft-to-Systems Clues)
Starts at **Day 1 (*The Fort Granary Dilemma*)** right at the top of the dashboard and in the dedicated `Daily Sutras` view. Each day presents an ancient Arthashastra **Morning Clue** and veils the **Hidden Tech Concept** and **Evening Unraveling** until the student either submits their technical deduction for live AI evaluation or reveals the answer directly:
- **Day 1:** The Fort Granary Dilemma → *Caching & LRU Invalidation (Redis / Memcached)*
- **Day 2:** The Untrusted Royal Messenger → *Cryptographic Hashing (SHA-256) & Digital Signatures*
- **Day 3:** The Multi-Front Siege → *Load Balancing & Horizontal Scaling (NGINX / AWS ALB)*
- **Day 4:** The Royal Poison Taster → *Circuit Breaker Pattern & Fault Isolation (Hystrix / Resilience4j)*
- **Day 5:** The Silent Whisper Network → *Publish-Subscribe (Pub/Sub) & Event-Driven Architecture (Kafka / RabbitMQ)*
- **Day 6:** The Grand Tax Records Index → *Database Indexing & B-Trees / Hash Indexes (O(N) → O(log N))*
- **Day 7:** The Self-Correcting Battle Formation → *ML Training, Reinforcement Learning & Feedback Loops*

### 2. The Prakriti-Swadharma Alignment Engine
Replaces generic job-title quizzes with a 3-step cognitive diagnostic rooted in **Triguna-Tech Mapping**:
- **Step 1 (Strategic Scenario Assessment):** Probes real-world engineering instincts across 3 high-pressure scenarios.
- **Step 2 (Swadharma Scoring & Radar Profile):** Scores the student across **Anvikshiki** (*The Logical Strategist*), **Srishti** (*The Product Architect*), and **Kriya** (*The Systems Executor*) with an interactive Recharts radar chart, Top 2 low-burnout tech role recommendations, Atmabala baseline gap preview, and a live structured JSON architecture inspector.
- **Step 3 (Automated Gap & Milestone Generation):** Locking the chosen Swadharma role automatically runs Skill Gap Analysis and generates a 5-phase Strategic Milestones roadmap.

### 3. The Strategic Arena (3 Gamified Interview Modules)
Accessible directly from the Dashboard and the `Strategic Arena` view with persistent Arena XP and personal-best tracking:
- **The Minister's Dilemma (*Karmaramah*):** High-stakes system design & architectural trade-off crises (starting with the 3-minute flash-sale microservices database collapse, plus unlimited AI-generated crises) scored with a **Niti Strategy Score (0–100)**, missed edge cases, and Plan B → Plan Z contingencies.
- **Ānvīkṣikī Logic & Aptitude Battle:** Rapid-fire **60-second** timed sprints across *Pattern Recognition & Algorithmic Speed*, *Logical Deduction & Data Filtering*, and *Probability & Resource Allocation*, with live streaks, root-cause debriefs, and fresh AI puzzle generation.
- **Kautilya AI Mock Interviewer (*Yogakshema*):** A 3-question interactive **voice or text** behavioral & technical interview evaluating team conflicts, tight deadlines, and ethical trade-offs across all four **STAR** axes (*Situation, Task, Action, Result*) framed around Chanakya Niti.

### 4. End-to-End Career Strategy Workspace
- **Progress Intelligence Dashboard (`Siddhi`):** Real-time readiness KPIs, Strategic Milestones chronological timeline (derived from onboarding goals, roadmap phases, and project history), skill comparison & 7-day activity charts, and a floating one-click **Quick Actions** menu.
- **Career Discovery (`Dhyeya`):** Curated role catalog paired with AI career matching.
- **Adaptive Skill Assessment (`Anvikshiki`):** Role-specific technical MCQs with code snippets and per-skill proficiency tracking.
- **AI Skill Gap Analysis (`Atmabala`):** Measured vs. target benchmark gap matrix ranked by priority.
- **Personalised 5-Phase Roadmap (`Niti`):** Week-by-week execution tasks calibrated to weekly study hours and target timeline.
- **Portfolio Projects (`Kriya`):** Beginner, Intermediate, and Advanced project specs with verifiable milestones.
- **Kautilya AI Mentor:** Context-aware advisor synced with the student's profile, Prakriti archetype, skill gaps, roadmap, and projects.
- **Interview Preparation Studio:** Role-calibrated question bank and 5-turn evaluated live mock interviews.

---

## Tech Stack

| Layer | Technologies |
| --- | --- |
| **Frontend** | React 19, TypeScript, Vite 8, Tailwind CSS v4 (`@tailwindcss/vite`) |
| **Data Visualization & UI** | Recharts (`BarChart`, `AreaChart`, `RadarChart`), Lucide React, Motion |
| **Backend Server** | Node.js, Express 4 (`server.ts`), `tsx` (dev runtime), `dotenv` |
| **AI Integration** | Official `@google/genai` TypeScript SDK (server-side proxy routes under `/api/ai/*`) |
| **Client Persistence & Auth** | Browser `localStorage` multi-user workspaces with Web Crypto API (`SHA-256` salted password hashing) + Demo Mode |
| **Voice & Speech** | Native browser Web Speech API (`SpeechRecognition` / `webkitSpeechRecognition` and `SpeechSynthesis`) with automatic text fallback |
| **Quota & Security Guardrails** | Bounded SHA-256 LRU response cache (250 entries), per-IP sliding-window rate limiter (12 req/min, 80 req/hr), upstream `429` fail-fast circuit breaker, server-side input sanitization |

---

## AI Tools, APIs, Models & Third-Party Services Used

Every AI tool, model, API, and external service used in this project is listed transparently below:

| Category | Name | Purpose & Usage |
| --- | --- | --- |
| **AI Model** | **Google Gemini (`gemini-4-hydrogen`)** | Powers all 16 server-side structured JSON and mentoring endpoints (Prakriti-Swadharma diagnosis, Skill Gap Analysis, 5-Phase Roadmaps, Adaptive Assessments, Project Recommendations, Strategic Arena Dilemma/Aptitude/Yogakshema evaluators, Daily Sutra deduction grading, Dashboard Insights, and Kautilya AI Mentor). |
| **AI API & SDK** | **Google Gemini API (`@google/genai` v3.6.1)** | Server-side API calls authenticated via `process.env.GEMINI_API_KEY` in `server.ts`. No API keys are exposed to the browser. |
| **Typography Service** | **Google Fonts** | Loads `Fraunces` (editorial headings), `Plus Jakarta Sans` (UI/body copy), and `JetBrains Mono` (metrics, timers, and JSON architecture display) in `index.html`. |
| **Browser Speech API** | **Web Speech API** | Client-side voice dictation (`SpeechRecognition`) and optional spoken question readout (`speechSynthesis`) inside the Yogakshema 3-Question Mock Interviewer. No external paid speech API is required. |
| **Browser Crypto API** | **Web Crypto API (`crypto.subtle`)** | Client-side salted `SHA-256` password hashing for local account authentication. |
| **Visual Assets** | **Generated Editorial Artwork & Custom Logo** | Static local images stored in `public/assets/aistudio/` and `src/assets/images/` for branding and landing page editorial cards. |

---

## Project Structure

```text
├── server.ts                          # Express + Vite server, 16 Gemini /api/ai/* routes, LRU cache & rate limiter
├── index.html                         # HTML entry point, SEO meta tags, Google Fonts
├── metadata.json                      # Application metadata & server-side Gemini capability declaration
├── package.json                       # Scripts and dependencies
├── .env.example                       # Environment variable template
├── public/
│   └── assets/aistudio/               # Brand logo asset
└── src/
    ├── App.tsx                        # Root routing & workspace state orchestration
    ├── types.ts                       # TypeScript domain models & JSON schemas
    ├── index.css                      # Tailwind CSS v4 & brand design tokens
    ├── data/
    │   ├── careers.ts                 # Career role catalog & brand asset paths
    │   └── dailySutras.ts             # Complete 7-Day Kautilya's Daily Sutras dataset
    ├── services/
    │   ├── api.ts                     # Typed frontend client for all /api/ai/* endpoints
    │   ├── analytics.ts               # Readiness score, charts & Strategic Milestones computation
    │   └── storage.ts                 # LocalStorage multi-user persistence & Demo Mode workspace
    └── components/
        ├── LandingPage.tsx            # Public editorial landing experience
        ├── AuthView.tsx               # Sign up / sign in & Demo Mode entry
        ├── OnboardingWizard.tsx       # Multi-step profile + AI clarification wizard
        ├── AppShell.tsx               # Sidebar navigation, top bar & contextual notifications
        ├── DashboardView.tsx          # Daily Sutras, Strategic Arena, Milestones, Charts & Quick Actions
        ├── DailySutrasView.tsx        # Full 7-Day Daily Sutras interactive curriculum
        ├── PrakritiSwadharmaView.tsx  # 3-Step Triguna cognitive diagnostic & automated roadmap builder
        ├── StrategicArenaView.tsx     # Minister's Dilemma, 60s Ānvīkṣikī Battle & Yogakshema Mock
        ├── CareerExplorationView.tsx  # Career catalog & AI role matching
        ├── SkillAssessmentView.tsx    # Adaptive diagnostic MCQ assessments
        ├── SkillGapView.tsx           # Ranked skill gap matrix & benchmarks
        ├── RoadmapView.tsx            # Interactive 5-phase learning roadmap
        ├── ProjectsView.tsx           # Portfolio project builder & milestone tracker
        ├── MentorView.tsx             # Context-synced Kautilya AI Mentor chat
        ├── InterviewPrepView.tsx      # Question bank & 5-turn live mock studio
        ├── ProfileSettingsView.tsx    # Profile editor & Demo Mode reset
        └── shared/UIPrimitives.tsx    # BrandLogo, SafeMarkdown, ErrorBanner, LoadingPanel
```
# 🧪 Evaluation, Testing & Quality Assurance

Kautilya AI has undergone automated functional evaluation, static analysis, production build verification, security audits and live Gemini AI calibration.

The project includes a **17-case automated evaluation suite**, executed using:

```bash
npm run eval
```

## 1. Build, Type-Safety & Security Evaluation

| Check | Result | Findings |
|---|---|---|
| TypeScript (`tsc --noEmit`) | ✅ PASS | Zero compilation errors and zero explicit `any` types |
| Production Build (`vite build`) | ✅ PASS | Clean production bundle generated in `dist/` |
| Security & Hygiene Scan | ✅ PASS | Zero `dangerouslySetInnerHTML`, `window.alert/open`, client-side Gemini API key references or TODO/FIXME markers |
| Brand & Editorial Assets | ✅ PASS | All four assets verified on disk, included in `dist/` and served successfully with HTTP 200 |

## 2. Automated Evaluation Results

**Total automated test cases: 17**

| Evaluation Suite | Passed | Results |
|---|---:|---|
| Domain & Data (DOM-01 to DOM-04) | 4/4 | All passed |
| Assets & Packaging (AST-01 to AST-03) | 3/3 | All passed, one documentation warning |
| API Security, Cache & Circuit Breaker | 3/3 | All passed |
| Live Gemini AI Calibration | 2/7 | Two passed, five blocked by API rate limits |
| **Total** | **12/17** | **5 blocked** |

### A. Domain & Data Validation — 4/4 PASS

Verified:

- All seven Daily Sutras, from Day 1 Fort Granary to Day 7 Self-Correcting Formation.
- Analytics Engine with empty and populated student profiles.
- Empty-state readiness: 4%.
- Populated-state readiness: 66%.
- Learning activity tracking: 24 hours logged.
- System Design correctly identified as a bottleneck.
- Nine technology career paths.
- Six Chanakya-inspired strategic principles.

### B. Assets & Packaging — 3/3 PASS

- Landing page successfully served.
- Custom brand logo verified.
- All four brand and editorial assets verified.
- Production assets successfully served with HTTP 200.

**Documentation warning:** The README still requires the Google Drive screen-recording link.

### C. API Security, Caching & Circuit Breaker — 3/3 PASS

Verified:

- `/api/health` reports `aiConfigured: true`.
- Empty and malformed API payloads correctly rejected with HTTP 400.
- SHA-256-based LRU caching successfully handles repeated AI queries.
- Cached response returned in 7ms with `X-Kautilya-Cache: HIT`.
- Cached requests consume zero additional AI quota.
- Circuit breaker handles Gemini HTTP 429 responses and fails fast within 4–7ms.

### D. Live Gemini AI Calibration — 2/7 PASSED

Successfully verified:

**1. Daily Sutra Answer Evaluation**
- Strong-answer grading successfully executed.
- Match result: `true`.
- Clarity score: 96/100.

**2. Prakriti–Swadharma Anvikshiki Alignment**
- Assessment executed successfully.
- Analyzed dimensions:
  - A: 91
  - S: 34
  - K: 64
- Recommended career: AI/ML Engineer.

**Remaining five evaluations: BLOCKED**

The remaining five live AI evaluations encountered upstream Gemini API errors:

`429 RESOURCE_EXHAUSTED`

This indicates that the current free-tier Gemini API quota was exhausted during testing.

These tests are classified as blocked rather than passed or failed. They require rerunning when API quota becomes available.

## 3. Bugs Identified and Fixed

The evaluation process identified two real implementation issues.

### Bug 1: Excessive AI Latency and Token Consumption

**File:** `server.ts`

**Problem:**
The `gemini-4-hydrogen` model defaulted to `ThinkingLevel.HIGH`, resulting in approximately 18-second responses and excessive thinking-token consumption.

**Fix implemented:**
- `ThinkingLevel.LOW` for interactive evaluators and chat.
- `ThinkingLevel.MEDIUM` for deeper roadmap and skill-gap generators.

**Expected benefit:** Faster interactive experiences and more efficient token usage.

### Bug 2: Falsy-Zero Score Inflation

**File:** `server.ts`

**Problem:**
The following fallback pattern incorrectly treated legitimate zero scores as missing values:

```typescript
Number(score) || 60
Number(score) || 70
```

**Fix implemented:**

Replaced the unsafe fallback logic with `safeClampScore()` in:

- `sutra-evaluate`
- `dilemma-evaluate`

**Expected benefit:** Genuine zero scores are now preserved instead of being incorrectly inflated to default values.

## 4. Evaluation Commands

Run the following commands to verify the project locally:

```bash
# Install dependencies
npm install

# Run automated evaluation suite
npm run eval

# TypeScript validation
npx tsc --noEmit

# Production build
npm run build
```

## 5. Evaluation Summary

| Quality Dimension | Status |
|---|---|
| Type Safety | ✅ Verified |
| Production Build | ✅ Verified |
| Security Hygiene | ✅ Verified |
| Domain & Data Logic | ✅ Verified |
| API Security | ✅ Verified |
| Caching Mechanism | ✅ Verified |
| Circuit Breaker | ✅ Verified |
| Live AI Calibration | ⚠️ Partially verified |
| Remaining AI Evaluations | ⏳ Blocked by API quota |

**Overall Assessment:**

Kautilya AI has successfully passed its static checks, production build verification, security hygiene scans and core automated functional evaluations.

The evaluation also identified and resolved two implementation bugs involving AI latency and zero-score handling.

Five live Gemini calibration tests remain pending due to upstream free-tier API quota exhaustion. They should be rerun before claiming complete AI evaluation coverage.

---
---

## Setup & Local Installation

### Prerequisites
- **Node.js** `v20+` (recommended `v22+`) and **npm**
- A valid **Google Gemini API Key** (`GEMINI_API_KEY`)

### 1. Clone & Install Dependencies
```bash
git clone <your-repository-url>
cd <your-repository-folder>
npm install
```

### 2. Configure Environment Variables
Create a `.env` file in the project root based on `.env.example`:
```bash
cp .env.example .env
```

Update `.env` with your Gemini API key:
```env
GEMINI_API_KEY="your_actual_gemini_api_key_here"
APP_URL="http://localhost:3000"
```

> **Security Note:** Never commit `.env` or hardcode API keys in frontend files. All Gemini requests are proxied server-side through `server.ts`.

### 3. Run in Development Mode
Starts the Express API server with Vite middleware on **http://localhost:3000**:
```bash
npm run dev
```

Verify the server is healthy:
```bash
curl http://localhost:3000/api/health
# Expected: {"status":"ok","aiConfigured":true}
```

### 4. Type-Check, Build & Run for Production
```bash
# TypeScript type-check
npm run lint

# Build production frontend bundle into dist/
npm run build

# Start production server on port 3000
NODE_ENV=production npm start
```

---

## Backend API Endpoints

All AI calls execute server-side through Express with input sanitization, schema-enforced JSON outputs, bounded LRU caching, and per-IP rate limiting:

- `GET  /api/health` — Server & AI configuration health check
- `POST /api/ai/onboarding-clarify` — Onboarding clarification questions & brief synthesis
- `POST /api/ai/prakriti-swadharma` — Prakriti-Swadharma cognitive diagnostic & Triguna scoring
- `POST /api/ai/career-recommendations` — Personalized career match recommendations
- `POST /api/ai/generate-assessment` — Adaptive role-specific skill assessment generator
- `POST /api/ai/skill-gap` — Atmabala skill gap analysis & readiness calculation
- `POST /api/ai/roadmap` — 5-phase personalised learning roadmap generator
- `POST /api/ai/projects` — Beginner/Intermediate/Advanced portfolio project generator
- `POST /api/ai/mentor` — Context-synced Kautilya AI Mentor conversation
- `POST /api/ai/interview-questions` — Targeted interview question bank generator
- `POST /api/ai/interview-evaluate` — Interview answer evaluator & mock turn driver
- `POST /api/ai/dashboard-insight` — Real-time dashboard strategic briefing
- `POST /api/ai/arena/dilemma-evaluate` — Minister's Dilemma Niti Strategy Score evaluator
- `POST /api/ai/arena/dilemma-generate` — Fresh architectural crisis scenario generator
- `POST /api/ai/arena/aptitude-generate` — 60-second Ānvīkṣikī 5-puzzle sprint generator
- `POST /api/ai/arena/yogakshema-evaluate` — Yogakshema STAR + Chanakya Niti mock evaluator
- `POST /api/ai/sutra-evaluate` — Daily Sutra Morning Clue deduction evaluator
