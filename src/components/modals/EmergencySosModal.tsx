import { VaultItem, Trip } from '../../domain/types';
import { sanitizePhoneHref } from '../../lib/sanitize';
import { copyToClipboard } from '../../lib/clipboard';
import { useToast } from '../../context/ToastContext';
import { X, ShieldAlert, Phone, MapPin, Copy, ExternalLink, HeartPulse } from 'lucide-react';

interface EmergencySosModalProps {
  isOpen: boolean;
  onClose: () => void;
  trip: Trip;
  vaultItems: VaultItem[];
}

const UNIVERSAL_SOS_NUMBERS = [
  { label: 'Єдиний номер екстреної допомоги (ЄС / UA)', number: '112' },
  { label: 'Екстрена медична допомога (UA)', number: '103' },
  { label: 'Поліція (UA)', number: '102' },
  { label: 'Служба порятунку / ДСНС (UA)', number: '101' },
];

export function EmergencySosModal({
  isOpen,
  onClose,
  trip,
  vaultItems,
}: EmergencySosModalProps) {
  const { showToast } = useToast();

  if (!isOpen) return null;

  const lodging = vaultItems.find((i) => i.category === 'lodging');
  const emergencyItems = vaultItems.filter((i) => i.category === 'emergency');
  const contacts = vaultItems.filter((i) => Boolean(i.contactPhone));

  const sosText = [
    `🆘 ЕКСТРЕНА КАРТКА — ${trip.name} (${trip.destination})`,
    lodging?.address ? `🏠 Адреса житла: ${lodging.address}` : '',
    ...emergencyItems.map(
      (e) => `🩺 ${e.title}${e.confirmationNumber ? ` (#${e.confirmationNumber})` : ''}${e.contactPhone ? ` • Тел: ${e.contactPhone}` : ''}`
    ),
    ...contacts.map((c) => `📞 ${c.title}: ${c.contactPhone}`),
    `🚨 Екстрений номер: 112`,
  ]
    .filter(Boolean)
    .join('\n');

  const handleCopySos = async () => {
    const ok = await copyToClipboard(sosText);
    if (ok) {
      showToast('Екстрену картку скопійовано', 'success');
    } else {
      showToast('Не вдалося скопіювати', 'error');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm overflow-y-auto animate-in fade-in duration-150"
      role="dialog"
      aria-modal="true"
      aria-label="SOS та екстрена картка"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="bg-white dark:bg-neutral-900 rounded-2xl max-w-md w-full shadow-2xl border border-rose-200 dark:border-rose-900/60 overflow-hidden my-8 animate-in zoom-in-95 duration-150">
        <div className="px-5 py-4 border-b border-rose-100 dark:border-rose-900/50 bg-rose-50/70 dark:bg-rose-950/30 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-rose-600 text-white flex items-center justify-center">
              <ShieldAlert className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-bold text-sm text-neutral-900 dark:text-neutral-100">
                Екстрена картка (SOS)
              </h3>
              <p className="text-[11px] text-rose-700 dark:text-rose-300">
                {trip.destination} • працює без інтернету
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-neutral-400 hover:text-neutral-600 dark:hover:text-neutral-300 p-1"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-4 max-h-[75vh] overflow-y-auto text-xs">
          {/* Emergency Hotlines */}
          <div className="space-y-2">
            <div className="text-[11px] font-bold uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
              Екстрені служби
            </div>
            <div className="grid grid-cols-2 gap-2">
              {UNIVERSAL_SOS_NUMBERS.map((n) => (
                <a
                  key={n.number}
                  href={`tel:${n.number}`}
                  className="p-2.5 rounded-xl border border-rose-200/80 dark:border-rose-900/50 bg-rose-50/40 dark:bg-rose-950/20 hover:bg-rose-100/50 dark:hover:bg-rose-950/40 transition flex items-center justify-between gap-2"
                >
                  <span className="text-[11px] font-medium text-neutral-700 dark:text-neutral-300 leading-tight">
                    {n.label}
                  </span>
                  <span className="font-bold font-mono-num text-sm text-rose-600 dark:text-rose-400 shrink-0">
                    {n.number}
                  </span>
                </a>
              ))}
            </div>
          </div>

          {/* Current Lodging */}
          {lodging && (
            <div className="p-3.5 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-800/40 space-y-2">
              <div className="text-[11px] font-bold uppercase tracking-wider text-neutral-500">
                Поточне житло
              </div>
              <div className="font-semibold text-neutral-900 dark:text-neutral-100">
                {lodging.title}
              </div>
              {lodging.address && (
                <div className="flex items-start justify-between gap-2 text-neutral-600 dark:text-neutral-300">
                  <span className="flex items-start gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-emerald-500 shrink-0 mt-0.5" />
                    <span>{lodging.address}</span>
                  </span>
                  <a
                    href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(lodging.address)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-sky-600 dark:text-sky-400 font-semibold shrink-0 flex items-center gap-0.5 hover:underline"
                  >
                    <span>Мапа</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
              )}
            </div>
          )}

          {/* Insurance & Contacts from Vault */}
          {(emergencyItems.length > 0 || contacts.length > 0) ? (
            <div className="space-y-2">
              <div className="text-[11px] font-bold uppercase tracking-wider text-neutral-500">
                Страхування та контакти з Сейфу
              </div>
              {emergencyItems.map((item) => (
                <div
                  key={item.id}
                  className="p-3 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 space-y-1"
                >
                  <div className="font-semibold text-neutral-900 dark:text-neutral-100 flex items-center gap-1.5">
                    <HeartPulse className="w-3.5 h-3.5 text-rose-500" />
                    <span>{item.title}</span>
                  </div>
                  {item.confirmationNumber && (
                    <div className="font-mono-num text-neutral-600 dark:text-neutral-300">
                      Поліс №: {item.confirmationNumber}
                    </div>
                  )}
                  {item.notes && (
                    <p className="text-neutral-500 dark:text-neutral-400">{item.notes}</p>
                  )}
                </div>
              ))}

              {contacts.map((c) => {
                const href = sanitizePhoneHref(c.contactPhone);
                if (!href) return null;
                return (
                  <a
                    key={`contact-${c.id}`}
                    href={href}
                    className="p-3 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 hover:bg-neutral-50 dark:hover:bg-neutral-800 flex items-center justify-between gap-2 transition"
                  >
                    <span className="font-medium text-neutral-800 dark:text-neutral-200 truncate">
                      {c.title}
                    </span>
                    <span className="inline-flex items-center gap-1 font-bold font-mono-num text-emerald-600 dark:text-emerald-400 shrink-0">
                      <Phone className="w-3.5 h-3.5" />
                      {c.contactPhone}
                    </span>
                  </a>
                );
              })}
            </div>
          ) : (
            <p className="text-neutral-400 italic">
              Додайте поліс страхування або телефон господаря житла в Сейфі, щоб вони автоматично з’являлися тут.
            </p>
          )}

          <button
            type="button"
            onClick={handleCopySos}
            className="w-full py-2.5 px-4 rounded-xl bg-neutral-900 dark:bg-white text-white dark:text-neutral-900 font-semibold text-xs flex items-center justify-center gap-1.5 hover:opacity-90 transition shadow-sm"
          >
            <Copy className="w-3.5 h-3.5" />
            <span>Скопіювати всю SOS-картку</span>
          </button>
        </div>
      </div>
    </div>
  );
}
