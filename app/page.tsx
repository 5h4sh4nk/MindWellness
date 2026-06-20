'use client';

import { type FormEvent, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  BarChart3,
  Brain,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock3,
  Compass,
  HeartPulse,
  Home as HomeIcon,
  Leaf,
  LifeBuoy,
  Loader2,
  MapPin,
  MessageCircle,
  Mic,
  MicOff,
  Moon,
  PenLine,
  PhoneCall,
  Play,
  Pause,
  RotateCcw,
  Send,
  Shield,
  Sparkles,
  Sun,
  Target,
  TimerReset,
  Volume2,
  VolumeX,
  Wind,
} from 'lucide-react';
import { useOpenAIRealtime } from '@/hooks/useVoiceSession';
import { makeWellnessTools, SAHAAY_INSTRUCTIONS } from '@/lib/wellnessAgent';
import VoiceWave from '@/components/VoiceWave';
import type {
  CopingPlan,
  DailyReflection,
  MoodCheckIn,
  WellnessPattern,
} from '@/lib/wellnessAgent';

type Message = {
  id: number;
  role: 'user' | 'assistant';
  text: string;
};

type Theme = 'dark' | 'light';
type Screen = 'landing' | 'onboarding' | 'app';
type Section = 'dashboard' | 'journal' | 'ai' | 'insights' | 'mindfulness' | 'support';
type TourTarget =
  | 'dashboard-overview'
  | 'mood-checkin'
  | 'talk-button'
  | 'ai-chat'
  | 'ai-mic'
  | 'ai-composer'
  | 'journal-editor'
  | 'insights-chart'
  | 'mindfulness-card'
  | 'support-calm'
  | 'support-emergency'
  | 'support-helplines'
  | 'support-counselling';

type Profile = {
  exam: string;
  stress: number;
  studyHours: number;
  challenges: string[];
  supportStyles: string[];
};

type InsightPoint = {
  id: number;
  mood: MoodCheckIn['mood'];
  moodScore: number;
  stress: number;
  energy: number;
  source: 'sample' | 'tap' | 'analysis';
};

type MindfulnessExercise = {
  id: string;
  title: string;
  body: string;
  durationSeconds: number;
  icon: typeof Wind;
  phases: string[];
  steps: string[];
};

const initialProfile: Profile = {
  exam: '',
  stress: 5,
  studyHours: 6,
  challenges: [],
  supportStyles: [],
};

const exams = ['NEET', 'JEE', 'UPSC', 'GATE', 'CAT', 'CUET', 'Other'];
const challenges = ['Anxiety', 'Burnout', 'Motivation', 'Focus', 'Self-confidence'];
const supportStyles = ['Motivation', 'Mindfulness', 'Productivity', 'Emotional Support'];
const initialInsightHistory: InsightPoint[] = [
  { id: 1, mood: 'steady', moodScore: 68, stress: 4, energy: 6, source: 'sample' },
  { id: 2, mood: 'hopeful', moodScore: 74, stress: 3, energy: 7, source: 'sample' },
  { id: 3, mood: 'tired', moodScore: 55, stress: 5, energy: 4, source: 'sample' },
  { id: 4, mood: 'steady', moodScore: 70, stress: 4, energy: 6, source: 'sample' },
];
const mindfulnessExercises: MindfulnessExercise[] = [
  {
    id: 'box-breathing',
    title: 'Box breathing',
    body: 'Inhale four, hold four, exhale four, pause four.',
    durationSeconds: 120,
    icon: Wind,
    phases: ['Inhale slowly', 'Hold softly', 'Exhale slowly', 'Pause gently'],
    steps: ['Sit upright and relax your shoulders.', 'Breathe in through your nose for four counts.', 'Hold the breath gently for four counts.', 'Exhale slowly, then pause before the next round.'],
  },
  {
    id: 'grounding',
    title: '5-4-3-2-1 grounding',
    body: 'Anchor attention through the senses.',
    durationSeconds: 180,
    icon: Compass,
    phases: ['See', 'Feel', 'Hear', 'Smell', 'Taste'],
    steps: ['Name five things you can see.', 'Notice four things you can feel.', 'Listen for three sounds.', 'Find two smells or neutral scents.', 'Notice one taste or take one sip of water.'],
  },
  {
    id: 'focus-reset',
    title: 'Focus reset',
    body: 'Choose one task and remove one distraction.',
    durationSeconds: 300,
    icon: TimerReset,
    phases: ['Clear', 'Choose', 'Begin'],
    steps: ['Move one distraction away from your study space.', 'Choose one tiny task you can finish next.', 'Set a five-minute start line, not a huge goal.', 'Begin with the first visible action.'],
  },
  {
    id: 'exam-day-calm',
    title: 'Exam-day calm',
    body: 'A short sequence before entering the hall.',
    durationSeconds: 240,
    icon: Target,
    phases: ['Ground', 'Breathe', 'Cue', 'Proceed'],
    steps: ['Feel both feet on the ground.', 'Take three slower breaths than usual.', 'Repeat one cue: I only need the next question.', 'Relax your jaw and begin steadily.'],
  },
];
const suggestedPrompts = [
  "I'm feeling overwhelmed.",
  'I have an exam tomorrow.',
  'Help me focus.',
  'I feel burnt out.',
  'Motivate me.',
];

const emergencyHelplines = [
  {
    name: 'National emergency',
    number: '112',
    availability: '24/7',
    note: 'Police, fire, ambulance, or immediate danger.',
  },
  {
    name: 'Tele-MANAS',
    number: '14416 / 1800-891-4416',
    availability: '24/7',
    note: 'Government tele-mental health support across India.',
  },
  {
    name: 'KIRAN',
    number: '1800-599-0019',
    availability: '24/7',
    note: 'Mental health rehabilitation helpline.',
  },
  {
    name: 'Childline',
    number: '1098',
    availability: '24/7',
    note: 'Children and teens in distress.',
  },
  {
    name: 'Women helpline',
    number: '181',
    availability: 'State services vary',
    note: 'Support for women and girls in distress.',
  },
];

const counselingResources = [
  {
    region: 'Pan-India',
    name: 'Vandrevala Foundation',
    number: '+91 9999666555',
    availability: '24/7',
    note: 'Free emergency mental-health helpline by phone or WhatsApp.',
  },
  {
    region: 'Pan-India / TISS Mumbai',
    name: 'iCALL',
    number: '9152987821',
    availability: 'Mon-Sat, 10 AM-8 PM',
    note: 'Free phone and email-based psychosocial counselling.',
  },
  {
    region: 'West / Mumbai',
    name: 'AASRA',
    number: '+91-22-27546669',
    availability: '24/7',
    note: 'Crisis intervention for loneliness, distress, and suicidal thoughts.',
  },
  {
    region: 'West / Gujarat',
    name: 'Jeevan Aastha',
    number: '1800-233-3330',
    availability: '24/7',
    note: 'Counselling support linked with Gandhinagar Police.',
  },
  {
    region: 'South / Telangana',
    name: 'Roshni Foundation',
    number: '8142020033 / 8142020044',
    availability: 'Hours may vary',
    note: 'Emotional support and suicide-prevention counselling.',
  },
  {
    region: 'South / Kerala',
    name: 'Maithri Kochi',
    number: '0484-2540530',
    availability: 'Hours may vary',
    note: 'Suicide-prevention and emotional support service.',
  },
];

const tourStops: Array<{ section: Section; target: TourTarget; title: string; body: string }> = [
  {
    section: 'dashboard',
    target: 'dashboard-overview',
    title: 'Dashboard overview',
    body: "Let's start with your dashboard. This is where your daily wellness score, mood, and next recommendation stay easy to scan.",
  },
  {
    section: 'dashboard',
    target: 'mood-checkin',
    title: 'Daily mood check-in',
    body: 'A quick mood check helps Sahaay understand your day before offering guidance.',
  },
  {
    section: 'dashboard',
    target: 'talk-button',
    title: 'Talk to Sahaay',
    body: 'This button opens the AI companion with your wellness profile already attached, so Sahaay starts with context.',
  },
  {
    section: 'ai',
    target: 'ai-chat',
    title: 'AI wellness companion',
    body: 'Talk or type when exam pressure gets noisy. Sahaay responds like a supportive companion, not a clinical dashboard.',
  },
  {
    section: 'ai',
    target: 'ai-mic',
    title: 'Voice check-in',
    body: 'Use the microphone when writing feels like too much. Voice is optional and can be muted anytime.',
  },
  {
    section: 'ai',
    target: 'ai-composer',
    title: 'Message composer',
    body: 'Type short check-ins, reflection prompts, or exam stress questions here.',
  },
  {
    section: 'journal',
    target: 'journal-editor',
    title: 'Journal area',
    body: 'Capture open-ended reflections, tags, and voice notes so hidden stress patterns can surface over time.',
  },
  {
    section: 'insights',
    target: 'insights-chart',
    title: 'Insights section',
    body: 'Simple visuals show trends without overwhelming you with analytics.',
  },
  {
    section: 'mindfulness',
    target: 'mindfulness-card',
    title: 'Mindfulness hub',
    body: 'Use short breathing, grounding, and focus routines before or after study sessions.',
  },
  {
    section: 'support',
    target: 'support-calm',
    title: 'Immediate calming',
    body: 'Start here when distress feels high. These steps help the student slow their body down before choosing the next support action.',
  },
  {
    section: 'support',
    target: 'support-emergency',
    title: 'Emergency-first action',
    body: 'This card keeps the urgent safety path clear: call 112 and move near a trusted person if there is immediate danger.',
  },
  {
    section: 'support',
    target: 'support-helplines',
    title: 'Major India helplines',
    body: 'These national helplines cover emergency response, tele-mental-health support, minors, and women in distress.',
  },
  {
    section: 'support',
    target: 'support-counselling',
    title: 'Free counselling options',
    body: 'For non-emergency support, this section lists trusted free counselling and emotional-support services across different regions of India.',
  },
];

