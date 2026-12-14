import { useState, useEffect } from 'react';
import { HelpCircle, BookOpen, ChevronDown, ChevronUp, X } from 'lucide-react';
import { GuideTabId, TAB_HINTS } from '../../domain/helpGuideData';

const DISMISSED_HINTS_KEY = 'tripsplit_dismissed_hints_v1';
const HINTS_RESET_EVENT = 'tripsplit:hints-reset';

function readDismissedHints(): Set<string> {
  try {
    const raw = localStorage.getItem(DISMISSED_HINTS_KEY);
    if (!raw) return new Set();
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? new Set(parsed) : new Set();
  } catch {
    return new Set();
  }
}

export function resetAllFeatureHints(): void {
  try {
    localStorage.removeItem(DISMISSED_HINTS_KEY);
    window.dispatchEvent(new CustomEvent(HINTS_RESET_EVENT));
  } catch {
    // Ignore storage issues
  }
}

interface FeatureHintBannerProps {
  tabId: GuideTabId;
  onOpenGuide?: (sectionId: GuideTabId) => void;
}

export function FeatureHintBanner({ tabId, onOpenGuide }: FeatureHintBannerProps) {
  const hint = TAB_HINTS[tabId];
  const [dismissed, setDismissed] = useState<boolean>(() => readDismissedHints().has(tabId));
  const [expanded, setExpanded] = useState(false);

  useEffect(() => {
    setDismissed(readDismissedHints().has(tabId));
    setExpanded(false);
  }, [tabId]);

  useEffect(() => {
    const onReset = () => setDismissed(false);
    window.addEventListener(HINTS_RESET_EVENT, onReset);
    return () => window.removeEventListener(HINTS_RESET_EVENT, onReset);
  }, []);

  if (!hint || dismissed) return null;

  const handleDismiss = () => {
    setDismissed(true);
    try {
      const next = readDismissedHints();
      next.add(tabId);
      localStorage.setItem(DISMISSED_HINTS_KEY, JSON.stringify([...next]));
    } catch {
      // Ignore storage issues
    }
  };

  if (!expanded) {
    return (
      <div className="flex items-center justify-between gap-2 text-xs text-neutral-500 dark:text-neutral-400">
        <button
          type="button"
          onClick={() => setExpanded(true)}
          className="inline-flex items-center gap-1.5 hover:text-neutral-800 dark:hover:text-neutral-200 transition"
        >
          <HelpCircle className="w-3.5 h-3.5 text-accent shrink-0" />
          <span>Як працює цей розділ?</span>
          <ChevronDown className="w-3 h-3 opacity-70" />
        </button>

        <button
          type="button"
          onClick={handleDismiss}
          className="p-1 rounded-md text-neutral-400 hover:text-neutral-600 dark:hover:text-neutral-300 transition"
          title="Приховати підказку"
          aria-label="Приховати підказку"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>
    );
  }

  return (
    <div className="rounded-xl border border-neutral-200/80 dark:border-neutral-800 bg-neutral-50/80 dark:bg-neutral-900/60 px-4 py-3 text-xs transition">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-2.5 min-w-0 flex-1">
          <HelpCircle className="w-4 h-4 text-accent shrink-0 mt-0.5" />
          <div className="min-w-0 flex-1">
            <span className="font-semibold text-neutral-900 dark:text-neutral-100">
              {hint.title}
            </span>
            <p className="text-neutral-600 dark:text-neutral-400 mt-0.5 leading-relaxed">
              {hint.summary}
            </p>

            {hint.quickSteps.length > 0 && (
              <ul className="mt-2 space-y-1 border-t border-neutral-200/70 dark:border-neutral-800 pt-2 text-[11px] text-neutral-600 dark:text-neutral-300">
                {hint.quickSteps.map((step, i) => (
                  <li key={i} className="flex items-start gap-1.5">
                    <span className="text-accent font-bold">•</span>
                    <span>{step}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          {onOpenGuide && (
            <button
              type="button"
              onClick={() => onOpenGuide(tabId)}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-white dark:bg-neutral-800 text-neutral-800 dark:text-neutral-200 border border-neutral-200 dark:border-neutral-700 hover:border-neutral-300 transition"
            >
              <BookOpen className="w-3 h-3 text-accent" />
              <span className="hidden sm:inline">Гід</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => setExpanded(false)}
            className="p-1 rounded-lg text-neutral-400 hover:text-neutral-600 dark:hover:text-neutral-300 transition"
            title="Згорнути"
            aria-label="Згорнути підказку"
          >
            <ChevronUp className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={handleDismiss}
            className="p-1 rounded-lg text-neutral-400 hover:text-neutral-600 dark:hover:text-neutral-300 transition"
            title="Приховати назавжди"
            aria-label="Приховати підказку"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}
