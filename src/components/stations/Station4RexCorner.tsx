import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { Volume2, CheckCircle2, Star, Sparkles, Trash2, Send } from 'lucide-react';
import curriculum from '../../data/curriculum.json';
import { TopHud } from '../ui/TopHud';
import { StationHeaderBar } from '../ui/StationHeaderBar';
import { CharacterMood, RexCharacter } from '../characters/ToyCharacters';
import { StageCompleteModal } from '../ui/StageCompleteModal';
import { HighlightedText } from '../ui/HighlightedText';
import { SparklePop } from '../ui/SparklePop';
import { useGameStore } from '../../store/gameStore';
import { soundEngine } from '../../audio/soundEngine';
import {
  calculateCoinsForStep,
  calculateStars,
  checkDictationAssembly,
  createRandomSeed,
  DictationItem,
  formatChildName,
  prioritizeUnseenItems,
  shouldShowFlashlightHint,
  shuffleArray,
  toPersianNumber,
} from '../../game/rules';

type RexTab = 'dictation' | 'stories' | 'radar' | 'poem';
type DictationTier = 1 | 2;

export function Station4RexCorner() {
  const {
    addCoins,
    completeStation,
    recordMissedWord,
    recordSkillResult,
    markItemsSeen,
    seenItemIds,
    customDictationWords,
    saveChildSentence,
    childName,
    setScreen,
  } = useGameStore();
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
  const [activeTab, setActiveTab] = useState<RexTab>('dictation');
  const [dicTier, setDicTier] = useState<DictationTier>(1);
  const [mood, setMood] = useState<CharacterMood>('idle');
  const [guideMessage, setGuideMessage] = useState(
    'دکمه‌ی ضبط‌صوت رو بزن و با مکعب‌های چوبی کلمه رو بساز!',
  );
  const [mistakes, setMistakes] = useState(0);
  const [wrongOnCurrent, setWrongOnCurrent] = useState(0);
  const [manualHint, setManualHint] = useState(false);
  const [coinsEarned, setCoinsEarned] = useState(0);
  const [completedTabs, setCompletedTabs] = useState<Record<RexTab, boolean>>({
    dictation: false,
    stories: false,
    radar: false,
    poem: false,
  });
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
  const [dicWrongShake, setDicWrongShake] = useState(false);
  const [shakingKey, setShakingKey] = useState<string | null>(null);
  const [audioPlayingPulse, setAudioPlayingPulse] = useState(false);
  const [radarWavePulse, setRadarWavePulse] = useState(false);
  const [actionLocked, setActionLocked] = useState(false);

  const triggerShake = (key: string) => {
    setShakingKey(key);
    schedule(() => setShakingKey((prev) => (prev === key ? null : prev)), 460);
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
  const [storyPhase, setStoryPhase] = useState<'sequence' | 'truefalse' | 'mcq' | 'create-sentence'>(
    'sequence',
  );
  const [childSentence, setChildSentence] = useState('');
  const [childSentenceSaved, setChildSentenceSaved] = useState(false);

  const currentStory = shuffledStories[storyIdx];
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
    const line = soundEngine.playWoodySectionGuide(tabGuideMap[activeTab]);
    setGuideMessage(line);
    if (activeTab === 'poem') {
      soundEngine.preloadVoice(curriculum.starPoem.fullText, {
        character: 'rex',
        clipId: 'poem_full',
      });
    }
  }, [activeTab]);

  useEffect(() => {
    if (activeTab === 'dictation' && currentDic) {
      soundEngine.preloadVoice(`${currentDic.word}. ${currentDic.sentence}`, {
        character: 'rex',
        slow: false,
      });
    }
  }, [activeTab, currentDic]);

  // Auto-play the real sound only when advancing past item 0 so it never collides with Woody's tab intro!
  useEffect(() => {
    if (activeTab === 'radar' && radarIdx > 0 && currentSound && !radarMatchedScene) {
      const id = window.setTimeout(() => {
        soundEngine.playRadarSound(currentSound.id, currentSound.soundCue);
      }, 380);
      return () => window.clearTimeout(id);
    }
  }, [activeTab, radarIdx, currentSound, radarMatchedScene]);

  const finishTab = (tab: RexTab, nextTab?: RexTab) => {
    const updated = { ...completedTabs, [tab]: true };
    setCompletedTabs(updated);
    setWrongOnCurrent(0);
    setManualHint(false);

    const doneCount = Object.values(updated).filter(Boolean).length;
    if (doneCount >= 4 || !nextTab) {
      const stars = calculateStars(mistakes, 12);
      completeStation('station4', stars, 30);
      soundEngine.playStageFanfare();
      soundEngine.triggerCharacterReaction('rex', 'victory');
      setStageDone(true);
    } else {
      setActiveTab(nextTab);
    }
  };

  const playDictationAudio = (slow: boolean) => {
    if (!currentDic) return;
    soundEngine.playWoodClick();
    soundEngine.speakPersian(`${currentDic.word}. ${currentDic.sentence}`, {
      character: 'rex',
      slow,
    });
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

  const handleToggleBlock = (blockId: number) => {
    if (dicSuccess || dicWrongShake || !currentDic) return;
    soundEngine.playWoodClick();
    if (selectedBlockIds.includes(blockId)) {
      setSelectedBlockIds((prev) => prev.filter((id) => id !== blockId));
      return;
    }
    if (selectedBlockIds.length >= currentDic.blocks.length) return;
    const nextIds = [...selectedBlockIds, blockId];
    setSelectedBlockIds(nextIds);

    const chosenTexts = nextIds.map((id) => dicPool.find((b) => b.id === id)?.text ?? '');
    if (chosenTexts.length === currentDic.blocks.length) {
      if (checkDictationAssembly(chosenTexts, currentDic.word)) {
        const reward = calculateCoinsForStep(2);
        setCoinsEarned((c) => c + reward);
        addCoins(reward);
        recordSkillResult('dictation', true);
        markItemsSeen([currentDic.id]);
        setDicSuccess(true);
        setMood('happy');
        soundEngine.playComboDing(3);
        const reaction = soundEngine.triggerCharacterReaction(
          'rex',
          'correct',
          `آفرین ${formatChildName(childName)}! شکل درست کلمه این است: «${currentDic.word}»!`,
        );
        setGuideMessage(reaction);

        schedule(() => {
          setDicSuccess(false);
          setSelectedBlockIds([]);
          setWrongOnCurrent(0);
          setManualHint(false);
          setMood('idle');
          if (dicIdx + 1 < dictationItemsForTier.length) {
            setDicIdx((i) => i + 1);
            setGuideMessage('دکمه‌ی ضبط‌صوت رو بزن و کلمه‌ی بعدی رو بساز!');
          } else if (dicTier === 1) {
            setDicTier(2);
            setDicIdx(0);
            setGuideMessage('عالی بود! حالا درجه‌ی ۲: حروف چسبانِ کلمه + یک حرف هم‌صدا!');
          } else {
            finishTab('dictation', 'stories');
          }
        }, 1500);
      } else {
        const nextWrong = wrongOnCurrent + 1;
        setMistakes((m) => m + 1);
        setWrongOnCurrent(nextWrong);
        recordSkillResult('dictation', false);
        setDicWrongShake(true);
        setMood('hint');
        recordMissedWord({
          word: currentDic.word,
          sentence: currentDic.sentence,
          blocks: currentDic.blocks,
          distractor: currentDic.distractor,
        });
        soundEngine.playSlinkyBoing();
        const reaction = shouldShowFlashlightHint(nextWrong)
          ? soundEngine.triggerCharacterReaction(
              'rex',
              'hint',
              `راهنما مکعب اوّل یعنی «${currentDic.blocks[0]}» رو روشن کرد!`,
            )
          : soundEngine.triggerCharacterReaction('rex', 'wrong');
        setGuideMessage(reaction);
        schedule(() => {
          setSelectedBlockIds([]);
          setDicWrongShake(false);
        }, 680);
      }
    }
  };

  const handlePickStoryStep = (orderNum: number) => {
    if (actionLocked || !currentStory) return;
    const expectedNext = orderedSteps.length + 1;
    if (orderNum === expectedNext) {
      soundEngine.playWoodClick();
      const next = [...orderedSteps, orderNum];
      setOrderedSteps(next);
      setWrongOnCurrent(0);
      setManualHint(false);

      if (next.length === currentStory.steps.length) {
        setActionLocked(true);
        const reward = calculateCoinsForStep(2);
        setCoinsEarned((c) => c + reward);
        addCoins(reward);
        recordSkillResult('comprehension', true);
        const nextCompletedStories = completedStoryIds.includes(currentStory.id)
          ? completedStoryIds
          : [...completedStoryIds, currentStory.id];
        setCompletedStoryIds(nextCompletedStories);
        setMood('happy');
        soundEngine.playComboDing(4);
        setGuideMessage(
          soundEngine.triggerCharacterReaction(
            'rex',
            'correct',
            `آفرین ${formatChildName(childName)}! داستان «${currentStory.title}» از «اوّل» تا «سرانجام» مرتّب شد!`,
          ),
        );

        schedule(() => {
          setActionLocked(false);
          setOrderedSteps([]);
          setMood('idle');
          const nextUnfinishedIdx = shuffledStories.findIndex(
            (st) => !nextCompletedStories.includes(st.id),
          );
          if (
            nextCompletedStories.length < Math.min(2, shuffledStories.length) &&
            nextUnfinishedIdx !== -1
          ) {
            setStoryIdx(nextUnfinishedIdx);
          } else {
            setStoryPhase('truefalse');
            setTfIdx(0);
            setGuideMessage('حالا جمله‌های درست و نادرست کتاب رو جواب بده!');
          }
        }, 1350);
      }
    } else {
      const nextWrong = wrongOnCurrent + 1;
      setMistakes((m) => m + 1);
      setWrongOnCurrent(nextWrong);
      recordSkillResult('comprehension', false);
      triggerShake(`story-${orderNum}`);
      setMood('hint');
      soundEngine.playSlinkyBoing();
      setGuideMessage(
        soundEngine.triggerCharacterReaction(
          'rex',
          'wrong',
          `دنبال مرحله‌ی ${toPersianNumber(expectedNext)} بگرد ${formatChildName(childName)}!`,
        ),
      );
    }
  };

  const handleTrueFalse = (answer: boolean) => {
    if (actionLocked || !currentTf) return;
    if (answer === currentTf.isTrue) {
      setActionLocked(true);
      const reward = calculateCoinsForStep(2);
      setCoinsEarned((c) => c + reward);
      addCoins(reward);
      recordSkillResult('comprehension', true);
      markItemsSeen([currentTf.id]);
      setMood('happy');
      soundEngine.playComboDing(3);
      setGuideMessage(soundEngine.triggerCharacterReaction('rex', 'correct', currentTf.feedback));
      setWrongOnCurrent(0);
      setManualHint(false);

      schedule(() => {
        setActionLocked(false);
        setMood('idle');
        if (tfIdx + 1 < shuffledTrueFalse.length) {
          setTfIdx((i) => i + 1);
        } else {
          setStoryPhase('mcq');
          setMcqIdx(0);
          setGuideMessage('عالی بود! حالا به سؤال‌های درک مطلب جواب بده!');
        }
      }, 1300);
    } else {
      const nextWrong = wrongOnCurrent + 1;
      setMistakes((m) => m + 1);
      setWrongOnCurrent(nextWrong);
      recordSkillResult('comprehension', false);
      triggerShake(answer ? 'tf-true' : 'tf-false');
      setMood('hint');
      soundEngine.playSlinkyBoing();
      setGuideMessage(soundEngine.triggerCharacterReaction('rex', 'wrong'));
    }
  };

  const handleAnswerMcq = (choice: string) => {
    if (actionLocked || !currentMcq) return;
    if (choice === currentMcq.correct) {
      setActionLocked(true);
      const reward = calculateCoinsForStep(2);
      setCoinsEarned((c) => c + reward);
      addCoins(reward);
      recordSkillResult('comprehension', true);
      markItemsSeen([currentMcq.id]);
      setMood('happy');
      soundEngine.playComboDing(3);
      setGuideMessage(
        soundEngine.triggerCharacterReaction('rex', 'correct', `آفرین! پاسخ درست: «${currentMcq.correct}»`),
      );
      setWrongOnCurrent(0);
      setManualHint(false);

      schedule(() => {
        setActionLocked(false);
        setMood('idle');
        if (mcqIdx + 1 < shuffledMcqs.length) {
          setMcqIdx((i) => i + 1);
        } else {
          setStoryPhase('create-sentence');
          setGuideMessage('حالا نوبت توست یک جمله درباره‌ی خرس کوچولو یا خرگوش‌ها بگی!');
        }
      }, 1300);
    } else {
      const nextWrong = wrongOnCurrent + 1;
      setMistakes((m) => m + 1);
      setWrongOnCurrent(nextWrong);
      recordSkillResult('comprehension', false);
      triggerShake(`mcq-${choice}`);
      setMood('hint');
      soundEngine.playSlinkyBoing();
      setGuideMessage(soundEngine.triggerCharacterReaction('rex', 'wrong'));
    }
  };

  const handleSaveChildSentence = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = childSentence.trim();
    if (actionLocked || cleaned.length < 4) return;
    setActionLocked(true);
    setChildSentenceSaved(true);
    saveChildSentence(cleaned);
    addCoins(15);
    setCoinsEarned((c) => c + 15);
    soundEngine.playComboDing(5);
    soundEngine.triggerCharacterReaction(
      'rex',
      'correct',
      `چه جمله‌ی قشنگی ساختی ${formatChildName(childName)}! «${cleaned}»`,
    );
    schedule(() => {
      setActionLocked(false);
      setChildSentenceSaved(false);
      setChildSentence('');
      finishTab('stories', 'radar');
    }, 1450);
  };

  const handleMatchSoundScene = (sceneId: string) => {
    if (actionLocked || !currentSound) return;
    if (sceneId === currentSound.id) {
      soundEngine.playComboDing(2);
      recordSkillResult('comprehension', true);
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
      recordSkillResult('comprehension', false);
      triggerShake(`scene-${sceneId}`);
      setMood('hint');
      soundEngine.playSlinkyBoing();
      setGuideMessage(soundEngine.triggerCharacterReaction('rex', 'wrong'));
    }
  };

  const handleRadarSort = (category: 'calm' | 'annoying') => {
    if (actionLocked || !currentSound) return;
    if (category === currentSound.category) {
      setActionLocked(true);
      const reward = calculateCoinsForStep(2);
      setCoinsEarned((c) => c + reward);
      addCoins(reward);
      recordSkillResult('comprehension', true);
      setMood('happy');
      soundEngine.playComboDing(3);
      setGuideMessage(soundEngine.triggerCharacterReaction('rex', 'correct', currentSound.hint));
      setWrongOnCurrent(0);
      setManualHint(false);

      schedule(() => {
        setActionLocked(false);
        setMood('idle');
        setRadarMatchedScene(false);
        if (radarIdx + 1 < shuffledSoundRadar.length) {
          setRadarIdx((i) => i + 1);
          setGuideMessage('صدای بعدی رو بشنو و به تصویرش وصل کن!');
        } else {
          finishTab('radar', 'poem');
        }
      }, 1300);
    } else {
      const nextWrong = wrongOnCurrent + 1;
      setMistakes((m) => m + 1);
      setWrongOnCurrent(nextWrong);
      recordSkillResult('comprehension', false);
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

  const handleDeliverStar = (targetId: string) => {
    if (actionLocked || !currentDelivery) return;
    if (targetId === currentDelivery.targetId) {
      setActionLocked(true);
      const reward = calculateCoinsForStep(3);
      setCoinsEarned((c) => c + reward);
      addCoins(reward);
      recordSkillResult('comprehension', true);
      setDeliveredTargets((prev) => [...prev, targetId]);
      setMood('happy');
      soundEngine.playComboDing(4 + starDeliveryIdx);
      setGuideMessage(
        soundEngine.triggerCharacterReaction('rex', 'correct', currentDelivery.speech),
      );
      setWrongOnCurrent(0);
      setManualHint(false);

      schedule(() => {
        setActionLocked(false);
        setMood('idle');
        if (starDeliveryIdx + 1 < curriculum.starPoem.deliveries.length) {
          setStarDeliveryIdx((i) => i + 1);
        } else {
          finishTab('poem');
        }
      }, 1450);
    } else {
      const nextWrong = wrongOnCurrent + 1;
      setMistakes((m) => m + 1);
      setWrongOnCurrent(nextWrong);
      recordSkillResult('comprehension', false);
      triggerShake(`poem-${targetId}`);
      setMood('hint');
      soundEngine.playSlinkyBoing();
      setGuideMessage(
        soundEngine.triggerCharacterReaction(
          'rex',
          'wrong',
          'دوباره به شعر «ستاره» گوش بده و به ترتیب شعر ستاره رو برسون!',
        ),
      );
    }
  };

  const currentProgress =
    activeTab === 'dictation'
      ? { cur: dicIdx, tot: dictationItemsForTier.length }
      : activeTab === 'stories'
        ? storyPhase === 'sequence'
          ? { cur: orderedSteps.length, tot: currentStory.steps.length }
          : storyPhase === 'truefalse'
            ? { cur: tfIdx, tot: shuffledTrueFalse.length }
            : storyPhase === 'mcq'
              ? { cur: mcqIdx, tot: shuffledMcqs.length }
              : { cur: 1, tot: 1 }
        : activeTab === 'radar'
          ? { cur: radarIdx, tot: shuffledSoundRadar.length }
          : { cur: starDeliveryIdx, tot: curriculum.starPoem.deliveries.length };

  return (
    <div className="h-[100dvh] overflow-hidden flex flex-col andy-wallpaper">
      <TopHud title="ایستگاه ۴: دیکته و قصه‌های رکس" />

      <main className="flex-1 min-h-0 w-full max-w-6xl mx-auto px-2.5 sm:px-4 py-1.5 sm:py-2 flex flex-col gap-2">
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
              onClick: () => {
                clearTimers();
                soundEngine.stopActiveClips();
                setActionLocked(false);
                setDicWrongShake(false);
                setDicSuccess(false);
                soundEngine.playWoodClick();
                setActiveTab('dictation');
                setWrongOnCurrent(0);
                setManualHint(false);
              },
            },
            {
              id: 'stories',
              label: '۲. قصه و درک مطلب',
              active: activeTab === 'stories',
              done: completedTabs.stories,
              activeBg: 'bg-[#0284C7]',
              onClick: () => {
                clearTimers();
                soundEngine.stopActiveClips();
                setActionLocked(false);
                soundEngine.playWoodClick();
                setActiveTab('stories');
                setWrongOnCurrent(0);
                setManualHint(false);
              },
            },
            {
              id: 'radar',
              label: '۳. رادار صداها',
              active: activeTab === 'radar',
              done: completedTabs.radar,
              activeBg: 'bg-[#0284C7]',
              onClick: () => {
                clearTimers();
                soundEngine.stopActiveClips();
                setActionLocked(false);
                soundEngine.playWoodClick();
                setActiveTab('radar');
                setWrongOnCurrent(0);
                setManualHint(false);
              },
            },
            {
              id: 'poem',
              label: '۴. شعر ستاره',
              active: activeTab === 'poem',
              done: completedTabs.poem,
              activeBg: 'bg-[#0284C7]',
              onClick: () => {
                clearTimers();
                soundEngine.stopActiveClips();
                setActionLocked(false);
                soundEngine.playWoodClick();
                setActiveTab('poem');
                setWrongOnCurrent(0);
                setManualHint(false);
              },
            },
          ]}
        />

        {/* TAB 1: Two-Tier Dictation — Zero Bottom Clipping on Desktop & Mobile */}
        {activeTab === 'dictation' && currentDic && (
          <section className="flex-1 min-h-0 bg-[#FFFDF5] border-4 border-[#C68B59] rounded-[24px] sm:rounded-[28px] p-2.5 sm:p-3.5 shadow-xl flex flex-col lg:grid lg:grid-cols-12 gap-2.5 sm:gap-3.5 items-stretch overflow-y-auto overflow-x-hidden">
            {/* Right Col (5 cols): Tape Recorder Deck + Prominent Rex */}
            <div className="lg:col-span-5 bg-[#E0F2FE] border-3 border-[#4AA9E6] rounded-2xl p-2.5 sm:p-3.5 flex flex-col justify-between gap-2 text-center shrink-0">
              <div className="flex flex-wrap items-center justify-between gap-1.5">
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
                      setDicWrongShake(false);
                      setWrongOnCurrent(0);
                      setManualHint(false);
                    }}
                    className={`min-h-[30px] px-2.5 rounded-xl font-extrabold text-[11px] sm:text-xs ${
                      dicTier === 1 ? 'bg-[#C68B59] text-white' : 'bg-white text-slate-700'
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
                      setDicWrongShake(false);
                      setWrongOnCurrent(0);
                      setManualHint(false);
                    }}
                    className={`min-h-[30px] px-2.5 rounded-xl font-extrabold text-[11px] sm:text-xs ${
                      dicTier === 2 ? 'bg-[#C68B59] text-white' : 'bg-white text-slate-700'
                    }`}
                  >
                    درجه ۲: حروف چسبان
                  </button>
                </div>

                {currentDic.isCustom && (
                  <span className="text-[11px] font-black text-[#0369A1] bg-white border border-[#7DD3FC] px-2 py-0.5 rounded-lg shadow-2xs">
                    🏠 تمرین خانه
                  </span>
                )}
              </div>

              <div className="my-auto flex flex-col items-center gap-2">
                <button
                  type="button"
                  onClick={() => playDictationAudio(false)}
                  aria-label="پخش صدای ضبط‌صوت رکس"
                  className={`flex items-center gap-2.5 bg-white/90 hover:bg-white border-2 rounded-2xl px-3 py-1.5 transition-all cursor-pointer shadow-xs ${
                    audioPlayingPulse ? 'border-[#E8453C] ring-2 ring-[#E8453C]/30' : 'border-[#7DD3FC]'
                  }`}
                >
                  <RexCharacter mood={mood} size={88} />
                  <div className="text-right">
                    <span className="text-xs sm:text-sm font-black text-[#0369A1] flex items-center gap-1.5">
                      <span aria-hidden="true">📻</span>
                      <span>ضبط‌صوت رکس</span>
                      {/* Animated dancing audio equalizer bars */}
                      <span className="inline-flex items-end gap-0.5 h-3.5" aria-hidden="true">
                        {[0.4, 1, 0.6, 0.9].map((h, i) => (
                          <motion.span
                            key={i}
                            animate={
                              audioPlayingPulse
                                ? { scaleY: [0.3, h, 0.25, 1, 0.4] }
                                : { scaleY: 0.35 }
                            }
                            transition={
                              audioPlayingPulse
                                ? { duration: 0.55, repeat: Infinity, delay: i * 0.08 }
                                : { duration: 0.2 }
                            }
                            className="w-1 h-full origin-bottom rounded-full bg-[#E8453C]"
                          />
                        ))}
                      </span>
                    </span>
                    <span className="text-[11px] font-bold text-slate-600">
                      {audioPlayingPulse ? 'داره می‌خونه، با دقّت گوش بده!' : 'بزن تا کلمه رو بخونم!'}
                    </span>
                  </div>
                </button>

                <div className="grid grid-cols-2 gap-2 w-full">
                  <button
                    type="button"
                    onClick={() => playDictationAudio(false)}
                    className="toy-btn min-h-[44px] sm:min-h-[48px] px-2.5 rounded-2xl bg-[#E8453C] hover:bg-[#D7372E] text-white border-b-4 border-[#991B1B] font-black text-xs sm:text-sm flex items-center justify-center gap-1.5 shadow-md"
                  >
                    <Volume2 className="w-4 h-4 shrink-0" />
                    <span>📻 دکمه‌ی ضبط‌صوت</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => playDictationAudio(true)}
                    className="toy-btn min-h-[44px] sm:min-h-[48px] px-2.5 rounded-2xl bg-[#7AC943] hover:bg-[#6AB835] text-white border-b-4 border-[#3F7D18] font-black text-xs sm:text-sm flex items-center justify-center gap-1.5 shadow-md"
                  >
                    <span className="text-base" aria-hidden="true">🐢</span>
                    <span>آهسته بگو</span>
                  </button>
                </div>

                <p className="w-full text-xs sm:text-sm font-extrabold text-[#1E293B] bg-[#FFFDF5] border-2 border-[#BAE6FD] rounded-2xl px-3 py-2 leading-relaxed">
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

            {/* Left Col (7 cols): Wooden Word Tray + Tactile Connected-Form Blocks */}
            <div className="flex-1 lg:col-span-7 flex flex-col justify-between gap-2 sm:gap-3 min-h-0">
              <motion.div
                animate={dicWrongShake ? { x: [0, -8, 8, -5, 5, 0] } : { x: 0 }}
                transition={{ duration: 0.32 }}
                className={`border-3 rounded-2xl p-2 sm:p-2.5 flex flex-col gap-1.5 shrink-0 transition-colors ${
                  dicWrongShake
                    ? 'bg-[#FEE2E2] border-[#E8453C]'
                    : 'bg-[#FDE8D0] border-[#C68B59]'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs sm:text-sm font-black text-[#784421]">
                    کلمه‌ی ساخته‌شده:
                  </span>
                  {selectedBlockIds.length > 0 && !dicSuccess && !dicWrongShake && (
                    <button
                      type="button"
                      onClick={() => {
                        soundEngine.playWoodClick();
                        setSelectedBlockIds([]);
                      }}
                      className="min-h-[28px] px-2.5 rounded-xl bg-white text-[#E8453C] border border-[#E8453C] font-bold text-xs flex items-center gap-1"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>پاک کردن</span>
                    </button>
                  )}
                </div>

                <div className="relative flex flex-wrap items-center justify-center gap-1.5 sm:gap-2 min-h-[50px] sm:min-h-[62px] w-full bg-[#FFFDF5] border-2 border-dashed border-[#C68B59] rounded-2xl p-1.5 sm:p-2">
                  <SparklePop active={dicSuccess} />
                  {dicSuccess ? (
                    <motion.div
                      initial={{ scale: 0.72, y: 8 }}
                      animate={{ scale: [0.8, 1.08, 1], y: 0 }}
                      transition={{ type: 'spring', stiffness: 300, damping: 14 }}
                      className="bg-[#7AC943] text-white border-3 border-[#3F7D18] rounded-xl px-5 py-1.5 flex items-center gap-2 shadow-md"
                    >
                      <CheckCircle2 className="w-6 h-6 shrink-0" />
                      <span className="text-2xl sm:text-4xl font-black leading-normal">
                        {currentDic.word}
                      </span>
                    </motion.div>
                  ) : selectedBlockIds.length === 0 ? (
                    <span className="text-xs sm:text-sm font-bold text-slate-400">
                      مکعب‌های پایین را به ترتیب لمس کن...
                    </span>
                  ) : (
                    selectedBlockIds.map((id) => {
                      const block = dicPool.find((b) => b.id === id);
                      return (
                        <motion.button
                          key={id}
                          type="button"
                          initial={{ scale: 0.78 }}
                          animate={{ scale: 1 }}
                          onClick={() => handleToggleBlock(id)}
                          className={`min-w-[44px] sm:min-w-[58px] min-h-[40px] sm:min-h-[50px] px-2.5 sm:px-3 rounded-xl border-3 font-black text-xl sm:text-3xl ${
                            dicWrongShake
                              ? 'bg-[#E8453C] text-white border-[#991B1B]'
                              : 'bg-[#FFD13B] text-[#1E293B] border-[#B45309]'
                          }`}
                        >
                          {block?.text}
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
                      initial={{ scale: 0.88, y: 10 }}
                      animate={{ scale: 1, y: 0 }}
                      whileHover={
                        isSelected || dicSuccess || dicWrongShake
                          ? undefined
                          : { y: -4, scale: 1.06 }
                      }
                      whileTap={
                        isSelected || dicSuccess || dicWrongShake
                          ? undefined
                          : { y: 3, scale: 0.92 }
                      }
                      disabled={isSelected || dicSuccess || dicWrongShake}
                      onClick={() => handleToggleBlock(block.id)}
                      className={`min-w-[52px] sm:min-w-[68px] lg:min-w-[76px] min-h-[48px] sm:min-h-[60px] lg:min-h-[68px] px-2.5 sm:px-3.5 rounded-2xl border-4 border-b-[6px] font-black text-xl sm:text-3xl shadow-md transition-colors ${
                        isSelected
                          ? 'bg-slate-200 text-slate-400 border-slate-300 opacity-50'
                          : isHintBlock
                            ? 'flashlight-hint bg-[#FEF9C3] text-[#1E293B] border-[#F59E0B]'
                            : 'bg-[#FDE68A] hover:bg-[#FFD13B] text-[#1E293B] border-[#C68B59]'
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

        {/* TAB 2: Stories + True/False + Comprehension MCQ + Sentence */}
        {activeTab === 'stories' && (
          <section className="flex-1 min-h-0 bg-[#FFFDF5] border-4 border-[#4AA9E6] rounded-[24px] sm:rounded-[28px] p-2.5 sm:p-4 shadow-xl flex flex-col justify-between gap-2 sm:gap-3 overflow-y-auto overflow-x-hidden">
            {storyPhase === 'sequence' && currentStory ? (
              <>
                <div className="flex flex-wrap items-center justify-between gap-1.5 shrink-0">
                  <div className="flex items-center gap-2.5">
                    <RexCharacter mood={mood} size={76} />
                    <h2 className="font-display text-base sm:text-xl text-[#1E293B]">
                      {currentStory.title}
                    </h2>
                  </div>
                  <div className="flex items-center gap-1 overflow-x-auto max-w-full pb-0.5">
                    {shuffledStories.map((st, idx) => {
                      const isStoryDone = completedStoryIds.includes(st.id);
                      return (
                        <button
                          key={st.id}
                          type="button"
                          onClick={() => {
                            clearTimers();
                            setActionLocked(false);
                            soundEngine.playWoodClick();
                            setStoryIdx(idx);
                            setOrderedSteps([]);
                          }}
                          className={`min-h-[30px] px-2.5 rounded-xl font-bold text-[11px] sm:text-xs whitespace-nowrap shrink-0 flex items-center gap-1 ${
                            storyIdx === idx
                              ? 'bg-[#4AA9E6] text-white'
                              : isStoryDone
                                ? 'bg-[#ECFCCB] text-[#3F6212] border border-[#7AC943]'
                                : 'bg-slate-100 text-slate-700'
                          }`}
                        >
                          {isStoryDone && <span aria-hidden="true">✓</span>}
                          <span>{st.title}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="flex-1 min-h-0 grid grid-cols-1 md:grid-cols-2 auto-rows-fr gap-2 sm:gap-2.5">
                  {shuffledStorySteps.map((step) => {
                    const placedPosition = orderedSteps.indexOf(step.order);
                    const isPlaced = placedPosition !== -1;
                    const isHintStep = showHint && step.order === orderedSteps.length + 1;
                    const isShaking = shakingKey === `story-${step.order}`;
                    return (
                      <motion.div
                        key={step.order}
                        animate={
                          isShaking
                            ? { x: [0, -8, 8, -5, 5, 0] }
                            : isPlaced
                              ? { scale: [1, 1.03, 1] }
                              : { x: 0, scale: 1 }
                        }
                        transition={{ duration: 0.3 }}
                        className={`relative rounded-2xl border-3 border-b-[5px] flex items-stretch overflow-hidden transition-colors ${
                          isPlaced
                            ? 'bg-[#ECFCCB] border-[#7AC943] text-[#3F6212]'
                            : isHintStep
                              ? 'flashlight-hint bg-[#FEF9C3] border-[#F59E0B] text-[#1E293B]'
                              : 'bg-[#FFFDF5] hover:bg-[#E0F2FE] border-[#CBD5E1] text-[#1E293B]'
                        }`}
                      >
                        <button
                          type="button"
                          disabled={isPlaced || actionLocked}
                          onClick={() => handlePickStoryStep(step.order)}
                          className="flex-1 p-2 sm:p-3 text-right flex items-center gap-2 sm:gap-3 cursor-pointer disabled:cursor-default"
                        >
                          <div className="relative flex flex-col items-center shrink-0">
                            <SparklePop active={isPlaced} />
                            <motion.span
                              key={isPlaced ? `placed-${placedPosition}` : `icon-${step.order}`}
                              initial={isPlaced ? { scale: 0.5, rotate: -14 } : false}
                              animate={{ scale: 1, rotate: 0 }}
                              transition={{ type: 'spring', stiffness: 320, damping: 16 }}
                              className={`w-8 h-8 sm:w-10 sm:h-10 rounded-xl border-2 flex items-center justify-center text-base sm:text-xl font-black ${
                                isPlaced
                                  ? 'bg-[#7AC943] border-[#3F7D18] text-white'
                                  : 'bg-white border-[#E2D4B7]'
                              }`}
                            >
                              {isPlaced ? toPersianNumber(placedPosition + 1) : step.icon}
                            </motion.span>
                            {isPlaced && (
                              <span className="text-[10px] font-black mt-0.5 text-[#3F6212]">
                                {step.badge}
                              </span>
                            )}
                          </div>
                          <span className="text-xs sm:text-sm font-bold leading-snug">
                            {step.text}
                          </span>
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            soundEngine.speakPersian(step.text, { character: 'rex' })
                          }
                          aria-label={`خواندن: ${step.text}`}
                          title="گوش دادن به این کارت"
                          className="w-10 sm:w-11 shrink-0 border-r-2 border-black/10 bg-white/60 hover:bg-[#BAE6FD]/60 flex items-center justify-center text-[#0284C7] transition-colors"
                        >
                          <Volume2 className="w-4 h-4 sm:w-5 sm:h-5" />
                        </button>
                      </motion.div>
                    );
                  })}
                </div>
              </>
            ) : storyPhase === 'truefalse' && currentTf ? (
              <div className="flex-1 flex flex-col items-center justify-center gap-3.5 text-center py-2">
                <RexCharacter mood={mood} size={96} />
                <motion.div
                  key={currentTf.id}
                  initial={{ scale: 0.92, y: 10 }}
                  animate={{ scale: 1, y: 0 }}
                  transition={{ type: 'spring', stiffness: 260, damping: 18 }}
                  className="flex items-center gap-2.5 bg-[#FEF9C3] border-3 border-[#F59E0B] rounded-3xl px-4 sm:px-5 py-3.5 max-w-2xl w-full shadow-sm"
                >
                  <p className="flex-1 text-base sm:text-2xl font-bold text-[#1E293B] leading-relaxed">
                    <HighlightedText
                      text={currentTf.statement}
                      highlightWords={['خرس کوچولو', 'حنایی', 'خال‌خالی', 'برفی', 'گوش‌دراز', 'معلّم', 'پیامبر', 'میکروب‌ها', 'هویج']}
                    />
                  </p>
                  <button
                    type="button"
                    onClick={() =>
                      soundEngine.speakPersian(currentTf.statement, { character: 'rex' })
                    }
                    aria-label="شنیدن جمله"
                    className="w-10 h-10 shrink-0 rounded-xl bg-white hover:bg-[#E0F2FE] border-2 border-[#F59E0B] text-[#B45309] flex items-center justify-center shadow-xs"
                  >
                    <Volume2 className="w-5 h-5" />
                  </button>
                </motion.div>
                <div className="grid grid-cols-2 gap-3 w-full max-w-md">
                  <motion.button
                    type="button"
                    whileHover={{ y: -3, scale: 1.03 }}
                    whileTap={{ y: 2, scale: 0.96 }}
                    animate={
                      shakingKey === 'tf-true' ? { x: [0, -8, 8, -5, 5, 0] } : { x: 0 }
                    }
                    transition={{ duration: 0.3 }}
                    onClick={() => handleTrueFalse(true)}
                    className={`min-h-[64px] rounded-2xl bg-[#7AC943] hover:bg-[#6AB835] text-white border-b-[6px] border-[#3F7D18] font-black text-base sm:text-xl shadow-md ${
                      showHint && currentTf.isTrue ? 'flashlight-hint' : ''
                    }`}
                  >
                    ✅ درست است
                  </motion.button>
                  <motion.button
                    type="button"
                    whileHover={{ y: -3, scale: 1.03 }}
                    whileTap={{ y: 2, scale: 0.96 }}
                    animate={
                      shakingKey === 'tf-false' ? { x: [0, -8, 8, -5, 5, 0] } : { x: 0 }
                    }
                    transition={{ duration: 0.3 }}
                    onClick={() => handleTrueFalse(false)}
                    className={`min-h-[64px] rounded-2xl bg-[#E8453C] hover:bg-[#D7372E] text-white border-b-[6px] border-[#991B1B] font-black text-base sm:text-xl shadow-md ${
                      showHint && !currentTf.isTrue ? 'flashlight-hint' : ''
                    }`}
                  >
                    ❌ نادرست است
                  </motion.button>
                </div>
              </div>
            ) : storyPhase === 'mcq' && currentMcq ? (
              <div className="flex-1 flex flex-col items-center justify-between gap-3 text-center py-1">
                <motion.div
                  key={currentMcq.id}
                  initial={{ scale: 0.94, y: 8 }}
                  animate={{ scale: 1, y: 0 }}
                  transition={{ type: 'spring', stiffness: 260, damping: 18 }}
                  className="flex items-center gap-2.5 bg-[#E0F2FE] border-2 border-[#4AA9E6] rounded-2xl px-4 py-3 max-w-2xl w-full shadow-sm"
                >
                  <RexCharacter mood={mood} size={84} />
                  <p className="flex-1 text-right text-sm sm:text-xl font-bold text-[#1E293B] leading-relaxed">
                    <HighlightedText
                      text={currentMcq.question}
                      highlightWords={['خرس کوچولو', 'حنایی', 'خال‌خالی', 'برفی', 'گوش‌دراز', 'معلّم', 'پیامبر', 'پزشک']}
                    />
                  </p>
                  <button
                    type="button"
                    onClick={() =>
                      soundEngine.speakPersian(currentMcq.question, { character: 'rex' })
                    }
                    aria-label="شنیدن سؤال"
                    className="w-10 h-10 shrink-0 rounded-xl bg-white hover:bg-[#BAE6FD] border-2 border-[#4AA9E6] text-[#0284C7] flex items-center justify-center shadow-xs"
                  >
                    <Volume2 className="w-5 h-5" />
                  </button>
                </motion.div>
                <div className="grid grid-cols-1 gap-2 w-full max-w-2xl my-auto">
                  {currentMcqOptions.map((opt) => (
                    <motion.div
                      key={opt}
                      animate={
                        shakingKey === `mcq-${opt}` ? { x: [0, -8, 8, -5, 5, 0] } : { x: 0 }
                      }
                      transition={{ duration: 0.3 }}
                      className={`rounded-2xl border-3 border-b-[5px] flex items-stretch overflow-hidden transition-colors shadow-sm ${
                        showHint && opt === currentMcq.correct
                          ? 'flashlight-hint bg-[#FEF9C3] border-[#F59E0B] text-[#1E293B]'
                          : 'bg-[#FFFDF5] hover:bg-[#E0F2FE] border-[#4AA9E6] text-[#1E293B]'
                      }`}
                    >
                      <button
                        type="button"
                        disabled={actionLocked}
                        onClick={() => handleAnswerMcq(opt)}
                        className="flex-1 min-h-[52px] sm:min-h-[60px] px-4 py-2 font-black text-xs sm:text-base text-right cursor-pointer"
                      >
                        {opt}
                      </button>
                      <button
                        type="button"
                        onClick={() => soundEngine.speakPersian(opt, { character: 'rex' })}
                        aria-label={`شنیدن گزینه: ${opt}`}
                        className="w-11 shrink-0 border-r-2 border-black/10 bg-white/60 hover:bg-[#BAE6FD]/60 flex items-center justify-center text-[#0284C7]"
                      >
                        <Volume2 className="w-4 h-4 sm:w-5 sm:h-5" />
                      </button>
                    </motion.div>
                  ))}
                </div>
              </div>
            ) : (
              <form
                onSubmit={handleSaveChildSentence}
                className="flex-1 flex flex-col items-center justify-center gap-2.5 text-center max-w-xl mx-auto w-full py-1"
              >
                <h3 className="text-sm sm:text-xl font-black text-[#1E293B]">
                  یک جمله درباره‌ی «خرس کوچولو» یا «مدرسه‌ی خرگوش‌ها» بنویس:
                </h3>

                <div className="flex flex-wrap items-center justify-center gap-1.5">
                  {[
                    'خرس کوچولو قبل از غذا دست‌هایش را می‌شوید.',
                    'برفی از صدای پرنده‌ها لذّت می‌برد.',
                    'معلّم با سبد هویج به کلاس خرگوش‌ها آمد.',
                  ].map((starter) => (
                    <button
                      key={starter}
                      type="button"
                      onClick={() => setChildSentence(starter)}
                      className="px-2.5 py-1 rounded-xl bg-[#E0F2FE] hover:bg-[#BAE6FD] text-[#0369A1] text-xs font-bold"
                    >
                      {starter}
                    </button>
                  ))}
                </div>

                <input
                  type="text"
                  value={childSentence}
                  onChange={(e) => setChildSentence(e.target.value)}
                  placeholder="جمله‌ی خودت را اینجا بنویس..."
                  aria-label="جمله‌ی خودت درباره‌ی داستان"
                  className="w-full min-h-[46px] px-4 rounded-2xl border-3 border-[#4AA9E6] bg-white text-sm sm:text-base font-bold text-[#1E293B]"
                />

                <button
                  type="submit"
                  disabled={childSentence.trim().length < 4 || childSentenceSaved}
                  className="toy-btn min-h-[48px] px-6 rounded-2xl bg-[#7AC943] hover:bg-[#6AB835] disabled:opacity-50 text-white border-b-4 border-[#3F7D18] font-black text-sm sm:text-base flex items-center gap-2"
                >
                  <Send className="w-4 h-4 sm:w-5 sm:h-5" />
                  <span>{childSentenceSaved ? 'ثبت شد! آفرین!' : 'ثبت جمله‌ی من ✨'}</span>
                </button>
              </form>
            )}
          </section>
        )}

        {/* TAB 3: Sound Radar with REAL Downloaded Audio MP3s (Truck Horn, Birds, Lullaby, Classroom) */}
        {activeTab === 'radar' && currentSound && (
          <section className="flex-1 min-h-0 bg-[#FFFDF5] border-4 border-[#7AC943] rounded-[24px] sm:rounded-[28px] p-3 sm:p-4 shadow-xl flex flex-col items-center justify-between gap-2.5 sm:gap-3 text-center overflow-y-auto overflow-x-hidden">
            <div className="relative bg-gradient-to-l from-[#E0F2FE] to-[#F0F9FF] border-3 border-[#4AA9E6] rounded-2xl px-3.5 sm:px-5 py-2.5 sm:py-3.5 w-full max-w-xl flex flex-col sm:flex-row items-center gap-3 overflow-hidden">
              <div className="relative flex items-center justify-center shrink-0">
                {/* Animated live sonar rings when playing real environmental sounds */}
                {radarWavePulse && (
                  <>
                    <motion.span
                      initial={{ scale: 0.8, opacity: 0.85 }}
                      animate={{ scale: 1.85, opacity: 0 }}
                      transition={{ duration: 1.1, repeat: Infinity, ease: 'easeOut' }}
                      className="pointer-events-none absolute inset-0 rounded-full border-3 border-[#0284C7]"
                      aria-hidden="true"
                    />
                    <motion.span
                      initial={{ scale: 0.8, opacity: 0.7 }}
                      animate={{ scale: 1.65, opacity: 0 }}
                      transition={{ duration: 1.1, delay: 0.45, repeat: Infinity, ease: 'easeOut' }}
                      className="pointer-events-none absolute inset-0 rounded-full border-3 border-[#7AC943]"
                      aria-hidden="true"
                    />
                  </>
                )}
                <RexCharacter mood={mood} size={94} />
              </div>
              <div className="flex-1 text-center sm:text-right">
                <p className="text-base sm:text-xl font-black text-[#1E293B] mb-2 leading-snug">
                  {radarMatchedScene || showHint
                    ? `🎧 ${currentSound.soundCue}`
                    : '🎧 با دقّت گوش بده! این صدای چیه؟'}
                </p>
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playRadarSound(currentSound.id, currentSound.soundCue);
                  }}
                  className="toy-btn min-h-[40px] px-4 rounded-xl bg-[#FFD13B] hover:bg-[#F5C21B] text-[#1E293B] border-b-4 border-[#CA8A04] font-black text-xs sm:text-sm inline-flex items-center gap-2"
                >
                  <Volume2 className="w-4 h-4 sm:w-5 sm:h-5" />
                  <span>{radarWavePulse ? 'در حال پخش صدا...' : 'پخش صدای واقعی'}</span>
                </button>
              </div>
            </div>

            {!radarMatchedScene ? (
              <div className="w-full max-w-2xl my-auto">
                <p className="text-xs sm:text-base font-black text-[#1E293B] mb-2">
                  گام اوّل: این صدا به کدام تصویر مربوط است؟
                </p>
                <div className="grid grid-cols-3 gap-2 sm:gap-3">
                  {sceneOptions.map((scene) => (
                    <motion.button
                      key={scene.id}
                      type="button"
                      whileHover={{ y: -4, scale: 1.04 }}
                      whileTap={{ scale: 0.94 }}
                      animate={
                        shakingKey === `scene-${scene.id}`
                          ? { x: [0, -8, 8, -5, 5, 0] }
                          : { x: 0 }
                      }
                      transition={{ duration: 0.3 }}
                      onClick={() => handleMatchSoundScene(scene.id)}
                      className={`toy-btn min-h-[82px] sm:min-h-[104px] p-2 sm:p-3 rounded-2xl bg-[#FFFDF5] hover:bg-[#FEF9C3] border-3 border-b-[6px] border-[#4AA9E6] flex flex-col items-center justify-center gap-1.5 ${
                        showHint && scene.id === currentSound.id ? 'flashlight-hint bg-[#FEF9C3]' : ''
                      }`}
                    >
                      <motion.span
                        animate={{ y: [0, -4, 0] }}
                        transition={{ duration: 2.2, repeat: Infinity, ease: 'easeInOut' }}
                        className="text-2xl sm:text-4xl inline-block"
                        aria-hidden="true"
                      >
                        {scene.icon}
                      </motion.span>
                      <span className="text-xs sm:text-sm font-black text-[#1E293B] leading-tight">
                        {scene.sceneTitle}
                      </span>
                    </motion.button>
                  ))}
                </div>
              </div>
            ) : (
              <div className="w-full max-w-xl my-auto">
                <p className="text-xs sm:text-base font-black text-[#1E293B] mb-2">
                  گام دوم: شنیدنِ «{currentSound.label}» چه حسی دارد؟
                </p>
                <div className="grid grid-cols-2 gap-3">
                  <motion.button
                    type="button"
                    whileHover={{ y: -3, scale: 1.03 }}
                    whileTap={{ scale: 0.96 }}
                    animate={
                      shakingKey === 'cat-calm' ? { x: [0, -8, 8, -5, 5, 0] } : { x: 0 }
                    }
                    transition={{ duration: 0.3 }}
                    onClick={() => handleRadarSort('calm')}
                    className={`toy-btn min-h-[68px] sm:min-h-[80px] px-3 py-2.5 rounded-2xl bg-[#7AC943] hover:bg-[#6AB835] text-white border-b-[6px] border-[#3F7D18] font-black text-base sm:text-xl flex items-center justify-center gap-2 ${
                      showHint && currentSound.category === 'calm' ? 'flashlight-hint' : ''
                    }`}
                  >
                    <span aria-hidden="true">🌿</span>
                    <span>آرامش‌بخش</span>
                  </motion.button>

                  <motion.button
                    type="button"
                    whileHover={{ y: -3, scale: 1.03 }}
                    whileTap={{ scale: 0.96 }}
                    animate={
                      shakingKey === 'cat-annoying' ? { x: [0, -8, 8, -5, 5, 0] } : { x: 0 }
                    }
                    transition={{ duration: 0.3 }}
                    onClick={() => handleRadarSort('annoying')}
                    className={`toy-btn min-h-[68px] sm:min-h-[80px] px-3 py-2.5 rounded-2xl bg-[#E8453C] hover:bg-[#D7372E] text-white border-b-[6px] border-[#991B1B] font-black text-base sm:text-xl flex items-center justify-center gap-2 ${
                      showHint && currentSound.category === 'annoying' ? 'flashlight-hint' : ''
                    }`}
                  >
                    <span aria-hidden="true">🔊</span>
                    <span>آزاردهنده</span>
                  </motion.button>
                </div>
              </div>
            )}
          </section>
        )}

        {/* TAB 4: Star Poem — Twinkling Animated Night Sky + Floating Stars + Delivery Sparkle Burst */}
        {activeTab === 'poem' && currentDelivery && (
          <section className="relative flex-1 min-h-0 bg-gradient-to-b from-[#1E1B4B] via-[#272363] to-[#17143A] border-4 border-[#FFD13B] rounded-[24px] sm:rounded-[28px] p-3 sm:p-4 shadow-xl flex flex-col items-center justify-between gap-2.5 text-center overflow-y-auto overflow-x-hidden">
            {/* Twinkling Animated Stars in the Night Sky */}
            <div className="pointer-events-none absolute inset-0" aria-hidden="true">
              {[
                { top: '12%', right: '10%', delay: 0 },
                { top: '22%', left: '12%', delay: 0.6 },
                { top: '48%', right: '6%', delay: 1.1 },
                { top: '42%', left: '7%', delay: 0.3 },
              ].map((s, idx) => (
                <motion.span
                  key={idx}
                  animate={{ opacity: [0.25, 0.95, 0.25], scale: [0.8, 1.25, 0.8] }}
                  transition={{ duration: 2.2, repeat: Infinity, delay: s.delay }}
                  style={{ top: s.top, left: s.left, right: s.right }}
                  className="absolute text-[#FEF08A] text-sm sm:text-base"
                >
                  ✦
                </motion.span>
              ))}
            </div>

            <div className="relative z-10 flex flex-wrap items-center justify-center gap-2">
              <RexCharacter mood={mood} size={82} />
              <div className="flex items-center gap-1.5 text-[#FFD13B] font-display text-base sm:text-xl">
                <Sparkles className="w-4 h-4 sm:w-5 sm:h-5" />
                <span>
                  شعر «{curriculum.starPoem.title}» · {curriculum.starPoem.poet}
                </span>
              </div>
              <button
                type="button"
                onClick={() => soundEngine.playFullStarPoem(curriculum.starPoem.fullText)}
                className="toy-btn min-h-[36px] px-3 rounded-xl bg-[#FFD13B] text-[#1E293B] border-b-[3px] border-[#CA8A04] font-black text-xs sm:text-sm flex items-center gap-1.5"
              >
                <Volume2 className="w-4 h-4" />
                <span>شنیدن کامل شعر</span>
              </button>
            </div>

            <div className="relative z-10 flex items-center justify-center gap-2.5">
              {[0, 1, 2].map((i) => {
                const delivered = i < deliveredTargets.length;
                const isActiveStar = i === starDeliveryIdx && !delivered;
                return (
                  <motion.div
                    key={i}
                    animate={
                      isActiveStar
                        ? { y: [0, -5, 0], scale: [1, 1.14, 1], rotate: [-6, 6, -6] }
                        : delivered
                          ? { scale: 1 }
                          : { scale: 0.92 }
                    }
                    transition={
                      isActiveStar
                        ? { duration: 1.6, repeat: Infinity, ease: 'easeInOut' }
                        : { duration: 0.3 }
                    }
                    className={`w-10 h-10 sm:w-11 sm:h-11 rounded-xl border-2 flex items-center justify-center ${
                      delivered
                        ? 'bg-[#7AC943]/30 border-[#7AC943]'
                        : isActiveStar
                          ? 'bg-[#FFD13B]/35 border-[#FFD13B] ring-2 ring-[#FFD13B]/70 shadow-[0_0_16px_rgba(255,209,59,0.5)]'
                          : 'bg-white/10 border-white/20'
                    }`}
                  >
                    <Star
                      className={`w-5 h-5 ${
                        delivered
                          ? 'text-[#7AC943] fill-[#7AC943]'
                          : 'text-[#FFD13B] fill-[#FFD13B]'
                      }`}
                    />
                  </motion.div>
                );
              })}
            </div>

            <motion.div
              key={currentDelivery.step}
              initial={{ scale: 0.94, y: 6 }}
              animate={{ scale: 1, y: 0 }}
              transition={{ type: 'spring', stiffness: 280, damping: 20 }}
              className="relative z-10 bg-[#312E81] border-2 border-[#818CF8]/40 rounded-2xl px-4 py-2.5 sm:py-3 w-full max-w-xl text-white"
            >
              <p className="text-xs font-bold text-[#A5F3FC] mb-1">
                ستاره‌ی شماره‌ی {toPersianNumber(currentDelivery.step)} از ۳:
              </p>
              <p className="text-base sm:text-2xl font-black text-[#FFD13B] leading-relaxed">
                {currentDelivery.verse}
              </p>
            </motion.div>

            <div className="relative z-10 grid grid-cols-3 gap-2 sm:gap-3 w-full max-w-2xl shrink-0">
              {shuffledPoemTargets.map((target) => {
                const alreadyGotStar = deliveredTargets.includes(target.targetId);
                const isHintTarget = showHint && target.targetId === currentDelivery.targetId;
                return (
                  <motion.button
                    key={target.targetId}
                    type="button"
                    whileHover={alreadyGotStar ? undefined : { y: -4, scale: 1.04 }}
                    whileTap={alreadyGotStar ? undefined : { scale: 0.94 }}
                    animate={
                      shakingKey === `poem-${target.targetId}`
                        ? { x: [0, -8, 8, -5, 5, 0] }
                        : { x: 0 }
                    }
                    transition={{ duration: 0.3 }}
                    disabled={alreadyGotStar}
                    onClick={() => handleDeliverStar(target.targetId)}
                    className={`relative toy-btn min-h-[78px] sm:min-h-[94px] p-2 sm:p-3 rounded-2xl border-4 border-b-[6px] font-black text-xs sm:text-xl flex flex-col items-center justify-center gap-1 ${
                      alreadyGotStar
                        ? 'bg-[#7AC943] text-white border-[#3F7D18]'
                        : isHintTarget
                          ? 'flashlight-hint bg-[#FEF9C3] text-[#1E293B] border-[#F59E0B]'
                          : 'bg-[#FFFDF5] hover:bg-[#FEF3C7] text-[#1E293B] border-[#FFD13B]'
                    }`}
                  >
                    <SparklePop active={alreadyGotStar} />
                    <motion.span
                      animate={alreadyGotStar ? { scale: [1, 1.2, 1] } : { y: [0, -3, 0] }}
                      transition={
                        alreadyGotStar
                          ? { duration: 0.4 }
                          : { duration: 2.3, repeat: Infinity, ease: 'easeInOut' }
                      }
                      className="text-2xl sm:text-3xl inline-block"
                      aria-hidden="true"
                    >
                      {target.targetEmoji}
                    </motion.span>
                    <span>{target.targetLabel}</span>
                    {alreadyGotStar && (
                      <span className="text-[10px] font-extrabold flex items-center gap-0.5">
                        <Star className="w-3 h-3 fill-white" />
                        رسید!
                      </span>
                    )}
                  </motion.button>
                );
              })}
            </div>
          </section>
        )}
      </main>

      <StageCompleteModal
        open={stageDone}
        character="rex"
        stationTitle="ایستگاه ۴: دیکته و قصه‌های رکس"
        stars={calculateStars(mistakes, 12)}
        coinsEarned={coinsEarned + 30}
        unlockedPrizeLabel="سبد هویج و میز کلاس خرگوش‌ها"
        unlockedPrizeEmoji="🥕"
        onReplay={() => {
          clearTimers();
          initialSeenRef.current = useGameStore.getState().seenItemIds;
          setSessionSeed(createRandomSeed());
          setActiveTab('dictation');
          setDicTier(1);
          setDicIdx(0);
          setSelectedBlockIds([]);
          setDicSuccess(false);
          setDicWrongShake(false);
          setShakingKey(null);
          setActionLocked(false);
          setStoryIdx(0);
          setCompletedStoryIds([]);
          setOrderedSteps([]);
          setStoryPhase('sequence');
          setTfIdx(0);
          setMcqIdx(0);
          setChildSentence('');
          setChildSentenceSaved(false);
          setRadarIdx(0);
          setRadarMatchedScene(false);
          setStarDeliveryIdx(0);
          setDeliveredTargets([]);
          setCompletedTabs({ dictation: false, stories: false, radar: false, poem: false });
          setMistakes(0);
          setWrongOnCurrent(0);
          setManualHint(false);
          setCoinsEarned(0);
          setStageDone(false);
          setMood('idle');
        }}
        onGoHome={() => setScreen('hub')}
      />
    </div>
  );
}
