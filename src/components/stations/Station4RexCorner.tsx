import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'motion/react';
import {
  Volume2,
  CheckCircle2,
  Star,
  Sparkles,
  Trash2,
  Send,
  ArrowLeft,
  X,
  Home,
} from 'lucide-react';
import curriculum from '../../data/curriculum.json';
import { TopHud } from '../ui/TopHud';
import { StationHeaderBar } from '../ui/StationHeaderBar';
import { CharacterMood, RexCharacter } from '../characters/ToyCharacters';
import { StageCompleteModal } from '../ui/StageCompleteModal';
import { HighlightedText } from '../ui/HighlightedText';
import { SparklePop } from '../ui/SparklePop';
import { AmbientSkyRoom } from '../ui/AmbientSkyRoom';
import { emitCoinFly, emitStarFly } from '../ui/GameJuiceOverlay';
import { useGameStore } from '../../store/gameStore';
import { soundEngine } from '../../audio/soundEngine';
import {
  calculateCoinsForStep,
  calculateStars,
  checkDictationAssembly,
  classifyAttemptOutcome,
  createRandomSeed,
  DictationItem,
  evaluateStation4Completion,
  formatChildName,
  normalizePersianWord,
  prioritizeUnseenItems,
  RexTabId,
  shouldShowFlashlightHint,
  shuffleArray,
  toPersianNumber,
} from '../../game/rules';

type DictationTier = 1 | 2;

const TAB_LABELS: Record<RexTabId, string> = {
  dictation: 'دیکته با مکعب',
  stories: 'قصه و درک مطلب',
  radar: 'رادار صداها',
  poem: 'شعر ستاره',
};

const POEM_STANZAS: Array<{
  num: 1 | 2 | 3 | 4;
  lines: [string, string];
  highlightForDelivery?: number;
}> = [
  { num: 1, lines: ['باد آسمان را / دیشب تکان داد', 'سه تا ستاره / در دستم افتاد'] },
  {
    num: 2,
    lines: ['بودند آن‌ها / بسیار زیبا', 'یک دانه‌اش را / دادم به بابا'],
    highlightForDelivery: 0,
  },
  {
    num: 3,
    lines: ['آن دیگری را / دادم به مادر', 'دیدم که مانده / یک دانه دیگر'],
    highlightForDelivery: 1,
  },
  {
    num: 4,
    lines: ['آن را به بالا / پرتاب کردم', 'این کارها را / در خواب کردم'],
    highlightForDelivery: 2,
  },
];

const STORY_EVIDENCE: Record<
  string,
  { question: string; expectedOrder: number; explanation: string }
> = {
  'story-bear': {
    question: 'کدوم کارت نشون می‌ده خرس کوچولو دقیقاً چرا بیمار شد؟',
    expectedOrder: 3,
    explanation: 'دقیقاً! چون با دست‌های کثیفش عسل خورد، میکروب‌ها او را بیمار کردند.',
  },
  'story-health': {
    question: 'کدوم کارت سفارشِ پیامبر(ص) درباره‌ی غذا خوردن رو نشون می‌ده؟',
    expectedOrder: 3,
    explanation: 'آفرین! پیامبر(ص) فرمودند پیش از سیر شدن دست از غذا بکشند.',
  },
  'story-rabbits': {
    question: 'کدوم کارت نشون می‌ده دُم‌پنبه‌ای درباره‌ی مراقبت از گوش چه گفت؟',
    expectedOrder: 3,
    explanation: 'عالی! دُم‌پنبه‌ای گفت باید گوش‌ها را همیشه تمیز نگه داریم.',
  },
  'story-hanayi': {
    question: 'کدوم کارت نشون می‌ده پرنده‌های همسایه چطور به حنایی کمک کردند؟',
    expectedOrder: 3,
    explanation: 'درسته! پرنده‌ها او را بلند کردند و در گودال آب انداختند تا تمیز شود.',
  },
};

/** Custom crisp illustrated SVG scene artwork for Sound Radar (replacing emoji-only cards) */
function RadarSceneArtwork({ soundId }: { soundId: string }) {
  if (soundId === 'snd-1') {
    // Singing birds on green branch in sunlit garden
    return (
      <svg viewBox="0 0 160 104" className="w-full h-16 sm:h-28 rounded-xl" aria-hidden="true">
        <rect width="160" height="104" rx="14" fill="#E0F2FE" />
        <circle cx="132" cy="24" r="14" fill="#FDE047" />
        <path d="M0 84 Q40 66 80 80 T160 76 L160 104 L0 104 Z" fill="#86EFAC" />
        <path d="M12 64 Q64 46 122 58" stroke="#92400E" strokeWidth="7" strokeLinecap="round" fill="none" />
        <ellipse cx="44" cy="48" rx="12" ry="6" fill="#4ADE80" transform="rotate(-18 44 48)" />
        <ellipse cx="106" cy="54" rx="11" ry="5" fill="#22C55E" transform="rotate(20 106 54)" />
        {/* Blue bird */}
        <circle cx="64" cy="44" r="11" fill="#38BDF8" />
        <circle cx="72" cy="39" r="7" fill="#38BDF8" />
        <polygon points="79,38 87,40 79,43" fill="#F59E0B" />
        <circle cx="74" cy="38" r="1.8" fill="#0F172A" />
        {/* Yellow bird */}
        <circle cx="96" cy="46" r="9" fill="#FBBF24" />
        <circle cx="89" cy="42" r="6" fill="#FBBF24" />
        <polygon points="83,41 76,43 83,45" fill="#EA580C" />
        <circle cx="88" cy="41" r="1.6" fill="#0F172A" />
        {/* Musical notes */}
        <text x="58" y="24" fontSize="14" fill="#0284C7" fontWeight="bold">♪</text>
        <text x="92" y="22" fontSize="13" fill="#0369A1" fontWeight="bold">♫</text>
      </svg>
    );
  }
  if (soundId === 'snd-2') {
    // Honking truck on busy street
    return (
      <svg viewBox="0 0 160 104" className="w-full h-16 sm:h-28 rounded-xl" aria-hidden="true">
        <rect width="160" height="104" rx="14" fill="#FEF3C7" />
        <rect x="0" y="76" width="160" height="28" fill="#475569" />
        <line x1="12" y1="90" x2="148" y2="90" stroke="#FDE047" strokeWidth="3" strokeDasharray="12 10" />
        {/* Truck body */}
        <rect x="52" y="34" width="76" height="40" rx="6" fill="#EF4444" stroke="#991B1B" strokeWidth="3" />
        <path d="M26 50 L52 44 L52 74 L22 74 L22 58 Z" fill="#3B82F6" stroke="#1E3A8A" strokeWidth="3" />
        <rect x="29" y="50" width="16" height="11" rx="2" fill="#BAE6FD" />
        <circle cx="38" cy="76" r="9" fill="#0F172A" stroke="#CBD5E1" strokeWidth="3" />
        <circle cx="106" cy="76" r="9" fill="#0F172A" stroke="#CBD5E1" strokeWidth="3" />
        {/* Loud honk waves */}
        <path d="M18 42 Q8 34 14 22" stroke="#DC2626" strokeWidth="3.5" fill="none" strokeLinecap="round" />
        <path d="M26 36 Q18 28 24 18" stroke="#EA580C" strokeWidth="3" fill="none" strokeLinecap="round" />
        <text x="12" y="18" fontSize="12" fill="#B91C1C" fontWeight="bold">بوق!</text>
      </svg>
    );
  }
  if (soundId === 'snd-3') {
    // Cozy cradle under crescent moon (Lullaby)
    return (
      <svg viewBox="0 0 160 104" className="w-full h-16 sm:h-28 rounded-xl" aria-hidden="true">
        <rect width="160" height="104" rx="14" fill="#1E1B4B" />
        <path d="M126 16 A15 15 0 1 0 138 38 A12 12 0 1 1 126 16 Z" fill="#FDE047" />
        <circle cx="32" cy="24" r="2.2" fill="#FEF08A" />
        <circle cx="64" cy="18" r="2" fill="#BAE6FD" />
        <circle cx="96" cy="26" r="2.5" fill="#FEF08A" />
        {/* Wooden Cradle */}
        <path d="M40 62 L120 62 L112 84 L48 84 Z" fill="#D97706" stroke="#92400E" strokeWidth="3" />
        <path d="M36 86 Q80 98 124 86" stroke="#F59E0B" strokeWidth="4" fill="none" strokeLinecap="round" />
        {/* Baby pillow & sleeping face */}
        <circle cx="66" cy="57" r="10" fill="#FDE68A" />
        <path d="M62 57 Q64 59 66 57 M68 57 Q70 59 72 57" stroke="#78350F" strokeWidth="1.8" fill="none" />
        <rect x="74" y="54" width="36" height="14" rx="6" fill="#F9A8D4" />
        {/* Soft notes */}
        <text x="26" y="48" fontSize="14" fill="#FDE047">♪</text>
        <text x="108" y="48" fontSize="14" fill="#93C5FD">♫</text>
      </svg>
    );
  }
  // snd-4: Noisy classroom with chalkboard & overlapping shouts
  return (
    <svg viewBox="0 0 160 104" className="w-full h-16 sm:h-28 rounded-xl" aria-hidden="true">
      <rect width="160" height="104" rx="14" fill="#FEE2E2" />
      <rect x="28" y="14" width="104" height="44" rx="6" fill="#14532D" stroke="#92400E" strokeWidth="4" />
      <line x1="42" y1="28" x2="90" y2="28" stroke="#E2E8F0" strokeWidth="2.5" strokeLinecap="round" />
      <line x1="42" y1="40" x2="74" y2="40" stroke="#FDE047" strokeWidth="2.5" strokeLinecap="round" />
      {/* Shouting speech bubbles */}
      <rect x="12" y="52" width="44" height="24" rx="10" fill="#FFFFFF" stroke="#EF4444" strokeWidth="2.5" />
      <text x="22" y="68" fontSize="11" fill="#DC2626" fontWeight="bold">هی! ها!</text>
      <rect x="104" y="48" width="44" height="24" rx="10" fill="#FFFFFF" stroke="#EA580C" strokeWidth="2.5" />
      <text x="114" y="64" fontSize="11" fill="#C2410C" fontWeight="bold">وااای!</text>
      {/* Kids heads */}
      <circle cx="48" cy="88" r="10" fill="#FDBA74" />
      <circle cx="80" cy="88" r="10" fill="#FCD34D" />
      <circle cx="112" cy="88" r="10" fill="#FCA5A5" />
    </svg>
  );
}

