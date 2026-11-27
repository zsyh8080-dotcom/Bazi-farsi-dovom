import React from 'react';

interface HighlightedTextProps {
  text: string;
  /** Optional extra keywords to emphasize bigger & bolder (e.g. riddle root word) */
  highlightWords?: string[];
  /** Use compact inline sizing (ideal for single-line truncated header bar) */
  compact?: boolean;
  /** Light card background vs dark space background */
  tone?: 'light' | 'dark';
}

const KEY_QUESTION_TERMS = [
  'نشانه‌ی پایان',
  'علامت سؤال',
  'هم‌معنیِ',
  'هم‌معنی',
  'مخالفِ',
  'مخالف',
  'متضادِ',
  'متضاد',
  'پیشوند',
  'تنوین',
  'چه کسی',
  'چگونه',
  'کدام',
  'چرا',
  'آیا',
  'کجا',
  'ندارد',
  'نادرست',
  'درست',
];

function escapeRegExp(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Renders Persian question/instruction text while automatically enlarging & bolding
 * critical words («...» quoted targets, explicit highlightWords, and key question words)
 * so 7–8 year-old children spot the exact target word at a glance.
 */
export function HighlightedText({
  text,
  highlightWords = [],
  compact = false,
  tone = 'light',
}: HighlightedTextProps) {
  if (!text) return null;

  const extraTerms = highlightWords
    .map((w) => w.trim())
    .filter((w) => w.length >= 2);

  const allTerms = [...extraTerms, ...KEY_QUESTION_TERMS]
    .sort((a, b) => b.length - a.length)
    .map(escapeRegExp);

  // Match guillemet-wrapped words («...») first, then standalone key question words
  const pattern = new RegExp(
    `(«[^»]+»|(?<![\\u0600-\\u06FF])(?:${allTerms.join('|')})(?![\\u0600-\\u06FF]))`,
    'g',
  );

  const parts = text.split(pattern);

  const quotedStyle =
    tone === 'dark'
      ? compact
        ? 'font-black text-[1.12em] text-[#FDE047] bg-white/10 px-1 rounded-md mx-0.5'
        : 'font-black text-[1.18em] text-[#FDE047] bg-[#F59E0B]/20 border border-[#FDE047]/40 px-1.5 py-0.5 rounded-lg mx-0.5 inline-block leading-snug'
      : compact
        ? 'font-black text-[1.14em] text-[#9A3412] bg-[#FEF3C7] px-1 rounded-md mx-0.5'
        : 'font-black text-[1.18em] text-[#9A3412] bg-[#FEF3C7] border border-[#F59E0B]/45 px-1.5 py-0.5 rounded-lg mx-0.5 inline-block leading-snug';

  const keywordStyle =
    tone === 'dark'
      ? 'font-black text-[1.12em] text-[#7DD3FC]'
      : 'font-black text-[1.12em] text-[#1D4ED8]';

  const extraWordSet = new Set(extraTerms);

  return (
    <>
      {parts.map((part, idx) => {
        if (!part) return null;
        if (part.startsWith('«') && part.endsWith('»')) {
          return (
            <strong key={idx} className={quotedStyle}>
              {part}
            </strong>
          );
        }
        if (extraWordSet.has(part)) {
          return (
            <strong key={idx} className={quotedStyle}>
              {part}
            </strong>
          );
        }
        if (KEY_QUESTION_TERMS.includes(part)) {
          return (
            <strong key={idx} className={keywordStyle}>
              {part}
            </strong>
          );
        }
        return <React.Fragment key={idx}>{part}</React.Fragment>;
      })}
    </>
  );
}
