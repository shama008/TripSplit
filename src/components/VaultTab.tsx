import { useState, useMemo } from 'react';
import {
  Hotel,
  Train,
  Wifi,
  Sparkles,
  Link as LinkIcon,
  ShieldAlert,
  Plus,
  Search,
  Pin,
  ExternalLink,
  Copy,
  Check,
  MapPin,
  Phone,
  Clock,
  Key,
  Pencil,
  Trash2,
  Share2,
  Lock,
  Eye,
  EyeOff,
} from 'lucide-react';
import { Trip, VaultCategory, VaultItem } from '../domain/types';
import { GuideTabId } from '../domain/helpGuideData';
import { FeatureHintBanner } from './common/FeatureHintBanner';
import { EmergencySosModal } from './modals/EmergencySosModal';
import { copyToClipboard } from '../lib/clipboard';
import { sanitizeExternalUrl, sanitizePhoneHref } from '../lib/sanitize';
import { useToast } from '../context/ToastContext';
import {
  VAULT_CATEGORIES,
  filterVaultItems,
  formatWifiCopyString,
  formatAccessCodeCopyString,
  formatVaultItemShareSnippet,
} from '../domain/vaultManager';
import { AddVaultItemModal } from './modals/AddVaultItemModal';

interface VaultTabProps {
  trip?: Trip;
  items: VaultItem[];
  onAddItem: (item: Omit<VaultItem, 'id' | 'tripId' | 'createdAt' | 'updatedAt'>) => void;
  onUpdateItem: (id: string, updates: Partial<Omit<VaultItem, 'id' | 'tripId' | 'createdAt'>>) => void;
  onDeleteItem: (id: string) => void;
  onTogglePin: (id: string) => void;
  onOpenGuide?: (sectionId: GuideTabId) => void;
}

