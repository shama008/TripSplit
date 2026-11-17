import { useState } from 'react';
import { Lock, Wifi, Key, MapPin, Copy, Check, ArrowRight, ShieldCheck } from 'lucide-react';
import { VaultItem } from '../domain/types';
import { formatWifiCopyString, formatAccessCodeCopyString } from '../domain/vaultManager';
import { copyToClipboard } from '../lib/clipboard';
import { useToast } from '../context/ToastContext';

interface VaultQuickWidgetProps {
  items: VaultItem[];
  onNavigateToVault: () => void;
}

export function VaultQuickWidget({ items, onNavigateToVault }: VaultQuickWidgetProps) {
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const { showToast } = useToast();

  const handleCopy = async (text: string, key: string) => {
    const ok = await copyToClipboard(text);
    if (ok) {
      setCopiedKey(key);
      showToast('Скопійовано у буфер обміну', 'success');
      setTimeout(() => setCopiedKey(null), 2000);
    } else {
      showToast('Не вдалося скопіювати', 'error');
    }
  };

  // Find top priority items: Wi-Fi or Access code, and Lodging
  const wifiItem = items.find((i) => i.wifiPassword || i.wifiNetwork);
  const keyboxItem = items.find((i) => i.accessCode);
  const lodgingItem = items.find((i) => i.category === 'lodging' && i.address);

  // If there are no items at all, show a polite promo card
  if (items.length === 0) {
    return (
      <div className="bg-neutral-100 dark:bg-neutral-900 p-5 rounded-xl border border-neutral-200 dark:border-neutral-800 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="w-10 h-10 rounded-xl bg-amber-500/15 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0 border border-amber-500/25">
            <Lock className="w-5 h-5" />
          </div>
          <div>
            <h4 className="font-semibold text-neutral-900 dark:text-neutral-100 text-sm sm:text-base">
              Сейф подорожі: Wi-Fi, квитки та коди від дверей
            </h4>
            <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5">
              Збережіть пароль від роутера, кейбокс та контакти, щоб не шукати їх у чатах.
            </p>
          </div>
        </div>
        <button
          onClick={onNavigateToVault}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold bg-neutral-900 hover:bg-neutral-800 dark:bg-white dark:hover:bg-neutral-100 text-white dark:text-neutral-900 transition shadow-sm whitespace-nowrap"
        >
          <span>Заповнити сейф</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>
    );
  }

  return (
    <div className="bg-white dark:bg-neutral-900 p-5 rounded-xl border border-neutral-200 dark:border-neutral-800 shadow-sm space-y-4">
      {/* Widget Header */}
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center border border-amber-500/20">
            <ShieldCheck className="w-4 h-4" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h4 className="font-bold text-neutral-900 dark:text-neutral-100 text-sm">
                Сейф подорожі & Швидкі коди
              </h4>
              <span className="text-[10px] font-semibold font-mono-num px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-600 dark:text-amber-400 border border-amber-500/20">
                {items.length} записів
              </span>
            </div>
            <p className="text-[11px] text-neutral-400 dark:text-neutral-500">
              Миттєвий доступ до паролів та ключів для всієї компанії
            </p>
          </div>
        </div>

        <button
          onClick={onNavigateToVault}
          className="inline-flex items-center gap-1 text-xs font-semibold text-neutral-900 dark:text-neutral-100 hover:text-amber-600 dark:hover:text-amber-400 transition"
        >
          <span>Всі документи</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Quick Pills Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {/* Wi-Fi Pill */}
        {wifiItem && (
          <div className="flex items-center justify-between gap-2 p-3 rounded-lg bg-neutral-50 dark:bg-neutral-800/60 border border-neutral-200 dark:border-neutral-700/80">
            <div className="flex items-center gap-2 min-w-0">
              <div className="w-7 h-7 rounded-md bg-amber-500/15 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
                <Wifi className="w-3.5 h-3.5" />
              </div>
              <div className="min-w-0">
                <span className="text-[10px] font-medium text-neutral-400 uppercase tracking-wider block">
                  Wi-Fi {wifiItem.wifiNetwork ? `(${wifiItem.wifiNetwork})` : ''}
                </span>
                <span className="font-mono-num font-semibold text-xs text-neutral-900 dark:text-neutral-100 truncate block">
                  {wifiItem.wifiPassword || wifiItem.wifiNetwork || '—'}
                </span>
              </div>
            </div>
            <button
              onClick={() => handleCopy(formatWifiCopyString(wifiItem), 'quick-wifi')}
              className="p-1.5 rounded-md hover:bg-neutral-200 dark:hover:bg-neutral-700 text-neutral-600 dark:text-neutral-300 transition shrink-0"
              title="Скопіювати пароль Wi-Fi"
            >
              {copiedKey === 'quick-wifi' ? (
                <Check className="w-3.5 h-3.5 text-emerald-500" />
              ) : (
                <Copy className="w-3.5 h-3.5" />
              )}
            </button>
          </div>
        )}

        {/* Keybox / Access Code Pill */}
        {keyboxItem && (
          <div className="flex items-center justify-between gap-2 p-3 rounded-lg bg-neutral-50 dark:bg-neutral-800/60 border border-neutral-200 dark:border-neutral-700/80">
            <div className="flex items-center gap-2 min-w-0">
              <div className="w-7 h-7 rounded-md bg-sky-500/15 text-sky-600 dark:text-sky-400 flex items-center justify-center shrink-0">
                <Key className="w-3.5 h-3.5" />
              </div>
              <div className="min-w-0">
                <span className="text-[10px] font-medium text-neutral-400 uppercase tracking-wider block">
                  Кейбокс / Код дверей
                </span>
                <span className="font-mono-num font-semibold text-xs text-neutral-900 dark:text-neutral-100 truncate block">
                  {keyboxItem.accessCode}
                </span>
              </div>
            </div>
            <button
              onClick={() => handleCopy(formatAccessCodeCopyString(keyboxItem), 'quick-code')}
              className="p-1.5 rounded-md hover:bg-neutral-200 dark:hover:bg-neutral-700 text-neutral-600 dark:text-neutral-300 transition shrink-0"
              title="Скопіювати код"
            >
              {copiedKey === 'quick-code' ? (
                <Check className="w-3.5 h-3.5 text-emerald-500" />
              ) : (
                <Copy className="w-3.5 h-3.5" />
              )}
            </button>
          </div>
        )}

        {/* Lodging Address Pill */}
        {lodgingItem && lodgingItem.address && (
          <div className="flex items-center justify-between gap-2 p-3 rounded-lg bg-neutral-50 dark:bg-neutral-800/60 border border-neutral-200 dark:border-neutral-700/80 sm:col-span-2 lg:col-span-1">
            <div className="flex items-center gap-2 min-w-0">
              <div className="w-7 h-7 rounded-md bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                <MapPin className="w-3.5 h-3.5" />
              </div>
              <div className="min-w-0">
                <span className="text-[10px] font-medium text-neutral-400 uppercase tracking-wider block">
                  Адреса житла
                </span>
                <span className="font-semibold text-xs text-neutral-900 dark:text-neutral-100 truncate block">
                  {lodgingItem.address}
                </span>
              </div>
            </div>
            <button
              onClick={() => handleCopy(lodgingItem.address || '', 'quick-addr')}
              className="p-1.5 rounded-md hover:bg-neutral-200 dark:hover:bg-neutral-700 text-neutral-600 dark:text-neutral-300 transition shrink-0"
              title="Скопіювати адресу"
            >
              {copiedKey === 'quick-addr' ? (
                <Check className="w-3.5 h-3.5 text-emerald-500" />
              ) : (
                <Copy className="w-3.5 h-3.5" />
              )}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