const moodOptions: Array<{
  label: MoodCheckIn['mood'];
  text: string;
  dark: string;
  light: string;
}> = [
  {
    label: 'steady',
    text: 'Steady',
    dark: 'border-emerald-400/35 bg-emerald-400/12 text-emerald-100',
    light: 'border-emerald-200 bg-emerald-50 text-emerald-800',
  },
  {
    label: 'hopeful',
    text: 'Hopeful',
    dark: 'border-sky-400/35 bg-sky-400/12 text-sky-100',
    light: 'border-sky-200 bg-sky-50 text-sky-800',
  },
  {
    label: 'tired',
    text: 'Tired',
    dark: 'border-violet-400/35 bg-violet-400/12 text-violet-100',
    light: 'border-violet-200 bg-violet-50 text-violet-800',
  },
  {
    label: 'anxious',
    text: 'Anxious',
    dark: 'border-amber-400/35 bg-amber-400/12 text-amber-100',
    light: 'border-amber-200 bg-amber-50 text-amber-800',
  },
  {
    label: 'low',
    text: 'Low',
    dark: 'border-rose-400/35 bg-rose-400/12 text-rose-100',
    light: 'border-rose-200 bg-rose-50 text-rose-800',
  },
  {
    label: 'overwhelmed',
    text: 'Overwhelmed',
    dark: 'border-[#3BBFB0]/35 bg-[#3BBFB0]/12 text-[#E0ECD6]',
    light: 'border-[#3BBFB0]/45 bg-[#EEF2F0] text-[#141618]',
  },
];

function clampPercent(value: number) {
  return `${Math.max(0, Math.min(100, value * 10))}%`;
}

function clampScore(value: number) {
  return Math.max(8, Math.min(96, Math.round(value)));
}

function formatMood(mood: MoodCheckIn['mood']) {
  return mood.charAt(0).toUpperCase() + mood.slice(1);
}

function moodToScore(mood: MoodCheckIn['mood']) {
  const scores: Record<MoodCheckIn['mood'], number> = {
    hopeful: 82,
    steady: 72,
    tired: 52,
    anxious: 42,
    low: 34,
    overwhelmed: 26,
  };
  return scores[mood];
}

function estimateStressFromMood(mood: MoodCheckIn['mood']) {
  const stress: Record<MoodCheckIn['mood'], number> = {
    hopeful: 3,
    steady: 4,
    tired: 5,
    anxious: 7,
    low: 6,
    overwhelmed: 9,
  };
  return stress[mood];
}

function estimateEnergyFromMood(mood: MoodCheckIn['mood']) {
  const energy: Record<MoodCheckIn['mood'], number> = {
    hopeful: 8,
    steady: 6,
    tired: 3,
    anxious: 4,
    low: 3,
    overwhelmed: 2,
  };
  return energy[mood];
}

function appendInsightPoint(history: InsightPoint[], point: InsightPoint) {
  return [...history, point].slice(-7);
}

function isOnboardingStepComplete(profile: Profile, step: number) {
  if (step === 0) return profile.exam.trim().length > 0;
  if (step === 3) return profile.challenges.length > 0;
  if (step === 4) return profile.supportStyles.length > 0;
  return true;
}

function toggleSelection(values: string[], value: string) {
  return values.includes(value)
    ? values.filter((item) => item !== value)
    : [...values, value];
}

function getProfileContext(profile: Profile) {
  const parts = [
    profile.exam ? `Exam: ${profile.exam}` : null,
    `Current stress: ${profile.stress}/10`,
    `Daily study hours: ${profile.studyHours}`,
    profile.challenges.length ? `Biggest challenges: ${profile.challenges.join(', ')}` : null,
    profile.supportStyles.length ? `Preferred support styles: ${profile.supportStyles.join(', ')}` : null,
  ].filter(Boolean);

  return `My wellness profile: ${parts.join('; ')}.`;
}

function dedupeRepeatedSentences(message: string) {
  const sentences = message.match(/[^.!?]+[.!?]+|\S.+$/g);
  if (!sentences) return message;

  const cleaned: string[] = [];
  for (const sentence of sentences) {
    const normalized = sentence.toLowerCase().replace(/\s+/g, ' ').trim();
    const last = cleaned[cleaned.length - 1]?.toLowerCase().replace(/\s+/g, ' ').trim();
    if (normalized && normalized !== last) cleaned.push(sentence.trim());
  }

  return cleaned.join(' ').trim();
}

function tourHighlight(active: boolean) {
  return active
    ? 'relative z-[70] ring-2 ring-[#3BBFB0] shadow-[0_0_0_8px_rgba(59,191,176,0.18),0_20px_56px_rgba(59,191,176,0.38)]'
    : '';
}