export function VaultTab({
  trip,
  items,
  onAddItem,
  onUpdateItem,
  onDeleteItem,
  onTogglePin,
  onOpenGuide,
}: VaultTabProps) {
  const [selectedCategory, setSelectedCategory] = useState<VaultCategory | 'all'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<VaultItem | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [privacyMode, setPrivacyMode] = useState(false);
  const [isSosOpen, setIsSosOpen] = useState(false);
  const { showToast, confirmAction } = useToast();

  const handleCopy = async (text: string, key: string) => {
    const ok = await copyToClipboard(text);
    if (ok) {
      setCopiedKey(key);
      showToast('Скопійовано у буфер обміну', 'success');
      setTimeout(() => setCopiedKey(null), 2000);
    } else {
      showToast('Не вдалося скопіювати автоматично', 'error');
    }
  };

  const filteredItems = useMemo(() => {
    return filterVaultItems(items, selectedCategory, searchQuery);
  }, [items, selectedCategory, searchQuery]);

  const pinnedItems = useMemo(() => {
    return filteredItems.filter((i) => i.isPinned);
  }, [filteredItems]);

  const regularItems = useMemo(() => {
    return filteredItems.filter((i) => !i.isPinned);
  }, [filteredItems]);

  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = { all: items.length };
    (Object.keys(VAULT_CATEGORIES) as VaultCategory[]).forEach((cat) => {
      counts[cat] = items.filter((i) => i.category === cat).length;
    });
    return counts;
  }, [items]);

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

  const renderVaultCard = (item: VaultItem) => {
    const meta = VAULT_CATEGORIES[item.category];

    return (
      <div
        key={item.id}
        className={`bg-white dark:bg-neutral-900 rounded-xl border p-5 transition-all shadow-sm hover:shadow-md ${
          item.isPinned
            ? 'border-amber-400/50 dark:border-amber-500/40 bg-amber-500/5 dark:bg-amber-500/5 ring-1 ring-amber-400/20'
            : 'border-neutral-200 dark:border-neutral-800'
        }`}
      >
        {/* Card Header: Category, Badges, Pin & Actions */}
        <div className="flex items-start justify-between gap-3 mb-3">
          <div className="flex items-center flex-wrap gap-2">
            <span
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold border ${meta.badgeColor}`}
            >
              {getCategoryIcon(item.category)}
              <span>{meta.shortLabel}</span>
            </span>

            {item.provider && (
              <span className="text-[11px] font-semibold px-2 py-0.5 rounded-md bg-neutral-100 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-300 border border-neutral-200 dark:border-neutral-700">
                {item.provider}
              </span>
            )}

            {item.confirmationNumber && (
              <span className="text-[11px] font-mono-num font-semibold px-2 py-0.5 rounded-md bg-neutral-100 dark:bg-neutral-800 text-neutral-700 dark:text-neutral-300 border border-neutral-200 dark:border-neutral-700">
                #{privacyMode ? '••••••' : item.confirmationNumber}
              </span>
            )}
          </div>

          <div className="flex items-center gap-1 shrink-0">
            <button
              onClick={() => onTogglePin(item.id)}
              className={`p-1.5 rounded-lg text-xs transition ${
                item.isPinned
                  ? 'bg-amber-500/15 text-amber-600 dark:text-amber-400 hover:bg-amber-500/25'
                  : 'text-neutral-400 hover:text-neutral-600 dark:hover:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-neutral-800'
              }`}
              title={item.isPinned ? 'Відкріпити' : 'Закріпити вгорі'}
            >
              <Pin className={`w-3.5 h-3.5 ${item.isPinned ? 'fill-current' : ''}`} />
            </button>
            <button
              onClick={() => {
                setEditingItem(item);
                setIsAddModalOpen(true);
              }}
              className="p-1.5 rounded-lg text-neutral-400 hover:text-neutral-600 dark:hover:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition"
              title="Редагувати"
            >
              <Pencil className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={async () => {
                const ok = await confirmAction({
                  title: 'Видалити запис із сейфу?',
                  message: `Видалити "${item.title}" без можливості відновлення?`,
                  confirmLabel: 'Видалити',
                  destructive: true,
                });
                if (ok) {
                  onDeleteItem(item.id);
                  showToast(`"${item.title}" видалено з сейфу`, 'info');
                }
              }}
              className="p-1.5 rounded-lg text-neutral-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition"
              title="Видалити"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Title */}
        <h4 className="font-bold text-neutral-900 dark:text-neutral-100 text-base mb-2">
          {item.title}
        </h4>

        {/* Highlighted Access Block (Wi-Fi / Keybox) */}
        {(item.wifiNetwork || item.wifiPassword || item.accessCode) && (
          <div className="bg-neutral-50 dark:bg-neutral-800/60 rounded-xl p-3 border border-neutral-200 dark:border-neutral-700/80 mb-3 space-y-2">
            {(item.wifiNetwork || item.wifiPassword) && (
              <div className="flex items-center justify-between gap-2 text-xs">
                <div className="flex items-center gap-1.5 min-w-0">
                  <Wifi className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                  <span className="text-neutral-500 dark:text-neutral-400">Wi-Fi:</span>
                  <span className="font-semibold font-mono-num text-neutral-900 dark:text-neutral-100 truncate">
                    {item.wifiNetwork || 'Без назви'}
                  </span>
                  {item.wifiPassword && (
                    <span className="font-mono-num text-neutral-600 dark:text-neutral-300 bg-white dark:bg-neutral-700 px-1.5 py-0.5 rounded border border-neutral-200 dark:border-neutral-600 truncate">
                      {privacyMode ? '••••••••' : item.wifiPassword}
                    </span>
                  )}
                </div>
                <button
                  onClick={() => handleCopy(formatWifiCopyString(item), `wifi-${item.id}`)}
                  className="px-2 py-1 rounded-md text-[11px] font-semibold bg-white dark:bg-neutral-700 hover:bg-neutral-100 dark:hover:bg-neutral-600 text-neutral-700 dark:text-neutral-200 border border-neutral-200 dark:border-neutral-600 transition shrink-0 flex items-center gap-1"
                >
                  {copiedKey === `wifi-${item.id}` ? (
                    <>
                      <Check className="w-3 h-3 text-emerald-500" />
                      <span className="text-emerald-500">Скопійовано!</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3 h-3" />
                      <span>Копіювати</span>
                    </>
                  )}
                </button>
              </div>
            )}

            {item.accessCode && (
              <div className="flex items-center justify-between gap-2 text-xs">
                <div className="flex items-center gap-1.5 min-w-0">
                  <Key className="w-3.5 h-3.5 text-sky-500 shrink-0" />
                  <span className="text-neutral-500 dark:text-neutral-400">Код:</span>
                  <span className="font-semibold font-mono-num text-neutral-900 dark:text-neutral-100 truncate">
                    {privacyMode ? '••••••' : item.accessCode}
                  </span>
                </div>
                <button
                  onClick={() => handleCopy(formatAccessCodeCopyString(item), `code-${item.id}`)}
                  className="px-2 py-1 rounded-md text-[11px] font-semibold bg-white dark:bg-neutral-700 hover:bg-neutral-100 dark:hover:bg-neutral-600 text-neutral-700 dark:text-neutral-200 border border-neutral-200 dark:border-neutral-600 transition shrink-0 flex items-center gap-1"
                >
                  {copiedKey === `code-${item.id}` ? (
                    <>
                      <Check className="w-3 h-3 text-emerald-500" />
                      <span className="text-emerald-500">Скопійовано!</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3 h-3" />
                      <span>Код</span>
                    </>
                  )}
                </button>
              </div>
            )}
          </div>
        )}

        {/* Details List (Address, Check-in/out, Seats, Phone) */}
        <div className="space-y-1.5 text-xs text-neutral-600 dark:text-neutral-300 mb-3">
          {item.address && (
            <div className="flex items-start justify-between gap-2">
              <span className="flex items-center gap-1.5 min-w-0">
                <MapPin className="w-3.5 h-3.5 text-emerald-500 shrink-0 mt-0.5" />
                <span className="truncate">{item.address}</span>
              </span>
              <a
                href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(item.address)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="text-[11px] font-medium text-sky-600 dark:text-sky-400 hover:underline shrink-0 flex items-center gap-0.5"
              >
                <span>Мапа</span>
                <ExternalLink className="w-2.5 h-2.5" />
              </a>
            </div>
          )}

          {(item.checkInTime || item.checkOutTime) && (
            <div className="flex items-center gap-1.5 font-mono-num">
              <Clock className="w-3.5 h-3.5 text-neutral-400 shrink-0" />
              <span>
                {item.checkInTime ? `Заселення: ${item.checkInTime}` : ''}
                {item.checkInTime && item.checkOutTime ? ' • ' : ''}
                {item.checkOutTime ? `Виселення: ${item.checkOutTime}` : ''}
              </span>
            </div>
          )}

          {item.seatDetails && (
            <div className="flex items-center gap-1.5 font-mono-num">
              <Train className="w-3.5 h-3.5 text-sky-500 shrink-0" />
              <span>{item.seatDetails}</span>
            </div>
          )}

          {item.contactPhone && sanitizePhoneHref(item.contactPhone) && (
            <div className="flex items-center justify-between gap-2">
              <span className="flex items-center gap-1.5">
                <Phone className="w-3.5 h-3.5 text-neutral-400 shrink-0" />
                <span className="font-mono-num">{item.contactPhone}</span>
              </span>
              <a
                href={sanitizePhoneHref(item.contactPhone) || undefined}
                className="text-[11px] font-semibold text-emerald-600 dark:text-emerald-400 hover:underline"
              >
                Зателефонувати
              </a>
            </div>
          )}
        </div>

        {/* Notes */}
        {item.notes && (
          <p className="text-xs text-neutral-500 dark:text-neutral-400 bg-neutral-50 dark:bg-neutral-800/40 p-2.5 rounded-lg border border-neutral-100 dark:border-neutral-800 mb-3 leading-relaxed">
            {item.notes}
          </p>
        )}

        {/* Footer actions: Open link & Share formatted snippet */}
        <div className="flex items-center justify-between pt-3 border-t border-neutral-100 dark:border-neutral-800 text-xs">
          {sanitizeExternalUrl(item.url) ? (
            <a
              href={sanitizeExternalUrl(item.url) || undefined}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 font-semibold text-neutral-900 dark:text-neutral-100 hover:text-sky-600 dark:hover:text-sky-400 transition"
            >
              <span>Відкрити бронь</span>
              <ExternalLink className="w-3 h-3" />
            </a>
          ) : (
            <span className="text-[11px] text-neutral-400 font-mono-num">TripSplit Vault</span>
          )}

          <button
            onClick={() => handleCopy(formatVaultItemShareSnippet(item), `share-${item.id}`)}
            className="inline-flex items-center gap-1 text-[11px] font-medium text-neutral-500 hover:text-neutral-900 dark:hover:text-neutral-200 transition"
            title="Скопіювати картку для надсилання в чат"
          >
            {copiedKey === `share-${item.id}` ? (
              <>
                <Check className="w-3 h-3 text-emerald-500" />
                <span className="text-emerald-500">Скопійовано!</span>
              </>
            ) : (
              <>
                <Share2 className="w-3 h-3" />
                <span>У чат</span>
              </>
            )}
          </button>
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-6">
      <FeatureHintBanner tabId="vault" onOpenGuide={onOpenGuide} />

      {/* Hero Header */}
      <div className="card-theme rounded-2xl p-6 sm:p-8 border border-neutral-200 dark:border-neutral-800 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-semibold bg-neutral-100 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 mb-2.5 text-neutral-700 dark:text-neutral-300">
              <Lock className="w-3.5 h-3.5 text-amber-500" />
              <span>Сейф подорожі • Офлайн-доступ 100%</span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-neutral-900 dark:text-neutral-100">
              Бронювання, квитки та коди
            </h2>
            <p className="text-xs sm:text-sm text-neutral-500 dark:text-neutral-400 mt-1 max-w-xl">
              Wi-Fi, домофони, кейбокси, номери вагонів, адреси житла та екстрені контакти. Все під рукою без пошуку по чатах.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 self-start sm:self-center">
            <button
              type="button"
              onClick={() => setPrivacyMode((v) => !v)}
              title="Приховати паролі, PIN-коди та номери бронювань на екрані"
              className={`inline-flex items-center gap-1.5 px-3 py-2.5 rounded-xl text-xs font-semibold border transition ${
                privacyMode
                  ? 'bg-neutral-900 dark:bg-white text-white dark:text-neutral-900 border-transparent'
                  : 'bg-white dark:bg-neutral-800 text-neutral-700 dark:text-neutral-200 border-neutral-200 dark:border-neutral-700 hover:bg-neutral-50'
              }`}
            >
              {privacyMode ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
              <span>{privacyMode ? 'Секрети приховано' : 'Приватний режим'}</span>
            </button>

            {trip && (
              <button
                type="button"
                onClick={() => setIsSosOpen(true)}
                title="Швидкі номери 112/103 та контакти житла"
                className="inline-flex items-center gap-1.5 px-3 py-2.5 rounded-xl text-xs font-semibold bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800 hover:bg-rose-100 dark:hover:bg-rose-950/60 transition"
              >
                <ShieldAlert className="w-3.5 h-3.5" />
                <span>SOS-картка</span>
              </button>
            )}

            <button
              onClick={() => {
                setEditingItem(null);
                setIsAddModalOpen(true);
              }}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold bg-neutral-900 hover:bg-neutral-800 dark:bg-white dark:hover:bg-neutral-100 text-white dark:text-neutral-900 transition shadow-sm shrink-0"
            >
              <Plus className="w-4 h-4" />
              <span>Додати документ / код</span>
            </button>
          </div>
        </div>
      </div>

      {/* Search Bar & Category Filter Pills */}
      <div className="space-y-3">
        <div className="relative">
          <Search className="w-4 h-4 text-neutral-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Швидкий пошук: Wi-Fi, пароль, назва апартаментів, номер потяга, адреса..."
            className="w-full pl-9 pr-4 py-2.5 rounded-xl border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-neutral-900 dark:focus:ring-white transition"
          />
        </div>

        {/* Filter Pills */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
          <button
            onClick={() => setSelectedCategory('all')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition border ${
              selectedCategory === 'all'
                ? 'bg-neutral-900 dark:bg-white text-white dark:text-neutral-900 border-neutral-900 dark:border-white shadow-sm'
                : 'bg-white dark:bg-neutral-900 text-neutral-600 dark:text-neutral-400 border-neutral-200 dark:border-neutral-800 hover:border-neutral-300 dark:hover:border-neutral-700'
            }`}
          >
            Всі документи ({categoryCounts.all})
          </button>

          {(Object.keys(VAULT_CATEGORIES) as VaultCategory[]).map((cat) => {
            const meta = VAULT_CATEGORIES[cat];
            const active = selectedCategory === cat;
            return (
              <button
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition border ${
                  active
                    ? 'bg-neutral-900 dark:bg-white text-white dark:text-neutral-900 border-neutral-900 dark:border-white shadow-sm'
                    : 'bg-white dark:bg-neutral-900 text-neutral-600 dark:text-neutral-400 border-neutral-200 dark:border-neutral-800 hover:border-neutral-300 dark:hover:border-neutral-700'
                }`}
              >
                {getCategoryIcon(cat)}
                <span>{meta.shortLabel}</span>
                <span className="opacity-60 font-mono-num text-[11px]">({categoryCounts[cat]})</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Pinned Section if any */}
      {pinnedItems.length > 0 && (
        <div className="space-y-3">
          <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-amber-600 dark:text-amber-400">
            <Pin className="w-3.5 h-3.5 fill-current" />
            <span>Закріплені записи для швидкого доступу</span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {pinnedItems.map(renderVaultCard)}
          </div>
        </div>
      )}

      {/* Regular Items Section */}
      <div className="space-y-3">
        {pinnedItems.length > 0 && regularItems.length > 0 && (
          <div className="text-xs font-bold uppercase tracking-wider text-neutral-400 dark:text-neutral-500 pt-2">
            Всі інші документи
          </div>
        )}

        {regularItems.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {regularItems.map(renderVaultCard)}
          </div>
        ) : (
          pinnedItems.length === 0 && (
            <div className="text-center py-12 px-4 rounded-2xl border border-dashed border-neutral-300 dark:border-neutral-800 bg-neutral-50/50 dark:bg-neutral-900/50">
              <div className="w-12 h-12 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-neutral-400 flex items-center justify-center mx-auto mb-3">
                <Lock className="w-6 h-6" />
              </div>
              <h3 className="font-bold text-neutral-800 dark:text-neutral-200 text-base mb-1">
                {searchQuery ? 'За цим запитом нічого не знайдено' : 'У сейфі поки немає збережених документів'}
              </h3>
              <p className="text-xs text-neutral-500 dark:text-neutral-400 max-w-sm mx-auto mb-4">
                Додайте пароль від Wi-Fi, код кейбокса, квитки на потяг чи посилання на бронь, щоб уся компанія мала до них доступ.
              </p>
              <button
                onClick={() => {
                  setEditingItem(null);
                  setIsAddModalOpen(true);
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold bg-neutral-900 hover:bg-neutral-800 dark:bg-white dark:hover:bg-neutral-100 text-white dark:text-neutral-900 transition"
              >
                <Plus className="w-4 h-4" />
                <span>+ Додати перший запис</span>
              </button>
            </div>
          )
        )}
      </div>

      {/* Add / Edit Modal */}
      <AddVaultItemModal
        isOpen={isAddModalOpen}
        onClose={() => {
          setIsAddModalOpen(false);
          setEditingItem(null);
        }}
        onSave={(data) => {
          if (editingItem) {
            onUpdateItem(editingItem.id, data);
          } else {
            onAddItem(data);
          }
        }}
        editItem={editingItem}
      />

      {trip && (
        <EmergencySosModal
          isOpen={isSosOpen}
          onClose={() => setIsSosOpen(false)}
          trip={trip}
          vaultItems={items}
        />
      )}
    </div>
  );
}

