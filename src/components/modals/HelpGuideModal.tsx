import { useState, useEffect, useMemo } from 'react';
import {
  X,
  BookOpen,
  Search,
  CheckCircle2,
  Lightbulb,
  ArrowRight,
  RotateCcw,
} from 'lucide-react';
import { GUIDE_SECTIONS, GuideTabId } from '../../domain/helpGuideData';
import { resetAllFeatureHints } from '../common/FeatureHintBanner';
import { useToast } from '../../context/ToastContext';

interface HelpGuideModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialSection?: GuideTabId;
  onNavigateTab?: (tabId: string) => void;
}

export function HelpGuideModal({
  isOpen,
  onClose,
  initialSection = 'overview',
  onNavigateTab,
}: HelpGuideModalProps) {
  const [selectedId, setSelectedId] = useState<GuideTabId>(initialSection);
  const [searchQuery, setSearchQuery] = useState('');
  const { showToast } = useToast();

  useEffect(() => {
    if (isOpen) {
      setSelectedId(initialSection);
      setSearchQuery('');
    }
  }, [isOpen, initialSection]);

  const filteredSections = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return GUIDE_SECTIONS;
    return GUIDE_SECTIONS.filter(
      (s) =>
        s.label.toLowerCase().includes(q) ||
        s.shortTitle.toLowerCase().includes(q) ||
        s.description.toLowerCase().includes(q) ||
        s.steps.some((st) => st.toLowerCase().includes(q)) ||
        s.proTips.some((pt) => pt.toLowerCase().includes(q))
    );
  }, [searchQuery]);

  if (!isOpen) return null;

  const activeSection =
    filteredSections.find((s) => s.id === selectedId) ||
    filteredSections[0] ||
    GUIDE_SECTIONS[0];

  const handleRestoreHints = () => {
    resetAllFeatureHints();
    showToast('Підказки знову відображаються у всіх розділах', 'success');
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm overflow-y-auto animate-in fade-in duration-150"
      role="dialog"
      aria-modal="true"
      aria-label="Гід та інструкції користувача"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="bg-white dark:bg-neutral-900 rounded-2xl max-w-3xl w-full shadow-2xl border border-neutral-200 dark:border-neutral-800 overflow-hidden my-6 flex flex-col max-h-[88vh] animate-in zoom-in-95 duration-150">
        {/* Header */}
        <div className="px-6 py-4 border-b border-neutral-200 dark:border-neutral-800 flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-lg bg-neutral-100 dark:bg-neutral-800 flex items-center justify-center text-accent shrink-0">
              <BookOpen className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h3 className="font-bold text-neutral-900 dark:text-neutral-100 text-base truncate">
                Гід користувача TripSplit
              </h3>
              <p className="text-xs text-neutral-500 dark:text-neutral-400 truncate">
                Покрокові інструкції до всіх функцій без зайвої складності
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="text-neutral-400 hover:text-neutral-600 dark:hover:text-neutral-300 p-1 rounded-lg transition"
            title="Закрити (Esc)"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Search Bar */}
        <div className="px-6 py-3 border-b border-neutral-100 dark:border-neutral-800 bg-neutral-50/50 dark:bg-neutral-900/40 shrink-0">
          <div className="relative">
            <Search className="w-4 h-4 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Пошук по інструкціях: QR, каса, календар, Wi-Fi, приватність, чек..."
              className="w-full pl-9 pr-4 py-2 rounded-xl border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-neutral-900/10 dark:focus:ring-neutral-100/10"
            />
          </div>
        </div>

        {/* Content Split: Sections Nav + Guide Body */}
        <div className="flex-1 overflow-y-auto grid grid-cols-1 md:grid-cols-12 min-h-0">
          {/* Navigation Rail */}
          <div className="md:col-span-4 border-b md:border-b-0 md:border-r border-neutral-200/80 dark:border-neutral-800 p-3 flex md:flex-col gap-1.5 overflow-x-auto scrollbar-none bg-neutral-50/40 dark:bg-neutral-950/30">
            {filteredSections.map((sec) => {
              const isActive = activeSection.id === sec.id;
              return (
                <button
                  key={sec.id}
                  type="button"
                  onClick={() => setSelectedId(sec.id)}
                  className={`text-left px-3 py-2 rounded-xl text-xs font-semibold whitespace-nowrap md:whitespace-normal transition shrink-0 ${
                    isActive
                      ? 'bg-neutral-900 dark:bg-white text-white dark:text-neutral-900 shadow-sm'
                      : 'text-neutral-600 dark:text-neutral-400 hover:bg-neutral-100 dark:hover:bg-neutral-800/70'
                  }`}
                >
                  {sec.label}
                </button>
              );
            })}
          </div>

          {/* Guide Body */}
          <div className="md:col-span-8 p-5 sm:p-6 space-y-5 overflow-y-auto">
            {filteredSections.length === 0 ? (
              <div className="py-10 text-center text-neutral-400 text-xs">
                За вашим запитом нічого не знайдено. Спробуйте інше слово.
              </div>
            ) : (
              <>
                <div>
                  <span className="text-[11px] font-bold uppercase tracking-wider text-accent">
                    {activeSection.shortTitle}
                  </span>
                  <h4 className="text-lg font-bold text-neutral-900 dark:text-neutral-100 mt-0.5">
                    {activeSection.label}
                  </h4>
                  <p className="text-xs sm:text-sm text-neutral-600 dark:text-neutral-400 mt-1.5 leading-relaxed">
                    {activeSection.description}
                  </p>
                </div>

                {/* Numbered Steps */}
                <div className="space-y-2.5">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
                    Як користуватися (покроково):
                  </div>
                  <ol className="space-y-2.5">
                    {activeSection.steps.map((step, idx) => (
                      <li
                        key={idx}
                        className="flex items-start gap-3 p-3 rounded-xl border border-neutral-200/80 dark:border-neutral-800 bg-neutral-50/70 dark:bg-neutral-800/40 text-xs sm:text-[13px] text-neutral-800 dark:text-neutral-200 leading-relaxed"
                      >
                        <span className="w-5 h-5 rounded-full bg-neutral-900 dark:bg-white text-white dark:text-neutral-900 font-bold text-[11px] flex items-center justify-center shrink-0 mt-0.5 font-mono-num">
                          {idx + 1}
                        </span>
                        <span>{step}</span>
                      </li>
                    ))}
                  </ol>
                </div>

                {/* Pro Tips */}
                {activeSection.proTips.length > 0 && (
                  <div className="p-3.5 rounded-xl bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200/80 dark:border-amber-800/60 space-y-1.5">
                    <div className="flex items-center gap-1.5 text-xs font-bold text-amber-800 dark:text-amber-300">
                      <Lightbulb className="w-3.5 h-3.5" />
                      <span>Корисні поради</span>
                    </div>
                    {activeSection.proTips.map((tip, i) => (
                      <p
                        key={i}
                        className="text-xs text-amber-900/90 dark:text-amber-200/90 flex items-start gap-1.5 leading-relaxed"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                        <span>{tip}</span>
                      </p>
                    ))}
                  </div>
                )}

                {/* Quick Jump CTA */}
                {activeSection.targetTab && onNavigateTab && (
                  <div className="pt-1">
                    <button
                      type="button"
                      onClick={() => {
                        onNavigateTab(activeSection.targetTab!);
                        onClose();
                      }}
                      className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold btn-accent transition shadow-sm"
                    >
                      <span>Перейти до розділу зараз</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}
              </>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-3.5 border-t border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-900/60 flex flex-wrap items-center justify-between gap-2 text-xs shrink-0">
          <button
            type="button"
            onClick={handleRestoreHints}
            className="inline-flex items-center gap-1.5 text-neutral-500 hover:text-neutral-800 dark:text-neutral-400 dark:hover:text-neutral-200 font-medium transition"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Показати приховані підказки на сторінках</span>
          </button>

          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 rounded-lg font-semibold bg-neutral-200 dark:bg-neutral-800 text-neutral-700 dark:text-neutral-300 hover:bg-neutral-300 dark:hover:bg-neutral-700 transition"
          >
            Зрозуміло
          </button>
        </div>
      </div>
    </div>
  );
}
