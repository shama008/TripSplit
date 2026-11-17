import React, { useState, useEffect } from 'react';
import {
  X,
  Hotel,
  Train,
  Wifi,
  Sparkles,
  Link as LinkIcon,
  ShieldAlert,
  Pin,
  Check,
} from 'lucide-react';
import { VaultCategory, VaultItem } from '../../domain/types';
import { VAULT_CATEGORIES } from '../../domain/vaultManager';

interface AddVaultItemModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (item: Omit<VaultItem, 'id' | 'tripId' | 'createdAt' | 'updatedAt'>) => void;
  editItem?: VaultItem | null;
}

export function AddVaultItemModal({
  isOpen,
  onClose,
  onSave,
  editItem,
}: AddVaultItemModalProps) {
  const [category, setCategory] = useState<VaultCategory>('lodging');
  const [title, setTitle] = useState('');
  const [provider, setProvider] = useState('');
  const [confirmationNumber, setConfirmationNumber] = useState('');
  const [accessCode, setAccessCode] = useState('');
  const [wifiNetwork, setWifiNetwork] = useState('');
  const [wifiPassword, setWifiPassword] = useState('');
  const [checkInTime, setCheckInTime] = useState('');
  const [checkOutTime, setCheckOutTime] = useState('');
  const [seatDetails, setSeatDetails] = useState('');
  const [address, setAddress] = useState('');
  const [url, setUrl] = useState('');
  const [contactPhone, setContactPhone] = useState('');
  const [notes, setNotes] = useState('');
  const [isPinned, setIsPinned] = useState(false);

  useEffect(() => {
    if (editItem) {
      setCategory(editItem.category);
      setTitle(editItem.title);
      setProvider(editItem.provider || '');
      setConfirmationNumber(editItem.confirmationNumber || '');
      setAccessCode(editItem.accessCode || '');
      setWifiNetwork(editItem.wifiNetwork || '');
      setWifiPassword(editItem.wifiPassword || '');
      setCheckInTime(editItem.checkInTime || '');
      setCheckOutTime(editItem.checkOutTime || '');
      setSeatDetails(editItem.seatDetails || '');
      setAddress(editItem.address || '');
      setUrl(editItem.url || '');
      setContactPhone(editItem.contactPhone || '');
      setNotes(editItem.notes || '');
      setIsPinned(editItem.isPinned || false);
    } else {
      setCategory('lodging');
      setTitle('');
      setProvider('');
      setConfirmationNumber('');
      setAccessCode('');
      setWifiNetwork('');
      setWifiPassword('');
      setCheckInTime('');
      setCheckOutTime('');
      setSeatDetails('');
      setAddress('');
      setUrl('');
      setContactPhone('');
      setNotes('');
      setIsPinned(false);
    }
  }, [editItem, isOpen]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;

    onSave({
      title: title.trim(),
      category,
      provider: provider.trim() || undefined,
      confirmationNumber: confirmationNumber.trim() || undefined,
      accessCode: accessCode.trim() || undefined,
      wifiNetwork: wifiNetwork.trim() || undefined,
      wifiPassword: wifiPassword.trim() || undefined,
      checkInTime: checkInTime.trim() || undefined,
      checkOutTime: checkOutTime.trim() || undefined,
      seatDetails: seatDetails.trim() || undefined,
      address: address.trim() || undefined,
      url: url.trim() || undefined,
      contactPhone: contactPhone.trim() || undefined,
      notes: notes.trim() || undefined,
      isPinned,
    });

    onClose();
  };

  const getCategoryIcon = (cat: VaultCategory) => {
    switch (cat) {
      case 'lodging':
        return <Hotel className="w-4 h-4" />;
      case 'transport':
        return <Train className="w-4 h-4" />;
      case 'access':
        return <Wifi className="w-4 h-4" />;
      case 'activity':
        return <Sparkles className="w-4 h-4" />;
      case 'links':
        return <LinkIcon className="w-4 h-4" />;
      case 'emergency':
        return <ShieldAlert className="w-4 h-4" />;
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label="Додати елемент у Сейф"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="bg-white dark:bg-neutral-900 rounded-2xl max-w-lg w-full border border-neutral-200 dark:border-neutral-800 shadow-2xl overflow-hidden my-8">
        {/* Header */}
        <div className="flex items-center justify-between p-5 border-b border-neutral-200 dark:border-neutral-800 bg-neutral-50/50 dark:bg-neutral-900/50">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-neutral-900 dark:bg-white text-white dark:text-neutral-900 flex items-center justify-center">
              {getCategoryIcon(category)}
            </div>
            <div>
              <h3 className="font-bold text-neutral-900 dark:text-neutral-100 text-base">
                {editItem ? 'Редагувати запис у сейфі' : 'Додати документ або код'}
              </h3>
              <p className="text-xs text-neutral-500 dark:text-neutral-400">
                Квитки, Wi-Fi, домофони, броні та важливі контакти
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

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-5 space-y-4 max-h-[75vh] overflow-y-auto">
          {/* Category Selector */}
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-neutral-500 mb-2">
              Категорія документа
            </label>
            <div className="grid grid-cols-3 gap-2">
              {(Object.keys(VAULT_CATEGORIES) as VaultCategory[]).map((cat) => {
                const meta = VAULT_CATEGORIES[cat];
                const active = category === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setCategory(cat)}
                    className={`flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold border transition ${
                      active
                        ? 'bg-neutral-900 dark:bg-white text-white dark:text-neutral-900 border-neutral-900 dark:border-white shadow-sm'
                        : 'bg-neutral-50 dark:bg-neutral-800/60 text-neutral-600 dark:text-neutral-400 border-neutral-200 dark:border-neutral-800 hover:border-neutral-300 dark:hover:border-neutral-700'
                    }`}
                  >
                    {getCategoryIcon(cat)}
                    <span>{meta.shortLabel}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Title */}
          <div>
            <label className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1">
              Назва запису <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={
                category === 'lodging'
                  ? 'напр. Апартаменти біля Ринку (Airbnb)'
                  : category === 'transport'
                  ? 'напр. Потяг Київ — Львів №743'
                  : category === 'access'
                  ? 'напр. Wi-Fi котеджу та домофон'
                  : category === 'activity'
                  ? 'напр. Скіпаси на 3 дні Bukovel'
                  : category === 'links'
                  ? 'напр. Спільний Spotify-плейлист'
                  : 'напр. Поліс туристичного страхування'
              }
              className="w-full px-3.5 py-2.5 rounded-xl border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-sm focus:outline-none focus:ring-2 focus:ring-neutral-900 dark:focus:ring-white transition"
            />
          </div>

          {/* Provider & Confirmation # (2 cols) */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1">
                Сервіс / Провайдер
              </label>
              <input
                type="text"
                value={provider}
                onChange={(e) => setProvider(e.target.value)}
                placeholder="Booking, УЗ, Airbnb..."
                className="w-full px-3 py-2 rounded-xl border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-sm focus:outline-none focus:ring-2 focus:ring-neutral-900 dark:focus:ring-white transition"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1">
                № броні / квитка
              </label>
              <input
                type="text"
                value={confirmationNumber}
                onChange={(e) => setConfirmationNumber(e.target.value)}
                placeholder="BK-849201"
                className="w-full px-3 py-2 rounded-xl border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-sm font-mono-num focus:outline-none focus:ring-2 focus:ring-neutral-900 dark:focus:ring-white transition"
              />
            </div>
          </div>

          {/* Category-Specific dynamic fields */}
          {category === 'access' && (
            <div className="p-3.5 rounded-xl bg-amber-500/5 dark:bg-amber-500/10 border border-amber-500/20 space-y-3">
              <span className="text-[11px] font-bold text-amber-700 dark:text-amber-400 uppercase tracking-wider block">
                Wi-Fi та ключі
              </span>
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1">
                    Назва мережі Wi-Fi
                  </label>
                  <input
                    type="text"
                    value={wifiNetwork}
                    onChange={(e) => setWifiNetwork(e.target.value)}
                    placeholder="Home_Guests_5G"
                    className="w-full px-3 py-1.5 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-xs font-mono-num"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1">
                    Пароль від Wi-Fi
                  </label>
                  <input
                    type="text"
                    value={wifiPassword}
                    onChange={(e) => setWifiPassword(e.target.value)}
                    placeholder="secretpassword"
                    className="w-full px-3 py-1.5 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-xs font-mono-num"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1">
                  Код домофона / Кейбокса / Шлагбаума
                </label>
                <input
                  type="text"
                  value={accessCode}
                  onChange={(e) => setAccessCode(e.target.value)}
                  placeholder="напр. Кнопка 14 -> 4920#"
                  className="w-full px-3 py-1.5 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-xs font-mono-num"
                />
              </div>
            </div>
          )}

          {category === 'lodging' && (
            <div className="p-3.5 rounded-xl bg-emerald-500/5 dark:bg-emerald-500/10 border border-emerald-500/20 space-y-3">
              <span className="text-[11px] font-bold text-emerald-700 dark:text-emerald-400 uppercase tracking-wider block">
                Деталі заселення та адреса
              </span>
              <div>
                <label className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1">
                  Точна адреса житла
                </label>
                <input
                  type="text"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="вул. Шевченка, 12, кв. 4"
                  className="w-full px-3 py-1.5 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-xs"
                />
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1">
                    Час заселення (Check-in)
                  </label>
                  <input
                    type="text"
                    value={checkInTime}
                    onChange={(e) => setCheckInTime(e.target.value)}
                    placeholder="14:00"
                    className="w-full px-3 py-1.5 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-xs font-mono-num"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1">
                    Час виселення (Check-out)
                  </label>
                  <input
                    type="text"
                    value={checkOutTime}
                    onChange={(e) => setCheckOutTime(e.target.value)}
                    placeholder="11:00"
                    className="w-full px-3 py-1.5 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-xs font-mono-num"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1">
                  Код від кейбокса / дверей
                </label>
                <input
                  type="text"
                  value={accessCode}
                  onChange={(e) => setAccessCode(e.target.value)}
                  placeholder="Сейф на дверях: 2049"
                  className="w-full px-3 py-1.5 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-xs font-mono-num"
                />
              </div>
            </div>
          )}

          {category === 'transport' && (
            <div className="p-3.5 rounded-xl bg-sky-500/5 dark:bg-sky-500/10 border border-sky-500/20 space-y-3">
              <span className="text-[11px] font-bold text-sky-700 dark:text-sky-400 uppercase tracking-wider block">
                Місця та розклад
              </span>
              <div>
                <label className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1">
                  Вагон / Місця / Gate
                </label>
                <input
                  type="text"
                  value={seatDetails}
                  onChange={(e) => setSeatDetails(e.target.value)}
                  placeholder="Вагон 04, місця 21-24"
                  className="w-full px-3 py-1.5 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-xs font-mono-num"
                />
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1">
                    Час відправлення
                  </label>
                  <input
                    type="text"
                    value={checkInTime}
                    onChange={(e) => setCheckInTime(e.target.value)}
                    placeholder="14 травня 18:30"
                    className="w-full px-3 py-1.5 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-xs font-mono-num"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1">
                    Час прибуття
                  </label>
                  <input
                    type="text"
                    value={checkOutTime}
                    onChange={(e) => setCheckOutTime(e.target.value)}
                    placeholder="15 травня 08:15"
                    className="w-full px-3 py-1.5 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-xs font-mono-num"
                  />
                </div>
              </div>
            </div>
          )}

          {/* URL & Phone */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1">
                Посилання на сайт / квиток
              </label>
              <input
                type="url"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                placeholder="https://..."
                className="w-full px-3 py-2 rounded-xl border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-sm focus:outline-none focus:ring-2 focus:ring-neutral-900 dark:focus:ring-white transition"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1">
                Контактний телефон
              </label>
              <input
                type="tel"
                value={contactPhone}
                onChange={(e) => setContactPhone(e.target.value)}
                placeholder="+380 67 000 00 00"
                className="w-full px-3 py-2 rounded-xl border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-sm font-mono-num focus:outline-none focus:ring-2 focus:ring-neutral-900 dark:focus:ring-white transition"
              />
            </div>
          </div>

          {/* Notes */}
          <div>
            <label className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1">
              Корисні нотатки / інструкції
            </label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Як дістатися, де припаркувати авто, правила будинку..."
              className="w-full px-3.5 py-2 rounded-xl border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-sm focus:outline-none focus:ring-2 focus:ring-neutral-900 dark:focus:ring-white transition resize-none"
            />
          </div>

          {/* Pin to top checkbox */}
          <div className="flex items-center gap-2.5 pt-1">
            <button
              type="button"
              onClick={() => setIsPinned(!isPinned)}
              className={`w-5 h-5 rounded-md flex items-center justify-center border transition ${
                isPinned
                  ? 'bg-amber-500 border-amber-500 text-white'
                  : 'border-neutral-300 dark:border-neutral-600 bg-white dark:bg-neutral-800'
              }`}
            >
              {isPinned && <Check className="w-3.5 h-3.5 stroke-[3]" />}
            </button>
            <label
              onClick={() => setIsPinned(!isPinned)}
              className="text-xs font-medium text-neutral-700 dark:text-neutral-300 cursor-pointer flex items-center gap-1.5"
            >
              <Pin className="w-3.5 h-3.5 text-amber-500" />
              <span>Закріпити вгорі сейфу (найважливіше для швидкого доступу)</span>
            </label>
          </div>

          {/* Actions */}
          <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-neutral-200 dark:border-neutral-800">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl text-xs font-semibold text-neutral-700 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition"
            >
              Скасувати
            </button>
            <button
              type="submit"
              className="px-5 py-2.5 rounded-xl text-xs font-semibold bg-neutral-900 hover:bg-neutral-800 dark:bg-white dark:hover:bg-neutral-100 text-white dark:text-neutral-900 transition shadow-sm"
            >
              {editItem ? 'Зберегти зміни' : 'Додати в сейф'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

