// Persian Diacritics & Expressive Character Voice Personas for Gemini TTS (gemini-3.8-flash-lite-tts)

export type ServerCharacterVoice =
  | 'woody'
  | 'buzz'
  | 'jessie'
  | 'alien'
  | 'slinky'
  | 'rex'
  | 'hamm'
  | 'narrator';

export interface GeminiVoicePersona {
  voiceName: 'Puck' | 'Charon' | 'Kore' | 'Fenrir' | 'Zephyr';
  style: string;
}

const CHARACTER_PERSONAS: Record<ServerCharacterVoice, GeminiVoicePersona> = {
  woody: {
    voiceName: 'Charon',
    style:
      'Warm, affectionate, friendly Iranian cartoon cowboy sheriff mentor talking kindly and cheerfully to a 7-year-old child in natural, clear Persian with a gentle smile.',
  },
  jessie: {
    voiceName: 'Zephyr',
    style:
      'Joyful, bright, energetic, warm Iranian female cartoon cowgirl talking playfully and encouragingly to a 7-year-old child in natural, clear Persian.',
  },
  buzz: {
    voiceName: 'Fenrir',
    style:
      'Heroic, upbeat, friendly Iranian cartoon space ranger talking excitedly and clearly to a 7-year-old child in confident, warm Persian.',
  },
  slinky: {
    voiceName: 'Charon',
    style:
      'Cozy, gentle, kind, reassuring Iranian cartoon dog friend talking warmly and patiently to a 7-year-old child in clear Persian.',
  },
  alien: {
    voiceName: 'Puck',
    style:
      'Cute, playful, curious, cheerful Iranian cartoon little green alien talking happily and expressively to a 7-year-old child in clear Persian.',
  },
  rex: {
    voiceName: 'Puck',
    style:
      'Sweet, friendly, gentle, enthusiastic Iranian cartoon dinosaur friend talking warmly and clearly to a 7-year-old child in expressive Persian.',
  },
  hamm: {
    voiceName: 'Kore',
    style:
      'Cheerful, upbeat, friendly Iranian cartoon piggy bank talking warmly and playfully to a 7-year-old child in clear Persian.',
  },
  narrator: {
    voiceName: 'Kore',
    style:
      'Warm, soothing, expressive Iranian children storybook narrator speaking crisp, natural Persian for a second-grade child.',
  },
};