export default function Home() {
  const [theme, setTheme] = useState<Theme>('dark');
  const [screen, setScreen] = useState<Screen>('landing');
  const [activeSection, setActiveSection] = useState<Section>('dashboard');
  const [onboardingStep, setOnboardingStep] = useState(0);
  const [profile, setProfile] = useState<Profile>(initialProfile);
  const [tourActive, setTourActive] = useState(false);
  const [tourStep, setTourStep] = useState(0);
  const [checkIn, setCheckIn] = useState<MoodCheckIn | null>(null);
  const [patterns, setPatterns] = useState<WellnessPattern | null>(null);
  const [copingPlan, setCopingPlan] = useState<CopingPlan | null>(null);
  const [reflection, setReflection] = useState<DailyReflection | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [streamingText, setStreamingText] = useState('');
  const [textInput, setTextInput] = useState('');
  const [journalText, setJournalText] = useState('');
  const [selectedMood, setSelectedMood] = useState<MoodCheckIn['mood'] | null>(null);
  const [insightHistory, setInsightHistory] = useState<InsightPoint[]>(initialInsightHistory);
  const msgIdRef = useRef(0);
  const transcriptRef = useRef<HTMLDivElement>(null);

  const isDark = theme === 'dark';
  const tools = useMemo(() => makeWellnessTools(), []);

  const {
    status,
    isConnected,
    isUserSpeaking,
    isAgentSpeaking,
    connect,
    disconnect,
    toggleMic,
    toggleSpeaker,
    sendText,
    micOn,
    speakerOn,
    micStream,
    agentStream,
  } = useOpenAIRealtime({
    name: 'Sahaay',
    instructions: SAHAAY_INSTRUCTIONS,
    voice: 'verse',
    model: 'gpt-realtime-2',
    tools,
    autoConnect: false,
    defaultVoiceEnabled: false,
    defaultSpeakerEnabled: true,
    formatAssistantMessage: dedupeRepeatedSentences,
  });

  const ui = {
    page: isDark ? 'bg-[#141618] text-[#E0ECD6]' : 'bg-[#F5F6F4] text-[#141618]',
    header: isDark ? 'border-[#3BBFB0]/16 bg-[#141618]/92' : 'border-[#E6EAE7] bg-[#F5F6F4]/92 shadow-sm shadow-[#789098]/10',
    panel: isDark ? 'border-[#3BBFB0]/14 bg-[#1C2024]' : 'border-[#E6EAE7] bg-[#F5F6F4] shadow-[0_22px_70px_rgba(120,144,152,0.14)]',
    softPanel: isDark ? 'border-[#3BBFB0]/12 bg-[#242A30]' : 'border-[#E6EAE7] bg-[#EEF2F0] shadow-[0_18px_48px_rgba(120,144,152,0.12)]',
    elevated: isDark ? 'border-[#3BBFB0]/12 bg-[#242A30]' : 'border-[#E6EAE7] bg-[#EEF2F0] shadow-[0_12px_34px_rgba(120,144,152,0.12)]',
    text: isDark ? 'text-[#E0ECD6]' : 'text-[#141618]',
    muted: isDark ? 'text-[#789098]' : 'text-[#789098]',
    faint: isDark ? 'text-[#6E8188]' : 'text-[#789098]',
    input: isDark
      ? 'border-[#3BBFB0]/12 bg-[#242A30] text-[#E0ECD6] placeholder:text-[#789098]'
      : 'border-[#E6EAE7] bg-[#F5F6F4] text-[#141618] placeholder:text-[#789098]',
    userBubble: isDark ? 'bg-[#3BBFB0] text-[#141618]' : 'bg-[#3BBFB0] text-[#141618]',
    assistantBubble: isDark ? 'bg-[#242A30] text-[#E0ECD6]' : 'bg-[#EEF2F0] text-[#141618]',
    accentButton: isDark
      ? 'bg-[#3BBFB0] text-[#141618] hover:bg-[#48d3c4]'
      : 'bg-[#3BBFB0] text-[#141618] shadow-sm shadow-[#3BBFB0]/20 hover:bg-[#32aa9d]',
    ghostButton: isDark
      ? 'bg-white/6 text-[#d7d0c6] hover:bg-white/10'
      : 'bg-[#EEF2F0] text-[#141618] hover:bg-[#E6EAE7]',
    navActive: isDark ? 'bg-[#3BBFB0]/16 text-[#E0ECD6] ring-1 ring-[#3BBFB0]/25' : 'bg-[#EEF2F0] text-[#141618] ring-1 ring-[#3BBFB0]/30',
    navIdle: isDark ? 'text-[#789098] hover:bg-[#3BBFB0]/10 hover:text-[#E0ECD6]' : 'text-[#789098] hover:bg-[#EEF2F0] hover:text-[#141618]',
    brandTile: isDark ? 'bg-[#3BBFB0] text-[#141618]' : 'bg-[#3BBFB0] text-[#141618] shadow-lg shadow-[#3BBFB0]/20',
    accentText: isDark ? 'text-[#3BBFB0]' : 'text-[#1A3A35]',
    accentSoft: isDark ? 'bg-[#3BBFB0]/16 text-[#3BBFB0]' : 'bg-[#E8F4F1] text-[#1A3A35]',
    chartBar: isDark ? 'bg-[#3BBFB0]' : 'bg-[#3BBFB0]',
    warmText: isDark ? 'text-[#E8A44A]' : 'text-[#1A3A35]',
  };

  useEffect(() => {
    const onCheckIn = (event: Event) => {
      const detail = (event as CustomEvent<MoodCheckIn>).detail;
      setCheckIn(detail);
      setSelectedMood(detail.mood);
      setInsightHistory((prev) =>
        appendInsightPoint(prev, {
          id: Date.now(),
          mood: detail.mood,
          moodScore: clampScore(100 - detail.stress_level * 6 + detail.energy_level * 4),
          stress: detail.stress_level,
          energy: detail.energy_level,
          source: 'analysis',
        })
      );
    };
    const onPatterns = (event: Event) =>
      setPatterns((event as CustomEvent<WellnessPattern>).detail);
    const onCoping = (event: Event) =>
      setCopingPlan((event as CustomEvent<CopingPlan>).detail);
    const onReflection = (event: Event) =>
      setReflection((event as CustomEvent<DailyReflection>).detail);

    window.addEventListener('wellness:checkin', onCheckIn);
    window.addEventListener('wellness:patterns', onPatterns);
    window.addEventListener('wellness:coping', onCoping);
    window.addEventListener('wellness:reflection', onReflection);
    return () => {
      window.removeEventListener('wellness:checkin', onCheckIn);
      window.removeEventListener('wellness:patterns', onPatterns);
      window.removeEventListener('wellness:coping', onCoping);
      window.removeEventListener('wellness:reflection', onReflection);
    };
  }, []);

  useEffect(() => {
    const onUser = (event: Event) => {
      const text = (event as CustomEvent<string>).detail?.trim();
      if (!text) return;
      setMessages((prev) => [
        ...prev,
        { id: ++msgIdRef.current, role: 'user', text },
      ]);
    };

    const onStart = () => setStreamingText('');
    const onDelta = (event: Event) => {
      const delta = (event as CustomEvent<string>).detail;
      if (delta) setStreamingText((prev) => prev + delta);
    };
    const onDone = (event: Event) => {
      const text = (event as CustomEvent<string>).detail?.trim();
      setStreamingText('');
      if (!text) return;
      setMessages((prev) => {
        const last = prev[prev.length - 1];
        if (
          last?.role === 'assistant' &&
          last.text.toLowerCase().replace(/\s+/g, ' ').trim() === text.toLowerCase().replace(/\s+/g, ' ').trim()
        ) {
          return prev;
        }
        return [
          ...prev,
          { id: ++msgIdRef.current, role: 'assistant', text },
        ];
      });
    };

    window.addEventListener('oai:user', onUser);
    window.addEventListener('oai:assistant:start', onStart);
    window.addEventListener('oai:assistant:delta', onDelta);
    window.addEventListener('oai:assistant:done', onDone);
    return () => {
      window.removeEventListener('oai:user', onUser);
      window.removeEventListener('oai:assistant:start', onStart);
      window.removeEventListener('oai:assistant:delta', onDelta);
      window.removeEventListener('oai:assistant:done', onDone);
    };
  }, []);

  useEffect(() => {
    if (transcriptRef.current) {
      transcriptRef.current.scrollTop = transcriptRef.current.scrollHeight;
    }
  }, [messages, streamingText, activeSection]);

  const isLoading = ['requesting-mic', 'fetching-key', 'connecting'].includes(status);
  const waveState = isUserSpeaking ? 'user' : isAgentSpeaking ? 'agent' : 'idle';
  const canSendText = textInput.trim().length > 0 && !isLoading;
  const wellnessScore = Math.max(42, Math.min(96, 88 - profile.stress * 3 + (checkIn?.energy_level ?? 6) * 3));
  const currentTourTarget = tourActive ? tourStops[tourStep]?.target : undefined;
  const currentOnboardingStepComplete = isOnboardingStepComplete(profile, onboardingStep);

  const enterApp = useCallback((section: Section = 'dashboard') => {
    setScreen('app');
    setActiveSection(section);
  }, []);

  const finishOnboarding = useCallback(() => {
    setScreen('app');
    setActiveSection('dashboard');
    setTourActive(true);
    setTourStep(0);
  }, []);

  const handleVoiceStart = useCallback(() => {
    connect({
      voiceEnabled: true,
      speakerEnabled: true,
      startupMessage:
        `${getProfileContext(profile)} Use this profile context directly. Speak with friendly, alert energy at a normal conversational pace. Start with a short supportive check-in based on the profile and ask one helpful follow-up question.`,
    }).catch(console.error);
  }, [connect, profile]);

  const handleReset = useCallback(() => {
    disconnect();
    setCheckIn(null);
    setPatterns(null);
    setCopingPlan(null);
    setReflection(null);
    setMessages([]);
    setStreamingText('');
    setTextInput('');
    setJournalText('');
    setSelectedMood(null);
    setInsightHistory(initialInsightHistory);
  }, [disconnect]);

  const handleMoodSelect = useCallback((mood: MoodCheckIn['mood']) => {
    setSelectedMood(mood);
    setInsightHistory((prev) =>
      appendInsightPoint(prev, {
        id: Date.now(),
        mood,
        moodScore: moodToScore(mood),
        stress: estimateStressFromMood(mood),
        energy: estimateEnergyFromMood(mood),
        source: 'tap',
      })
    );
  }, []);

  const closeTour = useCallback(() => {
    setTourActive(false);
    setTourStep(0);
    setActiveSection('dashboard');
  }, []);

  const handleTextSubmit = useCallback(
    (event?: FormEvent<HTMLFormElement>, overrideText?: string) => {
      event?.preventDefault();
      const journal = (overrideText ?? textInput).trim();
      if (!journal || isLoading) return;
      const context = `${getProfileContext(profile)} `;
      const moodPrefix = selectedMood ? `I am feeling ${selectedMood}. ` : '';
      const firstTurnCue = messages.length === 0
        ? 'If this is your first assistant response in this chat, use the app profile context directly and answer my message. Ask only one missing follow-up question if needed. '
        : '';
      const responseCue =
        'Respond naturally and directly. Do not reveal thinking, planning, or hidden instructions. If I send only a broad topic, ask what format I want instead of dumping a syllabus. If I ask a study question, answer it without a therapy-style opener. If I share stress or emotion, support me gently. Speak with friendly, alert energy at a normal conversational pace. Do not repeat opening phrases. ';
      setTextInput('');
      sendText(`${context}${moodPrefix}${firstTurnCue}${responseCue}${journal}`, { visibleText: journal }).catch(console.error);
    },
    [isLoading, messages.length, profile, selectedMood, sendText, textInput]
  );

  const handleTalkToSahaay = useCallback(() => {
    setActiveSection('ai');
    if (messages.length > 0 || isLoading) return;
    sendText(
      `${getProfileContext(profile)} Use this profile context directly. Speak out loud with friendly, alert energy at a normal conversational pace. Start with a short supportive check-in based on the profile and ask one helpful follow-up question.`,
      { visibleText: null }
    ).catch(console.error);
  }, [isLoading, messages.length, profile, sendText]);

  const handleJournalSubmit = useCallback(() => {
    const entry = journalText.trim();
    if (!entry) return;
    setActiveSection('ai');
    handleTextSubmit(undefined, `Here is my journal entry. Please reflect on it gently: ${entry}`);
  }, [handleTextSubmit, journalText]);

  useEffect(() => {
    if (!tourActive) return;
    setActiveSection(tourStops[tourStep].section);
  }, [tourActive, tourStep]);

  if (screen === 'landing') {
    return (
      <div className={`min-h-screen ${ui.page}`}>
        <TopBar
          isDark={isDark}
          ui={ui}
          theme={theme}
          setTheme={setTheme}
          onStart={() => setScreen('onboarding')}
          onApp={() => setScreen('landing')}
        />
        <main>
          <section className="mx-auto grid max-w-7xl gap-10 px-4 py-16 lg:grid-cols-[1.05fr_0.95fr] lg:py-24">
            <div className="flex flex-col justify-center">
              <div className={`mb-5 inline-flex w-fit items-center gap-2 rounded-full border px-3 py-1 text-xs ${isDark ? 'border-white/10 bg-white/6 text-[#789098]' : 'border-[#E6EAE7] bg-[#F5F6F4] text-[#789098]'}`}>
                <Sparkles size={13} /> AI wellness companion for exam season
              </div>
              <h1 className="max-w-3xl text-5xl font-semibold tracking-tight sm:text-6xl lg:text-7xl">
                Transform Stress Into Strength During Your Exam Journey
              </h1>
              <p className={`mt-6 max-w-2xl text-lg leading-8 ${ui.muted}`}>
                Your AI-powered mental wellness companion helping students stay focused, resilient, and emotionally balanced through every milestone.
              </p>
              <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                <button onClick={() => setScreen('onboarding')} className={`h-12 rounded-full px-6 text-sm font-semibold transition-all ${ui.accentButton}`}>
                  Start Your Wellness Journey
                </button>
              </div>
            </div>
            <HeroPreview isDark={isDark} ui={ui} />
          </section>

          <LandingSection title="Why students need a calmer support system" ui={ui}>
            <div className="grid gap-4 md:grid-cols-5">
              {[
                ['Academic pressure', 'High-stakes goals can make every study block feel heavier.'],
                ['Burnout', 'Long schedules blur the line between discipline and depletion.'],
                ['Anxiety', 'Uncertainty around outcomes often grows quietly in the background.'],
                ['Hidden patterns', 'Stress triggers are easy to miss when every day feels urgent.'],
                ['Less support', 'Students often need encouragement outside fixed hours.'],
              ].map(([title, body]) => (
                <article key={title} className={`rounded-2xl border p-4 ${ui.panel}`}>
                  <p className="font-semibold">{title}</p>
                  <p className={`mt-2 text-sm leading-6 ${ui.muted}`}>{body}</p>
                </article>
              ))}
            </div>
          </LandingSection>

          <LandingSection title="Everything students need, without the clutter" ui={ui}>
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {[
                [MessageCircle, 'AI Wellness Companion', '24/7 personalized support and guidance.'],
                [HeartPulse, 'Smart Mood Tracking', 'Understand emotional trends over time.'],
                [PenLine, 'Guided Journaling', 'Transform thoughts into actionable insights.'],
                [Shield, 'Burnout Detection', 'Identify risks before they become serious.'],
                [Wind, 'Mindfulness Hub', 'Reduce stress through short exercises.'],
                [BarChart3, 'Progress Insights', 'Track emotional growth and resilience.'],
              ].map(([Icon, title, body]) => (
                <article key={String(title)} className={`rounded-2xl border p-5 ${ui.panel}`}>
                  <Icon size={20} className={isDark ? 'text-[#3BBFB0]' : 'text-[#1A3A35]'} />
                  <p className="mt-4 font-semibold">{String(title)}</p>
                  <p className={`mt-2 text-sm leading-6 ${ui.muted}`}>{String(body)}</p>
                </article>
              ))}
            </div>
          </LandingSection>

          <section className="mx-auto max-w-5xl px-4 py-16 text-center">
            <div className={`rounded-3xl border p-8 ${ui.panel}`}>
              <h2 className="text-3xl font-semibold">Start feeling better today.</h2>
              <p className={`mx-auto mt-3 max-w-xl text-sm leading-7 ${ui.muted}`}>
                Build emotional steadiness into your preparation with one gentle check-in at a time.
              </p>
              <button onClick={() => setScreen('onboarding')} className={`mt-6 h-12 rounded-full px-6 text-sm font-semibold ${ui.accentButton}`}>
                Create my wellness profile
              </button>
            </div>
          </section>
        </main>
      </div>
    );
  }

  if (screen === 'onboarding') {
    return (
      <div className={`min-h-screen ${ui.page}`}>
        <div className="mx-auto flex min-h-screen max-w-3xl flex-col justify-center px-4 py-10">
          <div className={`rounded-3xl border p-6 ${ui.panel}`}>
            <div className="mb-6 flex items-center justify-between">
              <div>
                <p className={`text-xs font-medium uppercase tracking-[0.18em] ${ui.faint}`}>Sahaay setup</p>
                <h1 className="mt-2 text-3xl font-semibold">Build your wellness profile</h1>
              </div>
              <button onClick={() => setScreen('landing')} className={`rounded-full px-3 py-2 text-xs ${ui.ghostButton}`}>Exit</button>
            </div>
            <div className={`mb-6 h-2 rounded-full ${isDark ? 'bg-white/8' : 'bg-[#EEF2F0]'}`}>
              <div className={`h-2 rounded-full transition-all ${isDark ? 'bg-[#3BBFB0]' : 'bg-[#3BBFB0]'}`} style={{ width: `${((onboardingStep + 1) / 6) * 100}%` }} />
            </div>
            <OnboardingStep
              step={onboardingStep}
              profile={profile}
              setProfile={setProfile}
              ui={ui}
              isDark={isDark}
            />
            <div className="mt-8 flex items-center justify-between">
              <button
                onClick={() => setOnboardingStep(Math.max(0, onboardingStep - 1))}
                disabled={onboardingStep === 0}
                className={`flex h-10 items-center gap-2 rounded-full px-4 text-sm disabled:opacity-40 ${ui.ghostButton}`}
              >
                <ChevronLeft size={15} /> Back
              </button>
              {onboardingStep < 5 ? (
                <button
                  onClick={() => setOnboardingStep(onboardingStep + 1)}
                  disabled={!currentOnboardingStepComplete}
                  className={`flex h-10 items-center gap-2 rounded-full px-4 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-45 ${ui.accentButton}`}
                >
                  Continue <ChevronRight size={15} />
                </button>
              ) : (
                <button
                  onClick={finishOnboarding}
                  disabled={!profile.exam || profile.challenges.length === 0 || profile.supportStyles.length === 0}
                  className={`flex h-10 items-center gap-2 rounded-full px-4 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-45 ${ui.accentButton}`}
                >
                  Generate profile <Check size={15} />
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={`min-h-screen pb-20 lg:pb-0 ${ui.page}`}>
      <TopBar
        isDark={isDark}
        ui={ui}
        theme={theme}
        setTheme={setTheme}
        onStart={() => setTourActive(true)}
        onApp={() => setScreen('landing')}
        inApp
      />
      <main className="mx-auto grid w-full max-w-7xl items-start gap-4 px-4 py-4 lg:grid-cols-[220px_minmax(0,1fr)_360px]">
        <DesktopNav
          activeSection={activeSection}
          setActiveSection={setActiveSection}
          ui={ui}
          tourActive={tourActive}
          tourSection={tourStops[tourStep]?.section}
        />

        <section className="min-h-0 rounded-3xl">
          {activeSection === 'dashboard' && (
            <DashboardSection
              ui={ui}
              isDark={isDark}
              profile={profile}
              wellnessScore={wellnessScore}
              checkIn={checkIn}
              reflection={reflection}
              onTalkToSahaay={handleTalkToSahaay}
              selectedMood={selectedMood}
              setSelectedMood={handleMoodSelect}
              tourTarget={currentTourTarget}
            />
          )}
          {activeSection === 'journal' && (
            <JournalSection
              ui={ui}
              isDark={isDark}
              journalText={journalText}
              setJournalText={setJournalText}
              onSubmit={handleJournalSubmit}
              selectedMood={selectedMood}
              setSelectedMood={handleMoodSelect}
              tourTarget={currentTourTarget}
            />
          )}
          {activeSection === 'ai' && (
            <AICompanionSection
              ui={ui}
              isDark={isDark}
              messages={messages}
              streamingText={streamingText}
              textInput={textInput}
              setTextInput={setTextInput}
              handleTextSubmit={handleTextSubmit}
              canSendText={canSendText}
              isLoading={isLoading}
              isConnected={isConnected}
              handleVoiceStart={handleVoiceStart}
              toggleMic={toggleMic}
              toggleSpeaker={toggleSpeaker}
              micOn={micOn}
              speakerOn={speakerOn}
              isUserSpeaking={isUserSpeaking}
              isAgentSpeaking={isAgentSpeaking}
              status={status}
              transcriptRef={transcriptRef}
              onPrompt={(prompt) => handleTextSubmit(undefined, prompt)}
              tourTarget={currentTourTarget}
            />
          )}
          {activeSection === 'insights' && (
            <InsightsSection ui={ui} isDark={isDark} patterns={patterns} checkIn={checkIn} history={insightHistory} tourTarget={currentTourTarget} />
          )}
          {activeSection === 'mindfulness' && <MindfulnessSection ui={ui} isDark={isDark} tourTarget={currentTourTarget} />}
          {activeSection === 'support' && <SupportSection ui={ui} isDark={isDark} tourTarget={currentTourTarget} />}
        </section>

        <RightRail
          ui={ui}
          isDark={isDark}
          checkIn={checkIn}
          patterns={patterns}
          copingPlan={copingPlan}
          reflection={reflection}
          waveState={waveState}
          micStream={micStream}
          agentStream={agentStream}
          onRestartTour={() => {
            setTourStep(0);
            setTourActive(true);
          }}
        />
      </main>
      <MobileNav activeSection={activeSection} setActiveSection={setActiveSection} ui={ui} />
      {tourActive && (
        <TourOverlay
          ui={ui}
          isDark={isDark}
          step={tourStep}
          setStep={setTourStep}
          onClose={closeTour}
        />
      )}
    </div>
  );
}

function TopBar({
  isDark,
  ui,
  theme,
  setTheme,
  onStart,
  onApp,
  inApp = false,
}: {
  isDark: boolean;
  ui: ReturnType<typeof makeUiType>;
  theme: Theme;
  setTheme: (theme: Theme) => void;
  onStart: () => void;
  onApp: () => void;
  inApp?: boolean;
}) {
  return (
    <header className={`sticky top-0 z-30 border-b backdrop-blur-md ${ui.header}`}>
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3">
        <button onClick={onApp} aria-label="Go to Sahaay home" className="flex items-center gap-3 text-left">
          <div className={`flex h-9 w-9 items-center justify-center rounded-xl ${ui.brandTile}`}>
            <Leaf size={18} />
          </div>
          <div>
            <h1 className="text-base font-semibold leading-tight">Sahaay</h1>
            <p className={`text-xs ${ui.muted}`}>AI mental wellness for students</p>
          </div>
        </button>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
            aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            className={`flex h-9 w-9 items-center justify-center rounded-full transition-colors ${ui.ghostButton}`}
          >
            {isDark ? <Sun size={16} /> : <Moon size={16} />}
          </button>
          <button onClick={onStart} aria-label={inApp ? 'Restart guided tour' : 'Start Sahaay onboarding'} className={`hidden h-9 rounded-full px-4 text-xs font-semibold sm:block ${inApp ? ui.ghostButton : ui.accentButton}`}>
            {inApp ? 'Restart tour' : 'Get started'}
          </button>
        </div>
      </div>
    </header>
  );
}

function makeUiType() {
  return {
    page: '',
    header: '',
    panel: '',
    softPanel: '',
    elevated: '',
    text: '',
    muted: '',
    faint: '',
    input: '',
    userBubble: '',
    assistantBubble: '',
    accentButton: '',
    ghostButton: '',
    navActive: '',
    navIdle: '',
    brandTile: '',
    accentText: '',
    accentSoft: '',
    chartBar: '',
    warmText: '',
  };
}

function HeroPreview({ isDark, ui }: { isDark: boolean; ui: ReturnType<typeof makeUiType> }) {
  return (
    <div className={`rounded-[2rem] border p-4 ${ui.panel}`}>
      <div className={`rounded-[1.5rem] border p-4 ${ui.softPanel}`}>
        <div className="flex items-center justify-between">
          <div>
            <p className={`text-xs ${ui.faint}`}>Wellness score</p>
            <p className="text-4xl font-semibold">82</p>
          </div>
          <div className={`rounded-2xl p-3 ${ui.accentSoft}`}>
            <HeartPulse size={24} />
          </div>
        </div>
        <div className="mt-6 grid gap-3 sm:grid-cols-2">
          <PreviewCard title="Today's insight" body="Mock test pressure is high, but your recovery routine is helping." ui={ui} />
          <PreviewCard title="Burnout risk" body="Moderate. Add a short break after the next focus block." ui={ui} />
        </div>
        <div className={`mt-4 rounded-2xl border p-4 ${isDark ? 'border-[#3BBFB0]/25 bg-[#141618]' : 'border-[#3BBFB0]/45 bg-[#EEF2F0]'}`}>
          <div className="mb-3 flex items-center gap-2">
            <MessageCircle size={16} className={ui.accentText} />
            <p className="text-sm font-semibold">Sahaay</p>
          </div>
          <p className={`text-sm leading-6 ${ui.muted}`}>
            It sounds like your mind is carrying both pressure and hope. Let us slow the next ten minutes down and choose one clear step.
          </p>
        </div>
      </div>
    </div>
  );
}

function PreviewCard({ title, body, ui }: { title: string; body: string; ui: ReturnType<typeof makeUiType> }) {
  return (
    <div className={`rounded-2xl border p-4 ${ui.elevated}`}>
      <p className="text-sm font-semibold">{title}</p>
      <p className={`mt-2 text-xs leading-5 ${ui.muted}`}>{body}</p>
    </div>
  );
}

function LandingSection({ title, children, ui }: { title: string; children: React.ReactNode; ui: ReturnType<typeof makeUiType> }) {
  return (
    <section className="mx-auto max-w-7xl px-4 py-10">
      <h2 className="mb-6 max-w-2xl text-3xl font-semibold tracking-tight">{title}</h2>
      {children}
    </section>
  );
}

function OnboardingStep({
  step,
  profile,
  setProfile,
  ui,
  isDark,
}: {
  step: number;
  profile: Profile;
  setProfile: (profile: Profile) => void;
  ui: ReturnType<typeof makeUiType>;
  isDark: boolean;
}) {
  if (step === 0) {
    return <ChoiceStep title="Which exam are you preparing for?" options={exams} value={profile.exam} onChange={(exam) => setProfile({ ...profile, exam })} ui={ui} isDark={isDark} />;
  }
  if (step === 1) {
    return <SliderStep title="How intense does stress feel today?" value={profile.stress} min={1} max={10} suffix="/10" onChange={(stress) => setProfile({ ...profile, stress })} ui={ui} />;
  }
  if (step === 2) {
    return <SliderStep title="How many hours do you usually study each day?" value={profile.studyHours} min={1} max={14} suffix=" hrs" onChange={(studyHours) => setProfile({ ...profile, studyHours })} ui={ui} />;
  }
  if (step === 3) {
    return <ChoiceStep title="What feels like the biggest challenge?" options={challenges} value={profile.challenges} multiple onChange={(selected) => setProfile({ ...profile, challenges: selected })} ui={ui} isDark={isDark} />;
  }
  if (step === 4) {
    return <ChoiceStep title="What kind of support do you prefer?" options={supportStyles} value={profile.supportStyles} multiple onChange={(selected) => setProfile({ ...profile, supportStyles: selected })} ui={ui} isDark={isDark} />;
  }
  return (
    <div>
      <h2 className="text-2xl font-semibold">Your profile is ready</h2>
      <p className={`mt-3 text-sm leading-7 ${ui.muted}`}>Sahaay will personalize reflections around {profile.exam || 'your exam'}, {profile.challenges.join(', ') || 'your current challenges'}, and your preferred support style.</p>
      <div className="mt-5 grid gap-3 sm:grid-cols-2">
        {[
          ['Exam', profile.exam || 'Not set'],
          ['Stress', `${profile.stress}/10`],
          ['Study hours', `${profile.studyHours} hours`],
          ['Challenges', profile.challenges.join(', ') || 'Not set'],
          ['Support', profile.supportStyles.join(', ') || 'Balanced'],
        ].map(([label, value]) => <PreviewCard key={label} title={label} body={value} ui={ui} />)}
      </div>
    </div>
  );
}

function ChoiceStep({
  title,
  options,
  value,
  onChange,
  ui,
  isDark,
  multiple = false,
}: {
  title: string;
  options: string[];
  value: string | string[];
  onChange: (value: any) => void;
  ui: ReturnType<typeof makeUiType>;
  isDark: boolean;
  multiple?: boolean;
}) {
  const selectedValues = Array.isArray(value) ? value : value ? [value] : [];
  const isRequiredEmpty = selectedValues.length === 0;

  return (
    <div>
      <h2 className="text-2xl font-semibold">{title}</h2>
      <div className="mt-5 grid gap-3 sm:grid-cols-2">
        {options.map((option) => {
          const selected = selectedValues.includes(option);
          return (
            <button
              key={option}
              onClick={() =>
                multiple
                  ? onChange(toggleSelection(selectedValues, option))
                  : onChange(option)
              }
              className={`flex items-center justify-between rounded-2xl border p-4 text-left text-sm font-medium transition-all ${
                selected
                  ? isDark
                    ? 'border-[#3BBFB0] bg-[#3BBFB0] text-[#141618] shadow-[0_0_0_3px_rgba(59,191,176,0.20)]'
                    : 'border-[#3BBFB0]/60 bg-[#3BBFB0] text-[#141618] shadow-[0_0_0_3px_rgba(59,191,176,0.18)]'
                  : isDark
                    ? 'border-white/10 bg-white/5 text-[#E0ECD6] hover:border-[#3BBFB0]/40 hover:bg-white/8'
                    : 'border-[#E6EAE7] bg-[#F5F6F4] text-[#141618] hover:border-[#3BBFB0]/50 hover:bg-[#EEF2F0]'
              }`}
            >
              <span>{option}</span>
              {selected && (
                <span className={`flex h-5 w-5 items-center justify-center rounded-full ${isDark ? 'bg-[#141618] text-[#E0ECD6]' : 'bg-white/20 text-white'}`}>
                  <Check size={13} />
                </span>
              )}
            </button>
          );
        })}
      </div>
      <p className={`mt-4 text-sm ${ui.muted}`}>
        {multiple ? 'Select all that apply. You can change this later.' : 'You can change this later.'}
      </p>
      {isRequiredEmpty && (
        <p className="mt-2 text-xs font-semibold text-[#E8A44A]">Please select at least one option to continue.</p>
      )}
    </div>
  );
}

function SliderStep({ title, value, min, max, suffix, onChange, ui }: { title: string; value: number; min: number; max: number; suffix: string; onChange: (value: number) => void; ui: ReturnType<typeof makeUiType> }) {
  return (
    <div>
      <h2 className="text-2xl font-semibold">{title}</h2>
      <div className="mt-8 text-center">
        <p className="text-6xl font-semibold">{value}<span className={`text-xl ${ui.muted}`}>{suffix}</span></p>
        <input aria-label={title} className="mt-8 w-full accent-[#3BBFB0]" type="range" min={min} max={max} value={value} onChange={(event) => onChange(Number(event.target.value))} />
      </div>
    </div>
  );
}

function DesktopNav({
  activeSection,
  setActiveSection,
  ui,
  tourActive,
  tourSection,
}: {
  activeSection: Section;
  setActiveSection: (section: Section) => void;
  ui: ReturnType<typeof makeUiType>;
  tourActive?: boolean;
  tourSection?: Section;
}) {
  return (
    <nav aria-label="Primary sections" className={`sticky top-20 hidden h-fit rounded-2xl border border-white/0 lg:block ${tourActive ? 'relative z-[70]' : ''}`}>
      <div className="space-y-1">
        {navItems.map((item) => (
          <NavButton
            key={item.section}
            item={item}
            active={activeSection === item.section}
            highlighted={Boolean(tourActive && tourSection === item.section)}
            setActiveSection={setActiveSection}
            ui={ui}
          />
        ))}
      </div>
    </nav>
  );
}

const navItems: Array<{ section: Section; label: string; mobile: string; icon: React.ComponentType<{ size?: number }> }> = [
  { section: 'dashboard', label: 'Dashboard', mobile: 'Home', icon: HomeIcon },
  { section: 'journal', label: 'Journal', mobile: 'Journal', icon: PenLine },
  { section: 'ai', label: 'AI Companion', mobile: 'AI', icon: MessageCircle },
  { section: 'insights', label: 'Insights', mobile: 'Insights', icon: BarChart3 },
  { section: 'mindfulness', label: 'Mindfulness', mobile: 'Profile', icon: Wind },
  { section: 'support', label: 'Support', mobile: 'Support', icon: LifeBuoy },
];

function NavButton({
  item,
  active,
  highlighted,
  setActiveSection,
  ui,
}: {
  item: (typeof navItems)[number];
  active: boolean;
  highlighted?: boolean;
  setActiveSection: (section: Section) => void;
  ui: ReturnType<typeof makeUiType>;
}) {
  const Icon = item.icon;
  return (
    <button
      onClick={() => setActiveSection(item.section)}
      aria-current={active ? 'page' : undefined}
      className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition-colors ${
        active ? ui.navActive : ui.navIdle
      } ${
        highlighted
          ? 'relative z-[80] !border-[#3BBFB0] !bg-[#3BBFB0] !text-[#141618] shadow-[0_0_0_8px_rgba(59,191,176,0.22),0_18px_54px_rgba(59,191,176,0.42)] ring-2 ring-[#3BBFB0]'
          : ''
      }`}
    >
      <Icon size={16} /> {item.label}
    </button>
  );
}

function MobileNav({ activeSection, setActiveSection, ui }: { activeSection: Section; setActiveSection: (section: Section) => void; ui: ReturnType<typeof makeUiType> }) {
  const mobileItems = navItems.slice(0, 5);
  return (
    <nav aria-label="Mobile primary sections" className={`fixed bottom-0 left-0 right-0 z-30 border-t px-2 py-2 backdrop-blur-md lg:hidden ${ui.header}`}>
      <div className="grid grid-cols-5 gap-1">
        {mobileItems.map((item) => {
          const Icon = item.icon;
          const active = activeSection === item.section;
          return (
            <button key={item.section} onClick={() => setActiveSection(item.section)} aria-current={active ? 'page' : undefined} aria-label={`Open ${item.label}`} className={`flex flex-col items-center gap-1 rounded-xl px-1 py-2 text-[11px] ${active ? ui.navActive : ui.navIdle}`}>
              <Icon size={16} /> {item.mobile}
            </button>
          );
        })}
      </div>
    </nav>
  );
}

function DashboardSection({ ui, isDark, profile, wellnessScore, checkIn, reflection, onTalkToSahaay, selectedMood, setSelectedMood, tourTarget }: { ui: ReturnType<typeof makeUiType>; isDark: boolean; profile: Profile; wellnessScore: number; checkIn: MoodCheckIn | null; reflection: DailyReflection | null; onTalkToSahaay: () => void; selectedMood: MoodCheckIn['mood'] | null; setSelectedMood: (mood: MoodCheckIn['mood']) => void; tourTarget?: TourTarget }) {
  return (
    <div className="space-y-4">
      <section className={`rounded-3xl border p-6 ${ui.panel} ${tourHighlight(tourTarget === 'dashboard-overview')}`}>
        <p className={`text-sm ${ui.muted}`}>Welcome back{profile.exam ? `, ${profile.exam} aspirant` : ''}</p>
        <h2 className="mt-2 text-3xl font-semibold">A calm overview for today.</h2>
        <div className="mt-6 grid gap-4 md:grid-cols-3">
          <MetricCard title="Wellness score" value={`${wellnessScore}`} detail="Stable, keep recovery visible" icon={<Activity size={18} />} ui={ui} />
          <MetricCard title="Daily mood" value={checkIn ? formatMood(checkIn.mood) : selectedMood ? formatMood(selectedMood) : 'Not set'} detail="Tap a mood below" icon={<HeartPulse size={18} />} ui={ui} />
          <MetricCard title="Focus session" value="25 min" detail="Suggested next block" icon={<TimerReset size={18} />} ui={ui} />
        </div>
      </section>
      <section className={`rounded-3xl border p-5 ${ui.panel} ${tourHighlight(tourTarget === 'mood-checkin')}`}>
        <div className="flex items-center justify-between gap-4">
          <div>
            <h3 className="text-lg font-semibold">How are you arriving right now?</h3>
            <p className={`mt-1 text-sm ${ui.muted}`}>One tap is enough. No long forms.</p>
          </div>
          <button onClick={onTalkToSahaay} className={`hidden rounded-full px-4 py-2 text-sm font-semibold sm:block ${ui.accentButton} ${tourHighlight(tourTarget === 'talk-button')}`}>Talk to Sahaay</button>
        </div>
        <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-6">
          {moodOptions.map((mood) => <MoodButton key={mood.label} mood={mood} selectedMood={selectedMood} setSelectedMood={setSelectedMood} isDark={isDark} />)}
        </div>
      </section>
      <section className={`rounded-3xl border p-5 ${ui.panel}`}>
        <h3 className="text-lg font-semibold">Today's recommendation</h3>
        <p className={`mt-2 text-sm leading-7 ${ui.muted}`}>{reflection?.next_step ?? 'Begin with a two-minute breathing reset, then choose one study task that is small enough to finish.'}</p>
      </section>
    </div>
  );
}

function MetricCard({ title, value, detail, icon, ui }: { title: string; value: string; detail: string; icon: React.ReactNode; ui: ReturnType<typeof makeUiType> }) {
  return (
    <div className={`rounded-2xl border p-4 ${ui.elevated}`}>
      <div className="flex items-center justify-between">
        <p className={`text-xs ${ui.faint}`}>{title}</p>
        <span className={ui.accentText}>{icon}</span>
      </div>
      <p className="mt-3 text-3xl font-semibold">{value}</p>
      <p className={`mt-1 text-xs ${ui.muted}`}>{detail}</p>
    </div>
  );
}

function MoodButton({ mood, selectedMood, setSelectedMood, isDark }: { mood: (typeof moodOptions)[number]; selectedMood: MoodCheckIn['mood'] | null; setSelectedMood: (mood: MoodCheckIn['mood']) => void; isDark: boolean }) {
  return <button type="button" onClick={() => setSelectedMood(mood.label)} aria-pressed={selectedMood === mood.label} aria-label={`Set mood to ${mood.text}`} className={`rounded-xl border px-2.5 py-2 text-xs font-medium transition-all ${selectedMood === mood.label ? isDark ? mood.dark : mood.light : isDark ? 'border-white/10 bg-white/5 text-[#789098] hover:bg-white/8' : 'border-[#E6EAE7] bg-[#F5F6F4] text-[#789098] hover:border-[#3BBFB0]/50 hover:bg-[#EEF2F0]'}`}>{mood.text}</button>;
}

function JournalSection({ ui, isDark, journalText, setJournalText, onSubmit, selectedMood, setSelectedMood, tourTarget }: { ui: ReturnType<typeof makeUiType>; isDark: boolean; journalText: string; setJournalText: (text: string) => void; onSubmit: () => void; selectedMood: MoodCheckIn['mood'] | null; setSelectedMood: (mood: MoodCheckIn['mood']) => void; tourTarget?: TourTarget }) {
  return (
    <section className={`rounded-3xl border p-5 ${ui.panel}`}>
      <h2 className="text-3xl font-semibold">Guided journal</h2>
      <p className={`mt-2 text-sm leading-7 ${ui.muted}`}>Write freely. Sahaay will summarize patterns, stress triggers, and one gentle next step.</p>
      <div className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-6">{moodOptions.map((mood) => <MoodButton key={mood.label} mood={mood} selectedMood={selectedMood} setSelectedMood={setSelectedMood} isDark={isDark} />)}</div>
      <textarea aria-label="Journal entry" value={journalText} onChange={(event) => setJournalText(event.target.value)} rows={10} className={`mt-5 w-full resize-none rounded-2xl border p-4 text-sm leading-7 outline-none ${isDark ? 'border-white/10' : 'border-[#E6EAE7]'} ${ui.input} ${tourHighlight(tourTarget === 'journal-editor')}`} placeholder="What felt heavy today? What helped even a little?" />
      <div className="mt-4 flex flex-wrap gap-2">
        {['mock-test', 'sleep', 'family-pressure', 'focus', 'confidence'].map((tag) => <span key={tag} className={`rounded-full border px-3 py-1 text-xs ${isDark ? 'border-white/10 bg-white/5 text-[#789098]' : 'border-[#E6EAE7] bg-[#F5F6F4] text-[#789098]'}`}>{tag}</span>)}
      </div>
      <button onClick={onSubmit} className={`mt-5 rounded-full px-5 py-2.5 text-sm font-semibold ${ui.accentButton}`}>Generate reflection</button>
    </section>
  );
}

function AICompanionSection(props: {
  ui: ReturnType<typeof makeUiType>;
  isDark: boolean;
  messages: Message[];
  streamingText: string;
  textInput: string;
  setTextInput: (text: string) => void;
  handleTextSubmit: (event?: FormEvent<HTMLFormElement>, overrideText?: string) => void;
  canSendText: boolean;
  isLoading: boolean;
  isConnected: boolean;
  handleVoiceStart: () => void;
  toggleMic: () => void;
  toggleSpeaker: () => void;
  micOn: boolean;
  speakerOn: boolean;
  isUserSpeaking: boolean;
  isAgentSpeaking: boolean;
  status: string;
  transcriptRef: React.RefObject<HTMLDivElement | null>;
  onPrompt: (prompt: string) => void;
  tourTarget?: TourTarget;
}) {
  const { ui, messages, streamingText, textInput, setTextInput, handleTextSubmit, canSendText, isLoading, isConnected, handleVoiceStart, toggleMic, toggleSpeaker, micOn, speakerOn, transcriptRef, onPrompt, tourTarget } = props;
  return (
    <div className={`flex h-[calc(100vh-164px)] min-h-0 flex-col overflow-hidden rounded-3xl border lg:h-[calc(100vh-96px)] ${ui.panel}`}>
      <div className="shrink-0 border-b border-white/10 p-5">
        <h2 className="text-2xl font-semibold">AI wellness companion</h2>
        <p className={`mt-1 text-sm ${ui.muted}`}>Safe, supportive coaching for exam pressure.</p>
      </div>
      <div ref={transcriptRef} role="log" aria-label="Sahaay conversation" aria-live="polite" aria-relevant="additions text" className={`min-h-0 flex-1 space-y-4 overflow-y-auto overscroll-contain p-5 ${tourHighlight(tourTarget === 'ai-chat')}`}>
        {messages.length === 0 && !streamingText && (
          <div className="mx-auto flex max-w-xl flex-col items-center py-12 text-center">
            <div className={`rounded-2xl p-4 ${ui.accentSoft}`}><MessageCircle size={28} /></div>
            <h3 className="mt-5 text-2xl font-semibold">What is your mind carrying?</h3>
            <div className="mt-5 flex flex-wrap justify-center gap-2">
              {suggestedPrompts.map((prompt) => <button key={prompt} type="button" onClick={() => onPrompt(prompt)} className={`rounded-full px-3 py-2 text-xs ${ui.ghostButton}`}>{prompt}</button>)}
            </div>
          </div>
        )}
        {messages.map((message) => <div key={message.id} className={`flex ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}><div className={`max-w-[82%] rounded-2xl px-4 py-3 text-sm leading-6 ${message.role === 'user' ? ui.userBubble : ui.assistantBubble}`}>{message.text}</div></div>)}
        {streamingText && <div className="flex justify-start"><div className={`max-w-[82%] rounded-2xl px-4 py-3 text-sm leading-6 ${ui.assistantBubble}`}>{streamingText}<span className={`ml-1 inline-block h-4 w-0.5 animate-pulse align-middle ${ui.chartBar}`} /></div></div>}
      </div>
      <form onSubmit={(event) => handleTextSubmit(event)} className={`shrink-0 border-t border-white/10 p-4 ${tourHighlight(tourTarget === 'ai-composer')}`}>
        <textarea
          aria-label="Message Sahaay"
          value={textInput}
          onChange={(event) => setTextInput(event.target.value)}
          onKeyDown={(event) => {
            if (event.key !== 'Enter' || event.shiftKey || event.nativeEvent.isComposing) return;
            event.preventDefault();
            if (canSendText) handleTextSubmit();
          }}
          rows={3}
          className={`w-full resize-none rounded-2xl border border-white/10 p-3 text-sm leading-6 outline-none ${ui.input}`}
          placeholder="Message Sahaay..."
        />
        <div className="mt-3 flex items-center justify-between">
          <div className="flex items-center gap-2">
            {!isConnected ? <button type="button" onClick={handleVoiceStart} disabled={isLoading} aria-label="Start voice conversation" className={`flex h-9 items-center gap-2 rounded-full px-3 text-xs font-semibold ${ui.ghostButton} ${tourHighlight(tourTarget === 'ai-mic')}`}>{isLoading ? <Loader2 size={14} className="animate-spin" /> : <Mic size={14} />} Voice</button> : <><button type="button" onClick={toggleMic} aria-label={micOn ? 'Turn microphone off' : 'Turn microphone on'} aria-pressed={micOn} className={`flex h-9 w-9 items-center justify-center rounded-full ${micOn ? ui.accentButton : ui.ghostButton} ${tourHighlight(tourTarget === 'ai-mic')}`}>{micOn ? <Mic size={15} /> : <MicOff size={15} />}</button><button type="button" onClick={toggleSpeaker} aria-label={speakerOn ? 'Mute Sahaay voice' : 'Unmute Sahaay voice'} aria-pressed={speakerOn} className={`flex h-9 w-9 items-center justify-center rounded-full ${ui.ghostButton}`}>{speakerOn ? <Volume2 size={15} /> : <VolumeX size={15} />}</button></>}
          </div>
          <button type="submit" disabled={!canSendText} aria-label="Send message to Sahaay" className={`flex h-9 items-center gap-2 rounded-full px-4 text-sm font-semibold disabled:opacity-45 ${ui.accentButton}`}><Send size={15} /> Send</button>
        </div>
      </form>
    </div>
  );
}

