import { useState, useMemo, useCallback } from 'react';
import { Trip, ParticipantSummary, SimplifiedDebt, Participant } from '../domain/types';
import { KittySummary } from '../domain/calculator/kittyEngine';
import { GroupKittyWidget } from './GroupKittyWidget';
import { LiveSettlementGraph } from './LiveSettlementGraph';
import { BalanceInspectorModal } from './modals/BalanceInspectorModal';
import { SettlementQrModal } from './modals/SettlementQrModal';
import { FeatureHintBanner } from './common/FeatureHintBanner';
import { GuideTabId } from '../domain/helpGuideData';
import {
  ArrowRight,
  CheckCircle2,
  ArrowRightLeft,
  Copy,
  Check,
  ExternalLink,
  CreditCard,
  X,
  QrCode,
  Eye,
  EyeOff,
  Receipt,
} from 'lucide-react';
import {
  formatCardNumber,
  cleanCardNumber,
  getBankConfig,
  POPULAR_BANKS,
} from '../domain/calculator/paymentHelper';
import { getCurrencySymbol } from '../domain/currencyRates';
import { copyToClipboard } from '../lib/clipboard';
import { sanitizeExternalUrl, getPaymentLinkLabel } from '../lib/sanitize';
import { useToast } from '../context/ToastContext';

interface SettlementsTabProps {
  trip: Trip;
  balances: Record<string, ParticipantSummary>;
  simplifiedDebts: SimplifiedDebt[];
  onSettleDebt: (fromId: string, toId: string, amount: number) => void;
  kittySummary: KittySummary;
  onEnableKitty: (amountPerPerson: number) => void;
  onAddKittyContribution: (amountPerPerson: number, notes?: string) => void;
  onToggleKitty?: (enabled: boolean) => void;
  onOpenAddExpense?: () => void;
  onUpdatePaymentDetails?: (
    id: string,
    details: { cardNumber?: string; bankName?: string; paymentLink?: string; iban?: string }
  ) => void;
  onOpenGuide?: (sectionId: GuideTabId) => void;
}

