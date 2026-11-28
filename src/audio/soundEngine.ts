// Procedural Toy-Box Web Audio Synthesizer + Zero-Latency Human Gemini Character Voices + BGM Audio Ducking

export type CharacterVoice =
  | 'woody'
  | 'buzz'
  | 'jessie'
  | 'alien'
  | 'slinky'
  | 'rex'
  | 'hamm'
  | 'narrator';

export type ReactionKind = 'greet' | 'correct' | 'wrong' | 'hint' | 'victory';

export type SectionGuideKey =
  | 'hub'
  | 'station1_synonyms'
  | 'station1_punctuation'
  | 'station2_antonyms'
  | 'station2_bi'
  | 'station3_spelling'
  | 'station3_tanvin'
  | 'station4_dictation'
  | 'station4_stories'
  | 'station4_radar'
  | 'station4_poem'
  | 'my_room'
  | 'magic_chest';

/**
 * Dedicated Persian guide instructions spoken in Sheriff Woody's warm human Gemini voice
 * at the start of every section and sub-section so the child always knows exactly what to do.
 */
export const WOODY_SECTION_GUIDES: Record<SectionGuideKey, string> = {
  hub: 'سلام رفیق! من کلانتر وودی هستم. توی اتاق اندی چهار تا بازی داریم؛ روی هر ایستگاهی که دوست داری بزن تا با هم شروع کنیم!',
  station1_synonyms:
    'سلام رفیق! توی این بازی باید واگن هم‌معنیِ درست رو پیدا کنی و روش بزنی یا بکشیش تا به قطار وصل بشه و قطار راه بیفته!',
  station1_punctuation:
    'توی این بخش، جمله رو بخون یا به لحن صدا گوش بده، بعد سوزن ریل رو به سمت دروازه‌ی نقطه یا علامت پرسش بزن تا قطار رد بشه!',
  station2_antonyms:
    'توی این بازی باید کلمه‌ی متضاد یعنی مخالفِ کلمه‌ی هدف رو پیدا کنی و روش بزنی تا باز لایت‌یر با لیزر بهش شلیک کنه!',
  station2_bi:
    'توی این بخش، معمای اسلینکی رو بخون و کلمه‌ی درست رو انتخاب کن تا فنر «بی» مثل آهنربا بهش بچسبه و کلمه‌ی جدید ساخته بشه!',
  station3_spelling:
    'توی این بازی، حرف هم‌صدای درست رو انتخاب کن تا چنگک آدم‌فضایی‌ها برچسب رو تعمیر کنه و میکروب‌ها با کف صابون پاک بشن!',
  station3_tanvin:
    'توی این بخش، به جمله گوش بده و باتری با املای درست رو انتخاب کن تا موشک باز لایت‌یر به هوا پرتاب بشه!',
  station4_dictation:
    'توی این بازی، اول روی دکمه‌ی ضبط‌صوت بزن و به کلمه گوش بده، بعد مکعب‌های چوبی رو به ترتیب انتخاب کن تا کلمه درست ساخته بشه!',
  station4_stories:
    'توی این بخش، کارت‌های داستان رو به ترتیبِ اتّفاق افتادن از اوّل تا سرانجام انتخاب کن و بعد به سؤال‌های درست و نادرست جواب بده!',
  station4_radar:
    'توی این بازی، اول به صدا گوش بده و به تصویر درستش وصل کن، بعد بگو این صدا آرامش‌بخشه یا آزاردهنده!',
  station4_poem:
    'توی این بخش، به شعر زیبای ستاره گوش بده و سه تا ستاره رو به ترتیبِ شعر به مقصد درستشون برسون!',
  my_room:
    'خوش اومدی به اتاق خودت! هر اسباب‌بازی جایزه‌ای که می‌خوای انتخاب کن و هر جای اتاق دوست داری بچین، بعد دکمه‌ی جشن رو بزن!',
  magic_chest:
    'توی صندوقچه‌ی تمرین جادویی، کلمه‌هایی که قبلاً سخت بودند رو دوباره با مکعب‌های چوبی بساز تا ستاره‌ی طلایی بگیری!',
};

