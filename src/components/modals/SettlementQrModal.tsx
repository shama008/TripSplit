import { useState, useEffect, useMemo } from 'react';
import QRCode from 'qrcode';
import { Participant, Trip } from '../../domain/types';
import { getCurrencySymbol } from '../../domain/currencyRates';
import { cleanCardNumber, formatCardNumber } from '../../domain/calculator/paymentHelper';
import { sanitizeExternalUrl, getPaymentLinkLabel } from '../../lib/sanitize';
import { copyToClipboard } from '../../lib/clipboard';
import { useToast } from '../../context/ToastContext';
import { X, QrCode, Copy, Check, ExternalLink } from 'lucide-react';

interface SettlementQrModalProps {
  isOpen: boolean;
  onClose: () => void;
  trip: Trip;
  fromPerson?: Participant;
  toPerson?: Participant;
  amount: number;
}

export function SettlementQrModal({
  isOpen,
  onClose,
  trip,
  fromPerson,
  toPerson,
  amount,
}: SettlementQrModalProps) {
  const [qrDataUrl, setQrDataUrl] = useState('');
  const [copiedNote, setCopiedNote] = useState(false);
  const [copiedCard, setCopiedCard] = useState(false);
  const { showToast } = useToast();

  const symbol = getCurrencySymbol(trip.baseCurrency);
  const safePayUrl = sanitizeExternalUrl(toPerson?.paymentLink);
  const paymentComment = `TripSplit: ${trip.name} (${fromPerson?.name || 'Учасник'} -> ${toPerson?.name || 'Учасник'}) ${amount.toFixed(2)} ${trip.baseCurrency}`;

  const qrPayload = useMemo(() => {
    if (safePayUrl) return safePayUrl;
    if (toPerson?.iban && trip.baseCurrency === 'EUR') {
      // Standard European EPC QR format for instant EUR SEPA transfers
      return [
        'BCD',
        '002',
        '1',
        'SCT',
        '',
        toPerson.name.slice(0, 70),
        toPerson.iban.replace(/\s+/g, ''),
        `EUR${amount.toFixed(2)}`,
        '',
        '',
        paymentComment.slice(0, 140),
      ].join('\n');
    }
    return [
      `Отримувач: ${toPerson?.name || 'Учасник'}`,
      toPerson?.bankName ? `Банк: ${toPerson.bankName}` : '',
      toPerson?.cardNumber ? `Картка: ${cleanCardNumber(toPerson.cardNumber)}` : '',
      toPerson?.iban ? `IBAN: ${toPerson.iban}` : '',
      `Сума: ${amount.toFixed(2)} ${trip.baseCurrency}`,
      `Призначення: ${paymentComment}`,
    ]
      .filter(Boolean)
      .join('\n');
  }, [safePayUrl, toPerson, trip.baseCurrency, amount, paymentComment]);

  useEffect(() => {
    if (!isOpen) return;
    let mounted = true;
    QRCode.toDataURL(qrPayload, {
      width: 240,
      margin: 2,
      color: { dark: '#171717', light: '#ffffff' },
      errorCorrectionLevel: 'M',
    })
      .then((url) => {
        if (mounted) setQrDataUrl(url);
      })
      .catch(() => {
        if (mounted) setQrDataUrl('');
      });
    return () => {
      mounted = false;
    };
  }, [isOpen, qrPayload]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen || !toPerson) return null;

  const handleCopyComment = async () => {
    const ok = await copyToClipboard(paymentComment);
    if (ok) {
      setCopiedNote(true);
      showToast('Призначення платежу скопійовано', 'success');
      setTimeout(() => setCopiedNote(false), 2000);
    }
  };

  const handleCopyCard = async () => {
    if (!toPerson.cardNumber) return;
    const ok = await copyToClipboard(cleanCardNumber(toPerson.cardNumber));
    if (ok) {
      setCopiedCard(true);
      showToast('Номер картки скопійовано', 'success');
      setTimeout(() => setCopiedCard(false), 2000);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm overflow-y-auto animate-in fade-in duration-150"
      role="dialog"
      aria-modal="true"
      aria-label="QR-код для оплати боргу"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-white dark:bg-neutral-900 rounded-2xl max-w-sm w-full shadow-2xl border border-neutral-200 dark:border-neutral-800 overflow-hidden animate-in zoom-in-95 duration-150">
        <div className="px-5 py-4 border-b border-neutral-200 dark:border-neutral-800 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <QrCode className="w-4 h-4 text-accent" />
            <h3 className="font-bold text-sm text-neutral-900 dark:text-neutral-100">
              QR-оплата переказу
            </h3>
          </div>
          <button
            type="button"
            aria-label="Закрити вікно QR-оплати"
            onClick={onClose}
            className="text-neutral-400 hover:text-neutral-600 dark:hover:text-neutral-300 p-1 rounded-lg transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4 text-center">
          <div>
            <p className="text-xs text-neutral-500 dark:text-neutral-400">
              {fromPerson?.name || 'Учасник'} ➔ <strong className="text-neutral-900 dark:text-neutral-100">{toPerson.name}</strong>
            </p>
            <div className="text-2xl font-bold font-mono-num text-neutral-900 dark:text-neutral-100 mt-1">
              {amount.toFixed(2)} {symbol}
            </div>
          </div>

          <div className="p-3 bg-white rounded-2xl border border-neutral-200 inline-block shadow-sm">
            {qrDataUrl ? (
              <img
                src={qrDataUrl}
                alt="QR-код для переказу"
                className="w-48 h-48 object-contain"
              />
            ) : (
              <div className="w-48 h-48 flex items-center justify-center text-xs text-neutral-400">
                Генерація QR...
              </div>
            )}
          </div>

          <p className="text-[11px] text-neutral-500 dark:text-neutral-400 leading-relaxed">
            {safePayUrl
              ? 'Відскануйте камерою телефону для переходу на сторінку оплати.'
              : toPerson.iban && trip.baseCurrency === 'EUR'
              ? 'Стандартний SEPA / EPC QR-код для європейського банку.'
              : 'Містить картку, суму та готове призначення платежу.'}
          </p>

          <div className="space-y-2 text-left">
            <div className="p-2.5 rounded-xl bg-neutral-50 dark:bg-neutral-800/60 border border-neutral-200/80 dark:border-neutral-700 text-[11px] text-neutral-700 dark:text-neutral-300 flex items-center justify-between gap-2">
              <span className="truncate font-mono-num">{paymentComment}</span>
              <button
                type="button"
                onClick={handleCopyComment}
                className="px-2 py-1 rounded-md bg-white dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 text-[10px] font-semibold shrink-0 flex items-center gap-1"
              >
                {copiedNote ? <Check className="w-3 h-3 text-emerald-500" /> : <Copy className="w-3 h-3" />}
                <span>Призначення</span>
              </button>
            </div>

            {toPerson.cardNumber && (
              <button
                type="button"
                onClick={handleCopyCard}
                className="w-full py-2 px-3 rounded-xl border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 hover:bg-neutral-50 dark:hover:bg-neutral-700/60 text-xs font-semibold text-neutral-800 dark:text-neutral-200 flex items-center justify-center gap-1.5 transition"
              >
                {copiedCard ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                <span className="font-mono-num">Копіювати {formatCardNumber(toPerson.cardNumber)}</span>
              </button>
            )}

            {safePayUrl && (
              <a
                href={safePayUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full py-2 px-3 rounded-xl bg-neutral-900 dark:bg-white text-white dark:text-neutral-900 text-xs font-semibold flex items-center justify-center gap-1.5 hover:opacity-90 transition"
              >
                <span>{getPaymentLinkLabel(safePayUrl)}</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