export function SettlementsTab({
  trip,
  balances,
  simplifiedDebts,
  onSettleDebt,
  kittySummary,
  onEnableKitty,
  onAddKittyContribution,
  onToggleKitty,
  onOpenAddExpense,
  onUpdatePaymentDetails,
  onOpenGuide,
}: SettlementsTabProps) {
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [inspectParticipantId, setInspectParticipantId] = useState<string | null>(null);
  const [qrDebt, setQrDebt] = useState<SimplifiedDebt | null>(null);
  const [privacyMode, setPrivacyMode] = useState(false);
  const { showToast } = useToast();
  const baseSymbol = getCurrencySymbol(trip.baseCurrency);

  const displayCard = (raw: string) => {
    const clean = cleanCardNumber(raw);
    if (privacyMode && clean.length >= 4) {
      return `•••• •••• •••• ${clean.slice(-4)}`;
    }
    return formatCardNumber(raw);
  };

  // Quick edit modal state for a participant's payment details
  const [editingParticipant, setEditingParticipant] = useState<Participant | null>(null);
  const [cardInput, setCardInput] = useState('');
  const [bankInput, setBankInput] = useState('Monobank');
  const [linkInput, setLinkInput] = useState('');

  const participantMap = useMemo(
    () => new Map(trip.participants.map((p) => [p.id, p])),
    [trip.participants]
  );

  const getParticipant = useCallback(
    (id: string) => participantMap.get(id),
    [participantMap]
  );

  const handleCopyCard = async (cardNum: string, debtKey: string) => {
    const rawNumber = cleanCardNumber(cardNum);
    const ok = await copyToClipboard(rawNumber);
    if (ok) {
      setCopiedId(debtKey);
      showToast('Номер картки скопійовано', 'success');
      setTimeout(() => setCopiedId(null), 2500);
    } else {
      showToast('Не вдалося скопіювати картку', 'error');
    }
  };

  const handleOpenAddCardModal = (participant: Participant) => {
    setEditingParticipant(participant);
    setCardInput(participant.cardNumber ? formatCardNumber(participant.cardNumber) : '');
    setBankInput(participant.bankName || 'Monobank');
    setLinkInput(participant.paymentLink || '');
  };

  const handleSavePaymentDetails = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingParticipant || !onUpdatePaymentDetails) return;
    const trimmedLink = linkInput.trim();
    const safeLink = trimmedLink ? sanitizeExternalUrl(trimmedLink) : undefined;
    if (trimmedLink && !safeLink) {
      showToast('Некоректне посилання оплати — дозволено лише https:// або http://', 'warning');
      return;
    }

    onUpdatePaymentDetails(editingParticipant.id, {
      cardNumber: cardInput.trim() || undefined,
      bankName: bankInput.trim() || undefined,
      paymentLink: safeLink || undefined,
    });
    showToast('Платіжні реквізити збережено', 'success');
    setEditingParticipant(null);
  };

  const isAllSettled = simplifiedDebts.length === 0;

  return (
    <div className="space-y-6">
      <FeatureHintBanner tabId="settlements" onOpenGuide={onOpenGuide} />

      {/* Group Kitty / Shared Fund Widget */}
      <GroupKittyWidget
        trip={trip}
        kittySummary={kittySummary}
        onEnableKitty={onEnableKitty}
        onAddContribution={onAddKittyContribution}
        onToggleKitty={onToggleKitty}
        onOpenAddExpense={onOpenAddExpense}
      />

      {/* Algorithm Explainer Banner */}
      <div className="card-theme p-6 rounded-xl border border-neutral-200 dark:border-neutral-800">
        <div className="max-w-2xl">
          <h2 className="text-xl sm:text-2xl font-bold text-neutral-900 dark:text-neutral-100 tracking-tight mb-2">
            Розумне погашення боргів
          </h2>
          <p className="text-neutral-500 dark:text-neutral-400 text-xs sm:text-sm leading-relaxed">
            Замість десятків заплутаних переказів між усіма друзями система обчислює чисті баланси 
            та зводить розрахунки до <strong>мінімальної кількості прямих транзакцій</strong> (не більше ніж N - 1).
          </p>
        </div>
      </div>

      {/* Participant Net Balances Grid */}
      <div className="bg-white dark:bg-neutral-900 rounded-xl border border-neutral-200 dark:border-neutral-800 shadow-sm p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
          <div>
            <h3 className="font-bold text-neutral-900 dark:text-neutral-100 text-base">
              Фінансовий баланс учасників
            </h3>
            <p className="text-[11px] text-neutral-400 mt-0.5">
              Натисніть на картку учасника, щоб побачити аудит чеків («Звідки сума»)
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setPrivacyMode((v) => !v)}
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition ${
                privacyMode
                  ? 'bg-neutral-900 dark:bg-white text-white dark:text-neutral-900 border-transparent'
                  : 'bg-neutral-50 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-300 border-neutral-200 dark:border-neutral-700'
              }`}
              title="Маскувати номери банківських карток"
            >
              {privacyMode ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
              <span>{privacyMode ? 'Картки приховано' : 'Приховати картки'}</span>
            </button>
            <span className="text-xs font-semibold text-neutral-400">Валюта: {trip.baseCurrency}</span>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {trip.participants.map((p) => {
            const summary = balances[p.id] || { totalPaid: 0, totalOwed: 0, netBalance: 0 };
            const isPositive = summary.netBalance > 0;
            const isZero = Math.abs(summary.netBalance) < 0.01;
            const bankCfg = getBankConfig(p.bankName);

            return (
              <div
                key={p.id}
                role="button"
                tabIndex={0}
                onClick={() => setInspectParticipantId(p.id)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    setInspectParticipantId(p.id);
                  }
                }}
                className="p-4 rounded-lg border border-neutral-200 dark:border-neutral-800 bg-neutral-50/50 dark:bg-neutral-800/40 hover:border-accent/60 hover:bg-neutral-100/50 dark:hover:bg-neutral-800/70 transition cursor-pointer flex flex-col justify-between group"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <div
                        className="w-7 h-7 rounded-full text-white text-xs font-bold flex items-center justify-center shrink-0 shadow-sm"
                        style={{ backgroundColor: p.avatarColor }}
                      >
                        {p.name[0]}
                      </div>
                      <span className="font-bold text-neutral-900 dark:text-neutral-100 text-sm truncate">
                        {p.name}
                      </span>
                    </div>

                    {/* Quick Card Status Pill */}
                    {p.cardNumber && (
                      <span
                        className={`text-[9px] font-mono-num font-semibold px-1.5 py-0.5 rounded border shrink-0 ${bankCfg.badgeBg} ${bankCfg.badgeText} ${bankCfg.badgeBorder}`}
                        title={p.cardNumber}
                      >
                        {p.bankName || 'Картка'}
                      </span>
                    )}
                  </div>

                  <div className="text-xs text-neutral-500 dark:text-neutral-400 space-y-1 mb-3">
                    <div className="flex justify-between">
                      <span>Сплатив усього:</span>
                      <strong className="text-neutral-700 dark:text-neutral-300 font-mono-num">
                        {Math.round(summary.totalPaid)} {baseSymbol}
                      </strong>
                    </div>
                    <div className="flex justify-between">
                      <span>Частка витрат:</span>
                      <strong className="text-neutral-700 dark:text-neutral-300 font-mono-num">
                        {Math.round(summary.totalOwed)} {baseSymbol}
                      </strong>
                    </div>
                  </div>
                </div>

                <div className="pt-2 border-t border-neutral-200/60 dark:border-neutral-800 flex items-center justify-between">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-neutral-400 flex items-center gap-1 group-hover:text-accent transition">
                    <Receipt className="w-3 h-3" />
                    Аудит:
                  </span>
                  <span
                    className={`font-bold font-mono-num text-sm ${
                      isZero
                        ? 'text-neutral-400'
                        : isPositive
                        ? 'text-emerald-600 dark:text-emerald-400'
                        : 'text-rose-600 dark:text-rose-400'
                    }`}
                  >
                    {isZero
                      ? '0.00'
                      : isPositive
                      ? `+${summary.netBalance.toFixed(2)}`
                      : `${summary.netBalance.toFixed(2)}`}{' '}
                    {baseSymbol}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Live Interactive Debt Graph */}
      <LiveSettlementGraph trip={trip} simplifiedDebts={simplifiedDebts} />

      {/* Optimized Transactions Cards with Quick Pay Hub */}
      <div className="bg-white dark:bg-neutral-900 rounded-xl border border-neutral-200 dark:border-neutral-800 shadow-sm p-5 sm:p-6">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="font-bold text-neutral-900 dark:text-neutral-100 text-base flex items-center gap-2">
              <ArrowRightLeft className="w-5 h-5 text-indigo-500" />
              Оптимальні перекази для закриття боргів
            </h3>
            <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5">
              Швидке копіювання картки або прямий перехід в Monobank / банківський застосунок
            </p>
          </div>
          <span className="text-xs font-bold bg-neutral-100 dark:bg-neutral-800 text-neutral-700 dark:text-neutral-300 px-2.5 py-1 rounded-full border border-neutral-200 dark:border-neutral-700">
            {simplifiedDebts.length} перекази
          </span>
        </div>

        {isAllSettled ? (
          <div className="text-center py-10 bg-emerald-50/50 dark:bg-emerald-950/20 rounded-lg border border-emerald-200/60 dark:border-emerald-800/40 p-6">
            <CheckCircle2 className="w-12 h-12 text-emerald-500 mx-auto mb-2" />
            <h4 className="font-bold text-neutral-900 dark:text-neutral-100 text-lg">
              Усі розрахунки повністю закрито!
            </h4>
            <p className="text-xs text-neutral-600 dark:text-neutral-400 mt-1 max-w-md mx-auto">
              Ніхто нікому нічого не винен. Баланс подорожі абсолютно ідеальний.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {simplifiedDebts.map((debt, index) => {
              const fromPerson = getParticipant(debt.fromParticipantId);
              const toPerson = getParticipant(debt.toParticipantId);
              const debtKey = `${debt.fromParticipantId}-${debt.toParticipantId}`;
              const isCopied = copiedId === debtKey;
              const bankCfg = getBankConfig(toPerson?.bankName);

              return (
                <div
                  key={index}
                  className="p-4 sm:p-5 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 hover:border-neutral-300 dark:hover:border-neutral-700 transition shadow-sm flex flex-col gap-3.5"
                >
                  {/* Top Row: Parties + Amount + Status Button */}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3.5">
                    <div className="flex items-center gap-3">
                      {/* Debtor */}
                      <div className="flex items-center gap-2">
                        <div
                          className="w-8 h-8 rounded-full text-white text-xs font-bold flex items-center justify-center shrink-0 shadow-sm"
                          style={{ backgroundColor: fromPerson?.avatarColor || '#64748b' }}
                        >
                          {(fromPerson?.name || '?')[0]}
                        </div>
                        <div>
                          <div className="font-bold text-neutral-900 dark:text-neutral-100 text-sm">
                            {fromPerson?.name || 'Учасник (архів)'}
                          </div>
                          <span className="text-[11px] text-rose-500 font-semibold">переказує</span>
                        </div>
                      </div>

                      <ArrowRight className="w-4 h-4 text-neutral-400 shrink-0" />

                      {/* Creditor */}
                      <div className="flex items-center gap-2">
                        <div
                          className="w-8 h-8 rounded-full text-white text-xs font-bold flex items-center justify-center shrink-0 shadow-sm"
                          style={{ backgroundColor: toPerson?.avatarColor || '#10b981' }}
                        >
                          {(toPerson?.name || '?')[0]}
                        </div>
                        <div>
                          <div className="font-bold text-neutral-900 dark:text-neutral-100 text-sm">
                            {toPerson?.name || 'Учасник (архів)'}
                          </div>
                          <span className="text-[11px] text-emerald-600 dark:text-emerald-400 font-semibold">отримує</span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center justify-between sm:justify-end gap-3.5 pt-2 sm:pt-0 border-t sm:border-t-0 border-neutral-100 dark:border-neutral-800">
                      <div className="text-left sm:text-right">
                        <div className="text-lg font-bold font-mono-num text-neutral-900 dark:text-neutral-100">
                          {debt.amount.toFixed(2)} {baseSymbol}
                        </div>
                        <span className="text-[10px] text-neutral-400 font-semibold uppercase">Прямий переказ</span>
                      </div>

                      <button
                        onClick={() => onSettleDebt(debt.fromParticipantId, debt.toParticipantId, debt.amount)}
                        className="px-3.5 py-2 rounded-lg text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 text-white transition shadow-sm flex items-center gap-1.5 shrink-0"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Позначити сплаченим
                      </button>
                    </div>
                  </div>

                  {/* Payment Requisition Hub Bar */}
                  <div className="pt-2.5 border-t border-neutral-100 dark:border-neutral-800/80 flex flex-wrap items-center justify-between gap-2.5 text-xs">
                    {toPerson?.cardNumber ? (
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-neutral-500 dark:text-neutral-400 text-[11px] font-medium">
                          Реквізити {toPerson.name}:
                        </span>

                        {/* Card Number Badge */}
                        <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-neutral-100 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 font-mono-num font-semibold text-neutral-800 dark:text-neutral-200">
                          <span
                            className={`px-1.5 py-0.2 rounded text-[9px] font-bold border ${bankCfg.badgeBg} ${bankCfg.badgeText} ${bankCfg.badgeBorder}`}
                          >
                            {toPerson.bankName || 'Картка'}
                          </span>
                          <span>{displayCard(toPerson.cardNumber)}</span>
                        </div>

                        {/* Copy Card Button */}
                        <button
                          type="button"
                          onClick={() => handleCopyCard(toPerson.cardNumber!, debtKey)}
                          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-semibold transition border ${
                            isCopied
                              ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400 border-emerald-300 dark:border-emerald-800'
                              : 'bg-white dark:bg-neutral-800 text-neutral-700 dark:text-neutral-300 border-neutral-200 dark:border-neutral-700 hover:bg-neutral-50 dark:hover:bg-neutral-700/60'
                          }`}
                        >
                          {isCopied ? (
                            <>
                              <Check className="w-3.5 h-3.5 text-emerald-600" />
                              <span>Скопійовано!</span>
                            </>
                          ) : (
                            <>
                              <Copy className="w-3.5 h-3.5 text-neutral-500" />
                              <span>Скопіювати картку</span>
                            </>
                          )}
                        </button>

                        {/* QR Payment Button */}
                        <button
                          type="button"
                          onClick={() => setQrDebt(debt)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-semibold bg-white dark:bg-neutral-800 text-neutral-700 dark:text-neutral-300 border border-neutral-200 dark:border-neutral-700 hover:bg-neutral-50 dark:hover:bg-neutral-700/60 transition"
                          title="Відкрити QR-код та призначення платежу"
                        >
                          <QrCode className="w-3.5 h-3.5 text-accent" />
                          <span>QR-оплата</span>
                        </button>

                        {/* Direct Pay Link (Monobank etc.) */}
                        {(() => {
                          const safePayUrl = sanitizeExternalUrl(toPerson.paymentLink);
                          if (!safePayUrl) return null;
                          return (
                            <a
                              href={safePayUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-semibold bg-neutral-900 text-white dark:bg-white dark:text-neutral-950 hover:bg-neutral-800 transition"
                            >
                              <span>{getPaymentLinkLabel(safePayUrl)}</span>
                              <ExternalLink className="w-3 h-3" />
                            </a>
                          );
                        })()}
                      </div>
                    ) : (
                      <div className="flex items-center gap-2">
                        <span className="text-[11px] text-neutral-400 dark:text-neutral-500 italic">
                          Картка {toPerson?.name} ще не додана
                        </span>
                        {toPerson && onUpdatePaymentDetails && (
                          <button
                            type="button"
                            onClick={() => handleOpenAddCardModal(toPerson)}
                            className="inline-flex items-center gap-1 text-[11px] font-semibold text-accent hover:underline"
                          >
                            <CreditCard className="w-3 h-3" />
                            <span>+ Вказати картку {toPerson.name}</span>
                          </button>
                        )}
                      </div>
                    )}

                    {/* Change / Manage details quick action */}
                    {toPerson && onUpdatePaymentDetails && toPerson.cardNumber && (
                      <button
                        type="button"
                        onClick={() => handleOpenAddCardModal(toPerson)}
                        className="text-[11px] text-neutral-400 hover:text-neutral-600 dark:hover:text-neutral-300 transition hover:underline ml-auto"
                      >
                        Змінити картку
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Quick Edit Card Modal */}
      {editingParticipant && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="bg-white dark:bg-neutral-900 rounded-xl max-w-sm w-full shadow-lg border border-neutral-200 dark:border-neutral-800 overflow-hidden animate-fade-in-up">
            <div className="px-5 py-3.5 border-b border-neutral-200 dark:border-neutral-800 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <CreditCard className="w-4 h-4 text-neutral-500" />
                <h4 className="font-semibold text-sm text-neutral-900 dark:text-neutral-100">
                  Реквізити для {editingParticipant.name}
                </h4>
              </div>
              <button
                onClick={() => setEditingParticipant(null)}
                className="text-neutral-400 hover:text-neutral-600 p-1"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSavePaymentDetails} className="p-5 space-y-3.5 text-xs">
              <div>
                <label className="block font-semibold text-neutral-600 dark:text-neutral-400 mb-1">
                  Банк
                </label>
                <div className="flex flex-wrap gap-1 mb-2">
                  {POPULAR_BANKS.map((b) => (
                    <button
                      key={b.name}
                      type="button"
                      onClick={() => setBankInput(b.name)}
                      className={`px-2 py-0.5 rounded text-[11px] font-semibold transition border ${
                        bankInput.toLowerCase() === b.name.toLowerCase()
                          ? 'bg-neutral-900 text-white dark:bg-white dark:text-neutral-900 border-neutral-900'
                          : 'bg-neutral-100 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-400 border-neutral-200 dark:border-neutral-700'
                      }`}
                    >
                      {b.name}
                    </button>
                  ))}
                </div>
                <input
                  type="text"
                  placeholder="Назва банку"
                  value={bankInput}
                  onChange={(e) => setBankInput(e.target.value)}
                  className="w-full px-3 py-1.5 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-800 text-neutral-900 dark:text-neutral-100 font-medium"
                />
              </div>

              <div>
                <label className="block font-semibold text-neutral-600 dark:text-neutral-400 mb-1">
                  Номер картки (16 цифр)
                </label>
                <input
                  type="text"
                  required
                  placeholder="4441 1144 8920 3110"
                  value={cardInput}
                  onChange={(e) => setCardInput(formatCardNumber(e.target.value))}
                  className="w-full px-3 py-1.5 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-800 text-neutral-900 dark:text-neutral-100 font-mono-num font-bold"
                />
              </div>

              <div>
                <label className="block font-semibold text-neutral-600 dark:text-neutral-400 mb-1">
                  Посилання на Monobank банку (опціонально)
                </label>
                <input
                  type="url"
                  placeholder="https://send.monobank.ua/jar/..."
                  value={linkInput}
                  onChange={(e) => setLinkInput(e.target.value)}
                  className="w-full px-3 py-1.5 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-800 text-neutral-900 dark:text-neutral-100 font-medium"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-neutral-100 dark:border-neutral-800">
                <button
                  type="button"
                  onClick={() => setEditingParticipant(null)}
                  className="px-3 py-1.5 rounded-lg font-semibold text-neutral-500 hover:text-neutral-800"
                >
                  Скасувати
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 rounded-lg font-semibold bg-neutral-900 dark:bg-neutral-100 text-white dark:text-neutral-900 hover:bg-neutral-800 transition"
                >
                  Зберегти
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      <BalanceInspectorModal
        isOpen={Boolean(inspectParticipantId)}
        onClose={() => setInspectParticipantId(null)}
        trip={trip}
        participantId={inspectParticipantId}
      />

      <SettlementQrModal
        isOpen={Boolean(qrDebt)}
        onClose={() => setQrDebt(null)}
        trip={trip}
        fromPerson={qrDebt ? getParticipant(qrDebt.fromParticipantId) : undefined}
        toPerson={qrDebt ? getParticipant(qrDebt.toParticipantId) : undefined}
        amount={qrDebt?.amount || 0}
      />
    </div>
  );
}