const EXACT_VOCALIZED_PHRASES: Record<string, string> = {
  'سلام رفیق! من کلانتر وودی هستم. توی اتاق اندی چهار تا بازی داریم؛ روی هر ایستگاهی که دوست داری بزن تا با هم شروع کنیم!':
    'سَلام رَفیق! مَن کَلانتَر وُودی هَستَم. تویِ اُتاقِ اَندی چَهار تا بازی داریم؛ رویِ هَر ایستگاهی کِه دوست داری بِزَن تا با هَم شُروع کُنیم!',
  'سلام رفیق! توی این بازی باید واگن هم‌معنیِ درست رو پیدا کنی و روش بزنی یا بکشیش تا به قطار وصل بشه و قطار راه بیفته!':
    'سَلام رَفیق! تویِ این بازی بایَد واگُنِ هَم‌مَعنیِ دُرُست را پِیدا کُنی وَ رویَش بِزَنی یا بِکِشی تا بِه قَطار وَصل بِشَوَد وَ قَطار راه بیُفتَد!',
  'توی این بخش، جمله رو بخون یا به لحن صدا گوش بده، بعد سوزن ریل رو به سمت دروازه‌ی نقطه یا علامت پرسش بزن تا قطار رد بشه!':
    'تویِ این بَخش، جُملِه را بِخوان یا بِه لَحنِ صِدا گوش بِدِه، بَعد سوزَنِ رِیل را بِه سَمتِ دَروازِه‌یِ نُقطِه یا عَلامَتِ پُرسِش بِزَن تا قَطار رَد بِشَوَد!',
  'توی این بازی باید کلمه‌ی متضاد یعنی مخالفِ کلمه‌ی هدف رو پیدا کنی و روش بزنی تا باز لایت‌یر با لیزر بهش شلیک کنه!':
    'تویِ این بازی بایَد کَلِمِه‌یِ مُتَضاد، یَعنی مُخالِفِ کَلِمِه‌یِ هَدَف را پِیدا کُنی وَ رویَش بِزَنی تا باز لایت‌یِر با لِیزِر بِهِش شِلّیک کُنَد!',
  'توی این بخش، معمای اسلینکی رو بخون و کلمه‌ی درست رو انتخاب کن تا فنر «بی» مثل آهنربا بهش بچسبه و کلمه‌ی جدید ساخته بشه!':
    'تویِ این بَخش، مُعَمّایِ اِسلینکی را بِخوان وَ کَلِمِه‌یِ دُرُست را اِنتِخاب کُن تا فَنَرِ «بی»، مِثلِ آهَنرُبا بِهِش بِچَسبَد وَ کَلِمِه‌یِ جَدید ساختِه بِشَوَد!',
  'توی این بازی، حرف هم‌صدای درست رو انتخاب کن تا چنگک آدم‌فضایی‌ها برچسب رو تعمیر کنه و میکروب‌ها با کف صابون پاک بشن!':
    'تویِ این بازی، حَرفِ هَم‌صِدایِ دُرُست را اِنتِخاب کُن تا چَنگَکِ آدَم‌فَضایی‌ها بَرچَسب را تَعمیر کُنَد وَ میکروب‌ها با کَفِ صابون پاک بِشَوَند!',
  'توی این بخش، به جمله گوش بده و باتری با املای درست رو انتخاب کن تا موشک باز لایت‌یر به هوا پرتاب بشه!':
    'تویِ این بَخش، بِه جُملِه گوش بِدِه وَ باتِری با اِملایِ دُرُست را اِنتِخاب کُن تا موشَکِ باز لایت‌یِر بِه هَوا پَرتاب بِشَوَد!',
  'توی این بازی، اول روی دکمه‌ی ضبط‌صوت بزن و به کلمه گوش بده، بعد مکعب‌های چوبی رو به ترتیب انتخاب کن تا کلمه درست ساخته بشه!':
    'تویِ این بازی، اَوَّل رویِ دُکمِه‌یِ ضَبطِ صَوت بِزَن وَ بِه کَلِمِه گوش بِدِه، بَعد مُکَعَّب‌هایِ چوبی را بِه تَرتیب اِنتِخاب کُن تا کَلِمِه دُرُست ساختِه بِشَوَد!',
  'توی این بخش، کارت‌های داستان رو به ترتیبِ اتّفاق افتادن از اوّل تا سرانجام انتخاب کن و بعد به سؤال‌های درست و نادرست جواب بده!':
    'تویِ این بَخش، کارت‌هایِ داستان را بِه تَرتیبِ اِتِّفاق اُفتادَن، اَز اَوَّل تا سَرانجام اِنتِخاب کُن وَ بَعد بِه سُؤال‌هایِ دُرُست وَ نادُرُست جَواب بِدِه!',
  'توی این بازی، اول به صدا گوش بده و به تصویر درستش وصل کن، بعد بگو این صدا آرامش‌بخشه یا آزاردهنده!':
    'تویِ این بازی، اَوَّل بِه صِدا گوش بِدِه وَ بِه تَصویرِ دُرُستَش وَصل کُن، بَعد بِگو این صِدا آرامِش‌بَخش اَست یا آزاردَهَندِه!',
  'توی این بخش، به شعر زیبای ستاره گوش بده و سه تا ستاره رو به ترتیبِ شعر به مقصد درستشون برسون!':
    'تویِ این بَخش، بِه شِعرِ زیبایِ سِتارِه گوش بِدِه وَ سِه تا سِتارِه را بِه تَرتیبِ شِعر بِه مَقصَدِ دُرُستِشان بِرِسان!',
  'خوش اومدی به اتاق خودت! هر اسباب‌بازی جایزه‌ای که می‌خوای انتخاب کن و هر جای اتاق دوست داری بچین، بعد دکمه‌ی جشن رو بزن!':
    'خوش آمَدی بِه اُتاقِ خُودَت! هَر اَسباب‌بازیِ جایِزِه‌ای کِه می‌خواهی اِنتِخاب کُن وَ هَر جایِ اُتاق دوست داری بِچین، بَعد دُکمِه‌یِ جَشن را بِزَن!',
  'توی صندوقچه‌ی تمرین جادویی، کلمه‌هایی که قبلاً سخت بودند رو دوباره با مکعب‌های چوبی بساز تا ستاره‌ی طلایی بگیری!':
    'تویِ صَندُوقچِه‌یِ تَمرینِ جادویی، کَلِمِه‌هایی کِه قَبلاً سَخت بودَند را دُوبارِه با مُکَعَّب‌هایِ چوبی بِساز تا سِتارِه‌یِ طَلایی بِگیری!',
};