export const CHARACTER_DIALOGUES: Record<CharacterVoice, Record<ReactionKind, string[]>> = {
  woody: {
    greet: ['سلام رفیق! آماده‌ای قطار کلمات رو راه بندازیم؟'],
    correct: [
      'چه کلانتر باهوشی! قطار راه افتاد!',
      'آفرین کلانتر کوچولو! درست زدی!',
      'عالی بود رفیق! واگن محکم به قطار وصل شد!',
    ],
    wrong: [
      'نزدیک بود رفیق! بیا دوباره نگاه کنیم!',
      'اشکالی نداره قهرمان، یه بار دیگه با هم دقّت کنیم!',
    ],
    hint: ['نگاه کن رفیق! راهنما روی جواب درست روشن شد!'],
    victory: ['ایول کلانتر کوچولو! قطار سالم به ایستگاه رسید!'],
  },
  buzz: {
    greet: ['به سوی بی‌نهایت و فراتر از آن! حالا متضاد این کلمه رو با لیزر بزن!'],
    correct: [
      'به سوی بی‌نهایت و فراتر از آن! شلیک دقیق بود!',
      'آفرین فضانورد کوچولو! ماموریت موفّق بود!',
      'موشک تنوین‌دار آماده‌ی پرتابه! عالی بود!',
    ],
    wrong: [
      'نگران نباش فضانورد! دوباره با لیزر نشانه بگیر!',
      'دقّت کن قهرمان! یه بار دیگه امتحان کن!',
    ],
    hint: ['رادار فضایی روشن شد! کارت درخشان رو با لیزر بزن!'],
    victory: ['ماموریت فضایی کامل شد! به سوی بی‌نهایت و فراتر از آن!'],
  },
  jessie: {
    greet: ['سلام قهرمان! سوزن ریل رو درست بچرخون تا قطار رد بشه!'],
    correct: [
      'ایول! قطار درست از دروازه‌ی نشانه‌گذاری رد شد!',
      'یوهووو! نشانه‌ی پایان جمله رو عالی تشخیص دادی!',
    ],
    wrong: [
      'اشکالی نداره رفیق! ببین جمله سؤال می‌پرسه یا خبر می‌ده!',
      'یه بار دیگه جمله رو بخونیم تا دروازه‌ی درست باز بشه!',
    ],
    hint: ['ببین! دروازه‌ی درست داره چشمک می‌زنه!'],
    victory: ['یوهووو! همه‌ی قطارها از ریل درست عبور کردند!'],
  },
  alien: {
    greet: ['اووووو... چنگک آماده‌ست! حرف درست رو شکار کن!'],
    correct: [
      'اووووو... انتخاب شدیم! عالی بود!',
      'اووووو... برچسب تعمیر شد و میکروب‌ها پاک شدند!',
    ],
    wrong: [
      'اووووو... این حرف هم‌صدا اشتباه بود، دوباره امتحان کن!',
      'اووووو... چنگک رو ببر روی حرف درست!',
    ],
    hint: ['اووووو... راهنما حرف درست رو نشان داد!'],
    victory: ['اووووو... همه‌ی برچسب‌ها تمیز و درست شدند!'],
  },
  slinky: {
    greet: ['سلام رفیق! معما رو بخون تا فنر «بی» مثل آهنربا به کلمه بچسبه!'],
    correct: [
      'بویینگ! آفرین! پیشوند «بی» مثل آهنربا چسبید!',
      'چه عالی! معمای کلمه رو دقیق حل کردی!',
    ],
    wrong: [
      'بویینگ! اشکالی نداره، دوباره با هم معما رو بخونیم!',
      'یه کم بیشتر دقّت کن رفیق، خیلی نزدیک بودی!',
    ],
    hint: ['راهنما روشن شد! گزینه‌ی درخشان رو انتخاب کن!'],
    victory: ['هورا! همه‌ی کلمه‌های با پیشوند «بی» رو ساختی!'],
  },
  rex: {
    greet: ['وای! عکس‌های داستان خرس کوچولو ریخت زمین، کمکم می‌کنی بچینیم؟'],
    correct: [
      'وای چه عالی! مکعب‌ها دقیق سر جاشون نشستند!',
      'آفرین دوست باهوشم! خیلی خوش‌حال شدم!',
    ],
    wrong: [
      'اوخ! اشکالی نداره، دوباره با هم گوش بدیم و بچینیم!',
      'بیا دکمه‌ی آهسته بگو رو بزنیم و دوباره تلاش کنیم!',
    ],
    hint: ['ببین! راهنما کمک‌مون کرد!'],
    victory: ['هورا! همه چی مرتّب شد، تو بهترین دوست منی!'],
  },
  hamm: {
    greet: ['سکه جمع کنیم و اتاق رو بچینیم!'],
    correct: ['دینگ! سکه‌ی طلایی افتاد توی قلک! آفرین!'],
    wrong: ['اشکالی نداره رفیق، دوباره امتحان کن!'],
    hint: ['ببین کجا می‌درخشه!'],
    victory: ['قلکم پر از سکه‌های طلایی شد! جشن بگیریم!'],
  },
  narrator: {
    greet: ['خوش آمدی به شب جعبه‌ی اسباب‌بازی!'],
    correct: ['آفرین! درست گفتی!'],
    wrong: ['اشکالی نداره، دوباره امتحان کن!'],
    hint: ['به گزینه‌ی درخشان نگاه کن!'],
    victory: ['آفرین قهرمان! مرحله کامل شد!'],
  },
};

const RADAR_SOUND_FILES: Record<string, string> = {
  'snd-1': '/assets/sounds/birds.mp3',
  'snd-2': '/assets/sounds/truck-horn.mp3',
  'snd-3': '/assets/sounds/lullaby.mp3',
  'snd-4': '/assets/sounds/classroom.mp3',
};

/** Static MP3 clips already baked from genuine Gemini 3.8 TTS API audio */
const GEMINI_BAKED_CLIPS = new Set<string>([
  'guide_hub',
  'guide_station1_synonyms',
  'guide_station1_punctuation',
  'guide_station2_antonyms',
  'guide_station2_bi',
  'guide_station3_spelling',
  'guide_station3_tanvin',
  'guide_station4_dictation',
  'guide_station4_stories',
  'guide_station4_radar',
  'guide_station4_poem',
  'guide_magic_chest',
  'woody_correct',
  'woody_wrong',
  'buzz_correct',
  'buzz_wrong',
  'buzz_hint',
  'jessie_victory',
  'poem_full',
  'poem_verse_1',
  'poem_verse_2',
  'poem_verse_3',
  'poem_verse_4',
  'read_1',
  'read_2',
  'read_3',
  'read_4',
  'items/punc_punc-15',
  'items/punc_punc-16',
  'items/dic_dic-3',
  'items/dic_word_dic-1',
  'items/dic_word_dic-2',
  'items/dic_word_dic-3',
  'items/dic_word_dic-4',
  'items/dic_word_dic-5',
  'items/dic_slow_dic-1',
  'items/dic_slow_dic-2',
  'items/dic_slow_dic-3',
  'items/dic_slow_dic-4',
]);

