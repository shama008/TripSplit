import React, { useState, useEffect } from 'react';
import { Participant, Trip } from '../../domain/types';
import {
  X,
  Users,
  UserPlus,
  Trash2,
  Edit2,
  Check,
  CreditCard,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  UserCheck,
  Loader2,
  Search,
  Star,
} from 'lucide-react';
import {
  formatCardNumber,
  POPULAR_BANKS,
  getBankConfig,
} from '../../domain/calculator/paymentHelper';
import { sanitizeExternalUrl } from '../../lib/sanitize';
import { useToast } from '../../context/ToastContext';
import { useAuth } from '../../context/AuthContext';
import { getFriendsList, FriendProfile } from '../../domain/friendsService';

interface ManageParticipantsModalProps {
  isOpen: boolean;
  onClose: () => void;
  trip: Trip;
  activeParticipantId?: string;
  onSelectActiveParticipant?: (id: string) => void;
  onUpdateName: (id: string, newName: string) => void;
  onAddParticipant: (
    input: string | (Omit<Participant, 'id' | 'avatarColor'> & { avatarColor?: string })
  ) => void;
  onRemoveParticipant: (id: string) => { removed: boolean; reason?: string } | void;
  onUpdatePaymentDetails?: (
    id: string,
    details: { cardNumber?: string; bankName?: string; paymentLink?: string; iban?: string }
  ) => void;
}

