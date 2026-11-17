import { useState, useEffect } from 'react';
import QRCode from 'qrcode';
import { Trip } from '../../domain/types';
import {
  buildShareableTripUrl,
  buildTelegramShareUrl,
  buildInvitationMessage,
} from '../../domain/tripSharing';
import { copyToClipboard } from '../../lib/clipboard';
import { useToast } from '../../context/ToastContext';
import {
  X,
  Share2,
  Copy,
  Check,
  Send,
  Download,
  ShieldCheck,
  QrCode,
  Link,
  MessageSquare,
} from 'lucide-react';

interface ShareTripModalProps {
  isOpen: boolean;
  onClose: () => void;
  trip: Trip;
}

export function ShareTripModal({ isOpen, onClose, trip }: ShareTripModalProps) {
  const [copiedLink, setCopiedLink] = useState(false);
  const [copiedMessage, setCopiedMessage] = useState(false);
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [qrError, setQrError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'qr' | 'link' | 'message'>('qr');
  const [includeVault, setIncludeVault] = useState(false);
  const [includePaymentDetails, setIncludePaymentDetails] = useState(false);
  const { showToast } = useToast();

  const privacyOpts = { includeVault, includePaymentDetails };
  const shareUrl = typeof window !== 'undefined'
    ? buildShareableTripUrl(trip, window.location.origin + window.location.pathname, privacyOpts)
    : buildShareableTripUrl(trip, undefined, privacyOpts);

  const telegramUrl = buildTelegramShareUrl(trip, shareUrl);
  const invitationMessage = buildInvitationMessage(trip, shareUrl);

  // Generate QR code when modal opens or trip changes
  useEffect(() => {
    if (!isOpen) return;

    let isMounted = true;
    QRCode.toDataURL(shareUrl, {
      width: 260,
      margin: 2,
      color: {
        dark: '#171717',
        light: '#ffffff',
      },
      errorCorrectionLevel: 'L',
    })
      .then((url) => {
        if (isMounted) {
          setQrDataUrl(url);
          setQrError(null);
        }
      })
      .catch((err) => {
        if (isMounted) {
          console.error('Failed to generate QR code:', err);
          setQrError('Подорож занадто велика для QR-коду, скористайтесь посиланням нижче.');
        }
      });

    return () => {
      isMounted = false;
    };
  }, [isOpen, shareUrl]);

  if (!isOpen) return null;

  const handleCopyLink = async () => {
    const ok = await copyToClipboard(shareUrl);
    if (ok) {
      setCopiedLink(true);
      showToast('Посилання скопійовано у буфер обміну', 'success');
      setTimeout(() => setCopiedLink(false), 2000);
    } else {
      showToast('Не вдалося скопіювати посилання автоматично. Виділіть вручну.', 'error');
    }
  };

  const handleCopyMessage = async () => {
    const ok = await copyToClipboard(invitationMessage);
    if (ok) {
      setCopiedMessage(true);
      showToast('Текст запрошення скопійовано', 'success');
      setTimeout(() => setCopiedMessage(false), 2000);
    } else {
      showToast('Не вдалося скопіювати текст.', 'error');
    }
  };

  const handleDownloadQr = () => {
    if (!qrDataUrl) return;
    const a = document.createElement('a');
    a.href = qrDataUrl;
    a.download = `tripsplit-qr-${trip.id}.png`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm overflow-y-auto animate-in fade-in duration-150"
      role="dialog"
      aria-modal="true"
      aria-label="Поділитися подорожжю"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="card-theme rounded-2xl max-w-md w-full shadow-xl border border-neutral-200 dark:border-neutral-800 overflow-hidden my-8 text-neutral-900 dark:text-neutral-100 animate-in zoom-in-95 duration-150">
        {/* Header */}
        <div className="px-6 py-4 border-b border-neutral-200 dark:border-neutral-800 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-neutral-100 dark:bg-neutral-800 flex items-center justify-center text-accent">
              <Share2 className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h3 className="font-semibold text-neutral-900 dark:text-neutral-100 text-base truncate">
                Поділитися подорожжю
              </h3>
              <p className="text-xs text-neutral-500 dark:text-neutral-400 truncate max-w-[260px]">
                {trip.name}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-neutral-400 hover:text-neutral-600 dark:hover:text-neutral-300 p-1 rounded-lg transition"
            title="Закрити (Esc)"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Navigation Tabs (QR / Link / Message) */}
        <div className="px-6 pt-4 flex gap-1 border-b border-neutral-100 dark:border-neutral-800/60 pb-3">
          <button
            type="button"
            onClick={() => setActiveTab('qr')}
            className={`flex-1 flex items-center justify-center gap-1.5 py-1.5 rounded-lg text-xs font-semibold transition ${
              activeTab === 'qr'
                ? 'bg-neutral-900 dark:bg-neutral-100 text-white dark:text-neutral-900 shadow-sm'
                : 'text-neutral-500 hover:bg-neutral-100 dark:hover:bg-neutral-800'
            }`}
          >
            <QrCode className="w-3.5 h-3.5" />
            <span>QR-код</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('link')}
            className={`flex-1 flex items-center justify-center gap-1.5 py-1.5 rounded-lg text-xs font-semibold transition ${
              activeTab === 'link'
                ? 'bg-neutral-900 dark:bg-neutral-100 text-white dark:text-neutral-900 shadow-sm'
                : 'text-neutral-500 hover:bg-neutral-100 dark:hover:bg-neutral-800'
            }`}
          >
            <Link className="w-3.5 h-3.5" />
            <span>Посилання</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('message')}
            className={`flex-1 flex items-center justify-center gap-1.5 py-1.5 rounded-lg text-xs font-semibold transition ${
              activeTab === 'message'
                ? 'bg-neutral-900 dark:bg-neutral-100 text-white dark:text-neutral-900 shadow-sm'
                : 'text-neutral-500 hover:bg-neutral-100 dark:hover:bg-neutral-800'
            }`}
          >
            <MessageSquare className="w-3.5 h-3.5" />
            <span>Запрошення</span>
          </button>
        </div>

        {/* Tab 1: QR Code */}
        {activeTab === 'qr' && (
          <div className="p-6 space-y-4 text-center">
            {qrError ? (
              <div className="p-4 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-700 dark:text-amber-400 text-xs">
                {qrError}
              </div>
            ) : qrDataUrl ? (
              <div className="flex flex-col items-center">
                <div className="p-3 bg-white rounded-2xl shadow-sm border border-neutral-200 dark:border-neutral-700">
                  <img
                    src={qrDataUrl}
                    alt={`QR code for ${trip.name}`}
                    className="w-52 h-52 object-contain rounded-lg"
                  />
                </div>
                <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-3 font-medium">
                  📷 Наведіть камеру смартфона, щоб відкрити на телефоні
                </p>
                <button
                  type="button"
                  onClick={handleDownloadQr}
                  className="mt-2.5 inline-flex items-center gap-1.5 text-xs text-neutral-600 dark:text-neutral-300 hover:text-accent font-medium py-1 px-3 rounded-lg hover:bg-neutral-100 dark:hover:bg-neutral-800 transition"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Завантажити QR як картинку</span>
                </button>
              </div>
            ) : (
              <div className="py-12 text-xs text-neutral-400">Генерація QR-коду...</div>
            )}
          </div>
        )}

        {/* Tab 2: Direct Link */}
        {activeTab === 'link' && (
          <div className="p-6 space-y-4">
            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300">
                Пряме посилання на подорож
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  readOnly
                  value={shareUrl}
                  onClick={(e) => (e.target as HTMLInputElement).select()}
                  className="flex-1 px-3 py-2 rounded-xl border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-800/80 text-xs font-mono font-medium truncate"
                />
                <button
                  type="button"
                  onClick={handleCopyLink}
                  className="px-4 py-2 rounded-xl text-xs font-semibold btn-accent transition flex items-center gap-1.5 shrink-0 shadow-sm"
                >
                  {copiedLink ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedLink ? 'Скопійовано!' : 'Копіювати'}</span>
                </button>
              </div>
            </div>

            {/* Quick Share Buttons */}
            <div className="pt-1 flex gap-2">
              <a
                href={telegramUrl}
                target="_blank"
                rel="noreferrer"
                className="flex-1 py-2.5 px-3 rounded-xl bg-sky-500 hover:bg-sky-600 text-white text-xs font-semibold transition flex items-center justify-center gap-1.5 shadow-sm"
              >
                <Send className="w-3.5 h-3.5" />
                <span>Надіслати в Telegram</span>
              </a>
            </div>
          </div>
        )}

        {/* Tab 3: Invitation text message */}
        {activeTab === 'message' && (
          <div className="p-6 space-y-3">
            <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300">
              Готовий текст для надсилання в чат компанії:
            </label>
            <div className="p-3 rounded-xl bg-neutral-50 dark:bg-neutral-800/60 border border-neutral-200/80 dark:border-neutral-700 text-xs font-medium leading-relaxed whitespace-pre-line text-neutral-700 dark:text-neutral-300 max-h-48 overflow-y-auto">
              {invitationMessage}
            </div>
            <button
              type="button"
              onClick={handleCopyMessage}
              className="w-full py-2.5 rounded-xl text-xs font-semibold btn-accent transition flex items-center justify-center gap-1.5 shadow-sm"
            >
              {copiedMessage ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copiedMessage ? 'Текст скопійовано!' : 'Скопіювати текст для Viber / Signal / WhatsApp'}</span>
            </button>
          </div>
        )}

        {/* Privacy switches */}
        <div className="px-6 py-3 bg-neutral-50 dark:bg-neutral-800/40 border-t border-neutral-200 dark:border-neutral-800 space-y-2">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
            Налаштування приватності посилання
          </div>
          <label className="flex items-center gap-2 text-xs text-neutral-700 dark:text-neutral-300 cursor-pointer">
            <input
              type="checkbox"
              checked={includePaymentDetails}
              onChange={(e) => setIncludePaymentDetails(e.target.checked)}
              className="rounded border-neutral-300 dark:border-neutral-600 text-neutral-900 focus:ring-0"
            />
            <span>Включати номери карток, IBAN і посилання на оплату</span>
          </label>
          <label className="flex items-center gap-2 text-xs text-neutral-700 dark:text-neutral-300 cursor-pointer">
            <input
              type="checkbox"
              checked={includeVault}
              onChange={(e) => setIncludeVault(e.target.checked)}
              className="rounded border-neutral-300 dark:border-neutral-600 text-neutral-900 focus:ring-0"
            />
            <span>Включати документи та Wi-Fi паролі із Сейфу</span>
          </label>
        </div>

        {/* Security & Offline note footer */}
        <div className="px-6 py-3.5 bg-neutral-50 dark:bg-neutral-800/40 border-t border-neutral-200 dark:border-neutral-800 flex items-start gap-2 text-[11px] text-neutral-500 dark:text-neutral-400 leading-normal">
          <ShieldCheck className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
          <span>
            За замовчуванням картки, IBAN і сейф приховані. Дані передаються напряму в URL без збереження на сторонньому сервері.
          </span>
        </div>
      </div>
    </div>
  );
}