class ToySoundEngine {
  private ctx: AudioContext | null = null;
  private musicGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private voiceGain: GainNode | null = null;
  private musicTimer: number | null = null;

  // Web Audio buffer sources (immune to mobile browser async autoplay expiration!)
  private activeVoiceSource: AudioBufferSourceNode | null = null;
  private activeEffectSource: AudioBufferSourceNode | null = null;
  // Fallback HTMLAudioElement handles if AudioContext is unavailable
  private activeVoiceAudio: HTMLAudioElement | null = null;
  private activeEffectAudio: HTMLAudioElement | null = null;

  private noteIndex = 0;
  private musicEnabled = true;
  private sfxEnabled = true;
  private voiceEnabled = true;
  private isDucking = false;
  private musicMutedForRadar = false;
  private geminiConfigured: boolean | null = null;
  private geminiQuotaActive = false;
  private geminiStatusPromise: Promise<boolean> | null = null;

  // RAM cache of decoded AudioBuffers & raw ArrayBuffers for 0ms instant replay
  private voiceBufferCache = new Map<string, AudioBuffer>();
  private voiceRawCache = new Map<string, ArrayBuffer>();
  private effectBufferCache = new Map<string, AudioBuffer>();
  private pendingVoiceFetches = new Map<string, Promise<ArrayBuffer | null>>();

  private activeTtsAbort: AbortController | null = null;
  private speechRequestId = 0;
  private voicePlaying = false;
  private effectPlaying = false;
  private playbackListeners = new Set<
    (state: { voicePlaying: boolean; effectPlaying: boolean }) => void
  >();

  private audioUnlocked = false;

  constructor() {
    if (typeof window !== 'undefined') {
      void this.ensureGeminiStatus();
      const unlock = () => {
        const ctx = this.ensureContext();
        if (ctx && !this.audioUnlocked) {
          this.audioUnlocked = true;
          try {
            const silent = ctx.createBuffer(1, 1, 22050);
            const src = ctx.createBufferSource();
            src.buffer = silent;
            src.connect(ctx.destination);
            src.start(0);
          } catch {
            // Ignore unlock edge cases
          }
        }
      };
      window.addEventListener('pointerdown', unlock, { passive: true, capture: true });
      window.addEventListener('touchstart', unlock, { passive: true, capture: true });
      window.addEventListener('keydown', unlock, { passive: true, capture: true });
    }
  }

  public subscribePlayback(
    listener: (state: { voicePlaying: boolean; effectPlaying: boolean }) => void,
  ): () => void {
    this.playbackListeners.add(listener);
    listener({ voicePlaying: this.voicePlaying, effectPlaying: this.effectPlaying });
    return () => {
      this.playbackListeners.delete(listener);
    };
  }

  private updatePlaybackState(partial: { voicePlaying?: boolean; effectPlaying?: boolean }) {
    const nextVoice = partial.voicePlaying ?? this.voicePlaying;
    const nextEffect = partial.effectPlaying ?? this.effectPlaying;
    if (nextVoice === this.voicePlaying && nextEffect === this.effectPlaying) return;
    this.voicePlaying = nextVoice;
    this.effectPlaying = nextEffect;
    const snapshot = { voicePlaying: this.voicePlaying, effectPlaying: this.effectPlaying };
    this.playbackListeners.forEach((fn) => fn(snapshot));
  }

  private ensureGeminiStatus(): Promise<boolean> {
    if (this.geminiConfigured !== null) {
      return Promise.resolve(this.geminiConfigured);
    }
    if (!this.geminiStatusPromise) {
      this.geminiStatusPromise = fetch('/api/tts/status')
        .then(async (res) => {
          if (!res.ok) return { configured: false, quotaActive: false };
          const data = (await res.json()) as {
            geminiConfigured?: boolean;
            geminiQuotaActive?: boolean;
          };
          return {
            configured: Boolean(data.geminiConfigured),
            quotaActive: Boolean(data.geminiQuotaActive),
          };
        })
        .catch(() => ({ configured: false, quotaActive: false }))
        .then(({ configured, quotaActive }) => {
          this.geminiConfigured = configured;
          this.geminiQuotaActive = quotaActive;
          return configured;
        });
    }
    return this.geminiStatusPromise;
  }

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();

      this.musicGain = this.ctx.createGain();
      this.musicGain.gain.value = this.musicEnabled ? 0.06 : 0;
      this.musicGain.connect(this.ctx.destination);

      this.sfxGain = this.ctx.createGain();
      this.sfxGain.gain.value = this.sfxEnabled ? 0.28 : 0;
      this.sfxGain.connect(this.ctx.destination);