const WORD_DIACRITICS: Array<[RegExp, string]> = [
  [/اتاق اندی/g, 'اُتاقِ اَندی'],
  [/کلانتر وودی/g, 'کَلانتَر وُودی'],
  [/باز لایت‌یر/g, 'باز لایت‌یِر'],
  [/اسلینکی/g, 'اِسلینکی'],
  [/آدم‌فضایی‌ها/g, 'آدَم‌فَضایی‌ها'],
  [/ضبط‌صوت/g, 'ضَبطِ صَوت'],
  [/مکعب‌های/g, 'مُکَعَّب‌هایِ'],
  [/مکعب‌ها/g, 'مُکَعَّب‌ها'],
  [/مکعب/g, 'مُکَعَّب'],
  [/چنگک/g, 'چَنگَک'],
  [/برچسب/g, 'بَرچَسب'],
  [/خرس کوچولو/g, 'خِرسِ کوچولو'],
  [/مدرسه‌ی خرگوش‌ها/g, 'مَدرِسِه‌یِ خَرگوش‌ها'],
  [/حنایی/g, 'حَنایی'],
  [/خال‌خالی/g, 'خال‌خالی'],
  [/برفی/g, 'بَرفی'],
  [/گوش‌دراز/g, 'گوش‌دِراز'],
  [/لذّت/g, 'لِذَّت'],
  [/لذت/g, 'لِذَّت'],
  [/غصّه/g, 'غُصِّه'],
  [/غصه/g, 'غُصِّه'],
  [/شغال/g, 'شُغال'],
  [/پزشک/g, 'پِزِشک'],
  [/سکوت/g, 'سُکوت'],
  [/تندرست/g, 'تَندُرُست'],
  [/گنجشک/g, 'گُنجِشک'],
  [/میکروب‌ها/g, 'میکروب‌ها'],
  [/معلّم/g, 'مُعَلِّم'],
  [/معلم/g, 'مُعَلِّم'],
  [/پیامبر/g, 'پَیامبَر'],
  [/متضاد/g, 'مُتَضاد'],
  [/مخالف/g, 'مُخالِف'],
  [/مواظب/g, 'مُواظِب'],
  [/مرتّب/g, 'مُرَتَّب'],
  [/مرتب/g, 'مُرَتَّب'],
  [/تنوین/g, 'تَنوین'],
  [/صندوقچه/g, 'صَندُوقچِه'],
  [/آهنربا/g, 'آهَنرُبا'],
  [/سوزن ریل/g, 'سوزَنِ رِیل'],
  [/دروازه/g, 'دَروازِه'],
  [/قهرمان/g, 'قَهرِمان'],
  [/آفرین/g, 'آفَرین'],
  [/رفیق/g, 'رَفیق'],
  [/جسی/g, 'جِسی'],
  [/رکس/g, 'رِکس'],
  [/وودی/g, 'وُودی'],
  [/\sرو(\s|[!؟،.])/g, ' را$1'],
];

/**
 * Adds accurate Persian diacritics so TTS pronounces character names,
 * Grade 2 textbook words, and Persian ezafe naturally without misreading.
 */
export function preparePersianForTts(rawText: string): string {
  const trimmed = rawText.trim();
  if (!trimmed) return '';
  if (EXACT_VOCALIZED_PHRASES[trimmed]) {
    return EXACT_VOCALIZED_PHRASES[trimmed];
  }
  let vocalized = trimmed;
  for (const [pattern, replacement] of WORD_DIACRITICS) {
    vocalized = vocalized.replace(pattern, replacement);
  }
  return vocalized;
}

/**
 * Returns the Gemini TTS voiceName and expressive Persian speechMetadata style
 * for each character, with optional slow-dictation coaching.
 */
export function getCharacterVoiceConfig(
  character: string | undefined,
  slow = false,
): GeminiVoicePersona {
  const key: ServerCharacterVoice =
    character && character in CHARACTER_PERSONAS
      ? (character as ServerCharacterVoice)
      : 'narrator';
  const base = CHARACTER_PERSONAS[key];
  if (!slow) {
    return base;
  }
  return {
    voiceName: base.voiceName,
    style: `${base.style} Speak slowly, gently, and very clearly syllable by syllable for a second-grade child doing Persian dictation.`,
  };
}