export function Station4RexCorner() {
  const {
    addCoins,
    completeStation,
    completeSubSection,
    subSectionProgress,
    recordMissedWord,
    recordSkillResult,
    markItemsSeen,
    seenItemIds,
    customDictationWords,
    saveChildSentence,
    childName,
    setScreen,
    consumePendingSubTab,
    setLastActivity,
  } = useGameStore();

  const shouldReduceMotion = useReducedMotion();
  const timersRef = useRef<number[]>([]);
  const initialSeenRef = useRef<string[]>(seenItemIds);

  const clearTimers = () => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  };

  const schedule = (fn: () => void, ms: number) => {
    const id = window.setTimeout(() => {
      timersRef.current = timersRef.current.filter((t) => t !== id);
      fn();
    }, ms);
    timersRef.current.push(id);
  };

  useEffect(() => {
    return () => {
      clearTimers();
      soundEngine.stopActiveClips();
    };
  }, []);

  const [sessionSeed, setSessionSeed] = useState<number>(() => createRandomSeed());
  const [activeTab, setActiveTab] = useState<RexTabId>(() => {
    const pending = consumePendingSubTab();
    if (
      pending === 'dictation' ||
      pending === 'stories' ||
      pending === 'radar' ||
      pending === 'poem'
    ) {
      return pending;
    }
    return 'dictation';
  });
  const [dicTier, setDicTier] = useState<DictationTier>(1);
  const [mood, setMood] = useState<CharacterMood>('idle');
  const [guideMessage, setGuideMessage] = useState(
    'دکمه‌ی ضبط‌صوت رو بزن و با مکعب‌های چوبی کلمه رو بساز!',
  );
  const [mistakes, setMistakes] = useState(0);
  const [wrongOnCurrent, setWrongOnCurrent] = useState(0);
  const [manualHint, setManualHint] = useState(false);
  const [coinsEarned, setCoinsEarned] = useState(0);
  const [completedTabs, setCompletedTabs] = useState<Record<RexTabId, boolean>>(() => ({
    dictation: Boolean(subSectionProgress['station4:dictation']),
    stories: Boolean(subSectionProgress['station4:stories']),
    radar: Boolean(subSectionProgress['station4:radar']),
    poem: Boolean(subSectionProgress['station4:poem']),
  }));
  const [subRewardBanner, setSubRewardBanner] = useState<{
    finishedTab: RexTabId;
    nextTab: RexTabId | null;
    remainingCount: number;
  } | null>(null);
  const [stageDone, setStageDone] = useState(false);

  const dictationItemsForTier: Array<DictationItem & { sourcePage?: number; tier?: number }> =
    useMemo(() => {
      const bookPool = (
        curriculum.dictationWords as Array<DictationItem & { sourcePage?: number; tier?: number }>
      ).filter((w) => w.tier === dicTier);
      const bookTier = prioritizeUnseenItems(
        bookPool,
        initialSeenRef.current,
        4,
        sessionSeed + dicTier * 53,
      );
      if (dicTier === 1 && customDictationWords.length > 0) {
        return [...shuffleArray(customDictationWords, sessionSeed + 19), ...bookTier];
      }
      return bookTier;
    }, [customDictationWords, dicTier, sessionSeed]);

  const [dicIdx, setDicIdx] = useState(0);
  const [selectedBlockIds, setSelectedBlockIds] = useState<number[]>([]);
  const [dicSuccess, setDicSuccess] = useState(false);
  const [dicWrongState, setDicWrongState] = useState(false);
  const [shakingKey, setShakingKey] = useState<string | null>(null);
  const [audioPlayingPulse, setAudioPlayingPulse] = useState(false);
  const [radarWavePulse, setRadarWavePulse] = useState(false);

  // Explicit "Next" states for Stories / Radar / Poem so feedback stays readable
  const [tfSolved, setTfSolved] = useState(false);
  const [mcqSolved, setMcqSolved] = useState(false);
  const [radarSolved, setRadarSolved] = useState(false);
  const [evidenceSolved, setEvidenceSolved] = useState(false);

  // Poem synchronous stanza highlight + flying star state
  const [activePoemStanza, setActivePoemStanza] = useState<number | null>(null);
  const [flyingStarTarget, setFlyingStarTarget] = useState<string | null>(null);

  const triggerShake = (key: string) => {
    setShakingKey(key);
    schedule(() => setShakingKey((prev) => (prev === key ? null : prev)), 440);
  };

  useEffect(() => {
    return soundEngine.subscribePlayback(({ voicePlaying, effectPlaying }) => {
      setAudioPlayingPulse(voicePlaying);
      setRadarWavePulse(effectPlaying);
      if (voicePlaying) {
        setMood((prev) => (prev === 'idle' ? 'talking' : prev));
      } else {
        setMood((prev) => (prev === 'talking' ? 'idle' : prev));
      }
    });
  }, []);

  const currentDic = dictationItemsForTier[dicIdx];
  const dicPool = useMemo(() => {
    if (!currentDic) return [];
    const items = [...currentDic.blocks, currentDic.distractor].map((text, i) => ({
      id: i,
      text,
      isDistractor: i === currentDic.blocks.length,
    }));
    return shuffleArray(items, sessionSeed + dicIdx * 17 + dicTier * 31 + 17);
  }, [currentDic, dicIdx, dicTier, sessionSeed]);

  const shuffledStories = useMemo(
    () => shuffleArray(curriculum.stories, sessionSeed + 149),
    [sessionSeed],
  );
  const shuffledTrueFalse = useMemo(
    () =>
      prioritizeUnseenItems(curriculum.trueFalse, initialSeenRef.current, 4, sessionSeed + 173),
    [sessionSeed],
  );
  const shuffledMcqs = useMemo(
    () =>
      prioritizeUnseenItems(
        curriculum.comprehensionMcqs,
        initialSeenRef.current,
        3,
        sessionSeed + 187,
      ),
    [sessionSeed],
  );
  const shuffledSoundRadar = useMemo(
    () => shuffleArray(curriculum.soundRadar, sessionSeed + 197),
    [sessionSeed],
  );
  const shuffledPoemTargets = useMemo(
    () => shuffleArray(curriculum.starPoem.deliveries, sessionSeed + 223),
    [sessionSeed],
  );

  const [storyIdx, setStoryIdx] = useState(0);
  const [completedStoryIds, setCompletedStoryIds] = useState<string[]>([]);
  const [orderedSteps, setOrderedSteps] = useState<number[]>([]);
  const [tfIdx, setTfIdx] = useState(0);
  const [mcqIdx, setMcqIdx] = useState(0);
  const [storyPhase, setStoryPhase] = useState<
    'sequence' | 'evidence' | 'truefalse' | 'mcq' | 'create-sentence'
  >('sequence');
  const [childSentence, setChildSentence] = useState('');
  const [childSentenceSaved, setChildSentenceSaved] = useState(false);

  const currentStory = shuffledStories[storyIdx];
  const currentEvidence = currentStory ? STORY_EVIDENCE[currentStory.id] : undefined;
  const shuffledStorySteps = useMemo(() => {
    if (!currentStory) return [];
    return shuffleArray(currentStory.steps, sessionSeed + storyIdx * 41 + 41);
  }, [currentStory, sessionSeed, storyIdx]);
  const currentTf = shuffledTrueFalse[tfIdx];
  const currentMcq = shuffledMcqs[mcqIdx];
  const currentMcqOptions = useMemo(() => {
    if (!currentMcq) return [];
    return shuffleArray(
      [currentMcq.correct, ...currentMcq.distractors],
      sessionSeed + mcqIdx * 31 + 91,
    );
  }, [currentMcq, mcqIdx, sessionSeed]);

  const [radarIdx, setRadarIdx] = useState(0);
  const [radarMatchedScene, setRadarMatchedScene] = useState(false);
  const currentSound = shuffledSoundRadar[radarIdx];
  const sceneOptions = useMemo(() => {
    if (!currentSound) return [];
    const others = shuffleArray(
      curriculum.soundRadar.filter((s) => s.id !== currentSound.id),
      sessionSeed + radarIdx * 37,
    ).slice(0, 2);
    return shuffleArray([currentSound, ...others], sessionSeed + radarIdx * 61 + 61);
  }, [currentSound, radarIdx, sessionSeed]);

  const [starDeliveryIdx, setStarDeliveryIdx] = useState(0);
  const [deliveredTargets, setDeliveredTargets] = useState<string[]>([]);
  const currentDelivery = curriculum.starPoem.deliveries[starDeliveryIdx];

  const showHint = manualHint || shouldShowFlashlightHint(wrongOnCurrent);

  const tabGuideMap = {
    dictation: 'station4_dictation',
    stories: 'station4_stories',
    radar: 'station4_radar',
    poem: 'station4_poem',
  } as const;

  useEffect(() => {
    soundEngine.preloadCharacterReactions(['rex']);
    soundEngine.preloadRadarSounds();
  }, []);

  useEffect(() => {
    setLastActivity({
      screen: 'station4',
      subTab: activeTab,
      label: `ایستگاه ۴: ${TAB_LABELS[activeTab]}`,
    });
    const line = soundEngine.playWoodySectionGuide(tabGuideMap[activeTab]);
    setGuideMessage(line);
    if (activeTab === 'poem') {
      soundEngine.preloadStaticVoice('poem_full');
      soundEngine.preloadStaticVoice('poem_verse_1');
      soundEngine.preloadStaticVoice('poem_verse_2');
      soundEngine.preloadStaticVoice('poem_verse_3');
      soundEngine.preloadStaticVoice('poem_verse_4');
    }
  }, [activeTab, setLastActivity]);

  useEffect(() => {
    if (activeTab === 'dictation' && currentDic && !currentDic.isCustom) {
      soundEngine.preloadStaticVoice(`items/dic_word_${currentDic.id}`);
      soundEngine.preloadStaticVoice(`items/dic_${currentDic.id}`);
      soundEngine.preloadStaticVoice(`items/dic_slow_${currentDic.id}`);
    }
  }, [activeTab, currentDic]);

  /**
   * CRITICAL BUG FIX:
   * Finishing one sub-tab (e.g. jumping straight to Poem) NEVER completes Station 4 prematurely!
   * Full Station 4 medal (1..3 stars) is awarded ONLY when ALL 4 sub-tabs are complete.
   */
  const finishTab = (tab: RexTabId) => {
    completeSubSection(`station4:${tab}`);
    const updated: Record<RexTabId, boolean> = { ...completedTabs, [tab]: true };
    setCompletedTabs(updated);
    setWrongOnCurrent(0);
    setManualHint(false);

    const evalResult = evaluateStation4Completion(updated);
    if (evalResult.allComplete) {
      const stars = calculateStars(mistakes, 12);
      completeStation('station4', stars, 30);
      emitStarFly(null, stars);
      emitCoinFly(null, 5);
      soundEngine.playStageFanfare();
      soundEngine.triggerCharacterReaction('rex', 'victory');
      setSubRewardBanner(null);
      setStageDone(true);
    } else {
      emitCoinFly(null, 4);
      soundEngine.playComboDing(5);
      setSubRewardBanner({
        finishedTab: tab,
        nextTab: evalResult.nextIncompleteTab,
        remainingCount: evalResult.remainingTabs.length,
      });
    }
  };

  const playDictationMode = (mode: 'word' | 'sentence' | 'slow') => {
    if (!currentDic) return;
    soundEngine.playWoodClick();
    if (currentDic.isCustom) {
      const text = mode === 'sentence' ? `${currentDic.word}. ${currentDic.sentence}` : currentDic.word;
      soundEngine.speakPersian(text, { character: 'rex', slow: mode === 'slow' });
      return;
    }
    if (mode === 'word') {
      soundEngine.playStaticVoice(`items/dic_word_${currentDic.id}`, currentDic.word, {
        character: 'rex',
      });
    } else if (mode === 'slow') {
      soundEngine.playStaticVoice(`items/dic_slow_${currentDic.id}`, currentDic.word, {
        character: 'rex',
        slow: true,
      });
    } else {
      soundEngine.playStaticVoice(
        `items/dic_${currentDic.id}`,
        `${currentDic.word}. ${currentDic.sentence}`,
        { character: 'rex' },
      );
    }
  };

  const handleRequestHint = () => {
    setManualHint(true);
    setMood('hint');
    if (activeTab === 'dictation' && currentDic) {
      recordMissedWord({
        word: currentDic.word,
        sentence: currentDic.sentence,
        blocks: currentDic.blocks,
        distractor: currentDic.distractor,
      });
    }
    soundEngine.triggerCharacterReaction('rex', 'hint');
  };

  // Non-destructive block selection: tap a misplaced block in the tray (with ×) to remove ONLY that block!
  const handleToggleBlock = (blockId: number) => {
    if (dicSuccess || !currentDic) return;
    soundEngine.playWoodClick();
    if (selectedBlockIds.includes(blockId)) {
      setSelectedBlockIds((prev) => prev.filter((id) => id !== blockId));
      setDicWrongState(false);
      return;
    }
    if (selectedBlockIds.length >= currentDic.blocks.length) return;
    const nextIds = [...selectedBlockIds, blockId];
    setSelectedBlockIds(nextIds);
    setDicWrongState(false);

    const chosenTexts = nextIds.map((id) => dicPool.find((b) => b.id === id)?.text ?? '');
    if (chosenTexts.length === currentDic.blocks.length) {
      if (checkDictationAssembly(chosenTexts, currentDic.word)) {
        const outcome = classifyAttemptOutcome(wrongOnCurrent, manualHint);
        const reward = calculateCoinsForStep(2);
        setCoinsEarned((c) => c + reward);
        addCoins(reward);
        emitCoinFly(null, 3);
        recordSkillResult('dictation', true, outcome);
        markItemsSeen([currentDic.id]);
        setDicSuccess(true);
        setDicWrongState(false);
        setMood('happy');
        soundEngine.playComboDing(3);
        const reaction = soundEngine.triggerCharacterReaction(
          'rex',
          'correct',
          `آفرین ${formatChildName(childName)}! شکل درست کلمه این است: «${currentDic.word}»!`,
        );
        setGuideMessage(reaction);
      } else {
        const nextWrong = wrongOnCurrent + 1;
        setMistakes((m) => m + 1);
        setWrongOnCurrent(nextWrong);
        recordSkillResult('dictation', false, 'needsReview');
        setDicWrongState(true);
        setMood('hint');
        recordMissedWord({
          word: currentDic.word,
          sentence: currentDic.sentence,
          blocks: currentDic.blocks,
          distractor: currentDic.distractor,
        });
        soundEngine.playSlinkyBoing();
        setGuideMessage(
          'روی مکعبِ قرمز (×) بزن تا فقط همان برداشته شود، بعد مکعب درست را بگذار!',
        );
      }
    }
  };

  const handleAdvanceDictation = () => {
    soundEngine.playWoodClick();
    setDicSuccess(false);
    setDicWrongState(false);
    setSelectedBlockIds([]);
    setWrongOnCurrent(0);
    setManualHint(false);
    setMood('idle');
    if (dicIdx + 1 < dictationItemsForTier.length) {
      setDicIdx((i) => i + 1);
      setGuideMessage('دکمه‌ی «فقط کلمه» یا «در جمله» رو بزن و کلمه‌ی بعدی رو بساز!');
    } else if (dicTier === 1) {
      setDicTier(2);
      setDicIdx(0);
      setGuideMessage('عالی بود! حالا درجه‌ی ۲: حروف چسبانِ کلمه + یک حرف هم‌صدا!');
    } else {
      finishTab('dictation');
    }
  };

  const handlePickStoryStep = (orderNum: number) => {
    if (!currentStory || storyPhase !== 'sequence') return;
    const expectedNext = orderedSteps.length + 1;
    if (orderNum === expectedNext) {
      soundEngine.playWoodClick();
      const next = [...orderedSteps, orderNum];
      setOrderedSteps(next);
      setWrongOnCurrent(0);
      setManualHint(false);

      if (next.length === currentStory.steps.length) {
        const reward = calculateCoinsForStep(2);
        setCoinsEarned((c) => c + reward);
        addCoins(reward);
        emitCoinFly(null, 3);
        recordSkillResult('comprehension', true, 'firstTry');
        const nextCompletedStories = completedStoryIds.includes(currentStory.id)
          ? completedStoryIds
          : [...completedStoryIds, currentStory.id];
        setCompletedStoryIds(nextCompletedStories);
        setMood('happy');
        soundEngine.playComboDing(4);
        setEvidenceSolved(false);
        setStoryPhase('evidence');
        setGuideMessage(
          `آفرین! داستان مرتّب شد. حالا بگو: ${STORY_EVIDENCE[currentStory.id]?.question ?? 'کدام کارت مهم‌ترین نکته است؟'}`,
        );
      }
    } else {
      const nextWrong = wrongOnCurrent + 1;
      setMistakes((m) => m + 1);
      setWrongOnCurrent(nextWrong);
      recordSkillResult('comprehension', false, 'needsReview');
      triggerShake(`story-${orderNum}`);
      setMood('hint');
      soundEngine.playSlinkyBoing();
      setGuideMessage(
        `دنبال کارتِ مرحله‌ی «${['اوّل', 'سپس', 'بعد', 'سرانجام'][expectedNext - 1]}» بگرد ${formatChildName(childName)}!`,
      );
    }
  };

  const handlePickEvidenceCard = (orderNum: number) => {
    if (!currentStory || !currentEvidence || evidenceSolved) return;
    if (orderNum === currentEvidence.expectedOrder) {
      setEvidenceSolved(true);
      recordSkillResult('comprehension', true, 'firstTry');
      addCoins(10);
      emitCoinFly(null, 3);
      setCoinsEarned((c) => c + 10);
      soundEngine.playComboDing(4);
      setMood('happy');
      setGuideMessage(currentEvidence.explanation);
    } else {
      setMistakes((m) => m + 1);
      setWrongOnCurrent((w) => w + 1);
      recordSkillResult('comprehension', false, 'needsReview');
      triggerShake(`ev-${orderNum}`);
      soundEngine.playSlinkyBoing();
      setGuideMessage('دوباره سؤال رو بخون و روی کارتی بزن که دقیقاً جوابش رو نشون می‌ده!');
    }
  };

  const handleAdvanceAfterEvidence = () => {
    soundEngine.playWoodClick();
    setEvidenceSolved(false);
    setOrderedSteps([]);
    setMood('idle');
    const nextUnfinishedIdx = shuffledStories.findIndex((st) => !completedStoryIds.includes(st.id));
    if (completedStoryIds.length < Math.min(2, shuffledStories.length) && nextUnfinishedIdx !== -1) {
      setStoryIdx(nextUnfinishedIdx);
      setStoryPhase('sequence');
      setGuideMessage('داستان بعدی رو از «اوّل» تا «سرانجام» بچین!');
    } else {
      setStoryPhase('truefalse');
      setTfIdx(0);
      setTfSolved(false);
      setGuideMessage('حالا جمله‌های درست و نادرست کتاب رو جواب بده!');
    }
  };

  const handleTrueFalse = (answer: boolean) => {
    if (tfSolved || !currentTf) return;
    if (answer === currentTf.isTrue) {
      const outcome = classifyAttemptOutcome(wrongOnCurrent, manualHint);
      const reward = calculateCoinsForStep(2);
      setCoinsEarned((c) => c + reward);
      addCoins(reward);
      emitCoinFly(null, 3);
      recordSkillResult('comprehension', true, outcome);
      markItemsSeen([currentTf.id]);
      setTfSolved(true);
      setMood('happy');
      soundEngine.playComboDing(3);
      setGuideMessage(soundEngine.triggerCharacterReaction('rex', 'correct', currentTf.feedback));
    } else {
      const nextWrong = wrongOnCurrent + 1;
      setMistakes((m) => m + 1);
      setWrongOnCurrent(nextWrong);
      recordSkillResult('comprehension', false, 'needsReview');
      triggerShake(answer ? 'tf-true' : 'tf-false');
      setMood('hint');
      soundEngine.playSlinkyBoing();
      setGuideMessage(soundEngine.triggerCharacterReaction('rex', 'wrong'));
    }
  };

  const handleAdvanceTf = () => {
    soundEngine.playWoodClick();
    setTfSolved(false);
    setWrongOnCurrent(0);
    setManualHint(false);
    setMood('idle');
    if (tfIdx + 1 < shuffledTrueFalse.length) {
      setTfIdx((i) => i + 1);
    } else {
      setStoryPhase('mcq');
      setMcqIdx(0);
      setMcqSolved(false);
      setGuideMessage('عالی بود! حالا به سؤال‌های درک مطلب جواب بده!');
    }
  };

  const handleAnswerMcq = (choice: string) => {
    if (mcqSolved || !currentMcq) return;
    if (choice === currentMcq.correct) {
      const outcome = classifyAttemptOutcome(wrongOnCurrent, manualHint);
      const reward = calculateCoinsForStep(2);
      setCoinsEarned((c) => c + reward);
      addCoins(reward);
      emitCoinFly(null, 3);
      recordSkillResult('comprehension', true, outcome);
      markItemsSeen([currentMcq.id]);
      setMcqSolved(true);
      setMood('happy');
      soundEngine.playComboDing(3);
      setGuideMessage(
        soundEngine.triggerCharacterReaction('rex', 'correct', `آفرین! پاسخ درست: «${currentMcq.correct}»`),
      );
    } else {
      const nextWrong = wrongOnCurrent + 1;
      setMistakes((m) => m + 1);
      setWrongOnCurrent(nextWrong);
      recordSkillResult('comprehension', false, 'needsReview');
      triggerShake(`mcq-${choice}`);
      setMood('hint');
      soundEngine.playSlinkyBoing();
      setGuideMessage(soundEngine.triggerCharacterReaction('rex', 'wrong'));
    }
  };

  const handleAdvanceMcq = () => {
    soundEngine.playWoodClick();
    setMcqSolved(false);
    setWrongOnCurrent(0);
    setManualHint(false);
    setMood('idle');
    if (mcqIdx + 1 < shuffledMcqs.length) {
      setMcqIdx((i) => i + 1);
    } else {
      setStoryPhase('create-sentence');
      setGuideMessage('حالا نوبت توست یک جمله درباره‌ی خرس کوچولو یا خرگوش‌ها بنویسی!');
    }
  };

  const handleSaveChildSentence = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = childSentence.trim();
    if (childSentenceSaved || cleaned.length < 4) return;
    setChildSentenceSaved(true);
    saveChildSentence(cleaned);
    addCoins(15);
    emitCoinFly(null, 4);
    setCoinsEarned((c) => c + 15);
    soundEngine.playComboDing(5);
    soundEngine.triggerCharacterReaction(
      'rex',
      'correct',
      `چه جمله‌ی قشنگی ساختی ${formatChildName(childName)}! «${cleaned}»`,
    );
    schedule(() => {
      setChildSentenceSaved(false);
      setChildSentence('');
      finishTab('stories');
    }, 1100);
  };

  const handleMatchSoundScene = (sceneId: string) => {
    if (radarSolved || !currentSound) return;
    if (sceneId === currentSound.id) {
      soundEngine.playComboDing(2);
      recordSkillResult('comprehension', true, 'firstTry');
      setRadarMatchedScene(true);
      setWrongOnCurrent(0);
      setManualHint(false);
      setMood('happy');
      setGuideMessage(
        soundEngine.triggerCharacterReaction(
          'rex',
          'correct',
          `آفرین! حالا بگو «${currentSound.label}» آرامش‌بخشه یا آزاردهنده؟`,
        ),
      );
    } else {
      const nextWrong = wrongOnCurrent + 1;
      setMistakes((m) => m + 1);
      setWrongOnCurrent(nextWrong);
      recordSkillResult('comprehension', false, 'needsReview');
      triggerShake(`scene-${sceneId}`);
      setMood('hint');
      soundEngine.playSlinkyBoing();
      setGuideMessage(soundEngine.triggerCharacterReaction('rex', 'wrong'));
    }
  };

  const handleRadarSort = (category: 'calm' | 'annoying') => {
    if (radarSolved || !currentSound) return;
    if (category === currentSound.category) {
      const outcome = classifyAttemptOutcome(wrongOnCurrent, manualHint);
      const reward = calculateCoinsForStep(2);
      setCoinsEarned((c) => c + reward);
      addCoins(reward);
      emitCoinFly(null, 3);
      recordSkillResult('comprehension', true, outcome);
      setRadarSolved(true);
      setMood('happy');
      soundEngine.playComboDing(3);
      setGuideMessage(soundEngine.triggerCharacterReaction('rex', 'correct', currentSound.hint));
    } else {
      const nextWrong = wrongOnCurrent + 1;
      setMistakes((m) => m + 1);
      setWrongOnCurrent(nextWrong);
      recordSkillResult('comprehension', false, 'needsReview');
      triggerShake(`cat-${category}`);
      setMood('hint');
      soundEngine.playSlinkyBoing();
      setGuideMessage(
        soundEngine.triggerCharacterReaction(
          'rex',
          'wrong',
          'ببین این صدا گوش ما رو خوش‌حال می‌کنه یا آزار می‌ده!',
        ),
      );
    }
  };

  const handleAdvanceRadar = () => {
    soundEngine.playWoodClick();
    setRadarSolved(false);
    setRadarMatchedScene(false);
    setWrongOnCurrent(0);
    setManualHint(false);
    setMood('idle');
    if (radarIdx + 1 < shuffledSoundRadar.length) {
      setRadarIdx((i) => i + 1);
      setGuideMessage('صدای بعدی رو بشنو و به تصویرش وصل کن!');
    } else {
      finishTab('radar');
    }
  };

  const playFullPoemWithHighlight = () => {
    clearTimers();
    setActivePoemStanza(1);
    soundEngine.playFullStarPoem(curriculum.starPoem.fullText, () => {
      setActivePoemStanza(null);
    });
    // Sync stanza highlights across the ~15s authentic recording
    schedule(() => setActivePoemStanza(2), 3900);
    schedule(() => setActivePoemStanza(3), 7700);
    schedule(() => setActivePoemStanza(4), 11400);
    schedule(() => setActivePoemStanza(null), 16000);
  };

  const playSingleVerse = (num: 1 | 2 | 3 | 4) => {
    clearTimers();
    setActivePoemStanza(num);
    soundEngine.playStarPoemVerse(num, POEM_STANZAS[num - 1].lines.join(' '), () => {
      setActivePoemStanza(null);
    });
    schedule(() => setActivePoemStanza(null), 5000);
  };

  const handleDeliverStar = (targetId: string) => {
    if (flyingStarTarget || !currentDelivery) return;
    if (targetId === currentDelivery.targetId) {
      const outcome = classifyAttemptOutcome(wrongOnCurrent, manualHint);
      const reward = calculateCoinsForStep(3);
      setCoinsEarned((c) => c + reward);
      addCoins(reward);
      emitCoinFly(null, 4);
      recordSkillResult('comprehension', true, outcome);
      setFlyingStarTarget(targetId);
      setDeliveredTargets((prev) => [...prev, targetId]);
      setMood('happy');
      soundEngine.playComboDing(4 + starDeliveryIdx);
      setGuideMessage(
        soundEngine.triggerCharacterReaction('rex', 'correct', currentDelivery.speech),
      );
      setWrongOnCurrent(0);
      setManualHint(false);

      schedule(
        () => {
          setFlyingStarTarget(null);
          setMood('idle');
          if (starDeliveryIdx + 1 < curriculum.starPoem.deliveries.length) {
            setStarDeliveryIdx((i) => i + 1);
          } else {
            finishTab('poem');
          }
        },
        shouldReduceMotion ? 350 : 1050,
      );
    } else {
      const nextWrong = wrongOnCurrent + 1;
      setMistakes((m) => m + 1);
      setWrongOnCurrent(nextWrong);
      recordSkillResult('comprehension', false, 'needsReview');
      triggerShake(`poem-${targetId}`);
      setMood('hint');
      soundEngine.playSlinkyBoing();
      setGuideMessage(
        soundEngine.triggerCharacterReaction(
          'rex',
          'wrong',
          'دکمه‌ی شنیدنِ همان بند شعر رو بزن تا مقصد درست ستاره رو پیدا کنی!',
        ),
      );
    }
  };

  const switchToTab = (tab: RexTabId) => {
    clearTimers();
    soundEngine.stopActiveClips();
    setSubRewardBanner(null);
    setDicWrongState(false);
    setDicSuccess(false);
    setTfSolved(false);
    setMcqSolved(false);
    setRadarSolved(false);
    setEvidenceSolved(false);
    setFlyingStarTarget(null);
    setActivePoemStanza(null);
    soundEngine.playWoodClick();
    setActiveTab(tab);
    setWrongOnCurrent(0);
    setManualHint(false);
  };

  const currentProgress =
    activeTab === 'dictation'
      ? { cur: dicIdx, tot: dictationItemsForTier.length }
      : activeTab === 'stories'
        ? storyPhase === 'sequence' || storyPhase === 'evidence'
          ? { cur: orderedSteps.length, tot: currentStory.steps.length }
          : storyPhase === 'truefalse'
            ? { cur: tfIdx, tot: shuffledTrueFalse.length }
            : storyPhase === 'mcq'
              ? { cur: mcqIdx, tot: shuffledMcqs.length }
              : { cur: 1, tot: 1 }
        : activeTab === 'radar'
          ? { cur: radarIdx, tot: shuffledSoundRadar.length }
          : { cur: starDeliveryIdx, tot: curriculum.starPoem.deliveries.length };

  const evalSummary = evaluateStation4Completion(completedTabs);

  return (
    <div className="h-[100dvh] w-full overflow-hidden flex flex-col andy-wallpaper relative">
      <AmbientSkyRoom />
      <TopHud title="ایستگاه ۴: دیکته و قصه‌های رکس" />

      <main className="relative z-10 flex-1 min-h-0 w-full max-w-6xl mx-auto px-2 sm:px-4 py-1.5 sm:py-2 flex flex-col gap-1.5 sm:gap-2 overflow-hidden">
        <StationHeaderBar
          character="rex"
          mood={mood}
          message={guideMessage}
          currentStep={currentProgress.cur}
          totalSteps={currentProgress.tot}
          hintActive={showHint}
          onRequestHint={handleRequestHint}
          onPlayWoodyGuide={() => {
            setGuideMessage(soundEngine.playWoodySectionGuide(tabGuideMap[activeTab]));
          }}
          onSpeak={() => soundEngine.speakPersian(guideMessage, { character: 'rex' })}
          tabs={[
            {
              id: 'dictation',
              label: '۱. دیکته با مکعب',
              active: activeTab === 'dictation',
              done: completedTabs.dictation,
              activeBg: 'bg-[#0284C7]',
              onClick: () => switchToTab('dictation'),
            },
            {
              id: 'stories',
              label: '۲. قصه و درک مطلب',
              active: activeTab === 'stories',
              done: completedTabs.stories,
              activeBg: 'bg-[#0284C7]',
              onClick: () => switchToTab('stories'),
            },
            {
              id: 'radar',
              label: '۳. رادار صداها',
              active: activeTab === 'radar',
              done: completedTabs.radar,
              activeBg: 'bg-[#0284C7]',
              onClick: () => switchToTab('radar'),
            },
            {
              id: 'poem',
              label: '۴. شعر ستاره',
              active: activeTab === 'poem',
              done: completedTabs.poem,
              activeBg: 'bg-[#0284C7]',
              onClick: () => switchToTab('poem'),
            },
          ]}
        />

        {/* Independent Sub-Tab Reward Banner (NEVER prematurely gives Station 4 medal!) */}
        <AnimatePresence>
          {subRewardBanner && (
            <motion.div
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="shrink-0 bg-gradient-to-l from-[#ECFCCB] via-[#FFFDF5] to-[#FEF3C7] border-3 border-[#7AC943] rounded-2xl px-3 py-2 shadow-lg flex flex-wrap items-center justify-between gap-2"
            >
              <div className="flex items-center gap-2 text-right min-w-0">
                <span className="text-2xl sm:text-3xl shrink-0" aria-hidden="true">
                  {subRewardBanner.finishedTab === 'poem' ? '🌟' : '🎉'}
                </span>
                <div className="min-w-0">
                  <h2 className="text-xs sm:text-base font-black text-[#14532D] truncate">
                    آفرین {formatChildName(childName)}! بخش «{TAB_LABELS[subRewardBanner.finishedTab]}» کامل شد!
                  </h2>
                  <p className="text-[11px] sm:text-xs font-bold text-slate-700 truncate">
                    {toPersianNumber(evalSummary.completedCount)} از ۴ بخش کامل شد —{' '}
                    {toPersianNumber(subRewardBanner.remainingCount)} بخش مانده!
                  </p>
                </div>
              </div>
              {subRewardBanner.nextTab && (
                <button
                  type="button"
                  onClick={() => switchToTab(subRewardBanner.nextTab!)}
                  className="toy-btn btn-sheen min-h-[38px] sm:min-h-[42px] px-3.5 rounded-xl bg-[#0284C7] hover:bg-[#0369A1] text-white border-b-4 border-[#075985] font-black text-xs sm:text-sm flex items-center gap-1.5 shrink-0"
                >
                  <span>برو به {TAB_LABELS[subRewardBanner.nextTab]}</span>
                  <ArrowLeft className="w-4 h-4" />
                </button>
              )}
            </motion.div>
          )}
        </AnimatePresence>

        {/* TAB 1: Two-Tier Dictation */}
        {activeTab === 'dictation' && currentDic && (
          <section className="flex-1 min-h-0 overflow-hidden bg-[#FFFDF5]/95 border-4 border-[#C68B59] rounded-[22px] sm:rounded-[28px] p-2.5 sm:p-4 shadow-xl flex flex-col lg:grid lg:grid-cols-12 gap-2.5 sm:gap-3.5 items-stretch">
            {/* Audio Deck */}
            <div className="shrink-0 lg:col-span-5 bg-[#E0F2FE] border-3 border-[#4AA9E6] rounded-2xl p-2.5 sm:p-4 flex flex-col justify-between gap-2 sm:gap-3 text-center">
              <div className="flex items-center justify-between gap-1.5">
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      clearTimers();
                      soundEngine.playWoodClick();
                      setDicTier(1);
                      setDicIdx(0);
                      setSelectedBlockIds([]);
                      setDicSuccess(false);
                      setDicWrongState(false);
                      setWrongOnCurrent(0);
                      setManualHint(false);
                    }}
                    className={`min-h-[36px] sm:min-h-[42px] px-2.5 sm:px-3 rounded-xl font-black text-[11px] sm:text-xs transition-colors ${
                      dicTier === 1 ? 'bg-[#C68B59] text-white shadow-xs' : 'bg-white text-slate-800 border border-[#CBD5E1]'
                    }`}
                  >
                    درجه ۱: هجایی
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      clearTimers();
                      soundEngine.playWoodClick();
                      setDicTier(2);
                      setDicIdx(0);
                      setSelectedBlockIds([]);
                      setDicSuccess(false);
                      setDicWrongState(false);
                      setWrongOnCurrent(0);
                      setManualHint(false);
                    }}
                    className={`min-h-[36px] sm:min-h-[42px] px-2.5 sm:px-3 rounded-xl font-black text-[11px] sm:text-xs transition-colors ${
                      dicTier === 2 ? 'bg-[#C68B59] text-white shadow-xs' : 'bg-white text-slate-800 border border-[#CBD5E1]'
                    }`}
                  >
                    درجه ۲: چسبان
                  </button>
                </div>

                {currentDic.isCustom && (
                  <span className="text-[11px] font-black text-[#0369A1] bg-white border border-[#7DD3FC] px-2 py-0.5 rounded-lg">
                    🏠 خانه
                  </span>
                )}
              </div>

              <div className="my-auto flex flex-col items-center gap-2 sm:gap-3">
                <div
                  className={`flex items-center gap-2.5 bg-white/95 border-2 rounded-2xl px-3 py-1.5 shadow-xs transition-all ${
                    audioPlayingPulse ? 'border-[#E8453C] ring-2 ring-[#E8453C]/30' : 'border-[#7DD3FC]'
                  }`}
                >
                  <div className="hidden sm:block">
                    <RexCharacter mood={mood} size={72} />
                  </div>
                  <div className="text-right">
                    <span className="text-xs sm:text-sm font-black text-[#0369A1] flex items-center gap-1.5">
                      <span aria-hidden="true">📻</span>
                      <span>ضبط‌صوت رکس</span>
                      {audioPlayingPulse && !shouldReduceMotion && (
                        <span className="inline-flex items-end gap-0.5 h-3.5 mr-1" aria-hidden="true">
                          {[0, 1, 2, 3].map((bar) => (
                            <motion.span
                              key={bar}
                              animate={{ height: ['25%', '100%', '35%'] }}
                              transition={{ duration: 0.45, repeat: Infinity, delay: bar * 0.1 }}
                              className="w-1 rounded-full bg-[#E8453C]"
                            />
                          ))}
                        </span>
                      )}
                    </span>
                    <span className="text-[11px] sm:text-xs font-bold text-slate-600">
                      {audioPlayingPulse ? 'در حال پخش...' : 'نوع شنیدن رو انتخاب کن:'}
                    </span>
                  </div>
                </div>

                {/* 3 Separate Offline Audio Controls */}
                <div className="grid grid-cols-3 gap-1.5 sm:gap-2 w-full">
                  <button
                    type="button"
                    onClick={() => playDictationMode('word')}
                    className="toy-btn btn-sheen min-h-[42px] sm:min-h-[48px] px-1.5 sm:px-2 rounded-xl sm:rounded-2xl bg-[#E8453C] hover:bg-[#D7372E] text-white border-b-4 border-[#991B1B] font-black text-[11px] sm:text-sm flex flex-col items-center justify-center gap-0.5 shadow-md"
                  >
                    <Volume2 className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                    <span>فقط کلمه</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => playDictationMode('sentence')}
                    className="toy-btn min-h-[42px] sm:min-h-[48px] px-1.5 sm:px-2 rounded-xl sm:rounded-2xl bg-[#4AA9E6] hover:bg-[#3895D3] text-[#0F172A] border-b-4 border-[#1D6DA4] font-black text-[11px] sm:text-sm flex flex-col items-center justify-center gap-0.5 shadow-md"
                  >
                    <span aria-hidden="true">📖</span>
                    <span>در جمله</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => playDictationMode('slow')}
                    className="toy-btn min-h-[42px] sm:min-h-[48px] px-1.5 sm:px-2 rounded-xl sm:rounded-2xl bg-[#7AC943] hover:bg-[#6AB835] text-white border-b-4 border-[#3F7D18] font-black text-[11px] sm:text-sm flex flex-col items-center justify-center gap-0.5 shadow-md"
                  >
                    <span aria-hidden="true">🐢</span>
                    <span>آهسته</span>
                  </button>
                </div>

                <p className="w-full notebook-paper reading-text text-xs sm:text-base text-[#1E293B] border-2 border-[#BAE6FD] rounded-xl sm:rounded-2xl px-3 py-1.5 sm:py-2.5">
                  <HighlightedText
                    text={
                      dicSuccess
                        ? currentDic.sentence
                        : currentDic.sentence.replaceAll(currentDic.word, '..........')
                    }
                    highlightWords={dicSuccess ? [currentDic.word] : []}
                  />
                </p>
              </div>
            </div>

            {/* RTL Assembly Tray Directly Above Wooden Blocks */}
            <div className="flex-1 min-h-0 lg:col-span-7 flex flex-col justify-between gap-2 sm:gap-3">
              <motion.div
                animate={dicWrongState && !shouldReduceMotion ? { x: [0, -6, 6, -4, 4, 0] } : { x: 0 }}
                transition={{ duration: 0.28 }}
                className={`shrink-0 border-3 rounded-2xl p-2 sm:p-3 flex flex-col gap-1.5 sm:gap-2 transition-colors ${
                  dicWrongState
                    ? 'bg-[#FEE2E2] border-[#E8453C]'
                    : 'bg-[#FDE8D0] border-[#C68B59]'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] sm:text-sm font-black text-[#784421]">
                    سینی کلمه (راست به چپ — روی مکعب بزنی برداشته می‌شه):
                  </span>
                  {selectedBlockIds.length > 0 && !dicSuccess && (
                    <button
                      type="button"
                      onClick={() => {
                        soundEngine.playWoodClick();
                        setSelectedBlockIds([]);
                        setDicWrongState(false);
                      }}
                      className="min-h-[32px] sm:min-h-[36px] px-2.5 rounded-xl bg-white text-[#E8453C] border-2 border-[#E8453C] font-black text-[11px] sm:text-xs flex items-center gap-1 shrink-0"
                    >
                      <Trash2 className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
                      <span>پاک کردن</span>
                    </button>
                  )}
                </div>

                <div
                  dir="rtl"
                  className="relative flex flex-wrap items-center justify-center gap-1.5 sm:gap-2 min-h-[54px] sm:min-h-[68px] w-full bg-[#FFFDF5] border-2 border-dashed border-[#C68B59] rounded-xl sm:rounded-2xl p-1.5 sm:p-2"
                >
                  <SparklePop active={dicSuccess} />
                  {dicSuccess ? (
                    <div className="flex flex-wrap items-center justify-center gap-2 sm:gap-3 w-full">
                      <motion.div
                        initial={shouldReduceMotion ? { opacity: 1 } : { scale: 0.8 }}
                        animate={{ scale: 1 }}
                        transition={{ type: 'spring', stiffness: 360, damping: 18 }}
                        className="bg-[#7AC943] text-white border-3 border-[#3F7D18] rounded-xl px-4 py-1 flex items-center gap-2 shadow-md"
                      >
                        <CheckCircle2 className="w-5 h-5 sm:w-6 sm:h-6 shrink-0" />
                        <span className="text-xl sm:text-3xl font-black leading-normal">
                          {currentDic.word}
                        </span>
                      </motion.div>
                      <button
                        type="button"
                        onClick={handleAdvanceDictation}
                        className="toy-btn btn-sheen min-h-[42px] sm:min-h-[46px] px-4 sm:px-5 rounded-xl bg-[#0284C7] hover:bg-[#0369A1] text-white border-b-4 border-[#075985] font-black text-xs sm:text-base flex items-center gap-1.5"
                      >
                        <span>کلمه‌ی بعدی</span>
                        <ArrowLeft className="w-4 h-4" />
                      </button>
                    </div>
                  ) : selectedBlockIds.length === 0 ? (
                    <span className="text-[11px] sm:text-sm font-bold text-slate-500">
                      مکعب‌های چوبی پایین را به ترتیب لمس کن...
                    </span>
                  ) : (
                    selectedBlockIds.map((id, pos) => {
                      const block = dicPool.find((b) => b.id === id);
                      const expectedAtPos = currentDic.blocks[pos];
                      const isPosWrong =
                        dicWrongState &&
                        normalizePersianWord(block?.text ?? '') !==
                          normalizePersianWord(expectedAtPos ?? '');
                      return (
                        <motion.button
                          key={id}
                          type="button"
                          initial={shouldReduceMotion ? { opacity: 1 } : { scale: 0.75, y: 12 }}
                          animate={{ scale: 1, y: 0 }}
                          transition={{ type: 'spring', stiffness: 420, damping: 20 }}
                          onClick={() => handleToggleBlock(id)}
                          aria-label={`حذف مکعب ${block?.text}`}
                          className={`relative min-w-[46px] sm:min-w-[64px] min-h-[42px] sm:min-h-[54px] px-2.5 sm:px-3 rounded-xl border-3 font-black text-lg sm:text-3xl flex items-center justify-center transition-colors shadow-sm ${
                            isPosWrong
                              ? 'bg-[#E8453C] text-white border-[#991B1B]'
                              : dicWrongState
                                ? 'bg-[#DCFCE7] text-[#14532D] border-[#22C55E]'
                                : 'wood-block-surface text-[#1E293B] border-[#B45309]'
                          }`}
                        >
                          <span>{block?.text}</span>
                          <span
                            className={`absolute -top-2 -left-2 w-4 h-4 sm:w-5 sm:h-5 rounded-full text-xs font-black flex items-center justify-center shadow-xs ${
                              isPosWrong
                                ? 'bg-white text-[#E8453C]'
                                : 'bg-[#1E293B] text-white'
                            }`}
                            aria-hidden="true"
                          >
                            <X className="w-2.5 h-2.5 sm:w-3 sm:h-3" />
                          </span>
                        </motion.button>
                      );
                    })
                  )}
                </div>
              </motion.div>

              <div className="flex-1 min-h-0 flex flex-wrap items-center justify-center content-center gap-2 sm:gap-2.5 bg-[#FFF8EB] border-2 border-[#E2D4B7] rounded-2xl p-2 sm:p-3">
                {dicPool.map((block) => {
                  const isSelected = selectedBlockIds.includes(block.id);
                  const nextExpected = currentDic.blocks[selectedBlockIds.length];
                  const isHintBlock =
                    showHint && !isSelected && !block.isDistractor && block.text === nextExpected;
                  return (
                    <motion.button
                      key={block.id}
                      type="button"
                      whileHover={isSelected || dicSuccess || shouldReduceMotion ? undefined : { y: -4, scale: 1.05, rotate: -1 }}
                      whileTap={isSelected || dicSuccess ? undefined : { y: 2, scale: 0.93 }}
                      disabled={isSelected || dicSuccess}
                      onClick={() => handleToggleBlock(block.id)}
                      className={`min-w-[50px] sm:min-w-[74px] min-h-[48px] sm:min-h-[66px] px-3 sm:px-3.5 rounded-2xl border-4 border-b-[6px] font-black text-xl sm:text-3xl shadow-md transition-colors ${
                        isSelected
                          ? 'bg-slate-200 text-slate-400 border-slate-300 opacity-45'
                          : isHintBlock
                            ? 'flashlight-hint bg-[#FEF9C3] text-[#1E293B] border-[#F59E0B]'
                            : 'wood-block-surface hover:brightness-105 text-[#1E293B] border-[#C68B59]'
                      }`}
                    >
                      {block.text}
                    </motion.button>
                  );
                })}
              </div>
            </div>
          </section>
        )}

        {/* TAB 2: Stories (Labeled Slots + Evidence Question + T/F + MCQ + Sentence) */}
        {activeTab === 'stories' && (
          <section className="flex-1 min-h-0 overflow-hidden bg-[#FFFDF5]/95 border-4 border-[#4AA9E6] rounded-[22px] sm:rounded-[28px] p-2.5 sm:p-4 shadow-xl flex flex-col justify-between gap-2 sm:gap-3">
            {(storyPhase === 'sequence' || storyPhase === 'evidence') && currentStory ? (
              <>
                <div className="shrink-0 flex flex-col sm:flex-row sm:items-center justify-between gap-1.5 sm:gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <div className="hidden sm:block shrink-0">
                      <RexCharacter mood={mood} size={64} />
                    </div>
                    <div className="min-w-0">
                      <h2 className="font-display text-sm sm:text-xl text-[#1E293B] truncate">
                        {currentStory.title}
                      </h2>
                      <p className="text-[11px] sm:text-xs font-bold text-slate-600 truncate">
                        {storyPhase === 'sequence'
                          ? 'کارت‌ها را به ترتیب «اوّل ← سپس ← بعد ← سرانجام» بچین'
                          : 'سؤال مدرک‌یابی! روی کارت درست بالا بزن'}
                      </p>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 sm:flex sm:items-center gap-1 shrink-0">
                    {shuffledStories.map((st, idx) => {
                      const isStoryDone = completedStoryIds.includes(st.id);
                      return (
                        <button
                          key={st.id}
                          type="button"
                          onClick={() => {
                            clearTimers();
                            soundEngine.playWoodClick();
                            setStoryIdx(idx);
                            setOrderedSteps([]);
                            setStoryPhase('sequence');
                            setEvidenceSolved(false);
                          }}
                          className={`min-h-[30px] sm:min-h-[38px] px-2 sm:px-2.5 rounded-xl font-black text-[10px] sm:text-xs flex items-center justify-center gap-1 min-w-0 ${
                            storyIdx === idx
                              ? 'bg-[#4AA9E6] text-[#0F172A] border-2 border-[#1D6DA4]'
                              : isStoryDone
                                ? 'bg-[#ECFCCB] text-[#3F6212] border border-[#7AC943]'
                                : 'bg-slate-100 text-slate-700 border border-slate-300'
                          }`}
                        >
                          {isStoryDone && <span aria-hidden="true">✓</span>}
                          <span className="truncate">{st.title}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* 4 Explicit Labeled Story Slots: اوّل / سپس / بعد / سرانجام */}
                <div className="shrink-0 grid grid-cols-2 sm:grid-cols-4 gap-1.5 sm:gap-2 bg-[#E0F2FE] border-2 border-[#7DD3FC] rounded-2xl p-1.5 sm:p-2.5">
                  {(['اوّل', 'سپس', 'بعد', 'سرانجام'] as const).map((slotLabel, idx) => {
                    const orderNum = idx + 1;
                    const placed = orderedSteps.includes(orderNum);
                    const stepObj = currentStory.steps.find((s) => s.order === orderNum);
                    const isEvidenceInteractive = storyPhase === 'evidence';
                    const isEvidenceCorrect =
                      evidenceSolved && currentEvidence?.expectedOrder === orderNum;
                    return (
                      <motion.button
                        key={slotLabel}
                        type="button"
                        layout={!shouldReduceMotion}
                        disabled={!isEvidenceInteractive || evidenceSolved}
                        onClick={() => isEvidenceInteractive && handlePickEvidenceCard(orderNum)}
                        className={`min-h-[58px] sm:min-h-[82px] rounded-xl p-1.5 sm:p-2 text-right border-2 flex flex-col justify-between transition-all ${
                          isEvidenceCorrect
                            ? 'bg-[#7AC943] text-white border-[#3F7D18] shadow-md'
                            : placed
                              ? isEvidenceInteractive
                                ? 'bg-[#FFFDF5] hover:bg-[#FEF3C7] border-[#F59E0B] cursor-pointer shadow-xs'
                                : 'bg-[#ECFCCB] border-[#7AC943] text-[#14532D]'
                              : 'bg-white/75 border-dashed border-[#60A5FA] text-slate-500'
                        } ${shakingKey === `ev-${orderNum}` ? 'ring-3 ring-[#E8453C]' : ''}`}
                      >
                        <div className="flex items-center justify-between gap-1">
                          <span className="text-[10px] sm:text-xs font-black px-1.5 py-0.5 rounded-lg bg-[#FFD13B] text-[#1E293B]">
                            {toPersianNumber(orderNum)}. {slotLabel}
                          </span>
                          {placed && stepObj && <span className="text-sm sm:text-lg leading-none">{stepObj.icon}</span>}
                        </div>
                        <p className="text-[10px] sm:text-xs font-extrabold leading-snug mt-0.5 line-clamp-2">
                          {placed && stepObj ? stepObj.text : 'در انتظار کارت...'}
                        </p>
                      </motion.button>
                    );
                  })}
                </div>

                {storyPhase === 'evidence' && currentEvidence ? (
                  <div className="my-auto bg-[#FEF3C7] border-3 border-[#F59E0B] rounded-2xl p-3 sm:p-4 flex flex-col sm:flex-row items-center justify-between gap-2.5">
                    <div className="text-right">
                      <span className="text-xs font-black text-[#92400E] block mb-0.5">
                        🔍 پیدا کردن مدرک از داخل داستان:
                      </span>
                      <p className="reading-text text-sm sm:text-xl text-[#1E293B]">
                        {evidenceSolved ? `✨ ${currentEvidence.explanation}` : currentEvidence.question}
                      </p>
                    </div>
                    {evidenceSolved && (
                      <button
                        type="button"
                        onClick={handleAdvanceAfterEvidence}
                        className="toy-btn btn-sheen min-h-[44px] px-5 rounded-2xl bg-[#7AC943] hover:bg-[#65A30D] text-white border-b-4 border-[#3F7D18] font-black text-sm sm:text-base flex items-center gap-1.5 shrink-0"
                      >
                        <span>ادامه</span>
                        <ArrowLeft className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                ) : (
                  <div className="flex-1 min-h-0 grid grid-cols-2 gap-1.5 sm:gap-2.5 content-center">
                    {shuffledStorySteps.map((step) => {
                      const isPlaced = orderedSteps.includes(step.order);
                      const isHintStep = showHint && step.order === orderedSteps.length + 1;
                      const isShaking = shakingKey === `story-${step.order}`;
                      return (
                        <motion.div
                          key={step.order}
                          whileHover={isPlaced || shouldReduceMotion ? undefined : { y: -2 }}
                          animate={isShaking && !shouldReduceMotion ? { x: [0, -8, 8, -5, 5, 0] } : { x: 0 }}
                          transition={{ duration: 0.28 }}
                          className={`rounded-xl sm:rounded-2xl border-3 border-b-[5px] flex items-stretch overflow-hidden transition-colors ${
                            isPlaced
                              ? 'bg-[#ECFCCB] border-[#7AC943] text-[#3F6212] opacity-65'
                              : isHintStep
                                ? 'flashlight-hint bg-[#FEF9C3] border-[#F59E0B] text-[#1E293B]'
                                : 'bg-[#FFFDF5] hover:bg-[#E0F2FE] border-[#CBD5E1] text-[#1E293B]'
                          }`}
                        >
                          <button
                            type="button"
                            disabled={isPlaced}
                            onClick={() => handlePickStoryStep(step.order)}
                            className="flex-1 min-h-[58px] sm:min-h-[68px] p-1.5 sm:p-3 text-right flex items-center gap-1.5 sm:gap-3 cursor-pointer disabled:cursor-default"
                          >
                            <span className="text-lg sm:text-3xl shrink-0" aria-hidden="true">
                              {step.icon}
                            </span>
                            <p className="reading-text text-[11px] sm:text-sm leading-snug flex-1 line-clamp-3">
                              {step.text}
                            </p>
                            {isPlaced && <CheckCircle2 className="w-4 h-4 sm:w-5 sm:h-5 text-[#3F7D18] shrink-0" />}
                          </button>
                          <button
                            type="button"
                            onClick={() => soundEngine.speakPersian(step.text, { character: 'rex' })}
                            aria-label="خواندن کارت داستان"
                            className="w-8 sm:w-11 bg-[#E0F2FE] hover:bg-[#BAE6FD] text-[#0F172A] border-r-2 border-[#CBD5E1] flex items-center justify-center shrink-0"
                          >
                            <Volume2 className="w-4 h-4 sm:w-5 sm:h-5" />
                          </button>
                        </motion.div>
                      );
                    })}
                  </div>
                )}
              </>
            ) : storyPhase === 'truefalse' && currentTf ? (
              <div className="flex-1 min-h-0 flex flex-col items-center justify-center gap-3 sm:gap-4 text-center py-2">
                <div className="flex items-center gap-2.5">
                  <RexCharacter mood={mood} size={68} />
                  <span className="text-xs sm:text-sm font-black text-[#0369A1] bg-[#E0F2FE] border border-[#7DD3FC] px-3 py-1 rounded-xl">
                    درست یا نادرست؟ ({toPersianNumber(tfIdx + 1)} از {toPersianNumber(shuffledTrueFalse.length)})
                  </span>
                </div>
                <p className="notebook-paper reading-text text-base sm:text-2xl text-[#1E293B] border-3 border-[#F59E0B] rounded-2xl px-4 py-3 max-w-2xl">
                  «{currentTf.statement}»
                </p>

                {tfSolved ? (
                  <div className="bg-[#ECFCCB] border-3 border-[#7AC943] rounded-2xl p-3 sm:p-4 max-w-xl w-full flex flex-col sm:flex-row items-center justify-between gap-2.5">
                    <p className="reading-text text-sm sm:text-base text-[#14532D] text-right">
                      ✨ {currentTf.feedback}
                    </p>
                    <button
                      type="button"
                      onClick={handleAdvanceTf}
                      className="toy-btn btn-sheen min-h-[44px] px-5 rounded-xl bg-[#7AC943] text-white border-b-4 border-[#3F7D18] font-black text-sm flex items-center gap-1.5 shrink-0"
                    >
                      <span>بعدی</span>
                      <ArrowLeft className="w-4 h-4" />
                    </button>
                  </div>
                ) : (
                  <div className="grid grid-cols-2 gap-2.5 sm:gap-3 w-full max-w-lg">
                    <button
                      type="button"
                      onClick={() => handleTrueFalse(true)}
                      className={`toy-btn min-h-[56px] sm:min-h-[64px] rounded-2xl bg-[#7AC943] hover:bg-[#65A30D] text-white border-b-[6px] border-[#3F7D18] font-black text-lg sm:text-xl ${
                        shakingKey === 'tf-true' ? 'ring-4 ring-[#E8453C]' : ''
                      }`}
                    >
                      ✓ درست است
                    </button>
                    <button
                      type="button"
                      onClick={() => handleTrueFalse(false)}
                      className={`toy-btn min-h-[56px] sm:min-h-[64px] rounded-2xl bg-[#E8453C] hover:bg-[#D7372E] text-white border-b-[6px] border-[#991B1B] font-black text-lg sm:text-xl ${
                        shakingKey === 'tf-false' ? 'ring-4 ring-[#FFD13B]' : ''
                      }`}
                    >
                      ✕ نادرست است
                    </button>
                  </div>
                )}
              </div>
            ) : storyPhase === 'mcq' && currentMcq ? (
              <div className="flex-1 min-h-0 flex flex-col items-center justify-center gap-3 text-center py-2">
                <div className="flex items-center gap-2.5">
                  <RexCharacter mood={mood} size={66} />
                  <span className="text-xs sm:text-sm font-black text-[#0369A1] bg-[#E0F2FE] border border-[#7DD3FC] px-3 py-1 rounded-xl">
                    پرسش درک مطلب ({toPersianNumber(mcqIdx + 1)} از {toPersianNumber(shuffledMcqs.length)})
                  </span>
                </div>
                <p className="reading-text text-base sm:text-2xl text-[#1E293B] bg-[#E0F2FE] border-3 border-[#4AA9E6] rounded-2xl px-4 py-2.5 max-w-2xl">
                  {currentMcq.question}
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 w-full max-w-3xl">
                  {currentMcqOptions.map((opt) => {
                    const isRight = mcqSolved && opt === currentMcq.correct;
                    return (
                      <button
                        key={opt}
                        type="button"
                        disabled={mcqSolved}
                        onClick={() => handleAnswerMcq(opt)}
                        className={`toy-btn min-h-[52px] sm:min-h-[64px] px-3.5 py-2 rounded-2xl border-3 border-b-[5px] font-black text-sm sm:text-base transition-colors ${
                          isRight
                            ? 'bg-[#7AC943] text-white border-[#3F7D18]'
                            : showHint && opt === currentMcq.correct
                              ? 'flashlight-hint bg-[#FEF9C3] text-[#1E293B] border-[#F59E0B]'
                              : 'bg-[#FFFDF5] hover:bg-[#E0F2FE] text-[#1E293B] border-[#4AA9E6]'
                        }`}
                      >
                        {opt}
                      </button>
                    );
                  })}
                </div>

                {mcqSolved && (
                  <button
                    type="button"
                    onClick={handleAdvanceMcq}
                    className="toy-btn btn-sheen min-h-[44px] px-6 rounded-2xl bg-[#7AC943] text-white border-b-4 border-[#3F7D18] font-black text-sm sm:text-base flex items-center gap-2"
                  >
                    <span>سؤال بعدی</span>
                    <ArrowLeft className="w-5 h-5" />
                  </button>
                )}
              </div>
            ) : (
              <form
                onSubmit={handleSaveChildSentence}
                className="flex-1 min-h-0 flex flex-col items-center justify-center gap-3 text-center py-2"
              >
                <RexCharacter mood="happy" size={76} />
                <h2 className="text-base sm:text-2xl font-black text-[#1E293B]">
                  یک جمله‌ی کوتاه درباره‌ی «خرس کوچولو» یا «مدرسه‌ی خرگوش‌ها» بنویس!
                </h2>
                <input
                  type="text"
                  value={childSentence}
                  onChange={(e) => setChildSentence(e.target.value)}
                  placeholder="مثلاً: من قبل از غذا دست‌هایم را با آب و صابون می‌شویم."
                  className="w-full max-w-xl min-h-[48px] px-4 rounded-2xl bg-white border-3 border-[#4AA9E6] text-sm sm:text-base font-bold text-[#1E293B]"
                />
                <div className="flex flex-wrap items-center justify-center gap-2">
                  <button
                    type="submit"
                    disabled={childSentence.trim().length < 4 || childSentenceSaved}
                    className="toy-btn btn-sheen min-h-[44px] px-5 rounded-2xl bg-[#7AC943] hover:bg-[#65A30D] disabled:opacity-50 text-white border-b-4 border-[#3F7D18] font-black text-sm sm:text-base flex items-center gap-2"
                  >
                    <Send className="w-4 h-4" />
                    <span>ثبت جمله‌ی من</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => finishTab('stories')}
                    className="toy-btn min-h-[44px] px-4 rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-700 border-b-4 border-slate-300 font-black text-xs sm:text-sm"
                  >
                    بعداً می‌نویسم ✓
                  </button>
                </div>
              </form>
            )}
          </section>
        )}

        {/* TAB 3: Sound Radar with Animated Soundwave Rings & Illustrated SVG Artwork Cards */}
        {activeTab === 'radar' && currentSound && (
          <section className="flex-1 min-h-0 overflow-hidden bg-[#FFFDF5]/95 border-4 border-[#7AC943] rounded-[22px] sm:rounded-[28px] p-2.5 sm:p-4 shadow-xl flex flex-col justify-between gap-2.5 sm:gap-4">
            <div className="shrink-0 bg-[#ECFCCB] border-3 border-[#84CC16] rounded-2xl p-2.5 sm:p-4 flex flex-col sm:flex-row items-center justify-between gap-2.5">
              <div className="flex items-center gap-2.5">
                <div className="hidden sm:block shrink-0">
                  <RexCharacter mood={mood} size={74} />
                </div>
                <div className="text-right">
                  <span className="text-[11px] sm:text-xs font-black text-[#3F6212] block">
                    رادار صداها ({toPersianNumber(radarIdx + 1)} از {toPersianNumber(shuffledSoundRadar.length)})
                  </span>
                  <p className="text-xs sm:text-base font-black text-[#1E293B]">
                    {radarMatchedScene
                      ? `آفرین! این «${currentSound.label}» بود. آرامش‌بخشه یا آزاردهنده؟`
                      : 'اول روی «پخش صدای محیط» بزن و تصویر درستش رو انتخاب کن!'}
                  </p>
                </div>
              </div>

              <div className="relative shrink-0">
                {radarWavePulse && !shouldReduceMotion && (
                  <>
                    <motion.span
                      initial={{ scale: 0.9, opacity: 0.75 }}
                      animate={{ scale: 1.55, opacity: 0 }}
                      transition={{ duration: 0.9, repeat: Infinity }}
                      className="pointer-events-none absolute inset-0 rounded-2xl border-3 border-[#FFD13B]"
                      aria-hidden="true"
                    />
                    <motion.span
                      initial={{ scale: 0.9, opacity: 0.65 }}
                      animate={{ scale: 1.85, opacity: 0 }}
                      transition={{ duration: 0.9, delay: 0.35, repeat: Infinity }}
                      className="pointer-events-none absolute inset-0 rounded-2xl border-2 border-[#E8453C]"
                      aria-hidden="true"
                    />
                  </>
                )}
                <button
                  type="button"
                  onClick={() => soundEngine.playRadarSound(currentSound.id, currentSound.soundCue)}
                  className={`relative z-10 toy-btn btn-sheen min-h-[44px] sm:min-h-[50px] px-4 sm:px-5 rounded-2xl bg-[#E8453C] hover:bg-[#D7372E] text-white border-b-4 border-[#991B1B] font-black text-xs sm:text-base flex items-center gap-2 ${
                    radarWavePulse ? 'ring-4 ring-[#FFD13B]' : ''
                  }`}
                >
                  <Volume2 className="w-4 h-4 sm:w-5 sm:h-5" />
                  <span>{radarWavePulse ? 'در حال پخش صدا...' : 'پخش صدای محیط'}</span>
                </button>
              </div>
            </div>

            {!radarMatchedScene ? (
              <div className="grid grid-cols-3 gap-1.5 sm:gap-3 my-auto">
                {sceneOptions.map((opt) => {
                  const isHint = showHint && opt.id === currentSound.id;
                  return (
                    <motion.button
                      key={opt.id}
                      type="button"
                      whileHover={shouldReduceMotion ? undefined : { y: -4, scale: 1.03 }}
                      whileTap={{ scale: 0.96 }}
                      animate={
                        shakingKey === `scene-${opt.id}` && !shouldReduceMotion
                          ? { x: [0, -8, 8, -5, 5, 0] }
                          : { x: 0 }
                      }
                      onClick={() => handleMatchSoundScene(opt.id)}
                      className={`p-1.5 sm:p-3 rounded-2xl border-3 sm:border-4 border-b-[5px] sm:border-b-[6px] flex flex-col items-center gap-1.5 sm:gap-2 shadow-md transition-colors ${
                        isHint
                          ? 'flashlight-hint bg-[#FEF9C3] border-[#F59E0B]'
                          : 'bg-white hover:bg-[#E0F2FE] border-[#4AA9E6]'
                      }`}
                    >
                      <RadarSceneArtwork soundId={opt.id} />
                      <span className="text-[11px] sm:text-base font-black text-[#1E293B] text-center leading-tight">
                        {opt.sceneTitle}
                      </span>
                    </motion.button>
                  );
                })}
              </div>
            ) : radarSolved ? (
              <div className="bg-[#ECFCCB] border-3 border-[#7AC943] rounded-2xl p-3 sm:p-4 my-auto flex flex-col sm:flex-row items-center justify-between gap-2.5">
                <div className="flex items-center gap-2.5">
                  <div className="w-20 sm:w-28 shrink-0">
                    <RadarSceneArtwork soundId={currentSound.id} />
                  </div>
                  <p className="reading-text text-xs sm:text-lg text-[#14532D] text-right">
                    ✨ {currentSound.hint}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleAdvanceRadar}
                  className="toy-btn btn-sheen min-h-[44px] sm:min-h-[48px] px-5 rounded-2xl bg-[#7AC943] text-white border-b-4 border-[#3F7D18] font-black text-sm sm:text-base flex items-center gap-1.5 shrink-0"
                >
                  <span>صدای بعدی</span>
                  <ArrowLeft className="w-5 h-5" />
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-2.5 sm:gap-3 my-auto">
                <motion.button
                  type="button"
                  whileHover={shouldReduceMotion ? undefined : { y: -3, scale: 1.02 }}
                  whileTap={{ scale: 0.96 }}
                  onClick={() => handleRadarSort('calm')}
                  className={`toy-btn min-h-[68px] sm:min-h-[82px] p-3 sm:p-4 rounded-2xl bg-[#E0F2FE] hover:bg-[#BAE6FD] text-[#0F172A] border-4 border-[#4AA9E6] border-b-[7px] font-black text-sm sm:text-xl flex flex-col sm:flex-row items-center justify-center gap-1.5 ${
                    showHint && currentSound.category === 'calm' ? 'flashlight-hint' : ''
                  }`}
                >
                  <span className="text-2xl" aria-hidden="true">🌿</span>
                  <span>صدای آرامش‌بخش</span>
                </motion.button>
                <motion.button
                  type="button"
                  whileHover={shouldReduceMotion ? undefined : { y: -3, scale: 1.02 }}
                  whileTap={{ scale: 0.96 }}
                  onClick={() => handleRadarSort('annoying')}
                  className={`toy-btn min-h-[68px] sm:min-h-[82px] p-3 sm:p-4 rounded-2xl bg-[#FEE2E2] hover:bg-[#FECACA] text-[#7F1D1D] border-4 border-[#E8453C] border-b-[7px] font-black text-sm sm:text-xl flex flex-col sm:flex-row items-center justify-center gap-1.5 ${
                    showHint && currentSound.category === 'annoying' ? 'flashlight-hint' : ''
                  }`}
                >
                  <span className="text-2xl" aria-hidden="true">📢</span>
                  <span>صدای آزاردهنده</span>
                </motion.button>
              </div>
            )}
          </section>
        )}

        {/* TAB 4: Star Poem (Night Sky + Glowing Star Lamp + Per-Stanza Sync + Curved Flying Star!) */}
        {activeTab === 'poem' && (
          <section className="flex-1 min-h-0 overflow-hidden starry-space-bg border-4 border-[#FFD13B] rounded-[22px] sm:rounded-[28px] p-2.5 sm:p-4 shadow-xl flex flex-col justify-between gap-2 sm:gap-3 text-white relative">
            {/* Header + Glowing Bedside Star Lamp + Full Poem Play Button */}
            <div className="shrink-0 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <div className="hidden sm:block shrink-0">
                  <RexCharacter mood={mood} size={64} />
                </div>
                <div className="min-w-0">
                  <h2 className="font-display text-sm sm:text-xl text-[#FFD13B] truncate">
                    شعر «ستاره» — ناصر کشاورز
                  </h2>
                  <p className="hidden sm:block text-xs font-bold text-[#E0F2FE] truncate">
                    هر بند رو گوش بده و ۳ ستاره رو به مقصد درست برسون تا چراغ ستاره روشن بشه!
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
                {/* Progressive Glowing Bedside Star Lamp */}
                <motion.div
                  animate={
                    deliveredTargets.length > 0 && !shouldReduceMotion
                      ? { scale: [1, 1.07, 1] }
                      : { scale: 1 }
                  }
                  transition={{ duration: 2, repeat: Infinity }}
                  style={{
                    boxShadow:
                      deliveredTargets.length > 0
                        ? `0 0 ${10 + deliveredTargets.length * 10}px rgba(255, 209, 59, ${0.35 + deliveredTargets.length * 0.2})`
                        : undefined,
                  }}
                  className={`flex items-center gap-1 px-2.5 py-1.5 rounded-xl border-2 text-xs font-black transition-all ${
                    deliveredTargets.length > 0
                      ? 'bg-[#FEF3C7] text-[#92400E] border-[#FFD13B]'
                      : 'bg-[#1E1B4B]/80 text-slate-300 border-white/20'
                  }`}
                  title="چراغ شب‌خواب ستاره"
                >
                  <span aria-hidden="true">{deliveredTargets.length >= 3 ? '🌟' : '⭐'}</span>
                  <span>{toPersianNumber(deliveredTargets.length)}/۳</span>
                </motion.div>

                <button
                  type="button"
                  onClick={playFullPoemWithHighlight}
                  className="toy-btn btn-sheen min-h-[40px] sm:min-h-[46px] px-3 sm:px-4 rounded-xl sm:rounded-2xl bg-[#FFD13B] hover:bg-[#F59E0B] text-[#1E293B] border-b-4 border-[#B45309] font-black text-xs sm:text-sm flex items-center gap-1.5 shrink-0"
                >
                  <Volume2 className="w-4 h-4 sm:w-5 sm:h-5" />
                  <span>شنیدن شعر</span>
                </button>
              </div>
            </div>

            {/* 4 Stanza Cards — 2×2 on BOTH mobile & desktop for zero scroll */}
            <div className="grid grid-cols-2 gap-1.5 sm:gap-2.5">
              {POEM_STANZAS.map((stanza) => {
                const isPlayingThis = activePoemStanza === stanza.num;
                const isRelevantToCurrentStep =
                  stanza.highlightForDelivery === starDeliveryIdx &&
                  deliveredTargets.length < curriculum.starPoem.deliveries.length;
                return (
                  <div
                    key={stanza.num}
                    className={`rounded-xl sm:rounded-2xl p-2 sm:p-3 border-2 flex flex-col sm:flex-row sm:items-center justify-between gap-1.5 sm:gap-2 transition-all ${
                      isPlayingThis
                        ? 'bg-[#FEF9C3] text-[#0F172A] border-[#FFD13B] shadow-[0_0_20px_rgba(255,209,59,0.55)] scale-[1.01]'
                        : isRelevantToCurrentStep
                          ? 'bg-[#312E81]/95 text-white border-[#FFD13B]'
                          : 'bg-[#1E1B4B]/80 text-[#E0F2FE] border-white/20'
                    }`}
                  >
                    <div className="reading-text text-[10px] sm:text-sm leading-snug sm:leading-loose">
                      <div>{stanza.lines[0]}</div>
                      <div>{stanza.lines[1]}</div>
                    </div>
                    <button
                      type="button"
                      onClick={() => playSingleVerse(stanza.num)}
                      aria-label={`شنیدن بند ${toPersianNumber(stanza.num)}`}
                      className={`toy-btn self-end sm:self-auto min-w-[36px] min-h-[32px] sm:min-w-[44px] sm:min-h-[42px] px-2 sm:px-2.5 rounded-lg sm:rounded-xl border-b-3 font-black text-[10px] sm:text-xs flex items-center gap-1 shrink-0 ${
                        isPlayingThis
                          ? 'bg-[#E8453C] text-white border-[#991B1B]'
                          : 'bg-[#4AA9E6] text-[#0F172A] border-[#1D6DA4]'
                      }`}
                    >
                      <Volume2 className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                      <span>بند {toPersianNumber(stanza.num)}</span>
                    </button>
                  </div>
                );
              })}
            </div>

            {/* Active Star Delivery Prompt + Curved Flying Star + 3 Targets */}
            {currentDelivery && (
              <div className="shrink-0 bg-[#312E81]/85 border-2 border-[#FFD13B]/65 rounded-2xl p-2.5 sm:p-3.5 flex flex-col gap-2 sm:gap-2.5">
                <div className="flex flex-wrap items-center justify-between gap-1.5">
                  <div className="flex items-center gap-2">
                    <motion.span
                      animate={
                        flyingStarTarget && !shouldReduceMotion
                          ? { y: [0, -34, 18], x: [0, -24, -40], scale: [1, 1.7, 0.4], rotate: 360, opacity: [1, 1, 0] }
                          : shouldReduceMotion
                            ? { y: 0, scale: 1 }
                            : { y: [0, -3, 0], rotate: [-4, 4, -4] }
                      }
                      transition={
                        flyingStarTarget
                          ? { duration: 0.72, ease: 'easeInOut' }
                          : { duration: 2.2, repeat: Infinity, ease: 'easeInOut' }
                      }
                      className="text-2xl sm:text-3xl inline-block drop-shadow-[0_0_10px_rgba(255,209,59,0.8)]"
                      aria-hidden="true"
                    >
                      ⭐
                    </motion.span>
                    <p className="reading-text text-xs sm:text-lg text-[#FEF9C3]">
                      ستاره‌ی {toPersianNumber(starDeliveryIdx + 1)} از ۳: «{currentDelivery.verse}»
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-1.5 sm:gap-3">
                  {shuffledPoemTargets.map((target) => {
                    const alreadyDelivered = deliveredTargets.includes(target.targetId);
                    const isHint = showHint && target.targetId === currentDelivery.targetId;
                    return (
                      <motion.button
                        key={target.targetId}
                        type="button"
                        whileHover={alreadyDelivered || flyingStarTarget || shouldReduceMotion ? undefined : { y: -3, scale: 1.03 }}
                        whileTap={alreadyDelivered || flyingStarTarget ? undefined : { scale: 0.96 }}
                        animate={
                          shakingKey === `poem-${target.targetId}` && !shouldReduceMotion
                            ? { x: [0, -8, 8, -5, 5, 0] }
                            : { x: 0 }
                        }
                        disabled={alreadyDelivered || Boolean(flyingStarTarget)}
                        onClick={() => handleDeliverStar(target.targetId)}
                        className={`relative min-h-[66px] sm:min-h-[88px] p-2 sm:p-3 rounded-2xl border-3 sm:border-4 border-b-[5px] sm:border-b-[6px] font-black text-sm sm:text-xl flex flex-col items-center justify-center gap-0.5 sm:gap-1 shadow-lg transition-colors ${
                          alreadyDelivered
                            ? 'bg-[#7AC943] text-white border-[#3F7D18]'
                            : isHint
                              ? 'flashlight-hint bg-[#FEF9C3] text-[#1E293B] border-[#F59E0B]'
                              : 'bg-[#FFFDF5] hover:bg-[#FEF3C7] text-[#1E293B] border-[#FFD13B]'
                        }`}
                      >
                        <SparklePop active={flyingStarTarget === target.targetId} />
                        <span className="text-2xl sm:text-3xl leading-none" aria-hidden="true">
                          {target.targetEmoji}
                        </span>
                        <span>{target.targetLabel}</span>
                        {alreadyDelivered && (
                          <span className="inline-flex items-center gap-0.5 text-[10px] sm:text-xs font-black text-[#FEF9C3]">
                            <Star className="w-3 h-3 fill-[#FFD13B] text-[#FFD13B]" />
                            رسید!
                          </span>
                        )}
                      </motion.button>
                    );
                  })}
                </div>
              </div>
            )}
          </section>
        )}
      </main>

      <StageCompleteModal
        open={stageDone}
        character="rex"
        stationTitle="ایستگاه ۴: دیکته و قصه‌های رکس"
        stars={calculateStars(mistakes, 12)}
        coinsEarned={coinsEarned + 30}
        unlockedPrizeLabel="سبد هویج و چراغ شب‌خواب ستاره"
        unlockedPrizeEmoji="🌟"
        onReplay={() => {
          clearTimers();
          setSessionSeed(createRandomSeed());
          setActiveTab('dictation');
          setDicTier(1);
          setDicIdx(0);
          setSelectedBlockIds([]);
          setDicSuccess(false);
          setDicWrongState(false);
          setStoryIdx(0);
          setCompletedStoryIds([]);
          setOrderedSteps([]);
          setStoryPhase('sequence');
          setRadarIdx(0);
          setRadarMatchedScene(false);
          setRadarSolved(false);
          setStarDeliveryIdx(0);
          setDeliveredTargets([]);
          setMistakes(0);
          setStageDone(false);
        }}
        onGoHome={() => setScreen('hub')}
      />
    </div>
  );
}
