/**
 * UserProfileModal — особистий кабінет користувача.
 *
 * Дозволяє переглядати та редагувати:
 * - Повне ім'я, аватар-колір, біо
 * - Банківські реквізити (банк, карта, посилання для оплати, IBAN)
 *
 * Для виходу з акаунту — кнопка "Вийти" внизу.
 */

import React, { useState, useEffect } from 'react';
import {
  X,
  User,
  CreditCard,
  Link2,
  Save,
  LogOut,
  Loader2,
  CheckCircle,
  AlertCircle,
  AtSign,
  Mail,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { formatCardNumber } from '../../domain/calculator/paymentHelper';
import { sanitizeExternalUrl } from '../../lib/sanitize';

interface UserProfileModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const AVATAR_COLORS = [
  '#10b981', '#3b82f6', '#8b5cf6', '#f59e0b',
  '#ef4444', '#ec4899', '#14b8a6', '#f97316',
  '#6366f1', '#84cc16',
];

export function UserProfileModal({ isOpen, onClose }: UserProfileModalProps) {
  const { user, updateProfile, signOut } = useAuth();

  const [fullName, setFullName] = useState('');
  const [avatarColor, setAvatarColor] = useState('#10b981');
  const [bio, setBio] = useState('');
  const [bankName, setBankName] = useState('');
  const [cardNumber, setCardNumber] = useState('');
  const [paymentLink, setPaymentLink] = useState('');
  const [iban, setIban] = useState('');

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  // Заповнюємо форму поточними даними
  useEffect(() => {
    if (user) {
      setFullName(user.fullName);
      setAvatarColor(user.avatarColor);
      setBio(user.bio ?? '');
      setBankName(user.bankName ?? '');
      setCardNumber(user.cardNumber ? formatCardNumber(user.cardNumber) : '');
      setPaymentLink(user.paymentLink ?? '');
      setIban(user.iban ?? '');
      setError(null);
      setSuccess(false);
    }
  }, [user, isOpen]);

  if (!isOpen || !user) return null;

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim()) {
      setError("Ім'я не може бути порожнім");
      return;
    }
    const trimmedLink = paymentLink.trim();
    const safeLink = trimmedLink ? sanitizeExternalUrl(trimmedLink) : undefined;
    if (trimmedLink && !safeLink) {
      setError('Посилання на оплату має починатися з https:// або http://');
      return;
    }
    setLoading(true);
    setError(null);
    setSuccess(false);

    const result = await updateProfile({
      fullName: fullName.trim(),
      avatarColor,
      bio: bio.trim() || undefined,
      bankName: bankName.trim() || undefined,
      cardNumber: cardNumber.trim() || undefined,
      paymentLink: safeLink || undefined,
      iban: iban.trim() || undefined,
    });

    setLoading(false);
    if (result.error) {
      setError(result.error);
    } else {
      setSuccess(true);
      setTimeout(() => setSuccess(false), 2500);
    }
  };

  const handleSignOut = async () => {
    await signOut();
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Мій кабінет"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="bg-white dark:bg-neutral-900 rounded-2xl max-w-lg w-full border border-neutral-200 dark:border-neutral-800 shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="flex items-center justify-between p-5 border-b border-neutral-200 dark:border-neutral-800 bg-neutral-50/50 dark:bg-neutral-900/50 shrink-0">
          <div className="flex items-center gap-3">
            <div
              className="w-9 h-9 rounded-full flex items-center justify-center text-white font-bold text-sm shadow-sm"
              style={{ backgroundColor: avatarColor }}
            >
              {fullName.charAt(0).toUpperCase() || user.fullName.charAt(0).toUpperCase()}
            </div>
            <div>
              <h3 className="font-bold text-neutral-900 dark:text-neutral-100 text-base">
                Мій кабінет
              </h3>
              <p className="text-xs text-neutral-500 dark:text-neutral-400 font-mono-num">
                @{user.username}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-neutral-400 hover:text-neutral-700 dark:hover:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <form onSubmit={handleSave} className="overflow-y-auto flex-1">
          <div className="p-5 space-y-5">
            {/* Read-only info */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-neutral-500 dark:text-neutral-400 mb-1 flex items-center gap-1">
                  <AtSign className="w-3 h-3" /> Нікнейм
                </label>
                <div className="px-3 py-2 rounded-xl border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-800/60 text-sm font-mono-num text-neutral-500 dark:text-neutral-400 select-all">
                  @{user.username}
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-neutral-500 dark:text-neutral-400 mb-1 flex items-center gap-1">
                  <Mail className="w-3 h-3" /> Email
                </label>
                <div className="px-3 py-2 rounded-xl border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-800/60 text-sm text-neutral-500 dark:text-neutral-400 truncate select-all">
                  {user.email}
                </div>
              </div>
            </div>

            {/* Full Name */}
            <div>
              <label className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1 flex items-center gap-1">
                <User className="w-3 h-3" /> Повне ім'я
              </label>
              <input
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Ваше ім'я та прізвище"
                className="w-full px-3 py-2.5 rounded-xl border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-sm focus:outline-none focus:ring-2 focus:ring-neutral-900 dark:focus:ring-white transition"
              />
            </div>

            {/* Bio */}
            <div>
              <label className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1">
                Про себе <span className="text-neutral-400">(необов'язково)</span>
              </label>
              <textarea
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                placeholder="Пристрасний мандрівник, люблю гори..."
                rows={2}
                maxLength={200}
                className="w-full px-3 py-2.5 rounded-xl border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-sm focus:outline-none focus:ring-2 focus:ring-neutral-900 dark:focus:ring-white transition resize-none"
              />
            </div>

            {/* Avatar Color */}
            <div>
              <label className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-2">
                Колір аватару
              </label>
              <div className="flex flex-wrap gap-2">
                {AVATAR_COLORS.map((color) => (
                  <button
                    key={color}
                    type="button"
                    onClick={() => setAvatarColor(color)}
                    className={`w-7 h-7 rounded-full transition-transform ${avatarColor === color ? 'scale-125 ring-2 ring-offset-2 ring-neutral-900 dark:ring-white' : 'hover:scale-110'}`}
                    style={{ backgroundColor: color }}
                    title={color}
                  />
                ))}
              </div>
            </div>

            {/* Bank Details */}
            <div className="border-t border-neutral-100 dark:border-neutral-800 pt-4">
              <h4 className="text-xs font-semibold text-neutral-500 dark:text-neutral-400 uppercase tracking-wider mb-3 flex items-center gap-1.5">
                <CreditCard className="w-3.5 h-3.5" />
                Реквізити для розрахунків
              </h4>
              <div className="space-y-3">
                <div>
                  <label className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1">
                    Банк
                  </label>
                  <input
                    type="text"
                    value={bankName}
                    onChange={(e) => setBankName(e.target.value)}
                    placeholder="Monobank / Приват / ПУМБ"
                    className="w-full px-3 py-2 rounded-xl border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-sm focus:outline-none focus:ring-2 focus:ring-neutral-900 dark:focus:ring-white transition"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1">
                    Номер картки
                  </label>
                  <input
                    type="text"
                    value={cardNumber}
                    onChange={(e) => setCardNumber(formatCardNumber(e.target.value))}
                    placeholder="4441 1111 1111 1111"
                    className="w-full px-3 py-2 rounded-xl border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-sm font-mono-num focus:outline-none focus:ring-2 focus:ring-neutral-900 dark:focus:ring-white transition"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1 flex items-center gap-1">
                    <Link2 className="w-3 h-3" /> Посилання для оплати
                  </label>
                  <input
                    type="url"
                    value={paymentLink}
                    onChange={(e) => setPaymentLink(e.target.value)}
                    placeholder="https://send.monobank.ua/..."
                    className="w-full px-3 py-2 rounded-xl border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-sm focus:outline-none focus:ring-2 focus:ring-neutral-900 dark:focus:ring-white transition"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1">
                    IBAN
                  </label>
                  <input
                    type="text"
                    value={iban}
                    onChange={(e) => setIban(e.target.value.toUpperCase().replace(/\s/g, ''))}
                    placeholder="UA213204490001234..."
                    className="w-full px-3 py-2 rounded-xl border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-sm font-mono-num focus:outline-none focus:ring-2 focus:ring-neutral-900 dark:focus:ring-white transition"
                  />
                </div>
              </div>
            </div>

            {/* Error / Success */}
            {error && (
              <div className="flex items-start gap-2 p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs text-rose-700 dark:text-rose-400 font-medium">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}
            {success && (
              <div className="flex items-center gap-2 p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-xs text-emerald-700 dark:text-emerald-400 font-medium">
                <CheckCircle className="w-4 h-4 shrink-0" />
                <span>Збережено!</span>
              </div>
            )}
          </div>

          {/* Footer */}
          <div className="sticky bottom-0 bg-white/95 dark:bg-neutral-900/95 backdrop-blur-sm border-t border-neutral-100 dark:border-neutral-800 p-4 flex items-center gap-3">
            <button
              type="submit"
              disabled={loading}
              className="flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl text-sm font-semibold bg-neutral-900 hover:bg-neutral-800 dark:bg-white dark:hover:bg-neutral-100 text-white dark:text-neutral-900 transition shadow-sm disabled:opacity-60"
            >
              {loading ? (
                <><Loader2 className="w-4 h-4 animate-spin" /><span>Збереження...</span></>
              ) : (
                <><Save className="w-4 h-4" /><span>Зберегти зміни</span></>
              )}
            </button>
            <button
              type="button"
              onClick={handleSignOut}
              className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-sm font-medium text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-500/10 border border-rose-200/60 dark:border-rose-500/20 transition"
            >
              <LogOut className="w-4 h-4" />
              <span>Вийти</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