export function ManageParticipantsModal({
  isOpen,
  onClose,
  trip,
  activeParticipantId,
  onSelectActiveParticipant,
  onUpdateName,
  onAddParticipant,
  onRemoveParticipant,
  onUpdatePaymentDetails,
}: ManageParticipantsModalProps) {
  const { user } = useAuth();
  const { confirmAction, showToast } = useToast();

  const [newName, setNewName] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editNameValue, setEditNameValue] = useState('');

  // Payment details accordion state
  const [paymentExpandedId, setPaymentExpandedId] = useState<string | null>(null);
  const [editCardNumber, setEditCardNumber] = useState('');
  const [editBankName, setEditBankName] = useState('');
  const [editPaymentLink, setEditPaymentLink] = useState('');

  // Friends picker
  const [showFriendsPicker, setShowFriendsPicker] = useState(false);
  const [friends, setFriends] = useState<FriendProfile[]>([]);
  const [loadingFriends, setLoadingFriends] = useState(false);
  const [friendSearch, setFriendSearch] = useState('');

  useEffect(() => {
    if (isOpen && showFriendsPicker && user) {
      setLoadingFriends(true);
      getFriendsList(user.id).then((list) => {
        setFriends(list);
        setLoadingFriends(false);
      });
    }
  }, [isOpen, showFriendsPicker, user]);

  if (!isOpen) return null;

  const handleStartEdit = (id: string, currentName: string) => {
    setEditingId(id);
    setEditNameValue(currentName);
  };

  const handleSaveEdit = (id: string) => {
    if (editNameValue.trim()) {
      onUpdateName(id, editNameValue.trim());
    }
    setEditingId(null);
  };

  const handleTogglePaymentDetails = (id: string) => {
    if (paymentExpandedId === id) {
      setPaymentExpandedId(null);
    } else {
      const p = trip.participants.find((item) => item.id === id);
      setPaymentExpandedId(id);
      setEditCardNumber(p?.cardNumber ? formatCardNumber(p.cardNumber) : '');
      setEditBankName(p?.bankName || 'Monobank');
      setEditPaymentLink(p?.paymentLink || '');
    }
  };

  const handleSavePaymentDetails = (id: string) => {
    const trimmedLink = editPaymentLink.trim();
    const safeLink = trimmedLink ? sanitizeExternalUrl(trimmedLink) : undefined;
    if (trimmedLink && !safeLink) {
      showToast('Некоректне посилання оплати — дозволено лише https:// або http://', 'warning');
      return;
    }
    if (onUpdatePaymentDetails) {
      onUpdatePaymentDetails(id, {
        cardNumber: editCardNumber.trim() || undefined,
        bankName: editBankName.trim() || undefined,
        paymentLink: safeLink || undefined,
      });
      showToast('Реквізити оновлено', 'success');
    }
    setPaymentExpandedId(null);
  };

  const handleAddSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    onAddParticipant(newName.trim());
    setNewName('');
  };

  // Перевіряємо чи друг вже в поїздці
  const existingNames = new Set(trip.participants.map((p) => p.name.toLowerCase()));

  const handleInviteFriend = (friend: FriendProfile) => {
    if (existingNames.has(friend.fullName.toLowerCase())) return;
    onAddParticipant({
      userId: friend.id,
      name: friend.fullName,
      avatarColor: friend.avatarColor,
      bankName: friend.bankName,
      cardNumber: friend.cardNumber,
      paymentLink: friend.paymentLink,
      iban: friend.iban,
    });
    showToast(`${friend.fullName} додано до поїздки`, 'success');
    setShowFriendsPicker(false);
    setFriendSearch('');
  };

  const filteredFriends = friends.filter((f) => {
    const q = friendSearch.toLowerCase();
    return (
      f.fullName.toLowerCase().includes(q) ||
      f.username.toLowerCase().includes(q)
    );
  });

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label="Компанія та реквізити"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="bg-white dark:bg-neutral-900 rounded-xl max-w-lg w-full shadow-lg border border-neutral-200 dark:border-neutral-800 overflow-hidden my-8">
        {/* Header */}
        <div className="px-6 py-4 border-b border-neutral-200 dark:border-neutral-800 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <Users className="w-5 h-5 text-neutral-500 dark:text-neutral-400" />
            <div>
              <h3 className="font-semibold text-neutral-900 dark:text-neutral-100 text-base">
                Учасники подорожі та реквізити
              </h3>
              <p className="text-xs text-neutral-500 dark:text-neutral-400">
                Імена, картки для розрахунку та посилання на Monobank
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-neutral-400 hover:text-neutral-600 dark:hover:text-neutral-300 p-1 rounded-lg transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 space-y-5">
          {/* Add New Participant: ручне поле + кнопка «З друзів» */}
          <div className="space-y-2">
            <form onSubmit={handleAddSubmit} className="flex gap-2">
              <input
                type="text"
                placeholder="Ім'я нового учасника"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                className="flex-1 px-3.5 py-2.5 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-neutral-900 dark:text-neutral-100 text-xs sm:text-sm font-medium focus:outline-none focus:ring-2 focus:ring-neutral-900/10 dark:focus:ring-neutral-100/10 focus:border-neutral-400 transition"
              />
              <button
                type="submit"
                disabled={!newName.trim()}
                className="px-4 py-2.5 rounded-lg text-xs font-semibold bg-neutral-900 dark:bg-neutral-100 hover:bg-neutral-800 dark:hover:bg-neutral-200 disabled:opacity-50 text-white dark:text-neutral-900 transition flex items-center gap-1.5 shadow-sm shrink-0"
              >
                <UserPlus className="w-4 h-4" />
                <span>Додати</span>
              </button>
            </form>

            {/* Запросити з друзів — тільки якщо авторизований */}
            {user && (
              <button
                type="button"
                onClick={() => setShowFriendsPicker((v) => !v)}
                className={`w-full flex items-center justify-center gap-2 py-2 rounded-lg text-xs font-semibold border transition ${
                  showFriendsPicker
                    ? 'bg-neutral-900 dark:bg-white text-white dark:text-neutral-900 border-neutral-900 dark:border-white'
                    : 'bg-neutral-50 dark:bg-neutral-800 text-neutral-700 dark:text-neutral-300 border-neutral-200 dark:border-neutral-700 hover:bg-neutral-100 dark:hover:bg-neutral-700'
                }`}
              >
                <Users className="w-3.5 h-3.5" />
                Запросити з друзів
                {showFriendsPicker ? (
                  <ChevronUp className="w-3.5 h-3.5" />
                ) : (
                  <ChevronDown className="w-3.5 h-3.5" />
                )}
              </button>
            )}

            {/* Friends Picker Panel */}
            {showFriendsPicker && user && (
              <div className="rounded-xl border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-800/60 overflow-hidden">
                <div className="p-3 border-b border-neutral-200 dark:border-neutral-700">
                  <div className="relative">
                    <Search className="w-3.5 h-3.5 text-neutral-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={friendSearch}
                      onChange={(e) => setFriendSearch(e.target.value)}
                      placeholder="Пошук серед друзів..."
                      className="w-full pl-8 pr-3 py-2 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-xs focus:outline-none focus:ring-1 focus:ring-neutral-900 dark:focus:ring-white transition"
                    />
                  </div>
                </div>

                <div className="max-h-48 overflow-y-auto">
                  {loadingFriends ? (
                    <div className="flex justify-center py-6">
                      <Loader2 className="w-5 h-5 animate-spin text-neutral-400" />
                    </div>
                  ) : filteredFriends.length === 0 ? (
                    <div className="text-center py-6">
                      <Users className="w-7 h-7 text-neutral-300 dark:text-neutral-600 mx-auto mb-1.5" />
                      <p className="text-xs text-neutral-500 dark:text-neutral-400">
                        {friends.length === 0
                          ? 'Список друзів порожній'
                          : 'Нікого не знайдено'}
                      </p>
                    </div>
                  ) : (
                    filteredFriends.map((friend) => {
                      const alreadyIn = existingNames.has(friend.fullName.toLowerCase());
                      return (
                        <button
                          key={friend.id}
                          type="button"
                          disabled={alreadyIn}
                          onClick={() => handleInviteFriend(friend)}
                          className={`w-full flex items-center gap-3 px-3 py-2.5 text-left transition border-b border-neutral-100 dark:border-neutral-700 last:border-0 ${
                            alreadyIn
                              ? 'opacity-50 cursor-not-allowed'
                              : 'hover:bg-white dark:hover:bg-neutral-800'
                          }`}
                        >
                          <div
                            className="w-7 h-7 rounded-full flex items-center justify-center text-white text-xs font-bold shrink-0"
                            style={{ backgroundColor: friend.avatarColor }}
                          >
                            {friend.fullName.charAt(0).toUpperCase()}
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-xs font-semibold text-neutral-900 dark:text-neutral-100 truncate">
                              {friend.fullName}
                            </p>
                            <p className="text-[11px] text-neutral-500 dark:text-neutral-400 font-mono-num">
                              @{friend.username}
                            </p>
                          </div>
                          {alreadyIn ? (
                            <span className="flex items-center gap-1 text-[10px] font-medium text-emerald-600 dark:text-emerald-400 shrink-0">
                              <UserCheck className="w-3 h-3" /> В поїздці
                            </span>
                          ) : (
                            <span className="flex items-center gap-1 text-[10px] font-medium text-neutral-500 dark:text-neutral-400 shrink-0">
                              <UserPlus className="w-3 h-3" /> Додати
                            </span>
                          )}
                        </button>
                      );
                    })
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Current Participants List */}
          <div className="space-y-2.5 max-h-[55vh] overflow-y-auto pr-1">
            <label className="block text-xs font-semibold text-neutral-500 dark:text-neutral-400 uppercase tracking-wider mb-2">
              Учасники в поїздці ({trip.participants.length})
            </label>

            {trip.participants.map((p) => {
              const isEditing = editingId === p.id;
              const isPaymentOpen = paymentExpandedId === p.id;
              const bankCfg = getBankConfig(p.bankName);

              return (
                <div
                  key={p.id}
                  className="rounded-lg border border-neutral-200 dark:border-neutral-700 bg-neutral-50/50 dark:bg-neutral-800/40 overflow-hidden transition"
                >
                  <div className="p-3 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0 flex-1">
                      <div
                        className="w-7 h-7 rounded-full text-white text-xs font-bold flex items-center justify-center shrink-0 shadow-sm"
                        style={{ backgroundColor: p.avatarColor }}
                      >
                        {p.name[0]}
                      </div>

                      {isEditing ? (
                        <div className="flex items-center gap-1.5 flex-1">
                          <input
                            type="text"
                            value={editNameValue}
                            onChange={(e) => setEditNameValue(e.target.value)}
                            onKeyDown={(e) => e.key === 'Enter' && handleSaveEdit(p.id)}
                            autoFocus
                            className="w-full px-2.5 py-1 text-xs font-semibold rounded-lg border border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 bg-white dark:bg-neutral-700 text-neutral-900 dark:text-neutral-100 transition"
                          />
                          <button
                            type="button"
                            onClick={() => handleSaveEdit(p.id)}
                            className="p-1 rounded-lg bg-emerald-600 text-white hover:bg-emerald-700 transition"
                            title="Зберегти ім'я"
                          >
                            <Check className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ) : (
                        <div className="min-w-0">
                          <span className="font-semibold text-neutral-900 dark:text-neutral-100 text-xs sm:text-sm block truncate">
                            {p.name}
                          </span>
                          {p.cardNumber ? (
                            <span className="inline-flex items-center gap-1.5 mt-0.5 text-[11px] font-mono-num text-neutral-500 dark:text-neutral-400">
                              <span
                                className={`px-1.5 py-0.2 rounded text-[10px] font-medium border ${bankCfg.badgeBg} ${bankCfg.badgeText} ${bankCfg.badgeBorder}`}
                              >
                                {p.bankName || 'Картка'}
                              </span>
                              <span>{formatCardNumber(p.cardNumber)}</span>
                            </span>
                          ) : (
                            <span className="text-[11px] text-neutral-400 dark:text-neutral-500 italic">
                              Реквізити не вказані
                            </span>
                          )}
                        </div>
                      )}
                    </div>

                    {!isEditing && (
                      <div className="flex items-center gap-1 shrink-0">
                        {onSelectActiveParticipant && (
                          <button
                            type="button"
                            onClick={() => {
                              onSelectActiveParticipant(p.id);
                              showToast(`Активний профіль у поїздці: ${p.name}`, 'info');
                            }}
                            className={`p-1.5 rounded-lg text-xs font-medium transition flex items-center gap-1 border ${
                              activeParticipantId === p.id
                                ? 'bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-800'
                                : 'bg-white dark:bg-neutral-800 text-neutral-400 hover:text-amber-600 border-neutral-200 dark:border-neutral-700'
                            }`}
                            title={activeParticipantId === p.id ? 'Обрано як «Це я»' : 'Позначити як «Це я»'}
                          >
                            <Star className={`w-3.5 h-3.5 ${activeParticipantId === p.id ? 'fill-amber-400 text-amber-500' : ''}`} />
                            {activeParticipantId === p.id && <span className="text-[10px] font-bold">Я</span>}
                          </button>
                        )}

                        {/* Toggle Payment Details Button */}
                        <button
                          type="button"
                          onClick={() => handleTogglePaymentDetails(p.id)}
                          className={`p-1.5 rounded-lg text-xs font-medium transition flex items-center gap-1 border ${
                            p.cardNumber
                              ? 'bg-neutral-100 dark:bg-neutral-700/60 text-neutral-700 dark:text-neutral-300 border-neutral-200 dark:border-neutral-600'
                              : 'bg-white dark:bg-neutral-800 text-neutral-500 dark:text-neutral-400 border-neutral-200 dark:border-neutral-700 hover:border-neutral-300'
                          }`}
                          title="Налаштувати картку та реквізити"
                        >
                          <CreditCard className="w-3.5 h-3.5 text-neutral-500" />
                          <span className="hidden sm:inline text-[11px]">
                            {p.cardNumber ? 'Картка' : '+ Картка'}
                          </span>
                          {isPaymentOpen ? (
                            <ChevronUp className="w-3 h-3 text-neutral-400" />
                          ) : (
                            <ChevronDown className="w-3 h-3 text-neutral-400" />
                          )}
                        </button>

                        <button
                          type="button"
                          onClick={() => handleStartEdit(p.id, p.name)}
                          className="p-1.5 text-neutral-400 dark:text-neutral-500 hover:text-neutral-700 dark:hover:text-neutral-300 rounded-lg hover:bg-white dark:hover:bg-neutral-700 transition"
                          title="Змінити ім'я"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>

                        <button
                          type="button"
                          onClick={async () => {
                            const ok = await confirmAction({
                              title: 'Видалити учасника?',
                              message: `Видалити "${p.name}" зі списку учасників подорожі?`,
                              confirmLabel: 'Видалити',
                              destructive: true,
                            });
                            if (!ok) return;
                            const res = onRemoveParticipant(p.id);
                            if (res && !res.removed) {
                              showToast(res.reason || 'Неможливо видалити учасника', 'error');
                            }
                          }}
                          className="p-1.5 text-neutral-400 dark:text-neutral-500 hover:text-rose-600 dark:hover:text-rose-400 rounded-lg hover:bg-white dark:hover:bg-neutral-700 transition"
                          title="Видалити"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    )}
                  </div>

                  {/* Payment Details Drawer */}
                  {isPaymentOpen && (
                    <div className="p-3.5 border-t border-neutral-200/80 dark:border-neutral-700 bg-white dark:bg-neutral-900 space-y-3 animate-fade-in-up">
                      <div>
                        <label className="block text-[11px] font-semibold text-neutral-600 dark:text-neutral-400 mb-1">
                          Банк або платіжний сервіс
                        </label>
                        <div className="flex flex-wrap gap-1.5 mb-2">
                          {POPULAR_BANKS.map((bank) => (
                            <button
                              key={bank.name}
                              type="button"
                              onClick={() => setEditBankName(bank.name)}
                              className={`px-2 py-1 rounded text-xs font-semibold transition border ${
                                editBankName.toLowerCase() === bank.name.toLowerCase()
                                  ? 'bg-neutral-900 text-white dark:bg-white dark:text-neutral-950 border-neutral-900 dark:border-white shadow-sm'
                                  : 'bg-neutral-100 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-400 border-neutral-200 dark:border-neutral-700 hover:bg-neutral-200'
                              }`}
                            >
                              {bank.name}
                            </button>
                          ))}
                        </div>
                        <input
                          type="text"
                          placeholder="Інша назва банку (якщо немає у списку)"
                          value={editBankName}
                          onChange={(e) => setEditBankName(e.target.value)}
                          className="w-full px-3 py-1.5 text-xs rounded-lg border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-800 text-neutral-900 dark:text-neutral-100 font-medium focus:outline-none focus:ring-1 focus:ring-neutral-900"
                        />
                      </div>

                      <div>
                        <label className="block text-[11px] font-semibold text-neutral-600 dark:text-neutral-400 mb-1">
                          Номер картки для переказів (16 цифр або IBAN)
                        </label>
                        <input
                          type="text"
                          placeholder="4441 1144 8920 3110"
                          value={editCardNumber}
                          onChange={(e) => setEditCardNumber(formatCardNumber(e.target.value))}
                          className="w-full px-3 py-1.5 text-xs font-mono-num font-semibold rounded-lg border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-800 text-neutral-900 dark:text-neutral-100 focus:outline-none focus:ring-1 focus:ring-neutral-900"
                        />
                      </div>

                      <div>
                        <label className="block text-[11px] font-semibold text-neutral-600 dark:text-neutral-400 mb-1 flex items-center justify-between">
                          <span>Посилання на банку або Monobank Pay (необов'язково)</span>
                          {sanitizeExternalUrl(editPaymentLink) && (
                            <a
                              href={sanitizeExternalUrl(editPaymentLink) || undefined}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-[10px] text-accent hover:underline flex items-center gap-0.5"
                            >
                              Перевірити лінк <ExternalLink className="w-2.5 h-2.5" />
                            </a>
                          )}
                        </label>
                        <input
                          type="url"
                          placeholder="https://send.monobank.ua/jar/..."
                          value={editPaymentLink}
                          onChange={(e) => setEditPaymentLink(e.target.value)}
                          className="w-full px-3 py-1.5 text-xs rounded-lg border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-800 text-neutral-900 dark:text-neutral-100 focus:outline-none focus:ring-1 focus:ring-neutral-900"
                        />
                      </div>

                      <div className="flex justify-end gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() => setPaymentExpandedId(null)}
                          className="px-3 py-1.5 text-xs font-semibold text-neutral-500 hover:text-neutral-800 dark:hover:text-neutral-200"
                        >
                          Скасувати
                        </button>
                        <button
                          type="button"
                          onClick={() => handleSavePaymentDetails(p.id)}
                          className="px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-neutral-900 dark:bg-neutral-100 text-white dark:text-neutral-900 hover:bg-neutral-800 transition"
                        >
                          Зберегти реквізити
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          <div className="pt-3 border-t border-neutral-100 dark:border-neutral-800 flex justify-end">
            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2 rounded-lg text-xs font-semibold bg-neutral-900 dark:bg-neutral-100 hover:bg-neutral-800 dark:hover:bg-neutral-200 text-white dark:text-neutral-900 transition"
            >
              Готово
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

