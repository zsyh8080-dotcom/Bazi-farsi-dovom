import { create } from 'zustand';
import {
  DictationItem,
  pickHomophoneDistractor,
  SkillOutcome,
  splitWordIntoBlocks,
} from '../game/rules';

export type AppScreen =
  | 'title'
  | 'hub'
  | 'station1'
  | 'station2'
  | 'station3'
  | 'station4'
  | 'magic-chest'
  | 'rex-studio'
  | 'sentence-postman';

export type StationId = 'station1' | 'station2' | 'station3' | 'station4';

export type SkillKey =
  | 'synonyms'
  | 'punctuation'
  | 'antonyms'
  | 'biPrefix'
  | 'spelling'
  | 'tanvin'
  | 'dictation'
  | 'comprehension'
  | 'reading';

export interface SkillStat {
  correct: number;
  attempts: number;
  firstTry: number;
  withHint: number;
  needsReview: number;
}

export interface MissedWordRecord {
  word: string;
  sentence: string;
  blocks: string[];
  distractor: string;
  missCount: number;
}

export interface LastActivityRecord {
  screen: AppScreen;
  subTab?: string;
  label: string;
}

export interface PlacedRoomItem {
  slotId: string;
  lit?: boolean;
}

export const PERSISTENCE_STORAGE_KEY = 'toybox_night_progress_v2';

export interface PersistedProgressSnapshot {
  childName: string;
  coins: number;
  stationStars: Record<StationId, number>;
  subSectionProgress: Record<string, boolean>;
  lastActivity: LastActivityRecord | null;
  missedWords: MissedWordRecord[];
  customDictationWords: DictationItem[];
  savedSentences: string[];
  seenItemIds: string[];
  skillStats: Record<SkillKey, SkillStat>;
  placedRoomItems: Record<string, PlacedRoomItem>;
  musicEnabled: boolean;
  sfxEnabled: boolean;
  voiceEnabled: boolean;
}

const DEFAULT_STARS: Record<StationId, number> = {
  station1: 0,
  station2: 0,
  station3: 0,
  station4: 0,
};

export const createDefaultSkillStats = (): Record<SkillKey, SkillStat> => ({
  synonyms: { correct: 0, attempts: 0, firstTry: 0, withHint: 0, needsReview: 0 },
  punctuation: { correct: 0, attempts: 0, firstTry: 0, withHint: 0, needsReview: 0 },
  antonyms: { correct: 0, attempts: 0, firstTry: 0, withHint: 0, needsReview: 0 },
  biPrefix: { correct: 0, attempts: 0, firstTry: 0, withHint: 0, needsReview: 0 },
  spelling: { correct: 0, attempts: 0, firstTry: 0, withHint: 0, needsReview: 0 },
  tanvin: { correct: 0, attempts: 0, firstTry: 0, withHint: 0, needsReview: 0 },
  dictation: { correct: 0, attempts: 0, firstTry: 0, withHint: 0, needsReview: 0 },
  comprehension: { correct: 0, attempts: 0, firstTry: 0, withHint: 0, needsReview: 0 },
  reading: { correct: 0, attempts: 0, firstTry: 0, withHint: 0, needsReview: 0 },
});

function mergeSkillStats(
  raw?: Partial<Record<SkillKey, Partial<SkillStat>>>,
): Record<SkillKey, SkillStat> {
  const defaults = createDefaultSkillStats();
  if (!raw) return defaults;
  (Object.keys(defaults) as SkillKey[]).forEach((key) => {
    const incoming = raw[key];
    if (incoming) {
      defaults[key] = {
        correct: Number(incoming.correct) || 0,
        attempts: Number(incoming.attempts) || 0,
        firstTry: Number(incoming.firstTry) || 0,
        withHint: Number(incoming.withHint) || 0,
        needsReview: Number(incoming.needsReview) || 0,
      };
    }
  });
  return defaults;
}