function InsightsSection({ ui, isDark, patterns, checkIn, history, tourTarget }: { ui: ReturnType<typeof makeUiType>; isDark: boolean; patterns: WellnessPattern | null; checkIn: MoodCheckIn | null; history: InsightPoint[]; tourTarget?: TourTarget }) {
  const moodValues = history.map((point) => point.moodScore);
  const focusValues = history.map((point) => clampScore(point.energy * 10 - point.stress * 3 + 18));
  const hasLiveData = history.some((point) => point.source !== 'sample');

  return (
    <div className="space-y-4">
      <section className={`rounded-3xl border p-5 ${ui.panel}`}><h2 className="text-3xl font-semibold">Wellness insights</h2><p className={`mt-2 text-sm ${ui.muted}`}>{hasLiveData ? 'Updated from your mood taps and Sahaay check-ins.' : 'Simple analytics designed for low cognitive load. Tap a mood or journal with Sahaay to update these charts.'}</p></section>
      <div className="grid gap-4 md:grid-cols-2">
        <SimpleChart title="Mood trends" values={moodValues} ui={ui} isDark={isDark} highlighted={tourTarget === 'insights-chart'} detail={checkIn ? `Latest AI check-in: ${formatMood(checkIn.mood)}, stress ${checkIn.stress_level}/10, energy ${checkIn.energy_level}/10.` : 'Mood taps appear immediately; journal analysis refines the trend.'} />
        <SimpleChart title="Focus readiness" values={focusValues} ui={ui} isDark={isDark} detail="Estimated from energy minus stress, so lower-stress and higher-energy check-ins lift the chart." />
      </div>
      <section className={`rounded-3xl border p-5 ${ui.panel}`}><h3 className="text-lg font-semibold">Stress triggers</h3><div className="mt-4 flex flex-wrap gap-2">{(patterns?.likely_triggers.length ? patterns.likely_triggers : ['Mock tests', 'Sleep debt', 'Comparison', 'Long study blocks']).map((item) => <span key={item} className={`rounded-full border px-3 py-1 text-xs ${isDark ? 'border-white/10 bg-white/5 text-[#789098]' : 'border-[#E6EAE7] bg-[#F5F6F4] text-[#789098]'}`}>{item}</span>)}</div></section>
    </div>
  );
}

