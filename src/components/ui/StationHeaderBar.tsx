import React, { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Lightbulb,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Volume2,
  Layers,
} from 'lucide-react';
import { toPersianNumber } from '../../game/rules';
import { CharacterAvatar, CharacterId, CharacterMood } from '../characters/ToyCharacters';
import { HighlightedText } from './HighlightedText';

export interface StationTabItem {
  id: string;
  label: string;
  active: boolean;
  done?: boolean;
  activeBg?: string;
  onClick: () => void;
}

interface StationHeaderBarProps {
  character: CharacterId;
  mood: CharacterMood;
  message: string;
  currentStep: number; // 0-based
  totalSteps: number;
  hintActive: boolean;
  onRequestHint?: () => void;
  onPlayWoodyGuide?: () => void;
  onSpeak?: () => void;
  tabs?: StationTabItem[];
}

/**
 * Ultra-slim Collapsible (کشویی) Station Heading & Guidance Bar:
 * - Row 1 (Top): Question guidance box (character + full prompt text + voice button).
 * - Row 2 (Bottom): Collapsible section heading trigger right next to step count/progress bar + «راهنما» hint button.
 */
export function StationHeaderBar({
  character,
  mood,
  message,
  currentStep,
  totalSteps,
  hintActive,
  onRequestHint,
  onPlayWoodyGuide,
  onSpeak,
  tabs,
}: StationHeaderBarProps) {
  const [tabsOpen, setTabsOpen] = useState(false);
  const containerRef = useRef<HTMLElement | null>(null);
  const safeTotal = Math.max(1, totalSteps);
  const stepNum = Math.min(currentStep + 1, safeTotal);
  const activeTab = tabs?.find((t) => t.active) ?? tabs?.[0];

  useEffect(() => {
    if (!tabsOpen) return;
    const handlePointerDown = (e: PointerEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setTabsOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setTabsOpen(false);
      }
    };
    document.addEventListener('pointerdown', handlePointerDown);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [tabsOpen]);

  return (
    <section ref={containerRef} aria-label="نوار کنترل ایستگاه" className="relative z-20 shrink-0">
      <div className="bg-[#FFFDF5] border-2 border-[#E2D4B7] rounded-2xl px-2.5 sm:px-3 py-1.5 shadow-sm flex flex-col gap-1.5">
        {/* Row 1 (Top): Question Guidance Box */}
        <div className="flex items-center justify-between gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={onSpeak ?? onPlayWoodyGuide}
            aria-label="شنیدن صدای راهنما"
            className="shrink-0 focus:outline-none hover:scale-105 transition-transform"
          >
            <CharacterAvatar character={character} mood={mood} size={52} />
          </button>

          <div className="flex-1 min-w-0 text-right px-1">
            <p className="text-xs sm:text-sm font-bold text-[#1E293B] leading-snug">
              <HighlightedText text={message} compact />
            </p>
          </div>

          {onPlayWoodyGuide && (
            <button
              type="button"
              onClick={onPlayWoodyGuide}
              aria-label="شنیدن راهنمای صوتی"
              className="toy-btn min-h-[34px] sm:min-h-[36px] px-2.5 sm:px-3 rounded-xl bg-[#FFD13B] hover:bg-[#F5C21B] text-[#1E293B] border-b-[3px] border-[#CA8A04] font-black text-[11px] sm:text-xs flex items-center gap-1 whitespace-nowrap shrink-0"
            >
              <Volume2 className="w-3.5 h-3.5 shrink-0" />
              <span>صدا</span>
            </button>
          )}
        </div>

        {/* Row 2 (Bottom): Collapsible Section Selector next to Step Counter & Progress + «راهنما» Button */}
        <div className="flex items-center justify-between gap-1.5 sm:gap-2 pt-1.5 border-t border-[#EFE5D1]">
          <div className="flex items-center gap-1.5 sm:gap-2 flex-1 min-w-0 overflow-hidden">
            {tabs && tabs.length > 0 && activeTab && (
              <button
                type="button"
                onClick={() => setTabsOpen((prev) => !prev)}
                aria-expanded={tabsOpen}
                aria-label="باز و بسته کردن فهرست بخش‌های ایستگاه"
                className={`min-h-[34px] sm:min-h-[36px] max-w-[168px] sm:max-w-none px-2.5 sm:px-3 rounded-xl font-black text-xs sm:text-sm text-white flex items-center gap-1 shadow-xs transition-transform active:scale-95 shrink-0 ${
                  activeTab.activeBg ?? 'bg-[#E8453C]'
                }`}
              >
                <Layers className="w-3.5 h-3.5 shrink-0 opacity-90" />
                <span className="truncate">{activeTab.label}</span>
                {tabsOpen ? (
                  <ChevronUp className="w-3.5 h-3.5 shrink-0" />
                ) : (
                  <ChevronDown className="w-3.5 h-3.5 shrink-0" />
                )}
              </button>
            )}

            {/* Step Counter + Progress directly beside the section button (never overflows on 360px phones) */}
            <div className="flex items-center gap-1.5 flex-1 max-w-[190px] min-w-0">
              <span className="text-[11px] sm:text-xs font-black text-slate-600 whitespace-nowrap tabular-nums shrink-0">
                {toPersianNumber(stepNum)}/{toPersianNumber(safeTotal)}
              </span>
              {safeTotal > 6 ? (
                <div
                  className="flex-1 min-w-[28px] h-2.5 rounded-full bg-slate-200 border border-slate-300 overflow-hidden"
                  role="progressbar"
                  aria-valuenow={stepNum}
                  aria-valuemin={1}
                  aria-valuemax={safeTotal}
                  aria-label="پیشرفت مرحله"
                >
                  <div
                    className="h-full rounded-full bg-gradient-to-l from-[#7AC943] to-[#FFD13B] transition-all duration-300"
                    style={{ width: `${Math.min(100, Math.round((stepNum / safeTotal) * 100))}%` }}
                  />
                </div>
              ) : (
                <div
                  className="flex items-center gap-0.5 sm:gap-1 flex-1 min-w-0"
                  role="progressbar"
                  aria-valuenow={stepNum}
                  aria-valuemin={1}
                  aria-valuemax={safeTotal}
                  aria-label="پیشرفت مرحله"
                >
                  {Array.from({ length: safeTotal }).map((_, idx) => {
                    const done = idx < currentStep;
                    const active = idx === currentStep;
                    return (
                      <div
                        key={idx}
                        className={`h-2 flex-1 rounded-full border transition-all flex items-center justify-center ${
                          done
                            ? 'bg-[#7AC943] border-[#3F7D18]'
                            : active
                              ? 'bg-[#FFD13B] border-[#B45309]'
                              : 'bg-slate-200 border-slate-300'
                        }`}
                      >
                        {done && safeTotal <= 5 && <Check className="w-2 h-2 text-white stroke-[3]" />}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* Hint Button: «راهنما» */}
          {onRequestHint && (
            <button
              type="button"
              onClick={onRequestHint}
              aria-label="روشن کردن راهنمای سوال"
              className={`toy-btn min-h-[34px] sm:min-h-[36px] px-2.5 sm:px-3 rounded-xl border-b-[3px] font-extrabold text-[11px] sm:text-xs flex items-center gap-1 whitespace-nowrap shrink-0 ${
                hintActive
                  ? 'bg-[#FFD13B] text-[#1E293B] border-[#CA8A04]'
                  : 'bg-[#FEF3C7] hover:bg-[#FDE68A] text-[#92400E] border-[#F59E0B]'
              }`}
            >
              <Lightbulb className="w-3.5 h-3.5 shrink-0" />
              <span>{hintActive ? 'روشن شد!' : 'راهنما'}</span>
            </button>
          )}
        </div>
      </div>

      {/* Collapsible Slide-Down Drawer (کشویی) for Section Tabs */}
      <AnimatePresence>
        {tabsOpen && tabs && (
          <motion.div
            initial={{ opacity: 0, y: -6, scaleY: 0.94 }}
            animate={{ opacity: 1, y: 0, scaleY: 1 }}
            exit={{ opacity: 0, y: -6, scaleY: 0.94 }}
            transition={{ duration: 0.18, ease: 'easeOut' }}
            className="absolute top-full inset-x-0 mt-1.5 z-30 origin-top bg-[#FFFDF5] border-2 border-[#D4A373] rounded-2xl p-3 shadow-xl"
          >
            <div className="flex flex-col gap-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-black text-slate-600">
                  بخش مورد نظر رو انتخاب کن:
                </span>
                <button
                  type="button"
                  onClick={() => setTabsOpen(false)}
                  className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-extrabold text-xs"
                >
                  بستن
                </button>
              </div>
              <div
                className="grid grid-cols-2 sm:flex sm:flex-wrap gap-2"
                role="tablist"
                aria-label="بخش‌های ایستگاه"
              >
                {tabs.map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={tab.active}
                    onClick={() => {
                      setTabsOpen(false);
                      tab.onClick();
                    }}
                    className={`min-h-[40px] px-3 rounded-xl font-black text-xs sm:text-sm flex items-center justify-center gap-1.5 transition-colors ${
                      tab.active
                        ? `${tab.activeBg ?? 'bg-[#E8453C]'} text-white shadow-sm`
                        : tab.done
                          ? 'bg-[#ECFCCB] text-[#3F6212] border border-[#84CC16]'
                          : 'bg-slate-100 text-slate-700 hover:bg-[#FEF3C7] hover:text-[#1E293B]'
                    }`}
                  >
                    {tab.done && !tab.active && <CheckCircle2 className="w-4 h-4 shrink-0" />}
                    <span>{tab.label}</span>
                  </button>
                ))}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