export function serializeProgressSnapshot(state: PersistedProgressSnapshot): string {
  return JSON.stringify(state);
}

export function deserializeProgressSnapshot(
  rawJson: string | null | undefined,
): Partial<PersistedProgressSnapshot> {
  if (!rawJson) return {};
  try {
    const parsed = JSON.parse(rawJson) as Partial<PersistedProgressSnapshot>;
    if (!parsed || typeof parsed !== 'object') return {};
    return {
      childName: typeof parsed.childName === 'string' ? parsed.childName.slice(0, 24) : '',
      coins: typeof parsed.coins === 'number' && Number.isFinite(parsed.coins) ? parsed.coins : 20,
      stationStars: {
        ...DEFAULT_STARS,
        ...(parsed.stationStars ?? {}),
      },
      subSectionProgress:
        parsed.subSectionProgress && typeof parsed.subSectionProgress === 'object'
          ? parsed.subSectionProgress
          : {},
      lastActivity:
        parsed.lastActivity && typeof parsed.lastActivity.screen === 'string'
          ? parsed.lastActivity
          : null,
      missedWords: Array.isArray(parsed.missedWords) ? parsed.missedWords : [],
      customDictationWords: Array.isArray(parsed.customDictationWords)
        ? parsed.customDictationWords
        : [],
      savedSentences: Array.isArray(parsed.savedSentences) ? parsed.savedSentences : [],
      seenItemIds: Array.isArray(parsed.seenItemIds) ? parsed.seenItemIds : [],
      skillStats: mergeSkillStats(parsed.skillStats),
      placedRoomItems:
        parsed.placedRoomItems && typeof parsed.placedRoomItems === 'object'
          ? parsed.placedRoomItems
          : {},
      musicEnabled: typeof parsed.musicEnabled === 'boolean' ? parsed.musicEnabled : true,
      sfxEnabled: typeof parsed.sfxEnabled === 'boolean' ? parsed.sfxEnabled : true,
      voiceEnabled: typeof parsed.voiceEnabled === 'boolean' ? parsed.voiceEnabled : true,
    };
  } catch {
    return {};
  }
}

function loadFromDevice(): Partial<PersistedProgressSnapshot> {
  if (typeof window === 'undefined' || !window.localStorage) return {};
  try {
    return deserializeProgressSnapshot(window.localStorage.getItem(PERSISTENCE_STORAGE_KEY));
  } catch {
    return {};
  }
}

function saveToDevice(state: GameStoreState) {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    const snapshot: PersistedProgressSnapshot = {
      childName: state.childName,
      coins: state.coins,
      stationStars: state.stationStars,
      subSectionProgress: state.subSectionProgress,
      lastActivity: state.lastActivity,
      missedWords: state.missedWords,
      customDictationWords: state.customDictationWords,
      savedSentences: state.savedSentences,
      seenItemIds: state.seenItemIds,
      skillStats: state.skillStats,
      placedRoomItems: state.placedRoomItems,
      musicEnabled: state.musicEnabled,
      sfxEnabled: state.sfxEnabled,
      voiceEnabled: state.voiceEnabled,
    };
    window.localStorage.setItem(PERSISTENCE_STORAGE_KEY, serializeProgressSnapshot(snapshot));
  } catch {
    // Ignore private-browsing quota errors gracefully
  }
}

interface GameStoreState extends PersistedProgressSnapshot {
  screen: AppScreen;
  pendingSubTab: string | null;
  parentPanelOpen: boolean;