function SimpleChart({ title, values, ui, isDark, highlighted = false, detail }: { title: string; values: number[]; ui: ReturnType<typeof makeUiType>; isDark: boolean; highlighted?: boolean; detail: string }) {
  return <section className={`rounded-3xl border p-5 ${ui.panel} ${tourHighlight(highlighted)}`}><h3 className="text-lg font-semibold">{title}</h3><div className="mt-6 flex h-36 items-end gap-3">{values.map((value, index) => <div key={`${title}-${index}-${value}`} className="flex flex-1 flex-col items-center gap-2"><div className={`w-full rounded-t-xl transition-all duration-500 ease-out ${ui.chartBar}`} style={{ height: `${clampScore(value)}%`, opacity: 0.45 + index / 12 }} /><span className={`text-[10px] ${ui.faint}`}>{index === values.length - 1 ? 'Now' : `T${index + 1}`}</span></div>)}</div><p className={`mt-4 text-sm leading-6 ${ui.muted}`}>{detail}</p></section>;
}

function MindfulnessSection({ ui, isDark, tourTarget }: { ui: ReturnType<typeof makeUiType>; isDark: boolean; tourTarget?: TourTarget }) {
  const [activeExerciseId, setActiveExerciseId] = useState<string | null>(null);
  const [remainingSeconds, setRemainingSeconds] = useState(0);
  const [isRunning, setIsRunning] = useState(false);

  const activeExercise = mindfulnessExercises.find((exercise) => exercise.id === activeExerciseId) ?? null;

  useEffect(() => {
    if (!isRunning || !activeExercise) return;
    const timer = window.setInterval(() => {
      setRemainingSeconds((seconds) => {
        if (seconds <= 1) {
          window.clearInterval(timer);
          setIsRunning(false);
          return 0;
        }
        return seconds - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [activeExercise, isRunning]);

  const startExercise = (exercise: MindfulnessExercise) => {
    const sameExercise = activeExerciseId === exercise.id;
    if (!sameExercise || remainingSeconds === 0) {
      setActiveExerciseId(exercise.id);
      setRemainingSeconds(exercise.durationSeconds);
    }
    setIsRunning(true);
  };

  const pauseExercise = () => setIsRunning(false);
  const resetExercise = (exercise: MindfulnessExercise) => {
    setActiveExerciseId(exercise.id);
    setRemainingSeconds(exercise.durationSeconds);
    setIsRunning(false);
  };

  return (
    <div className="space-y-4">
      <section className={`rounded-3xl border p-5 ${ui.panel}`}><h2 className="text-3xl font-semibold">Mindfulness hub</h2><p className={`mt-2 text-sm ${ui.muted}`}>Short routines for study breaks, exam mornings, and hard evenings.</p></section>
      <div className="grid gap-4 md:grid-cols-2">
        {mindfulnessExercises.map((exercise, index) => (
          <MindfulnessCard
            key={exercise.id}
            exercise={exercise}
            isActive={activeExerciseId === exercise.id}
            isRunning={isRunning && activeExerciseId === exercise.id}
            remainingSeconds={activeExerciseId === exercise.id ? remainingSeconds : exercise.durationSeconds}
            ui={ui}
            isDark={isDark}
            highlighted={tourTarget === 'mindfulness-card' && index === 0}
            onStart={() => startExercise(exercise)}
            onPause={pauseExercise}
            onReset={() => resetExercise(exercise)}
          />
        ))}
      </div>
    </div>
  );
}

function MindfulnessCard({ exercise, isActive, isRunning, remainingSeconds, ui, isDark, highlighted, onStart, onPause, onReset }: { exercise: MindfulnessExercise; isActive: boolean; isRunning: boolean; remainingSeconds: number; ui: ReturnType<typeof makeUiType>; isDark: boolean; highlighted: boolean; onStart: () => void; onPause: () => void; onReset: () => void }) {
  const Icon = exercise.icon;
  const elapsed = exercise.durationSeconds - remainingSeconds;
  const progress = Math.max(0, Math.min(100, (elapsed / exercise.durationSeconds) * 100));
  const phaseIndex = isActive ? Math.min(exercise.phases.length - 1, Math.floor((elapsed / exercise.durationSeconds) * exercise.phases.length)) : 0;
  const currentPhase = remainingSeconds === 0 && isActive ? 'Complete' : exercise.phases[phaseIndex];
  const activeStepIndex = isActive ? Math.min(exercise.steps.length - 1, Math.floor((elapsed / exercise.durationSeconds) * exercise.steps.length)) : 0;

  return (
    <article className={`rounded-3xl border p-5 ${ui.panel} ${tourHighlight(highlighted)}`}>
      <div className="flex items-start justify-between gap-4">
        <Icon size={22} className={ui.accentText} />
        <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${isDark ? 'bg-white/6 text-[#789098]' : 'bg-[#EEF2F0] text-[#141618]'}`}>{formatTime(remainingSeconds)}</span>
      </div>
      <h3 className="mt-4 text-lg font-semibold">{exercise.title}</h3>
      <p className={`mt-2 text-sm leading-6 ${ui.muted}`}>{exercise.body}</p>

      <div className={`mt-5 rounded-2xl p-4 ${isDark ? 'bg-white/5' : 'bg-[#EEF2F0]'}`}>
        <div className="flex items-center justify-between gap-3">
          <p className={`text-sm font-semibold ${ui.warmText}`}>{currentPhase}</p>
          <p className={`text-xs ${ui.faint}`}>{Math.round(progress)}%</p>
        </div>
        <div className={`mt-3 h-2 overflow-hidden rounded-full ${isDark ? 'bg-white/10' : 'bg-[#E6EAE7]'}`}>
          <div className={`h-full rounded-full transition-all duration-500 ${isDark ? 'bg-[#3BBFB0]' : 'bg-[#3BBFB0]'}`} style={{ width: `${progress}%` }} />
        </div>
        <div className="mt-5 flex justify-center">
          <div className={`flex h-24 w-24 items-center justify-center rounded-full border transition-all duration-700 ${isRunning ? isDark ? 'scale-110 border-[#3BBFB0] bg-[#3BBFB0]/20' : 'scale-110 border-[#3BBFB0] bg-[#E8F4F1]' : isDark ? 'border-white/10 bg-[#242A30]' : 'border-[#E6EAE7] bg-[#F5F6F4]'}`}>
            <span className={`text-center text-xs font-semibold uppercase tracking-[0.14em] ${isDark ? 'text-[#3BBFB0]' : 'text-[#1A3A35]'}`}>{isRunning ? 'Breathe' : remainingSeconds === 0 && isActive ? 'Done' : 'Ready'}</span>
          </div>
        </div>
      </div>

      <ol className={`mt-4 space-y-2 text-sm leading-6 ${ui.muted}`}>
        {exercise.steps.map((step, index) => (
          <li key={step} className={`rounded-xl px-3 py-2 transition-colors ${isActive && index === activeStepIndex ? isDark ? 'bg-white/8 text-[#E0ECD6]' : 'bg-[#EEF2F0] text-[#141618]' : ''}`}>
            {index + 1}. {step}
          </li>
        ))}
      </ol>

      <div className="mt-5 flex flex-wrap gap-2">
        {isRunning ? (
          <button onClick={onPause} aria-label={`Pause ${exercise.title}`} className={`flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold ${ui.ghostButton}`}><Pause size={14} /> Pause</button>
        ) : (
          <button onClick={onStart} aria-label={`${isActive && remainingSeconds > 0 ? 'Resume' : 'Start'} ${exercise.title}`} className={`flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold ${ui.accentButton}`}><Play size={14} /> {isActive && remainingSeconds > 0 ? 'Resume' : 'Start'}</button>
        )}
        <button onClick={onReset} aria-label={`Reset ${exercise.title}`} className={`flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold ${ui.ghostButton}`}><RotateCcw size={14} /> Reset</button>
      </div>
    </article>
  );
}

function formatTime(totalSeconds: number) {
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes}:${seconds.toString().padStart(2, '0')}`;
}

function SupportSection({ ui, isDark, tourTarget }: { ui: ReturnType<typeof makeUiType>; isDark: boolean; tourTarget?: TourTarget }) {
  return (
    <div className="space-y-6">
      <section className={`rounded-3xl border p-5 ${ui.panel}`}>
        <div className="flex items-center gap-3">
          <Shield className={ui.accentText} />
          <div>
            <h2 className="text-3xl font-semibold">Emergency support</h2>
            <p className={`mt-1 text-sm ${ui.muted}`}>For moments of distress, use immediate grounding and reach trusted support in India.</p>
          </div>
        </div>
      </section>

      <div className="grid gap-4 md:grid-cols-2">
        <article className={`rounded-3xl border p-5 ${ui.panel} ${tourHighlight(tourTarget === 'support-calm')}`}>
          <h3 className="text-lg font-semibold">Immediate calming</h3>
          <ol className={`mt-4 space-y-3 text-sm leading-6 ${ui.muted}`}>
            <li>1. Put both feet on the floor.</li>
            <li>2. Name five things you can see.</li>
            <li>3. Exhale slowly for six seconds.</li>
            <li>4. Call 112 now if there is immediate danger.</li>
            <li>5. Message or call a trusted adult nearby.</li>
          </ol>
        </article>
        <article className={`rounded-3xl border p-5 ${isDark ? 'border-[#3BBFB0]/25 bg-[#1A3035]' : 'border-[#3BBFB0]/45 bg-[#E8F4F1]'} ${tourHighlight(tourTarget === 'support-emergency')}`}>
          <h3 className="text-lg font-semibold">Use this first if unsafe</h3>
          <p className={`mt-3 text-sm leading-7 ${ui.muted}`}>If you might hurt yourself, someone else may hurt you, or you need medical help, call emergency services immediately and move near a trusted person. Sahaay can support you, but it cannot replace real-time emergency care.</p>
          <a href="tel:112" className={`mt-5 inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold ${ui.accentButton}`}>
            <PhoneCall size={15} /> Call 112
          </a>
        </article>
      </div>

      <section className={`space-y-3 rounded-3xl ${tourHighlight(tourTarget === 'support-helplines')}`}>
        <div>
          <h3 className="text-xl font-semibold">Major India helplines</h3>
          <p className={`mt-1 text-sm ${ui.muted}`}>Keep these visible for urgent support, students, minors, and family safety.</p>
        </div>
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {emergencyHelplines.map((resource) => <SupportResourceCard key={resource.name} resource={resource} ui={ui} isDark={isDark} icon="emergency" />)}
        </div>
      </section>

      <section className={`space-y-3 rounded-3xl ${tourHighlight(tourTarget === 'support-counselling')}`}>
        <div>
          <h3 className="text-xl font-semibold">Free counselling options by region</h3>
          <p className={`mt-1 text-sm ${ui.muted}`}>Useful when you need a trained listener but are not in immediate physical danger.</p>
        </div>
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {counselingResources.map((resource) => <SupportResourceCard key={`${resource.region}-${resource.name}`} resource={resource} ui={ui} isDark={isDark} icon="counselling" />)}
        </div>
      </section>
    </div>
  );
}

function SupportResourceCard({ resource, ui, isDark, icon }: { resource: { name: string; number: string; availability: string; note: string; region?: string }; ui: ReturnType<typeof makeUiType>; isDark: boolean; icon: 'emergency' | 'counselling' }) {
  const href = toTelHref(resource.number);
  return (
    <article className={`flex min-h-[190px] flex-col rounded-2xl border p-4 ${ui.panel}`}>
      <div className="flex items-start justify-between gap-3">
        <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl ${isDark ? 'bg-white/6 text-[#3BBFB0]' : 'bg-[#E8F4F1] text-[#1A3A35]'}`}>
          {icon === 'emergency' ? <PhoneCall size={18} /> : <LifeBuoy size={18} />}
        </span>
        <span className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${isDark ? 'bg-white/6 text-[#789098]' : 'bg-[#EEF2F0] text-[#141618]'}`}>
          {resource.availability}
        </span>
      </div>
      <div className="mt-4 min-w-0">
        {resource.region && <p className={`mb-1 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.14em] ${ui.faint}`}><MapPin size={12} /> {resource.region}</p>}
        <h4 className="text-base font-semibold">{resource.name}</h4>
        <p className={`mt-1 break-words text-xl font-semibold ${ui.warmText}`}>{resource.number}</p>
        <p className={`mt-2 text-sm leading-6 ${ui.muted}`}>{resource.note}</p>
      </div>
      <div className="mt-auto flex flex-wrap gap-2 pt-4">
        {href && <a href={href} className={`inline-flex items-center gap-2 rounded-full px-3 py-2 text-sm font-semibold ${ui.ghostButton}`}><PhoneCall size={14} /> Call</a>}
        <span className={`inline-flex items-center gap-2 rounded-full px-3 py-2 text-xs ${isDark ? 'bg-white/5 text-[#789098]' : 'bg-[#EEF2F0] text-[#789098]'}`}>
          <Clock3 size={13} /> Verify hours if possible
        </span>
      </div>
    </article>
  );
}

function toTelHref(number: string) {
  const firstNumber = number.split('/')[0]?.trim();
  const digits = firstNumber.replace(/[^\d+]/g, '');
  return digits ? `tel:${digits}` : '';
}

function RightRail({ ui, isDark, checkIn, patterns, copingPlan, reflection, waveState, micStream, agentStream, onRestartTour }: { ui: ReturnType<typeof makeUiType>; isDark: boolean; checkIn: MoodCheckIn | null; patterns: WellnessPattern | null; copingPlan: CopingPlan | null; reflection: DailyReflection | null; waveState: 'idle' | 'user' | 'agent'; micStream: MediaStream | null; agentStream: MediaStream | null; onRestartTour: () => void }) {
  return (
    <aside className="hidden flex-col gap-4 lg:flex"><section className={`rounded-2xl border p-4 ${ui.panel}`}><VoiceWave state={waveState} height={54} micStream={micStream} agentStream={agentStream} /><p className={`mt-2 text-xs ${ui.muted}`}>Realtime companion ready</p></section><section className={`rounded-2xl border p-4 ${ui.panel}`}><PanelTitle icon={<HeartPulse size={17} />} title="Today's state" muted={ui.muted} />{checkIn ? <div className="mt-4"><p className="text-2xl font-semibold">{formatMood(checkIn.mood)}</p><p className={`mt-1 text-sm leading-6 ${ui.muted}`}>{checkIn.summary}</p><Meter label="Stress" value={checkIn.stress_level} color="bg-[#E8A44A]" isDark={isDark} /><Meter label="Energy" value={checkIn.energy_level} color="bg-[#3BBFB0]" isDark={isDark} /></div> : <EmptyText text="Your check-in summary will appear here." className={ui.muted} />}</section><section className={`rounded-2xl border p-4 ${ui.panel}`}><PanelTitle icon={<Brain size={17} />} title="Patterns" muted={ui.muted} />{patterns ? <div className="mt-4 space-y-3"><p className={`rounded-xl px-3 py-2 text-sm ${isDark ? 'bg-white/6 text-[#E0ECD6]' : 'bg-[#EEF2F0] text-[#141618]'}`}>{patterns.emotional_tone}</p><InsightList title="Likely triggers" items={patterns.likely_triggers} isDark={isDark} /></div> : <EmptyText text="Sahaay will name patterns after it has enough context." className={ui.muted} />}</section>{copingPlan && <section className={`rounded-2xl border p-4 ${ui.panel}`}><PanelTitle icon={<Sparkles size={17} />} title="Small reset" muted={ui.muted} /><p className="mt-4 text-lg font-semibold">{copingPlan.title}</p><p className={`mt-1 text-sm ${ui.muted}`}>{copingPlan.duration}</p></section>}{reflection && <section className={`rounded-2xl border p-4 ${isDark ? 'border-[#3BBFB0]/25 bg-[#1A3035]' : 'border-[#3BBFB0]/45 bg-[#3BBFB0] text-[#141618]'}`}><p className="text-xs font-medium uppercase tracking-[0.18em] text-[#E0ECD6]">Reflection</p><p className="mt-3 text-sm leading-6">{reflection.insight}</p></section>}<button onClick={onRestartTour} className={`rounded-full px-4 py-2 text-sm font-semibold ${ui.ghostButton}`}>Restart guided tour</button></aside>
  );
}

function PanelTitle({ icon, title, muted }: { icon: React.ReactNode; title: string; muted: string }) { return <div className="flex items-center gap-2"><span className="text-[#3BBFB0]">{icon}</span><h2 className={`text-sm font-semibold ${muted}`}>{title}</h2></div>; }
function EmptyText({ text, className }: { text: string; className: string }) { return <p className={`mt-4 text-sm leading-6 ${className}`}>{text}</p>; }
function Meter({ label, value, color, isDark }: { label: string; value: number; color: string; isDark: boolean }) { return <div className="mt-3"><div className={`mb-1 flex justify-between text-xs ${isDark ? 'text-[#789098]' : 'text-[#789098]'}`}><span>{label}</span><span>{value}/10</span></div><div className={`h-2 rounded-full ${isDark ? 'bg-white/8' : 'bg-[#EEF2F0]'}`}><div className={`h-2 rounded-full ${color}`} style={{ width: clampPercent(value) }} /></div></div>; }
function InsightList({ title, items, isDark }: { title: string; items: string[]; isDark: boolean }) { if (items.length === 0) return null; return <div><p className={`mb-2 text-xs font-semibold uppercase tracking-[0.12em] ${isDark ? 'text-[#789098]' : 'text-[#789098]'}`}>{title}</p><div className="flex flex-wrap gap-2">{items.map((item) => <span key={item} className={`rounded-full border px-3 py-1 text-xs ${isDark ? 'border-white/10 bg-white/5 text-[#789098]' : 'border-[#E6EAE7] bg-[#F5F6F4] text-[#789098]'}`}>{item}</span>)}</div></div>; }

function TourOverlay({ ui, isDark, step, setStep, onClose }: { ui: ReturnType<typeof makeUiType>; isDark: boolean; step: number; setStep: (step: number) => void; onClose: () => void }) {
  const stop = tourStops[step];
  const isLast = step === tourStops.length - 1;
  return (
    <>
    <div className="pointer-events-none fixed inset-0 z-40 bg-black/68" />
    <div className="pointer-events-none fixed inset-0 z-[80] flex items-end justify-center p-4 lg:items-start lg:justify-end lg:pt-24 lg:pr-8">
      <div role="dialog" aria-modal="true" aria-labelledby="guided-tour-title" className={`pointer-events-auto w-full max-w-lg rounded-3xl border p-6 shadow-2xl ${isDark ? 'border-[#3BBFB0]/16 bg-[#1C2024] text-[#E0ECD6]' : 'border-[#E6EAE7] bg-[#F5F6F4] text-[#141618]'}`}>
        <div className="mb-4 flex items-center justify-between"><p className={`text-xs font-medium uppercase tracking-[0.18em] ${ui.faint}`}>Guided tour</p><button onClick={onClose} aria-label="Skip guided tour" className={`rounded-full px-3 py-1 text-xs ${ui.ghostButton}`}>Skip</button></div>
        <div className={`mb-5 h-2 rounded-full ${isDark ? 'bg-white/8' : 'bg-[#EEF2F0]'}`}><div className={`h-2 rounded-full ${isDark ? 'bg-[#3BBFB0]' : 'bg-[#3BBFB0]'}`} style={{ width: `${((step + 1) / tourStops.length) * 100}%` }} /></div>
        <h2 id="guided-tour-title" className="text-2xl font-semibold">{stop.title}</h2>
        <p className={`mt-3 text-sm leading-7 ${ui.muted}`}>{stop.body}</p>
        <div className="mt-6 flex items-center justify-between"><button onClick={() => setStep(Math.max(0, step - 1))} disabled={step === 0} className={`flex items-center gap-2 rounded-full px-4 py-2 text-sm disabled:opacity-40 ${ui.ghostButton}`}><ChevronLeft size={15} /> Back</button><button onClick={() => isLast ? onClose() : setStep(step + 1)} className={`flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold ${ui.accentButton}`}>{isLast ? 'Finish tour' : 'Next'} {isLast ? <Check size={15} /> : <ChevronRight size={15} />}</button></div>
      </div>
    </div>
    </>
  );
}
