import { create } from 'zustand';
import {
  DictationItem,
  pickHomophoneDistractor,
  splitWordIntoBlocks,
} from '../game/rules';

export type AppScreen =
  | 'title'
  | 'hub'
  | 'station1'
  | 'station2'
  | 'station3'
  | 'station4'
  | 'magic-chest';

export type StationId = 'station1' | 'station2' | 'station3' | 'station4';

export type SkillKey =
  | 'synonyms'
  | 'punctuation'
  | 'antonyms'
  | 'biPrefix'
  | 'spelling'
  | 'tanvin'
  | 'dictation'
  | 'comprehension';

export interface SkillStat {
  correct: number;
  attempts: number;
}

export interface MissedWordRecord {
  word: string;
  sentence: string;
  blocks: string[];
  distractor: string;
  missCount: number;
}

interface GameStoreState {
  screen: AppScreen;
  childName: string;
  coins: number;
  stationStars: Record<StationId, number>;
  missedWords: MissedWordRecord[];
  customDictationWords: DictationItem[];
  savedSentences: string[];
  seenItemIds: string[];
  skillStats: Record<SkillKey, SkillStat>;
  musicEnabled: boolean;
  sfxEnabled: boolean;
  voiceEnabled: boolean;
  parentPanelOpen: boolean;

  setScreen: (screen: AppScreen) => void;
  setChildName: (name: string) => void;
  addCoins: (amount: number) => void;
  completeStation: (station: StationId, stars: 1 | 2 | 3, bonusCoins: number) => void;
  recordSkillResult: (skill: SkillKey, isCorrect: boolean) => void;
  markItemsSeen: (ids: string[]) => void;
  saveChildSentence: (sentence: string) => void;
  recordMissedWord: (item: {
    word: string;
    sentence: string;
    blocks?: string[];
    distractor?: string;
  }) => void;
  markMissedWordMastered: (word: string) => void;
  addCustomDictationWord: (word: string, sentence: string) => void;
  removeCustomDictationWord: (id: string) => void;
  toggleMusic: () => void;
  toggleSfx: () => void;
  toggleVoice: () => void;
  toggleAllSound: () => void;
  setParentPanelOpen: (open: boolean) => void;
  resetAllProgress: () => void;
}

const DEFAULT_STARS: Record<StationId, number> = {
  station1: 0,
  station2: 0,
  station3: 0,
  station4: 0,
};

const createDefaultSkillStats = (): Record<SkillKey, SkillStat> => ({
  synonyms: { correct: 0, attempts: 0 },
  punctuation: { correct: 0, attempts: 0 },
  antonyms: { correct: 0, attempts: 0 },
  biPrefix: { correct: 0, attempts: 0 },
  spelling: { correct: 0, attempts: 0 },
  tanvin: { correct: 0, attempts: 0 },
  dictation: { correct: 0, attempts: 0 },
  comprehension: { correct: 0, attempts: 0 },
});

const initialScreen: AppScreen =
  typeof window !== 'undefined' &&
  new URLSearchParams(window.location.search).get('autostart') === '1'
    ? 'hub'
    : 'title';

export const useGameStore = create<GameStoreState>()((set) => ({
  screen: initialScreen,
  childName: '',
  coins: 20,
  stationStars: { ...DEFAULT_STARS },
  missedWords: [],
  customDictationWords: [],
  savedSentences: [],
  seenItemIds: [],
  skillStats: createDefaultSkillStats(),
  musicEnabled: true,
  sfxEnabled: true,
  voiceEnabled: true,
  parentPanelOpen: false,

  setScreen: (screen) => set({ screen }),

  setChildName: (name) => set({ childName: name.trim().slice(0, 24) }),

  addCoins: (amount) =>
    set((state) => ({ coins: state.coins + Math.max(0, Math.round(amount)) })),

  completeStation: (station, stars, bonusCoins) =>
    set((state) => ({
      stationStars: {
        ...state.stationStars,
        [station]: Math.max(state.stationStars[station] ?? 0, stars),
      },
      coins: state.coins + Math.max(0, Math.round(bonusCoins)),
    })),

  recordSkillResult: (skill, isCorrect) =>
    set((state) => {
      const prev = state.skillStats[skill] ?? { correct: 0, attempts: 0 };
      return {
        skillStats: {
          ...state.skillStats,
          [skill]: {
            correct: prev.correct + (isCorrect ? 1 : 0),
            attempts: prev.attempts + 1,
          },
        },
      };
    }),

  markItemsSeen: (ids) =>
    set((state) => {
      if (ids.length === 0) return state;
      const merged = new Set([...state.seenItemIds, ...ids]);
      return { seenItemIds: Array.from(merged) };
    }),

  saveChildSentence: (sentence) =>
    set((state) => {
      const clean = sentence.trim();
      if (!clean) return state;
      return {
        savedSentences: [clean, ...state.savedSentences.filter((s) => s !== clean)].slice(0, 12),
      };
    }),

  recordMissedWord: ({ word, sentence, blocks, distractor }) =>
    set((state) => {
      const clean = word.trim();
      if (!clean) return state;
      const existing = state.missedWords.find((w) => w.word === clean);
      if (existing) {
        return {
          missedWords: state.missedWords.map((w) =>
            w.word === clean ? { ...w, missCount: w.missCount + 1 } : w,
          ),
        };
      }
      return {
        missedWords: [
          ...state.missedWords,
          {
            word: clean,
            sentence,
            blocks: blocks && blocks.length > 0 ? blocks : splitWordIntoBlocks(clean),
            distractor: distractor ?? pickHomophoneDistractor(clean),
            missCount: 1,
          },
        ],
      };
    }),

  markMissedWordMastered: (word) =>
    set((state) => ({
      missedWords: state.missedWords.filter((w) => w.word !== word),
      coins: state.coins + 15,
    })),

  addCustomDictationWord: (word, sentence) =>
    set((state) => {
      const clean = word.trim();
      if (!clean) return state;
      const newItem: DictationItem = {
        id: `custom-${Date.now()}`,
        word: clean,
        blocks: splitWordIntoBlocks(clean),
        distractor: pickHomophoneDistractor(clean),
        sentence: sentence.trim() || `کلمه‌ی «${clean}» را با دقّت بساز.`,
        isCustom: true,
      };
      return {
        customDictationWords: [newItem, ...state.customDictationWords],
      };
    }),

  removeCustomDictationWord: (id) =>
    set((state) => ({
      customDictationWords: state.customDictationWords.filter((w) => w.id !== id),
    })),

  toggleMusic: () => set((state) => ({ musicEnabled: !state.musicEnabled })),
  toggleSfx: () => set((state) => ({ sfxEnabled: !state.sfxEnabled })),
  toggleVoice: () => set((state) => ({ voiceEnabled: !state.voiceEnabled })),
  toggleAllSound: () =>
    set((state) => {
      const next = !(state.sfxEnabled && state.voiceEnabled);
      return { sfxEnabled: next, voiceEnabled: next };
    }),
  setParentPanelOpen: (open) => set({ parentPanelOpen: open }),

  resetAllProgress: () =>
    set({
      coins: 20,
      stationStars: { ...DEFAULT_STARS },
      missedWords: [],
      savedSentences: [],
      seenItemIds: [],
      skillStats: createDefaultSkillStats(),
    }),
}));