  setScreen: (screen: AppScreen, subTab?: string) => void;
  consumePendingSubTab: () => string | null;
  setLastActivity: (activity: LastActivityRecord) => void;
  setChildName: (name: string) => void;
  addCoins: (amount: number) => void;
  completeStation: (station: StationId, stars: 1 | 2 | 3, bonusCoins: number) => void;
  completeSubSection: (key: string) => void;
  placeRoomItem: (itemId: string, slotId: string, lit?: boolean) => void;
  recordSkillResult: (skill: SkillKey, isCorrect: boolean, outcome?: SkillOutcome) => void;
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

const persisted = loadFromDevice();

const initialScreen: AppScreen =
  typeof window !== 'undefined' &&
  new URLSearchParams(window.location.search).get('autostart') === '1'
    ? 'hub'
    : 'title';

export const useGameStore = create<GameStoreState>()((set, get) => ({
  screen: initialScreen,
  pendingSubTab: null,
  childName: persisted.childName ?? '',
  coins: persisted.coins ?? 20,
  stationStars: persisted.stationStars ?? { ...DEFAULT_STARS },
  subSectionProgress: persisted.subSectionProgress ?? {},
  lastActivity: persisted.lastActivity ?? null,
  missedWords: persisted.missedWords ?? [],
  customDictationWords: persisted.customDictationWords ?? [],
  savedSentences: persisted.savedSentences ?? [],
  seenItemIds: persisted.seenItemIds ?? [],
  skillStats: persisted.skillStats ?? createDefaultSkillStats(),
  placedRoomItems: persisted.placedRoomItems ?? {},
  musicEnabled: persisted.musicEnabled ?? true,
  sfxEnabled: persisted.sfxEnabled ?? true,
  voiceEnabled: persisted.voiceEnabled ?? true,
  parentPanelOpen: false,

  setScreen: (screen, subTab) =>
    set({ screen, pendingSubTab: subTab ?? null }),

  consumePendingSubTab: () => {
    const tab = get().pendingSubTab;
    if (tab !== null) set({ pendingSubTab: null });
    return tab;
  },

  setLastActivity: (activity) =>
    set(() => ({ lastActivity: activity })),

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

  completeSubSection: (key) =>
    set((state) => {
      const nextPlaced = { ...state.placedRoomItems };
      // Completing the Star Poem automatically lights the Star Lamp in the child's room!
      if (key === 'station4:poem' && !nextPlaced['toy-star-lamp']) {
        nextPlaced['toy-star-lamp'] = { slotId: 'nightstand', lit: true };
      }
      return {
        subSectionProgress: {
          ...state.subSectionProgress,
          [key]: true,
        },
        placedRoomItems: nextPlaced,
      };
    }),

  placeRoomItem: (itemId, slotId, lit) =>
    set((state) => ({
      placedRoomItems: {
        ...state.placedRoomItems,
        [itemId]: { slotId, lit: lit ?? state.placedRoomItems[itemId]?.lit ?? true },
      },
    })),

  recordSkillResult: (skill, isCorrect, outcome) =>
    set((state) => {
      const prev = state.skillStats[skill] ?? {
        correct: 0,
        attempts: 0,
        firstTry: 0,
        withHint: 0,
        needsReview: 0,
      };
      const resolvedOutcome: SkillOutcome | null =
        outcome ?? (isCorrect ? 'firstTry' : 'needsReview');
      return {
        skillStats: {
          ...state.skillStats,
          [skill]: {
            correct: prev.correct + (isCorrect ? 1 : 0),
            attempts: prev.attempts + 1,
            firstTry: prev.firstTry + (isCorrect && resolvedOutcome === 'firstTry' ? 1 : 0),
            withHint: prev.withHint + (isCorrect && resolvedOutcome === 'withHint' ? 1 : 0),
            needsReview:
              prev.needsReview + (!isCorrect || resolvedOutcome === 'needsReview' ? 1 : 0),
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
      subSectionProgress: {},
      lastActivity: null,
      missedWords: [],
      savedSentences: [],
      seenItemIds: [],
      skillStats: createDefaultSkillStats(),
      placedRoomItems: {},
    }),
}));

// Auto-persist every state change to device localStorage!
useGameStore.subscribe((state) => {
  saveToDevice(state);
});