      this.voiceGain = this.ctx.createGain();
      this.voiceGain.gain.value = this.voiceEnabled ? 1.0 : 0;
      this.voiceGain.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private applyMusicGain() {
    if (!this.ctx || !this.musicGain) return;
    const target =
      !this.musicEnabled || this.musicMutedForRadar ? 0 : this.isDucking ? 0.01 : 0.06;
    this.musicGain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.06);
  }

  private stopVoiceChannel() {
    if (this.activeVoiceSource) {
      try {
        this.activeVoiceSource.onended = null;
        this.activeVoiceSource.stop();
        this.activeVoiceSource.disconnect();
      } catch {
        // Already stopped
      }
      this.activeVoiceSource = null;
    }
    if (this.activeVoiceAudio) {
      this.activeVoiceAudio.pause();
      this.activeVoiceAudio.currentTime = 0;
      this.activeVoiceAudio = null;
    }
    this.updatePlaybackState({ voicePlaying: false });
  }

  private stopEffectChannel() {
    if (this.activeEffectSource) {
      try {
        this.activeEffectSource.onended = null;
        this.activeEffectSource.stop();
        this.activeEffectSource.disconnect();
      } catch {
        // Already stopped
      }
      this.activeEffectSource = null;
    }
    if (this.activeEffectAudio) {
      this.activeEffectAudio.pause();
      this.activeEffectAudio.currentTime = 0;
      this.activeEffectAudio = null;
    }
    this.musicMutedForRadar = false;
    this.applyMusicGain();
    this.updatePlaybackState({ effectPlaying: false });
  }

  public stopActiveClips() {
    this.speechRequestId++;
    if (this.activeTtsAbort) {
      this.activeTtsAbort.abort();
      this.activeTtsAbort = null;
    }
    this.stopVoiceChannel();
    this.stopEffectChannel();
    this.setDucking(false);
  }

  public syncPreferences(opts: {
    musicEnabled: boolean;
    sfxEnabled: boolean;
    voiceEnabled: boolean;
  }) {
    this.musicEnabled = opts.musicEnabled;
    this.sfxEnabled = opts.sfxEnabled;
    this.voiceEnabled = opts.voiceEnabled;

    this.applyMusicGain();
    if (this.sfxGain && this.ctx) {
      this.sfxGain.gain.setTargetAtTime(this.sfxEnabled ? 0.28 : 0, this.ctx.currentTime, 0.05);
    }
    if (this.voiceGain && this.ctx) {
      this.voiceGain.gain.setTargetAtTime(this.voiceEnabled ? 1.0 : 0, this.ctx.currentTime, 0.03);
    }
    if (!this.voiceEnabled || !this.sfxEnabled) {
      this.stopActiveClips();
    }
    if (this.musicEnabled) {
      this.startBackgroundMusic();
    } else {
      this.stopBackgroundMusic();
    }
  }

  public startBackgroundMusic() {
    if (!this.musicEnabled || this.musicTimer !== null || typeof window === 'undefined') return;
    const melody = [
      523.25, 659.25, 783.99, 659.25,
      587.33, 659.25, 523.25, 0,
      659.25, 783.99, 880.0, 783.99,
      659.25, 587.33, 523.25, 0,
    ];
    this.musicTimer = window.setInterval(() => {
      if (
        !this.musicEnabled ||
        this.musicMutedForRadar ||
        !this.ctx ||
        this.ctx.state !== 'running' ||
        !this.musicGain
      ) {
        return;
      }
      const freq = melody[this.noteIndex % melody.length];
      this.noteIndex++;
      if (freq <= 0) return;

      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const noteGain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now);

      noteGain.gain.setValueAtTime(0.001, now);
      noteGain.gain.exponentialRampToValueAtTime(0.42, now + 0.02);
      noteGain.gain.exponentialRampToValueAtTime(0.001, now + 0.34);

      osc.connect(noteGain);
      noteGain.connect(this.musicGain);
      osc.start(now);
      osc.stop(now + 0.36);
    }, 480);
  }

  public stopBackgroundMusic() {
    if (this.musicTimer !== null) {
      clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  }

  private setDucking(duck: boolean) {
    this.isDucking = duck;
    this.applyMusicGain();
  }

  private playDecodedBuffer(
    buffer: AudioBuffer,
    channel: 'voice' | 'effect',
    onEnded?: () => void,
  ) {
    const ctx = this.ensureContext();
    if (!ctx || !this.voiceGain || !this.sfxGain) return;

    if (channel === 'voice') {
      this.stopVoiceChannel();
    } else {
      this.stopEffectChannel();
      // Completely silence BGM while environmental Sound Radar sample plays!
      this.musicMutedForRadar = true;
      this.applyMusicGain();
    }

    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.connect(channel === 'voice' ? this.voiceGain : this.sfxGain);

    if (channel === 'voice') {
      this.activeVoiceSource = source;
    } else {
      this.activeEffectSource = source;
    }

    this.setDucking(true);
    this.updatePlaybackState(
      channel === 'voice' ? { voicePlaying: true } : { effectPlaying: true },
    );

    source.onended = () => {
      if (channel === 'voice' && this.activeVoiceSource === source) {
        this.activeVoiceSource = null;
        this.updatePlaybackState({ voicePlaying: false });
      }
      if (channel === 'effect' && this.activeEffectSource === source) {
        this.activeEffectSource = null;
        this.musicMutedForRadar = false;
        this.applyMusicGain();
        this.updatePlaybackState({ effectPlaying: false });
      }
      if (
        !this.activeVoiceSource &&
        !this.activeEffectSource &&
        !this.activeVoiceAudio &&
        !this.activeEffectAudio
      ) {
        this.setDucking(false);
      }
      onEnded?.();
    };

    try {
      source.start(0);
    } catch {
      source.onended?.(new Event('ended'));
    }
  }

  private async decodeAndPlayRaw(
    raw: ArrayBuffer,
    cacheKey: string,
    channel: 'voice' | 'effect',
    reqId?: number,
    onEnded?: () => void,
  ) {
    const ctx = this.ensureContext();
    if (ctx) {
      try {
        const decoded = await ctx.decodeAudioData(raw.slice(0));
        if (channel === 'voice') {
          this.voiceBufferCache.set(cacheKey, decoded);
          if (reqId !== undefined && reqId !== this.speechRequestId) return;
        } else {
          this.effectBufferCache.set(cacheKey, decoded);
        }
        this.playDecodedBuffer(decoded, channel, onEnded);
        return;
      } catch {
        // Fall through to HTMLAudioElement if decodeAudioData fails on this browser
      }
    }

    if (reqId !== undefined && reqId !== this.speechRequestId) return;
    const header = new Uint8Array(raw, 0, Math.min(4, raw.byteLength));
    const isWav =
      header[0] === 0x52 && header[1] === 0x49 && header[2] === 0x46 && header[3] === 0x46;
    const blobUrl = URL.createObjectURL(
      new Blob([raw], { type: isWav ? 'audio/wav' : 'audio/mpeg' }),
    );
    this.playAudioUrlFallback(blobUrl, channel, () => {
      URL.revokeObjectURL(blobUrl);
      onEnded?.();
    });
  }

  private playAudioUrlFallback(
    url: string,
    channel: 'voice' | 'effect',
    onDone?: () => void,
  ) {
    if (typeof window === 'undefined') return;
    if (channel === 'voice') this.stopVoiceChannel();
    else {
      this.stopEffectChannel();
      this.musicMutedForRadar = true;
      this.applyMusicGain();
    }

    const audio = new Audio(url);
    audio.volume = channel === 'effect' ? 0.92 : 0.96;
    if (channel === 'voice') this.activeVoiceAudio = audio;
    else this.activeEffectAudio = audio;

    this.setDucking(true);
    this.updatePlaybackState(
      channel === 'voice' ? { voicePlaying: true } : { effectPlaying: true },
    );
    const cleanup = () => {
      if (channel === 'voice' && this.activeVoiceAudio === audio) {
        this.activeVoiceAudio = null;
        this.updatePlaybackState({ voicePlaying: false });
      }
      if (channel === 'effect' && this.activeEffectAudio === audio) {
        this.activeEffectAudio = null;
        this.musicMutedForRadar = false;
        this.applyMusicGain();
        this.updatePlaybackState({ effectPlaying: false });
      }
      if (
        !this.activeVoiceSource &&
        !this.activeEffectSource &&
        !this.activeVoiceAudio &&
        !this.activeEffectAudio
      ) {
        this.setDucking(false);
      }
      onDone?.();
    };
    audio.onended = cleanup;
    audio.onerror = cleanup;
    audio.play().catch(cleanup);
  }

  /**
   * Direct offline-first playback of a static local MP3 asset in /assets/voices/
   * without making any /api/tts server call! Falls back to TTS only if static asset is missing.
   */
  public playStaticVoice(
    relativePath: string,
    fallbackText?: string,
    opts?: { character?: CharacterVoice; slow?: boolean; onEnded?: () => void },
  ) {
    if (!this.voiceEnabled || typeof window === 'undefined') {
      opts?.onEnded?.();
      return;
    }
    this.ensureContext();
    const cleanPath = relativePath.replace(/^\/+/, '').replace(/\.mp3$/i, '');

    // If this clip is not yet baked from Gemini TTS and live Gemini quota is active,
    // upgrade it seamlessly through /api/tts (which caches the Gemini WAV & falls back to local MP3 on 429).
    if (!GEMINI_BAKED_CLIPS.has(cleanPath) && this.geminiQuotaActive && fallbackText) {
      this.speakViaGemini(fallbackText, {
        character: opts?.character ?? 'narrator',
        slow: opts?.slow,
        clipId: cleanPath,
        onEnded: opts?.onEnded,
        bypassStatic: true,
      });
      return;
    }

    const url = `/assets/voices/${cleanPath}.mp3`;
    const cacheKey = `static|${url}`;
    const reqId = ++this.speechRequestId;

    const decodedHit = this.voiceBufferCache.get(cacheKey);
    if (decodedHit) {
      this.playDecodedBuffer(decodedHit, 'voice', opts?.onEnded);
      return;
    }

    const rawHit = this.voiceRawCache.get(cacheKey);
    if (rawHit) {
      void this.decodeAndPlayRaw(rawHit, cacheKey, 'voice', reqId, opts?.onEnded);
      return;
    }

    this.stopVoiceChannel();
    void fetch(url)
      .then(async (res) => {
        if (!res.ok) return null;
        const ct = res.headers.get('content-type') ?? '';
        if (ct.includes('text/html')) return null;
        const buf = await res.arrayBuffer();
        return buf.byteLength > 200 ? buf : null;
      })
      .then((buf) => {
        if (reqId !== this.speechRequestId) return;
        if (buf) {
          this.voiceRawCache.set(cacheKey, buf);
          void this.decodeAndPlayRaw(buf, cacheKey, 'voice', reqId, opts?.onEnded);
        } else if (fallbackText) {
          this.speakViaGemini(fallbackText, {
            character: opts?.character ?? 'narrator',
            slow: opts?.slow,
            onEnded: opts?.onEnded,
          });
        } else {
          opts?.onEnded?.();
        }
      })
      .catch(() => {
        if (reqId !== this.speechRequestId) return;
        if (fallbackText) {
          this.speakViaGemini(fallbackText, {
            character: opts?.character ?? 'narrator',
            slow: opts?.slow,
            onEnded: opts?.onEnded,
          });
        } else {
          opts?.onEnded?.();
        }
      });
  }

  /** Preload a static local MP3 into RAM directly without calling /api/tts */
  public preloadStaticVoice(relativePath: string) {
    if (!this.voiceEnabled || typeof window === 'undefined') return;
    const cleanPath = relativePath.replace(/^\/+/, '').replace(/\.mp3$/i, '');
    const url = `/assets/voices/${cleanPath}.mp3`;
    const cacheKey = `static|${url}`;
    if (this.voiceBufferCache.has(cacheKey) || this.voiceRawCache.has(cacheKey)) return;
    void fetch(url)
      .then(async (res) => {
        if (!res.ok) return null;
        const ct = res.headers.get('content-type') ?? '';
        if (ct.includes('text/html')) return null;
        const buf = await res.arrayBuffer();
        return buf.byteLength > 200 ? buf : null;
      })
      .then((buf) => {
        if (!buf) return;
        this.voiceRawCache.set(cacheKey, buf);
        if (this.ctx && !this.voiceBufferCache.has(cacheKey)) {
          this.ctx
            .decodeAudioData(buf.slice(0))
            .then((decoded) => this.voiceBufferCache.set(cacheKey, decoded))
            .catch(() => {});
        }
      })
      .catch(() => {});
  }

  /** Plays real environmental audio for Station 4 Sound Radar with BGM completely paused */
  public playRadarSound(soundId: string, fallbackCue?: string) {
    if (!this.sfxEnabled && !this.voiceEnabled) return;
    const url = RADAR_SOUND_FILES[soundId];
    if (!url) {
      if (fallbackCue) this.speakPersian(fallbackCue, { character: 'rex' });
      return;
    }

    const cached = this.effectBufferCache.get(url);
    if (cached) {
      this.playDecodedBuffer(cached, 'effect');
      return;
    }

    this.ensureContext();
    void fetch(url)
      .then((res) => (res.ok ? res.arrayBuffer() : null))
      .then((buf) => {
        if (buf && buf.byteLength > 44) {
          void this.decodeAndPlayRaw(buf, url, 'effect');
        } else if (fallbackCue) {
          this.speakPersian(fallbackCue, { character: 'rex' });
        }
      })
      .catch(() => {
        this.playAudioUrlFallback(url, 'effect');
      });
  }

  /** Plays the authentic ناصر کشاورز textbook Star Poem directly from offline local MP3 */
  public playFullStarPoem(fallbackText: string, onEnded?: () => void) {
    if (!this.voiceEnabled) {
      onEnded?.();
      return;
    }
    this.playStaticVoice('poem_full', fallbackText, { character: 'rex', onEnded });
  }

  /** Plays an individual stanza (1..4) of the Star Poem directly from offline local MP3 */
  public playStarPoemVerse(verseNumber: 1 | 2 | 3 | 4, fallbackText?: string, onEnded?: () => void) {
    if (!this.voiceEnabled) {
      onEnded?.();
      return;
    }
    this.playStaticVoice(`poem_verse_${verseNumber}`, fallbackText, {
      character: 'rex',
      onEnded,
    });
  }

  /** Plays Sheriff Woody's warm Persian guide directly from static local MP3 (zero server dependency!) */
  public playWoodySectionGuide(section: SectionGuideKey): string {
    const text = WOODY_SECTION_GUIDES[section];
    this.playCharacterMotif('woody', 'greet');
    this.playStaticVoice(`guide_${section}`, text, { character: 'woody' });
    return text;
  }

  /**
   * Silently pre-fetches & decodes a voice clip into RAM (static local MP3 first when clipId is given).
   */
  public preloadVoice(
    text: string,
    opts?: { character?: CharacterVoice; slow?: boolean; clipId?: string },
  ) {
    if (!this.voiceEnabled || typeof window === 'undefined') return;
    if (opts?.clipId) {
      this.preloadStaticVoice(opts.clipId);
      return;
    }
    const trimmed = text.trim();
    if (!trimmed) return;
    const character = opts?.character ?? 'narrator';
    const slow = Boolean(opts?.slow);
    const cacheKey = `${character}|${slow ? '1' : '0'}|${trimmed}`;
    if (this.voiceBufferCache.has(cacheKey) || this.voiceRawCache.has(cacheKey)) return;

    void this.fetchTtsBuffer(trimmed, character, slow, cacheKey, {
      cacheOnly: true,
    });
  }

  /**
   * Preloads a character's core reaction clips (correct/wrong/hint/victory/greet) from disk into RAM
   * so answering questions produces instant 0ms voice feedback on mobile & desktop.
   */
  public preloadCharacterReactions(characters: CharacterVoice[]) {
    if (!this.voiceEnabled || typeof window === 'undefined') return;
    const kinds: ReactionKind[] = ['correct', 'wrong', 'hint', 'victory', 'greet'];
    for (const ch of characters) {
      const bank = CHARACTER_DIALOGUES[ch];
      if (!bank) continue;
      for (const kind of kinds) {
        const line = bank[kind]?.[0];
        if (line) {
          this.preloadVoice(line, { character: ch, clipId: `${ch}_${kind}` });
        }
      }
    }
  }

  /** Pre-fetches and decodes all 4 Sound Radar environmental MP3 clips into RAM for 0ms playback */
  public preloadRadarSounds() {
    if (typeof window === 'undefined') return;
    Object.values(RADAR_SOUND_FILES).forEach((url) => {
      if (this.effectBufferCache.has(url)) return;
      void fetch(url)
        .then((res) => (res.ok ? res.arrayBuffer() : null))
        .then((buf) => {
          if (!buf || buf.byteLength <= 44 || !this.ctx) return;
          return this.ctx
            .decodeAudioData(buf.slice(0))
            .then((decoded) => {
              this.effectBufferCache.set(url, decoded);
            })
            .catch(() => {});
        })
        .catch(() => {});
    });
  }

  /** Synthesizes a recognizable instant tactile character chime (0ms immediate feedback on every tap!) */
  public playCharacterMotif(character: CharacterVoice, kind: ReactionKind) {
    if (!this.sfxEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const now = ctx.currentTime;

    if (character === 'alien') {
      const freqs = kind === 'wrong' ? [440, 392] : [523.25, 659.25, 783.99];
      freqs.forEach((f) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(f * 0.92, now);
        osc.frequency.exponentialRampToValueAtTime(f, now + 0.16);
        g.gain.setValueAtTime(0.001, now);
        g.gain.linearRampToValueAtTime(0.18, now + 0.08);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.48);
        osc.connect(g);
        g.connect(this.sfxGain!);
        osc.start(now);
        osc.stop(now + 0.5);
      });
      return;
    }

    if (character === 'buzz') {
      const notes = kind === 'wrong' ? [340, 280] : [587.33, 880, 1174.66];
      notes.forEach((f, idx) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'triangle';
        const t = now + idx * 0.065;
        osc.frequency.setValueAtTime(f, t);
        g.gain.setValueAtTime(0.28, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
        osc.connect(g);
        g.connect(this.sfxGain!);
        osc.start(t);
        osc.stop(t + 0.18);
      });
      return;
    }

    if (character === 'woody' || character === 'jessie') {
      const notes =
        character === 'jessie'
          ? [659.25, 880, 987.77]
          : kind === 'wrong'
            ? [392, 330]
            : [392, 493.88, 587.33];
      notes.forEach((f, idx) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'triangle';
        const t = now + idx * 0.075;
        osc.frequency.setValueAtTime(f, t);
        g.gain.setValueAtTime(0.32, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.2);
        osc.connect(g);
        g.connect(this.sfxGain!);
        osc.start(t);
        osc.stop(t + 0.22);
      });
      return;
    }

    if (character === 'slinky') {
      this.playSlinkyBoing();
      return;
    }

    if (character === 'rex') {
      const notes = kind === 'wrong' ? [260, 220] : [330, 440, 523.25];
      notes.forEach((f, idx) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'sine';
        const t = now + idx * 0.07;
        osc.frequency.setValueAtTime(f, t);
        g.gain.setValueAtTime(0.34, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.19);
        osc.connect(g);
        g.connect(this.sfxGain!);
        osc.start(t);
        osc.stop(t + 0.21);
      });
      return;
    }

    if (character === 'hamm') {
      this.playCoinDrop();
    }
  }

  public triggerCharacterReaction(
    character: CharacterVoice,
    kind: ReactionKind,
    customText?: string,
    opts?: { speakCustom?: boolean },
  ): string {
    const bank = CHARACTER_DIALOGUES[character]?.[kind] ?? CHARACTER_DIALOGUES.narrator[kind];
    const spokenLine = bank[0];
    const displayLine = customText ?? bank[Math.floor(Math.random() * bank.length)];
    this.playCharacterMotif(character, kind);
    if (!this.voiceEnabled) return displayLine;

    if (opts?.speakCustom && customText) {
      this.speakViaGemini(customText, { character });
    } else {
      this.playStaticVoice(`${character}_${kind}`, spokenLine, { character });
    }
    return displayLine;
  }

  public playWoodClick() {
    if (!this.sfxEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(520, now);
    osc.frequency.exponentialRampToValueAtTime(190, now + 0.07);
    g.gain.setValueAtTime(0.55, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.09);
  }

  public playSlinkyBoing() {
    if (!this.sfxEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(220, now);
    osc.frequency.exponentialRampToValueAtTime(340, now + 0.11);
    osc.frequency.exponentialRampToValueAtTime(180, now + 0.22);
    osc.frequency.exponentialRampToValueAtTime(270, now + 0.32);
    g.gain.setValueAtTime(0.45, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.36);
    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.38);
  }

  public playComboDing(combo = 1) {
    if (!this.sfxEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const scale = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5];
    const base = scale[Math.min(Math.max(combo - 1, 0), scale.length - 1)];
    const now = ctx.currentTime;

    [base, base * 1.25].forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, now + idx * 0.07);
      g.gain.setValueAtTime(0.001, now + idx * 0.07);
      g.gain.linearRampToValueAtTime(0.5, now + idx * 0.07 + 0.015);
      g.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.07 + 0.35);
      osc.connect(g);
      g.connect(this.sfxGain!);
      osc.start(now + idx * 0.07);
      osc.stop(now + idx * 0.07 + 0.38);
    });
  }

  public playTrainClank() {
    if (!this.sfxEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const now = ctx.currentTime;

    const clank = ctx.createOscillator();
    const cg = ctx.createGain();
    clank.type = 'square';
    clank.frequency.setValueAtTime(190, now);
    clank.frequency.exponentialRampToValueAtTime(95, now + 0.09);
    cg.gain.setValueAtTime(0.35, now);
    cg.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
    clank.connect(cg);
    cg.connect(this.sfxGain);
    clank.start(now);
    clank.stop(now + 0.12);

    [0.14, 0.34].forEach((offset) => {
      [587.33, 739.99].forEach((freq) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, now + offset);
        g.gain.setValueAtTime(0.001, now + offset);
        g.gain.linearRampToValueAtTime(0.24, now + offset + 0.03);
        g.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.16);
        osc.connect(g);
        g.connect(this.sfxGain!);
        osc.start(now + offset);
        osc.stop(now + offset + 0.18);
      });
    });
  }

  public playLaser() {
    if (!this.sfxEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(1450, now);
    osc.frequency.exponentialRampToValueAtTime(240, now + 0.22);
    g.gain.setValueAtTime(0.32, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.26);
  }

  public playRocketLaunch() {
    if (!this.sfxEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(140, now);
    osc.frequency.exponentialRampToValueAtTime(920, now + 0.55);
    g.gain.setValueAtTime(0.05, now);
    g.gain.linearRampToValueAtTime(0.45, now + 0.2);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.62);
    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.65);
  }

  public playBubblePop() {
    if (!this.sfxEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const now = ctx.currentTime;
    [0, 0.08, 0.16].forEach((offset, i) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(340 + i * 160, now + offset);
      osc.frequency.exponentialRampToValueAtTime(880 + i * 180, now + offset + 0.06);
      g.gain.setValueAtTime(0.38, now + offset);
      g.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.08);
      osc.connect(g);
      g.connect(this.sfxGain!);
      osc.start(now + offset);
      osc.stop(now + offset + 0.09);
    });
  }

  public playCoinDrop() {
    if (!this.sfxEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const now = ctx.currentTime;
    [987.77, 1318.51].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + i * 0.07);
      g.gain.setValueAtTime(0.4, now + i * 0.07);
      g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.07 + 0.25);
      osc.connect(g);
      g.connect(this.sfxGain!);
      osc.start(now + i * 0.07);
      osc.stop(now + i * 0.07 + 0.28);
    });
  }

  public playStageFanfare() {
    if (!this.sfxEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const now = ctx.currentTime;
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      const t = now + i * 0.11;
      osc.frequency.setValueAtTime(freq, t);
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.5, t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.45);
      osc.connect(g);
      g.connect(this.sfxGain!);
      osc.start(t);
      osc.stop(t + 0.48);
    });
  }

  private fetchTtsBuffer(
    text: string,
    character: CharacterVoice,
    slow: boolean,
    cacheKey: string,
    extra?: { cacheOnly?: boolean; clipId?: string },
  ): Promise<ArrayBuffer | null> {
    const existingRaw = this.voiceRawCache.get(cacheKey);
    if (existingRaw) return Promise.resolve(existingRaw);

    const pendingKey = extra?.cacheOnly ? `pre|${cacheKey}` : cacheKey;
    const inFlight = this.pendingVoiceFetches.get(pendingKey);
    if (inFlight) return inFlight;

    const promise = this.ensureGeminiStatus()
      .then(async (configured) => {
        if (!configured) return null;
        const maxAttempts = extra?.cacheOnly ? 1 : 2;
        for (let attempt = 0; attempt < maxAttempts; attempt++) {
          const res = await fetch('/api/tts', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              text,
              character,
              slow,
              cacheOnly: Boolean(extra?.cacheOnly),
              clipId: extra?.clipId,
            }),
          });
          if (res.status === 204) return null;
          if (res.ok) {
            const buf = await res.arrayBuffer();
            if (buf.byteLength <= 44) return null;
            this.voiceRawCache.set(cacheKey, buf);
            if (this.ctx && !this.voiceBufferCache.has(cacheKey)) {
              this.ctx
                .decodeAudioData(buf.slice(0))
                .then((decoded) => {
                  this.voiceBufferCache.set(cacheKey, decoded);
                })
                .catch(() => {});
            }
            return buf;
          }
          if ((res.status === 429 || res.status >= 500) && attempt < maxAttempts - 1) {
            await new Promise((r) => window.setTimeout(r, 700));
            continue;
          }
          return null;
        }
        return null;
      })
      .catch(() => null)
      .finally(() => {
        if (this.pendingVoiceFetches.get(pendingKey) === promise) {
          this.pendingVoiceFetches.delete(pendingKey);
        }
      });

    this.pendingVoiceFetches.set(pendingKey, promise);
    return promise;
  }

  private speakViaGemini(
    text: string,
    opts?: {
      character?: CharacterVoice;
      slow?: boolean;
      clipId?: string;
      onEnded?: () => void;
      bypassStatic?: boolean;
    },
  ) {
    if (!this.voiceEnabled || typeof window === 'undefined') {
      opts?.onEnded?.();
      return;
    }
    this.ensureContext();

    // Static local MP3 first when clipId is specified (works 100% offline!)
    if (opts?.clipId && !opts.bypassStatic) {
      this.playStaticVoice(opts.clipId, text, {
        character: opts.character,
        slow: opts.slow,
        onEnded: opts.onEnded,
      });
      return;
    }

    const trimmed = text.trim();
    if (!trimmed) {
      opts?.onEnded?.();
      return;
    }

    const character = opts?.character ?? 'narrator';
    const slow = Boolean(opts?.slow);
    const cacheKey = `${character}|${slow ? '1' : '0'}|${trimmed}`;

    const reqId = ++this.speechRequestId;
    if (this.activeTtsAbort) {
      this.activeTtsAbort.abort();
      this.activeTtsAbort = null;
    }

    const decodedHit = this.voiceBufferCache.get(cacheKey);
    if (decodedHit) {
      this.playDecodedBuffer(decodedHit, 'voice', opts?.onEnded);
      return;
    }

    const rawHit = this.voiceRawCache.get(cacheKey);
    if (rawHit) {
      void this.decodeAndPlayRaw(rawHit, cacheKey, 'voice', reqId, opts?.onEnded);
      return;
    }

    if (this.geminiConfigured === false) {
      opts?.onEnded?.();
      return;
    }

    this.stopVoiceChannel();

    void this.fetchTtsBuffer(trimmed, character, slow, cacheKey, {
      clipId: opts?.clipId,
    }).then((buf) => {
      if (reqId !== this.speechRequestId) return;
      if (!buf) {
        opts?.onEnded?.();
        return;
      }
      void this.decodeAndPlayRaw(buf, cacheKey, 'voice', reqId, opts?.onEnded);
    });
  }

  public speakPersian(
    text: string,
    opts?: { character?: CharacterVoice; slow?: boolean; clipId?: string; onEnded?: () => void },
  ) {
    if (!this.voiceEnabled || typeof window === 'undefined') {
      opts?.onEnded?.();
      return;
    }
    this.speakViaGemini(text, opts);
  }
}

export const soundEngine = new ToySoundEngine();

