import React, { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Brain,
  CheckCircle2,
  Clock,
  Flame,
  Mic,
  MicOff,
  Play,
  RefreshCw,
  RotateCcw,
  Send,
  Shield,
  Sparkles,
  Swords,
  Trophy,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type {
  AptitudePuzzle,
  ArenaModuleId,
  DilemmaEvaluation,
  DilemmaScenario,
  WorkspaceState,
  YogakshemaTurn,
} from '../types';
import {
  evaluateMinistersDilemma,
  evaluateYogakshemaAnswer,
  generateAptitudeBattle,
  generateMinistersDilemma,
} from '../services/api';
import { ErrorBanner, LoadingPanel } from './shared/UIPrimitives';

interface SpeechRecognitionAlternativeLike {
  transcript: string;
}

interface SpeechRecognitionResultLike {
  isFinal: boolean;
  [index: number]: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: ArrayLike<SpeechRecognitionResultLike>;
}

interface SpeechRecognitionInstance {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

interface WindowWithSpeech extends Window {
  SpeechRecognition?: new () => SpeechRecognitionInstance;
  webkitSpeechRecognition?: new () => SpeechRecognitionInstance;
}

export interface StrategicArenaViewProps {
  workspace: WorkspaceState;
  initialModule?: ArenaModuleId;
  onRecordArenaResult: (result: {
    module: ArenaModuleId;
    score: number;
    xpEarned: number;
    title: string;
    detail: string;
  }) => void;
}

const FLAGSHIP_DILEMMA: DilemmaScenario = {
  id: 'dilemma-flash-sale-db',
  title: 'Flash-Sale Database Connection Collapse',
  timeWindowLabel: '3 minutes before collapse',
  crisisPrompt:
    'A critical microservices database is dropping connections during a flash sale. You have 3 minutes before system collapse. Choose your strategy:',
  contextMetrics: [
    'DB Pool: 99.4% saturated',
    'Collapse ETA: 3 min',
    'Peak Load: 42k req/sec',
  ],
  options: [
    {
      letter: 'A',
      headline: 'Trigger circuit breakers',
      detail: 'Saves servers, drops 10% non-essential user requests.',
      tradeoffNote: 'Protects core checkout availability at the cost of degraded recommendations & reviews.',
    },
    {
      letter: 'B',
      headline: 'Horizontally scale database nodes',
      detail: 'Takes 5 minutes, risks higher cloud cost.',
      tradeoffNote: 'Adds read/write capacity long-term, but provisioning exceeds the 3-minute collapse window.',
    },
    {
      letter: 'C',
      headline: 'Downgrade data consistency temporarily',
      detail: 'Fastest fix, risks delayed order confirmations.',
      tradeoffNote: 'Immediately relieves synchronous write locks, but risks inventory overselling or stale states.',
    },
  ],
};

const FLAGSHIP_APTITUDE_PUZZLES: AptitudePuzzle[] = [
  {
    id: 'anv-1',
    category: 'Pattern Recognition & Algorithmic Speed',
    prompt:
      'An API gateway handles 1,000 req/s on 1 core with O(n log n) request sorting per batch. If batch size doubles from 1,024 to 2,048 items, roughly what factor does work per batch multiply by?',
    options: ['1.5x', '2.2x', '4.0x', '8.0x'],
    correctIndex: 1,
    rootCauseExplanation:
      '1024 × log2(1024) = 10,240 ops; 2048 × log2(2048) = 22,528 ops. Ratio = 22,528 / 10,240 = 2.2x.',
  },
  {
    id: 'anv-2',
    category: 'Logical Deduction & Data Filtering',
    prompt:
      'Production p99 latency spiked from 120ms to 3,400ms. CPU is 18%, memory is 40%, DB query time is 12ms, and downstream payment API errors are 0%. What is the sharpest first root-cause hypothesis?',
    options: [
      'CPU-bound garbage collection pause',
      'Database missing index full-table scan',
      'Thread-pool / connection-pool exhaustion or lock contention',
      'Out-of-memory swap thrashing',
    ],
    correctIndex: 2,
    rootCauseExplanation:
      'Low CPU + low memory + fast DB queries rule out compute, OOM, and slow SQL—waiting threads blocked on pool limits or mutex locks explain high latency with idle CPU.',
  },
  {
    id: 'anv-3',
    category: 'Probability & Resource Allocation',
    prompt:
      'A Redis cache has an 80% hit rate (2ms) and a 20% miss rate hitting Postgres (52ms). What is the expected average read latency?',
    options: ['10 ms', '12 ms', '18 ms', '27 ms'],
    correctIndex: 1,
    rootCauseExplanation:
      'Expected latency = (0.8 × 2ms) + (0.2 × 52ms) = 1.6ms + 10.4ms = 12ms.',
  },
  {
    id: 'anv-4',
    category: 'Pattern Recognition & Algorithmic Speed',
    prompt:
      'A telemetry queue drains at 150 jobs/sec while incoming bursts arrive at 210 jobs/sec for 30 seconds, then drop to 90 jobs/sec. How many seconds after the burst ends will the backlog fully clear?',
    options: ['15 seconds', '20 seconds', '30 seconds', '45 seconds'],
    correctIndex: 2,
    rootCauseExplanation:
      'Backlog built = (210 − 150) × 30 = 1,800 jobs. Post-burst net drain = 150 − 90 = 60 jobs/sec. Time to clear = 1,800 / 60 = 30 seconds.',
  },
  {
    id: 'anv-5',
    category: 'Logical Deduction & Data Filtering',
    prompt:
      'Three microservices A → B → C run sequentially with independent uptime 99%, 99%, and 98%. Which single upgrade raises end-to-end availability the most?',
    options: [
      'Raise A from 99% to 99.5%',
      'Raise B from 99% to 99.5%',
      'Raise C from 98% to 99%',
      'Add logging middleware to all three',
    ],
    correctIndex: 2,
    rootCauseExplanation:
      'In a serial chain (P = A × B × C), improving the weakest bottleneck C by +1% increases overall availability by ~0.98 percentage points, nearly double the gain of raising A or B by 0.5%.',
  },
];

const YOGAKSHEMA_THEMES = [
  'Team Conflict & Stakeholder Balance',
  'Tight Deadlines & Ruthless Scope Triage',
  'Technical Trade-Offs & Ethical Ownership',
];

function getOpeningYogakshemaQuestion(targetCareer: string): string {
  return `As an aspiring ${targetCareer}, describe a time when two teammates or stakeholders strongly disagreed on a technical approach right before a critical milestone. Using the STAR method, how did you protect both the team's trust (Yogakshema) and the engineering outcome?`;
}

export default function StrategicArenaView({
  workspace,
  initialModule = 'dilemma',
  onRecordArenaResult,
}: StrategicArenaViewProps) {
  const [activeModule, setActiveModule] = useState<ArenaModuleId>(initialModule);

  useEffect(() => {
    setActiveModule(initialModule);
  }, [initialModule]);

  const stats = workspace.arenaStats ?? {
    dilemmasCompleted: 0,
    bestNitiScore: null,
    aptitudeBattlesCompleted: 0,
    bestAptitudeScore: null,
    yogakshemaCompleted: 0,
    bestYogakshemaScore: null,
    totalArenaXp: 0,
  };

  // =========================================================================
  // MODULE 1: THE MINISTER'S DILEMMA STATE
  // =========================================================================
  const [scenario, setScenario] = useState<DilemmaScenario>(FLAGSHIP_DILEMMA);
  const [seenTitles, setSeenTitles] = useState<string[]>([FLAGSHIP_DILEMMA.title]);
  const [chosenLetter, setChosenLetter] = useState<'A' | 'B' | 'C' | null>(null);
  const [contingencyNote, setContingencyNote] = useState('');
  const [dilemmaEval, setDilemmaEval] = useState<DilemmaEvaluation | null>(null);
  const [dilemmaLoading, setDilemmaLoading] = useState(false);
  const [generatingDilemma, setGeneratingDilemma] = useState(false);
  const [dilemmaError, setDilemmaError] = useState('');

  const handleEvaluateDilemma = async () => {
    if (!chosenLetter || dilemmaLoading) return;
    const opt = scenario.options.find((o) => o.letter === chosenLetter);
    if (!opt) return;

    setDilemmaLoading(true);
    setDilemmaError('');
    try {
      const result = await evaluateMinistersDilemma({
        profile: workspace.profile,
        scenarioTitle: scenario.title,
        scenarioPrompt: scenario.crisisPrompt,
        chosenOption: opt.letter,
        chosenLabel: opt.headline,
        chosenText: opt.detail,
        allOptions: scenario.options,
        studentContingency: contingencyNote.trim() || undefined,
      });
      setDilemmaEval(result);
      const xp = Math.max(30, Math.round(result.nitiStrategyScore * 1.1));
      onRecordArenaResult({
        module: 'dilemma',
        score: result.nitiStrategyScore,
        xpEarned: xp,
        title: `Minister's Dilemma: ${scenario.title}`,
        detail: `Option ${opt.letter} · Niti Strategy Score: ${result.nitiStrategyScore}/100 (${result.verdict})`,
      });
    } catch (err) {
      setDilemmaError(
        err instanceof Error ? err.message : 'Unable to evaluate strategy right now.'
      );
    } finally {
      setDilemmaLoading(false);
    }
  };

  const handleGenerateNewDilemma = async () => {
    if (generatingDilemma) return;
    setGeneratingDilemma(true);
    setDilemmaError('');
    try {
      const fresh = await generateMinistersDilemma({
        profile: workspace.profile,
        previousTitles: seenTitles,
      });
      if (!fresh?.options || fresh.options.length < 3) {
        throw new Error('Generated scenario was incomplete. Please retry.');
      }
      setScenario(fresh);
      setSeenTitles((prev) => [...prev, fresh.title].slice(-8));
      setChosenLetter(null);
      setContingencyNote('');
      setDilemmaEval(null);
    } catch (err) {
      setDilemmaError(
        err instanceof Error ? err.message : 'Unable to generate a fresh dilemma scenario.'
      );
    } finally {
      setGeneratingDilemma(false);
    }
  };

  // =========================================================================
  // MODULE 2: ANVIKSHIKI LOGIC & APTITUDE BATTLE (60s TIMER)
  // =========================================================================
  const [battleTitle, setBattleTitle] = useState('Ānvīkṣikī Root-Cause & Agility Sprint');
  const [puzzles, setPuzzles] = useState<AptitudePuzzle[]>(FLAGSHIP_APTITUDE_PUZZLES);
  const [battlePhase, setBattlePhase] = useState<'ready' | 'running' | 'finished'>('ready');
  const [timeLeft, setTimeLeft] = useState(60);
  const [currentPuzzleIdx, setCurrentPuzzleIdx] = useState(0);
  const [battleAnswers, setBattleAnswers] = useState<Record<string, number>>({});
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [generatingBattle, setGeneratingBattle] = useState(false);
  const [battleError, setBattleError] = useState('');
  const battleLoggedRef = useRef(false);

  const finalizeBattle = (finalAnswers: Record<string, number>, secondsRemaining: number) => {
    setBattlePhase('finished');
    if (battleLoggedRef.current) return;
    battleLoggedRef.current = true;

    const total = puzzles.length;
    const correctCount = puzzles.filter((p) => finalAnswers[p.id] === p.correctIndex).length;
    const accuracy = total > 0 ? Math.round((correctCount / total) * 100) : 0;
    const speedBonus = correctCount > 0 ? Math.min(20, Math.round(secondsRemaining * 0.35)) : 0;
    const finalScore = Math.min(100, Math.round(accuracy * 0.85 + speedBonus * 0.75));
    const xp = Math.max(20, correctCount * 22 + speedBonus);

    onRecordArenaResult({
      module: 'aptitude',
      score: finalScore,
      xpEarned: xp,
      title: `Ānvīkṣikī Battle: ${battleTitle}`,
      detail: `${correctCount}/${total} solved · ${60 - secondsRemaining}s elapsed · Score ${finalScore}/100`,
    });
  };

  useEffect(() => {
    if (battlePhase !== 'running') return;
    const timer = window.setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(timer);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [battlePhase]);

  useEffect(() => {
    if (battlePhase === 'running' && timeLeft === 0) {
      finalizeBattle(battleAnswers, 0);
    }
  }, [battlePhase, timeLeft]);

  const handleStartBattle = () => {
    battleLoggedRef.current = false;
    setBattleAnswers({});
    setCurrentPuzzleIdx(0);
    setStreak(0);
    setBestStreak(0);
    setTimeLeft(60);
    setBattleError('');
    setBattlePhase('running');
  };

  const handleAnswerPuzzle = (optionIdx: number) => {
    if (battlePhase !== 'running') return;
    const puzzle = puzzles[currentPuzzleIdx];
    if (!puzzle) return;

    const nextAnswers = { ...battleAnswers, [puzzle.id]: optionIdx };
    setBattleAnswers(nextAnswers);

    if (optionIdx === puzzle.correctIndex) {
      const nextStreak = streak + 1;
      setStreak(nextStreak);
      setBestStreak((prev) => Math.max(prev, nextStreak));
    } else {
      setStreak(0);
    }

    if (currentPuzzleIdx + 1 >= puzzles.length) {
      finalizeBattle(nextAnswers, timeLeft);
    } else {
      setCurrentPuzzleIdx((i) => i + 1);
    }
  };

  const handleGenerateFreshBattle = async () => {
    if (generatingBattle) return;
    setGeneratingBattle(true);
    setBattleError('');
    try {
      const res = await generateAptitudeBattle({
        profile: workspace.profile,
        difficulty: workspace.profile.experienceLevel,
      });
      setBattleTitle(res.battleTitle || 'Ānvīkṣikī AI Rapid-Fire Set');
      setPuzzles(res.puzzles);
      setBattlePhase('ready');
      setTimeLeft(60);
      setBattleAnswers({});
      setCurrentPuzzleIdx(0);
    } catch (err) {
      setBattleError(
        err instanceof Error ? err.message : 'Unable to generate a fresh aptitude battle set.'
      );
    } finally {
      setGeneratingBattle(false);
    }
  };

  // =========================================================================
  // MODULE 3: KAUTILYA AI MOCK INTERVIEWER (YOGAKSHEMA · 3-Q VOICE OR TEXT)
  // =========================================================================
  const [yogaActive, setYogaActive] = useState(false);
  const [yogaQuestion, setYogaQuestion] = useState(() =>
    getOpeningYogakshemaQuestion(workspace.profile.targetCareer)
  );
  const [yogaAnswer, setYogaAnswer] = useState('');
  const [yogaInputMode, setYogaInputMode] = useState<'text' | 'voice'>('text');
  const [yogaTurns, setYogaTurns] = useState<YogakshemaTurn[]>([]);
  const [yogaLoading, setYogaLoading] = useState(false);
  const [yogaError, setYogaError] = useState('');
  const [yogaFinished, setYogaFinished] = useState(false);

  // Voice Dictation (Web Speech API) + Speech Synthesis
  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);
  const [isListening, setIsListening] = useState(false);
  const [voiceError, setVoiceError] = useState('');
  const [autoSpeak, setAutoSpeak] = useState(false);

  const speechSupported =
    typeof window !== 'undefined' &&
    Boolean(
      (window as WindowWithSpeech).SpeechRecognition ||
        (window as WindowWithSpeech).webkitSpeechRecognition
    );
  const ttsSupported = typeof window !== 'undefined' && 'speechSynthesis' in window;

  const speakText = (text: string) => {
    if (!ttsSupported) return;
    try {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.rate = 0.98;
      window.speechSynthesis.speak(utterance);
    } catch {
      // ignore speech synthesis issues
    }
  };

  const stopListening = () => {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // ignore stop errors
      }
      recognitionRef.current = null;
    }
    setIsListening(false);
  };

  useEffect(() => {
    return () => {
      stopListening();
      if (ttsSupported) {
        try {
          window.speechSynthesis.cancel();
        } catch {
          // ignore
        }
      }
    };
  }, []);

  const toggleVoiceDictation = () => {
    if (isListening) {
      stopListening();
      return;
    }
    setVoiceError('');
    const SpeechCtor =
      (window as WindowWithSpeech).SpeechRecognition ||
      (window as WindowWithSpeech).webkitSpeechRecognition;

    if (!SpeechCtor) {
      setVoiceError(
        'Voice dictation is not supported in this browser. You can type your STAR response directly below.'
      );
      return;
    }

    try {
      const recognition = new SpeechCtor();
      recognition.continuous = true;
      recognition.interimResults = false;
      recognition.lang = 'en-US';

      recognition.onresult = (event) => {
        let appended = '';
        for (let i = event.resultIndex; i < event.results.length; i += 1) {
          if (event.results[i].isFinal) {
            appended += `${event.results[i][0].transcript} `;
          }
        }
        if (appended.trim()) {
          setYogaInputMode('voice');
          setYogaAnswer((prev) => (prev ? `${prev.trim()} ${appended.trim()}` : appended.trim()));
        }
      };

      recognition.onerror = (evt) => {
        setVoiceError(
          evt.error === 'not-allowed'
            ? 'Microphone permission was denied. Enable microphone access or type your answer below.'
            : `Voice input paused (${evt.error}). You can retry or continue typing.`
        );
        setIsListening(false);
      };

      recognition.onend = () => {
        setIsListening(false);
      };

      recognitionRef.current = recognition;
      recognition.start();
      setIsListening(true);
    } catch {
      setVoiceError('Unable to start microphone input. Please type your response below.');
      setIsListening(false);
    }
  };

  const handleStartYogakshema = () => {
    stopListening();
    const opening = getOpeningYogakshemaQuestion(workspace.profile.targetCareer);
    setYogaQuestion(opening);
    setYogaTurns([]);
    setYogaAnswer('');
    setYogaInputMode('text');
    setYogaError('');
    setVoiceError('');
    setYogaFinished(false);
    setYogaActive(true);
    if (autoSpeak) {
      speakText(opening);
    }
  };

  const handleSubmitYogakshemaTurn = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = yogaAnswer.trim();
    if (!trimmed || yogaLoading) return;
    stopListening();

    const turnNumber = yogaTurns.length + 1;
    const theme = YOGAKSHEMA_THEMES[turnNumber - 1] || YOGAKSHEMA_THEMES[0];

    setYogaLoading(true);
    setYogaError('');
    try {
      const evalRes = await evaluateYogakshemaAnswer({
        profile: workspace.profile,
        turnNumber,
        theme,
        question: yogaQuestion,
        studentAnswer: trimmed,
      });

      const nextTurns: YogakshemaTurn[] = [
        ...yogaTurns,
        {
          turnNumber,
          theme,
          question: yogaQuestion,
          answer: trimmed,
          inputMode: yogaInputMode,
          evaluation: evalRes,
        },
      ];
      setYogaTurns(nextTurns);
      setYogaAnswer('');
      setYogaInputMode('text');

      if (turnNumber >= 3) {
        setYogaFinished(true);
        const avg = Math.round(
          nextTurns.reduce((sum, t) => sum + t.evaluation.overallScore, 0) / nextTurns.length
        );
        onRecordArenaResult({
          module: 'yogakshema',
          score: avg,
          xpEarned: Math.max(50, Math.round(avg * 1.4)),
          title: `Yogakshema 3-Q Mock (${workspace.profile.targetCareer})`,
          detail: `STAR + Chanakya Niti Average: ${avg}/100 across 3 scenarios`,
        });
      } else {
        const nextQ =
          evalRes.nextQuestion ||
          `Tell me about a time you faced an impossible deadline on a ${workspace.profile.targetCareer} deliverable. How did you triage scope without burning out your team?`;
        setYogaQuestion(nextQ);
        if (autoSpeak) {
          speakText(nextQ);
        }
      }
    } catch (err) {
      setYogaError(
        err instanceof Error ? err.message : 'Unable to evaluate your response. Please retry.'
      );
    } finally {
      setYogaLoading(false);
    }
  };

  const battleCorrectCount = puzzles.filter((p) => battleAnswers[p.id] === p.correctIndex).length;
  const battleAccuracy =
    puzzles.length > 0 ? Math.round((battleCorrectCount / puzzles.length) * 100) : 0;
  const yogaAverage =
    yogaTurns.length > 0
      ? Math.round(yogaTurns.reduce((sum, t) => sum + t.evaluation.overallScore, 0) / yogaTurns.length)
      : 0;

  return (
    <div className="space-y-8">
      {/* Executive Strategic Arena Header */}
      <section className="bg-[#101827] text-white rounded-xl p-6 sm:p-8">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="max-w-3xl">
            <div className="text-xs font-semibold text-[#E5A13A]">
              Karmaramah · Ānvīkṣikī · Yogakshema
            </div>
            <h1 className="font-serif text-2xl sm:text-3xl font-semibold text-white mt-2">
              The Strategic Arena
            </h1>
            <p className="text-sm text-white/75 mt-2 leading-relaxed">
              Three gamified interview simulations built on Acharya Chanakya&rsquo;s statecraft:
              resolve high-stakes architecture crises, sprint through 60-second root-cause logic
              battles, and defend leadership trade-offs using the STAR method framed around
              Chanakya Niti.
            </p>
          </div>

          {/* Arena Mastery Telemetry Strip */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-4 lg:pt-0 border-t lg:border-t-0 border-white/10 shrink-0">
            <div>
              <div className="text-[11px] text-white/55">Arena XP</div>
              <div className="font-mono text-xl font-semibold text-[#E5A13A] tabular-nums mt-0.5">
                {stats.totalArenaXp}
              </div>
            </div>
            <div>
              <div className="text-[11px] text-white/55">Best Niti Score</div>
              <div className="font-mono text-xl font-semibold text-white tabular-nums mt-0.5">
                {stats.bestNitiScore !== null ? `${stats.bestNitiScore}` : '—'}
              </div>
            </div>
            <div>
              <div className="text-[11px] text-white/55">Ānvīkṣikī Best</div>
              <div className="font-mono text-xl font-semibold text-white tabular-nums mt-0.5">
                {stats.bestAptitudeScore !== null ? `${stats.bestAptitudeScore}%` : '—'}
              </div>
            </div>
            <div>
              <div className="text-[11px] text-white/55">Yogakshema Best</div>
              <div className="font-mono text-xl font-semibold text-white tabular-nums mt-0.5">
                {stats.bestYogakshemaScore !== null ? `${stats.bestYogakshemaScore}` : '—'}
              </div>
            </div>
          </div>
        </div>

        {/* Interactive 3-Module Segmented Navigation Bar */}
        <div className="mt-7 pt-5 border-t border-white/10 grid grid-cols-1 md:grid-cols-3 gap-3">
          {(
            [
              {
                id: 'dilemma',
                num: '01',
                title: "The Minister's Dilemma",
                sub: 'System Design & Trade-Off Game · Karmaramah',
                icon: Shield,
              },
              {
                id: 'aptitude',
                num: '02',
                title: 'Ānvīkṣikī Logic Battle',
                sub: '60-Second Mental Agility & Root Cause',
                icon: Brain,
              },
              {
                id: 'yogakshema',
                num: '03',
                title: 'Kautilya AI Mock Interviewer',
                sub: '3-Q Voice/Text STAR · Yogakshema',
                icon: Mic,
              },
            ] as const
          ).map((mod) => {
            const Icon = mod.icon;
            const active = activeModule === mod.id;
            return (
              <button
                key={mod.id}
                type="button"
                onClick={() => setActiveModule(mod.id)}
                className={`text-left p-4 rounded-xl border transition-colors cursor-pointer ${
                  active
                    ? 'bg-white text-[#101827] border-[#E5A13A]'
                    : 'bg-white/[0.04] text-white border-white/12 hover:border-[#E5A13A]/60'
                }`}
              >
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span
                    className={`font-mono font-semibold ${
                      active ? 'text-[#C27D16]' : 'text-[#E5A13A]'
                    }`}
                  >
                    Module {mod.num}
                  </span>
                  <Icon
                    className={`w-4 h-4 ${active ? 'text-[#101827]' : 'text-white/60'}`}
                  />
                </div>
                <div className="font-serif text-base font-semibold mt-1.5">{mod.title}</div>
                <div
                  className={`text-[11px] mt-0.5 ${
                    active ? 'text-[#788092]' : 'text-white/60'
                  }`}
                >
                  {mod.sub}
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* ===================================================================== */}
      {/* MODULE 1: THE MINISTER'S DILEMMA                                      */}
      {/* ===================================================================== */}
      {activeModule === 'dilemma' && (
        <div className="space-y-6">
          <section className="bg-white rounded-xl border border-[#172033]/10 p-6 sm:p-7 space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-5 border-b border-[#172033]/8">
              <div>
                <div className="text-xs font-semibold text-[#C27D16]">
                  Inspired by Kautilya&rsquo;s 5-Step Deliberation Formula (Karmaramah)
                </div>
                <h2 className="font-serif text-xl sm:text-2xl font-semibold text-[#101827] mt-1">
                  {scenario.title}
                </h2>
                <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-mono text-[#788092] tabular-nums">
                  <span className="text-[#D85C5C] font-semibold">
                    Window: {scenario.timeWindowLabel}
                  </span>
                  {scenario.contextMetrics.map((m, idx) => (
                    <React.Fragment key={idx}>
                      <span aria-hidden="true">·</span>
                      <span>{m}</span>
                    </React.Fragment>
                  ))}
                </div>
              </div>

              <button
                type="button"
                disabled={generatingDilemma || dilemmaLoading}
                onClick={handleGenerateNewDilemma}
                className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-[#101827] bg-[#F8F8F6] hover:bg-[#172033]/5 border border-[#172033]/15 disabled:opacity-50 rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
              >
                <RefreshCw className={`w-3.5 h-3.5 text-[#C27D16] ${generatingDilemma ? 'animate-spin' : ''}`} />
                {generatingDilemma ? 'Generating Crisis...' : 'New AI Crisis Scenario'}
              </button>
            </div>

            {generatingDilemma ? (
              <LoadingPanel
                title="Constructing a New Production Architecture Dilemma..."
                subtitle={`Tailoring a realistic Plan A to Plan Z system trade-off crisis for ${workspace.profile.targetCareer}.`}
              />
            ) : (
              <>
                <div className="rounded-xl bg-[#101827] text-white p-5 sm:p-6">
                  <div className="text-xs font-semibold text-[#E5A13A] mb-1.5">
                    Live Incident Briefing
                  </div>
                  <p className="font-serif text-lg sm:text-xl font-medium leading-snug text-white">
                    &ldquo;{scenario.crisisPrompt}&rdquo;
                  </p>
                </div>

                {/* Strategy Options A / B / C */}
                <div className="grid grid-cols-1 gap-3">
                  {scenario.options.map((opt) => {
                    const isSelected = chosenLetter === opt.letter;
                    return (
                      <button
                        key={opt.letter}
                        type="button"
                        disabled={dilemmaLoading}
                        onClick={() => setChosenLetter(opt.letter)}
                        className={`w-full text-left p-4 sm:p-5 rounded-xl border transition-colors flex items-start gap-4 cursor-pointer ${
                          isSelected
                            ? 'bg-[#101827] text-white border-[#D99A32]'
                            : 'bg-[#F8F8F6] text-[#101827] border-[#172033]/12 hover:border-[#D99A32]'
                        }`}
                      >
                        <span
                          className={`font-mono text-xs font-semibold w-7 h-7 rounded-md flex items-center justify-center shrink-0 mt-0.5 ${
                            isSelected
                              ? 'bg-[#E5A13A] text-[#101827]'
                              : 'bg-white text-[#101827] border border-[#172033]/15'
                          }`}
                        >
                          {opt.letter}
                        </span>
                        <div className="min-w-0 flex-1">
                          <div className="text-sm sm:text-base font-semibold leading-snug">
                            Option {opt.letter}: {opt.headline}
                          </div>
                          <div
                            className={`text-xs sm:text-sm mt-1 ${
                              isSelected ? 'text-white/85' : 'text-[#202A3A]'
                            }`}
                          >
                            {opt.detail}
                          </div>
                          <div
                            className={`text-[11px] mt-1.5 ${
                              isSelected ? 'text-[#E5A13A]' : 'text-[#788092]'
                            }`}
                          >
                            Trade-off: {opt.tradeoffNote}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>

                {/* Optional Contingency Note */}
                <div>
                  <label
                    htmlFor="dilemma-contingency"
                    className="block text-xs font-semibold text-[#101827]"
                  >
                    Optional Plan B / Contingency Safeguard (boosts Karmaramah deliberation depth)
                  </label>
                  <input
                    id="dilemma-contingency"
                    type="text"
                    maxLength={600}
                    value={contingencyNote}
                    onChange={(e) => setContingencyNote(e.target.value)}
                    placeholder="e.g., Immediately shed non-checkout endpoints while pre-warming read replicas and enabling request jitter..."
                    className="mt-2 w-full px-4 py-2.5 text-sm bg-[#F8F8F6] border border-[#172033]/15 rounded-lg focus:outline-none focus:border-[#D99A32] focus:bg-white"
                  />
                </div>

                {dilemmaError && (
                  <ErrorBanner message={dilemmaError} onRetry={handleEvaluateDilemma} />
                )}

                <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
                  <p className="text-xs text-[#788092]">
                    Kautilya evaluates System Architecture Logic, time-window feasibility, and missed edge cases.
                  </p>
                  <button
                    type="button"
                    disabled={!chosenLetter || dilemmaLoading}
                    onClick={handleEvaluateDilemma}
                    className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold text-white bg-[#172033] hover:bg-[#101827] disabled:opacity-45 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {dilemmaLoading ? (
                      <>
                        <RefreshCw className="w-4 h-4 text-[#E5A13A] animate-spin" />
                        Calculating Niti Strategy Score...
                      </>
                    ) : (
                      <>
                        <Sparkles className="w-4 h-4 text-[#E5A13A]" />
                        Evaluate Strategy &amp; Get Niti Score
                      </>
                    )}
                  </button>
                </div>
              </>
            )}
          </section>

          {/* Niti Strategy Score & Karmaramah Debrief */}
          {dilemmaEval && (
            <section className="bg-white rounded-xl border border-[#172033]/10 p-6 sm:p-7 space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-[#172033]/8">
                <div>
                  <div className="text-xs font-semibold text-[#C27D16]">
                    Kautilya AI System Architecture Audit
                  </div>
                  <h3 className="font-serif text-xl sm:text-2xl font-semibold text-[#101827] mt-1">
                    Niti Verdict: {dilemmaEval.verdict}
                  </h3>
                </div>
                <div className="text-left sm:text-right">
                  <div className="text-[11px] text-[#788092]">Niti Strategy Score</div>
                  <div
                    className={`font-mono text-3xl font-semibold tabular-nums ${
                      dilemmaEval.nitiStrategyScore >= 80
                        ? 'text-[#269B72]'
                        : dilemmaEval.nitiStrategyScore >= 60
                        ? 'text-[#C27D16]'
                        : 'text-[#D85C5C]'
                    }`}
                  >
                    {dilemmaEval.nitiStrategyScore}
                    <span className="text-base text-[#788092]">/100</span>
                  </div>
                </div>
              </div>

              <p className="text-sm text-[#202A3A] leading-relaxed">
                {dilemmaEval.architectureAnalysis}
              </p>

              {/* Karmaramah 3-Pillar Deliberation Row */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-5 py-5 border-y border-[#172033]/8 text-xs">
                <div>
                  <div className="font-semibold text-[#101827]">01 · Objective Alignment</div>
                  <p className="text-[#788092] leading-relaxed mt-1">
                    {dilemmaEval.karmaramahBreakdown.objectiveAlignment}
                  </p>
                </div>
                <div>
                  <div className="font-semibold text-[#101827]">02 · Resource Allocation</div>
                  <p className="text-[#788092] leading-relaxed mt-1">
                    {dilemmaEval.karmaramahBreakdown.resourceAllocation}
                  </p>
                </div>
                <div>
                  <div className="font-semibold text-[#101827]">03 · Contingency Readiness</div>
                  <p className="text-[#788092] leading-relaxed mt-1">
                    {dilemmaEval.karmaramahBreakdown.contingencyReadiness}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-xs">
                <div>
                  <div className="flex items-center gap-1.5 font-semibold text-[#D85C5C] mb-2">
                    <AlertTriangle className="w-4 h-4 shrink-0" />
                    <span>Edge Cases Missed</span>
                  </div>
                  <ul className="space-y-2 text-[#202A3A]">
                    {dilemmaEval.missedEdgeCases.map((edge, idx) => (
                      <li key={idx} className="flex items-start gap-2 leading-relaxed">
                        <span className="font-mono text-[#D85C5C] font-semibold">0{idx + 1}</span>
                        <span>{edge}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="space-y-4">
                  <div>
                    <div className="font-semibold text-[#101827] mb-1">
                      Plan B → Plan Z Contingency Sequence
                    </div>
                    <p className="text-[#202A3A] leading-relaxed">{dilemmaEval.planBContingency}</p>
                  </div>
                  <div className="pt-3 border-t border-[#172033]/8">
                    <div className="font-semibold text-[#269B72] mb-1">
                      Principal Architect Synthesis
                    </div>
                    <p className="text-[#788092] leading-relaxed">
                      {dilemmaEval.optimalTradeoffSummary}
                    </p>
                  </div>
                </div>
              </div>
            </section>
          )}
        </div>
      )}

      {/* ===================================================================== */}
      {/* MODULE 2: ANVIKSHIKI LOGIC & APTITUDE BATTLE (60-SECOND SPRINT)       */}
      {/* ===================================================================== */}
      {activeModule === 'aptitude' && (
        <section className="bg-white rounded-xl border border-[#172033]/10 p-6 sm:p-7 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-[#172033]/8">
            <div>
              <div className="text-xs font-semibold text-[#C27D16]">
                Inspired by Ānvīkṣikī Micro-Thinking · Symptom to Root-Cause Diagnosis
              </div>
              <h2 className="font-serif text-xl sm:text-2xl font-semibold text-[#101827] mt-1">
                {battleTitle}
              </h2>
              <p className="text-xs text-[#788092] mt-1">
                Pattern Recognition &amp; Algorithmic Speed · Logical Deduction &amp; Data Filtering ·
                Probability &amp; Resource Allocation
              </p>
            </div>

            {battlePhase !== 'running' && (
              <button
                type="button"
                disabled={generatingBattle}
                onClick={handleGenerateFreshBattle}
                className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-[#101827] bg-[#F8F8F6] hover:bg-[#172033]/5 border border-[#172033]/15 disabled:opacity-50 rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
              >
                <RefreshCw className={`w-3.5 h-3.5 text-[#C27D16] ${generatingBattle ? 'animate-spin' : ''}`} />
                {generatingBattle ? 'Generating 5 AI Puzzles...' : 'Generate Fresh AI Battle Set'}
              </button>
            )}
          </div>

          {battleError && (
            <ErrorBanner message={battleError} onRetry={handleGenerateFreshBattle} />
          )}

          {generatingBattle ? (
            <LoadingPanel
              title="Forging a 60-Second Ānvīkṣikī Logic Set..."
              subtitle={`Calibrating 5 rapid-fire deduction, algorithmic speed, and probability puzzles for ${workspace.profile.targetCareer}.`}
            />
          ) : battlePhase === 'ready' ? (
            <div className="rounded-xl bg-[#101827] text-white p-7 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
              <div className="max-w-2xl">
                <div className="flex items-center gap-3 font-mono text-xs text-[#E5A13A]">
                  <span>60 SECONDS</span>
                  <span aria-hidden="true">·</span>
                  <span>{puzzles.length} RAPID PUZZLES</span>
                  <span aria-hidden="true">·</span>
                  <span>ZERO HINTS</span>
                </div>
                <h3 className="font-serif text-2xl font-semibold text-white mt-2">
                  Ready to Test Your Diagnostic Speed?
                </h3>
                <p className="text-sm text-white/75 mt-2 leading-relaxed">
                  The 60-second clock begins the moment you start. Every correct diagnosis builds
                  your streak and earns speed-weighted Arena XP. Full symptom-to-root-cause
                  explanations unlock immediately after the sprint.
                </p>
              </div>
              <button
                type="button"
                onClick={handleStartBattle}
                className="inline-flex items-center justify-center gap-2 px-6 py-3.5 text-sm font-semibold text-[#101827] bg-[#E5A13A] hover:bg-[#D99A32] rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Play className="w-4 h-4" />
                Start 60-Second Battle
              </button>
            </div>
          ) : battlePhase === 'running' ? (
            (() => {
              const current = puzzles[currentPuzzleIdx];
              const urgent = timeLeft <= 15;
              const pctTime = Math.max(0, Math.min(100, (timeLeft / 60) * 100));
              return (
                <div className="space-y-6">
                  {/* Live Countdown & Streak Bar */}
                  <div className="space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
                      <span className="font-mono font-semibold text-[#101827] tabular-nums">
                        Puzzle 0{currentPuzzleIdx + 1} / 0{puzzles.length} ·{' '}
                        <span className="text-[#C27D16]">{current.category}</span>
                      </span>
                      <div className="flex items-center gap-4 font-mono tabular-nums">
                        <span className="inline-flex items-center gap-1 text-[#C27D16] font-semibold">
                          <Flame className="w-3.5 h-3.5" />
                          Streak: {streak}
                        </span>
                        <span
                          className={`inline-flex items-center gap-1.5 font-semibold text-sm ${
                            urgent ? 'text-[#D85C5C]' : 'text-[#101827]'
                          }`}
                        >
                          <Clock className="w-4 h-4" />
                          {String(timeLeft).padStart(2, '0')}s
                        </span>
                      </div>
                    </div>

                    <div className="h-2 bg-[#172033]/8 rounded-full overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all duration-1000 ease-linear"
                        style={{
                          width: `${pctTime}%`,
                          backgroundColor: urgent ? '#D85C5C' : '#D99A32',
                        }}
                      />
                    </div>
                  </div>

                  {/* Active Puzzle Prompt */}
                  <div className="rounded-xl bg-[#F8F8F6] border border-[#172033]/10 p-6">
                    <h3 className="font-serif text-lg sm:text-xl font-semibold text-[#101827] leading-snug">
                      {current.prompt}
                    </h3>

                    <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {current.options.map((opt, idx) => (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => handleAnswerPuzzle(idx)}
                          className="text-left p-4 rounded-xl bg-white border border-[#172033]/15 hover:border-[#D99A32] hover:bg-[#101827] hover:text-white transition-colors flex items-start gap-3 group cursor-pointer"
                        >
                          <span className="font-mono text-xs font-semibold w-6 h-6 rounded-md bg-[#F8F8F6] text-[#101827] group-hover:bg-[#E5A13A] flex items-center justify-center shrink-0">
                            {String.fromCharCode(65 + idx)}
                          </span>
                          <span className="text-sm font-medium leading-snug">{opt}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              );
            })()
          ) : (
            /* Finished Debrief */
            <div className="space-y-6">
              <div className="rounded-xl bg-[#101827] text-white p-6 sm:p-7 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
                <div>
                  <div className="text-xs font-semibold text-[#E5A13A]">
                    Sprint Complete · Logged to Strategic Arena
                  </div>
                  <h3 className="font-serif text-2xl font-semibold text-white mt-1">
                    {battleCorrectCount} / {puzzles.length} Root Causes Solved ({battleAccuracy}%)
                  </h3>
                  <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-mono text-white/75 tabular-nums">
                    <span>Time Used: {60 - timeLeft}s / 60s</span>
                    <span aria-hidden="true">·</span>
                    <span>Best Streak: {bestStreak}</span>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-3 shrink-0">
                  <button
                    type="button"
                    onClick={handleStartBattle}
                    className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-white border border-white/20 hover:border-[#E5A13A] rounded-lg cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    Replay Sprint
                  </button>
                  <button
                    type="button"
                    onClick={handleGenerateFreshBattle}
                    className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-[#101827] bg-[#E5A13A] hover:bg-[#D99A32] rounded-lg cursor-pointer"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    New AI Puzzle Set
                  </button>
                </div>
              </div>

              {/* Root-Cause Breakdown */}
              <div className="divide-y divide-[#172033]/8">
                {puzzles.map((p, idx) => {
                  const chosen = battleAnswers[p.id];
                  const isCorrect = chosen === p.correctIndex;
                  const unanswered = chosen === undefined;
                  return (
                    <div key={p.id} className="py-4 first:pt-0 last:pb-0 space-y-1.5">
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                        <span className="font-mono font-semibold text-[#788092]">
                          0{idx + 1} · {p.category}
                        </span>
                        <span
                          className={`font-semibold ${
                            isCorrect
                              ? 'text-[#269B72]'
                              : unanswered
                              ? 'text-[#788092]'
                              : 'text-[#D85C5C]'
                          }`}
                        >
                          {isCorrect ? 'Diagnosed Correctly' : unanswered ? 'Timed Out' : 'Missed'}
                        </span>
                      </div>
                      <div className="text-sm font-semibold text-[#101827]">{p.prompt}</div>
                      <div className="text-xs text-[#202A3A]">
                        <span className="font-semibold text-[#269B72]">Correct Answer: </span>
                        {p.options[p.correctIndex]}
                        {!isCorrect && !unanswered && (
                          <span className="text-[#D85C5C] ml-3">
                            (Your pick: {p.options[chosen]})
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-[#788092] leading-relaxed">
                        <strong className="text-[#101827]">Symptom → Diagnosis: </strong>
                        {p.rootCauseExplanation}
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </section>
      )}

      {/* ===================================================================== */}
      {/* MODULE 3: KAUTILYA AI MOCK INTERVIEWER (YOGAKSHEMA · 3-Q VOICE/TEXT)  */}
      {/* ===================================================================== */}
      {activeModule === 'yogakshema' && (
        <section className="space-y-6">
          <div className="bg-white rounded-xl border border-[#172033]/10 p-6 sm:p-7 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-4 border-b border-[#172033]/8">
              <div>
                <div className="text-xs font-semibold text-[#C27D16]">
                  Inspired by Chanakya&rsquo;s Yogakshema · Welfare, Balance &amp; Leadership Ethics
                </div>
                <h2 className="font-serif text-xl sm:text-2xl font-semibold text-[#101827] mt-1">
                  3-Question Voice or Text STAR Interview
                </h2>
                <p className="text-xs text-[#788092] mt-1">
                  Evaluates how you navigate team conflicts, tight deadlines, and technical
                  trade-offs using the STAR Method framed around Chanakya Niti.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                {ttsSupported && (
                  <button
                    type="button"
                    onClick={() => setAutoSpeak((v) => !v)}
                    className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg border transition-colors cursor-pointer ${
                      autoSpeak
                        ? 'bg-[#101827] text-white border-[#101827]'
                        : 'bg-[#F8F8F6] text-[#202A3A] border-[#172033]/15'
                    }`}
                  >
                    {autoSpeak ? <Volume2 className="w-3.5 h-3.5 text-[#E5A13A]" /> : <VolumeX className="w-3.5 h-3.5" />}
                    {autoSpeak ? 'Voice Readout On' : 'Voice Readout Off'}
                  </button>
                )}

                {yogaActive && (
                  <button
                    type="button"
                    onClick={handleStartYogakshema}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#101827] bg-[#F8F8F6] hover:bg-[#172033]/5 border border-[#172033]/15 rounded-lg cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    Restart 3-Q Session
                  </button>
                )}
              </div>
            </div>

            {!yogaActive ? (
              <div className="rounded-xl bg-[#101827] text-white p-7 sm:p-8 space-y-5">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs pb-5 border-b border-white/10">
                  {YOGAKSHEMA_THEMES.map((theme, idx) => (
                    <div key={theme}>
                      <span className="font-mono text-[#E5A13A] font-semibold">Question 0{idx + 1}</span>
                      <div className="text-sm font-semibold text-white mt-1">{theme}</div>
                    </div>
                  ))}
                </div>

                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="text-xs text-white/75 max-w-xl leading-relaxed">
                    Answer via <strong className="text-white">live microphone voice dictation</strong>{' '}
                    or <strong className="text-white">structured text</strong>. Kautilya scores all
                    four STAR axes (Situation, Task, Action, Result) plus Yogakshema leadership
                    balance after every turn.
                  </div>
                  <button
                    type="button"
                    onClick={handleStartYogakshema}
                    className="inline-flex items-center justify-center gap-2 px-6 py-3 text-sm font-semibold text-[#101827] bg-[#E5A13A] hover:bg-[#D99A32] rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Begin 3-Question Interview
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-5">
                {/* Completed Turns */}
                {yogaTurns.map((turn) => (
                  <article
                    key={turn.turnNumber}
                    className="rounded-xl border border-[#172033]/12 bg-[#F8F8F6] p-5 sm:p-6 space-y-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <span className="font-mono font-semibold text-[#101827]">
                        Turn 0{turn.turnNumber}/03 · {turn.theme} · {turn.inputMode === 'voice' ? 'Voice Input' : 'Text Input'}
                      </span>
                      <span className="font-mono font-semibold text-[#C27D16] tabular-nums">
                        {turn.evaluation.overallScore}/100 · {turn.evaluation.verdict}
                      </span>
                    </div>

                    <div className="text-sm font-semibold text-[#101827]">{turn.question}</div>

                    <div className="rounded-lg bg-white border border-[#172033]/8 p-3.5 text-xs text-[#202A3A] leading-relaxed">
                      <span className="font-semibold text-[#788092] block mb-1">Your Response</span>
                      {turn.answer}
                    </div>

                    {/* STAR 4-Axis Score Strip */}
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1">
                      {(
                        [
                          { label: 'Situation', score: turn.evaluation.starScores.situation },
                          { label: 'Task', score: turn.evaluation.starScores.task },
                          { label: 'Action', score: turn.evaluation.starScores.action },
                          { label: 'Result', score: turn.evaluation.starScores.result },
                        ] as const
                      ).map((axis) => (
                        <div key={axis.label} className="bg-white rounded-lg border border-[#172033]/8 p-3">
                          <div className="flex items-center justify-between text-[11px]">
                            <span className="text-[#788092] font-medium">{axis.label}</span>
                            <span className="font-mono font-semibold text-[#101827] tabular-nums">
                              {axis.score}
                            </span>
                          </div>
                          <div className="mt-1.5 h-1.5 bg-[#172033]/8 rounded-full overflow-hidden">
                            <div
                              className="h-full rounded-full"
                              style={{
                                width: `${axis.score}%`,
                                backgroundColor: axis.score >= 75 ? '#269B72' : '#D99A32',
                              }}
                            />
                          </div>
                        </div>
                      ))}
                    </div>

                    <div className="text-xs text-[#202A3A] leading-relaxed">
                      <strong className="text-[#101827]">Yogakshema Ethics &amp; Balance: </strong>
                      {turn.evaluation.yogakshemaInsight}
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs pt-2 border-t border-[#172033]/8">
                      <div>
                        <div className="font-semibold text-[#269B72] mb-1">Strengths</div>
                        <ul className="space-y-1 text-[#202A3A]">
                          {turn.evaluation.strengths.map((s, i) => (
                            <li key={i} className="flex items-start gap-1.5">
                              <CheckCircle2 className="w-3.5 h-3.5 text-[#269B72] shrink-0 mt-0.5" />
                              <span>{s}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                      <div>
                        <div className="font-semibold text-[#D85C5C] mb-1">Blindspots</div>
                        <ul className="space-y-1 text-[#202A3A]">
                          {turn.evaluation.blindspots.map((b, i) => (
                            <li key={i} className="flex items-start gap-1.5">
                              <AlertTriangle className="w-3.5 h-3.5 text-[#D85C5C] shrink-0 mt-0.5" />
                              <span>{b}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    </div>

                    <div className="pt-2 border-t border-[#172033]/8 text-xs">
                      <div className="font-semibold text-[#C27D16] mb-1">
                        Chanakya Niti STAR Reframe
                      </div>
                      <p className="text-[#202A3A] leading-relaxed">
                        {turn.evaluation.chanakyaReframe}
                      </p>
                    </div>
                  </article>
                ))}

                {/* Active Turn Composer OR Completion Banner */}
                {yogaFinished ? (
                  <div className="rounded-xl bg-[#101827] text-white p-6 sm:p-7 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
                    <div>
                      <div className="text-xs font-semibold text-[#E5A13A]">
                        Yogakshema Simulation Complete · Logged to Readiness Score
                      </div>
                      <h3 className="font-serif text-2xl font-semibold text-white mt-1">
                        3-Scenario Leadership Score: {yogaAverage} / 100
                      </h3>
                      <p className="text-xs text-white/75 mt-1.5 max-w-xl leading-relaxed">
                        Review the Chanakya Niti STAR reframes above to sharpen your quantifiable
                        results and stakeholder ownership before real panel interviews.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={handleStartYogakshema}
                      className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold text-[#101827] bg-[#E5A13A] hover:bg-[#D99A32] rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <Trophy className="w-4 h-4" />
                      Run New 3-Question Round
                    </button>
                  </div>
                ) : (
                  <form
                    onSubmit={handleSubmitYogakshemaTurn}
                    className="rounded-xl border border-[#D99A32]/45 bg-white p-5 sm:p-6 space-y-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
                      <span className="font-mono font-semibold text-[#C27D16] tabular-nums">
                        Question 0{yogaTurns.length + 1} of 03 ·{' '}
                        {YOGAKSHEMA_THEMES[yogaTurns.length] || YOGAKSHEMA_THEMES[0]}
                      </span>
                      {ttsSupported && (
                        <button
                          type="button"
                          onClick={() => speakText(yogaQuestion)}
                          className="inline-flex items-center gap-1 text-xs font-medium text-[#788092] hover:text-[#101827] cursor-pointer"
                        >
                          <Volume2 className="w-3.5 h-3.5" />
                          Speak Question
                        </button>
                      )}
                    </div>

                    <h3 className="font-serif text-lg sm:text-xl font-semibold text-[#101827] leading-snug">
                      {yogaQuestion}
                    </h3>

                    <div className="text-[11px] text-[#788092] flex flex-wrap items-center gap-x-3 gap-y-1">
                      <span className="font-semibold text-[#101827]">STAR + Niti Checklist:</span>
                      <span>S · Context &amp; Stakes</span>
                      <span aria-hidden="true">·</span>
                      <span>T · Your Ownership</span>
                      <span aria-hidden="true">·</span>
                      <span>A · Balanced Action</span>
                      <span aria-hidden="true">·</span>
                      <span>R · Measurable Result</span>
                    </div>

                    <textarea
                      rows={4}
                      value={yogaAnswer}
                      onChange={(e) => setYogaAnswer(e.target.value)}
                      disabled={yogaLoading}
                      placeholder="Speak using Voice Input or write your structured STAR response here..."
                      className="w-full px-4 py-3 text-sm bg-[#F8F8F6] border border-[#172033]/15 rounded-lg focus:outline-none focus:border-[#D99A32] focus:bg-white"
                    />

                    {voiceError && (
                      <p className="text-xs text-[#C27D16]">{voiceError}</p>
                    )}

                    {yogaError && <ErrorBanner message={yogaError} />}

                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <button
                        type="button"
                        disabled={yogaLoading}
                        onClick={toggleVoiceDictation}
                        className={`inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold rounded-lg border transition-colors cursor-pointer ${
                          isListening
                            ? 'bg-[#D85C5C] text-white border-[#D85C5C]'
                            : 'bg-[#F8F8F6] text-[#101827] border-[#172033]/15 hover:border-[#D99A32]'
                        }`}
                      >
                        {isListening ? (
                          <>
                            <MicOff className="w-4 h-4" />
                            Stop Voice Input (Listening...)
                          </>
                        ) : (
                          <>
                            <Mic className="w-4 h-4 text-[#C27D16]" />
                            {speechSupported ? 'Answer by Voice' : 'Voice Input (Text Fallback)'}
                          </>
                        )}
                      </button>

                      <button
                        type="submit"
                        disabled={yogaLoading || !yogaAnswer.trim()}
                        className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#172033] hover:bg-[#101827] disabled:opacity-45 rounded-lg transition-colors cursor-pointer"
                      >
                        {yogaLoading ? (
                          <>
                            <RefreshCw className="w-4 h-4 text-[#E5A13A] animate-spin" />
                            Evaluating STAR &amp; Yogakshema...
                          </>
                        ) : (
                          <>
                            <Send className="w-4 h-4" />
                            Submit Response ({yogaTurns.length + 1}/3)
                          </>
                        )}
                      </button>
                    </div>
                  </form>
                )}
              </div>
            )}
          </div>
        </section>
      )}
    </div>
  );
}
