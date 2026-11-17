/**
 * FriendsModal — система друзів TripSplit.
 *
 * Вкладки:
 * - "Мої друзі"  — список прийнятих друзів
 * - "Пошук"      — пошук користувачів за @нікнеймом
 * - "Запити"      — вхідні запити на дружбу (з badge-лічильником)
 */

import { useState, useEffect, useCallback } from 'react';
import { useToast } from '../../context/ToastContext';
import {
  X,
  Search,
  UserPlus,
  UserCheck,
  UserX,
  Users,
  Loader2,
  AlertCircle,
  RefreshCw,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import {
  FriendProfile,
  FriendRequest,
  searchUsers,
  getFriendsList,
  getPendingRequests,
  sendFriendRequest,
  respondToFriendRequest,
  removeFriend,
} from '../../domain/friendsService';

interface FriendsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

type FriendsTab = 'friends' | 'search' | 'requests';

// ─── Friend Card ─────────────────────────────────────────────────────────────

function FriendCard({
  friend,
  onRemove,
}: {
  friend: FriendProfile;
  onRemove: (id: string) => void;
}) {
  const [removing, setRemoving] = useState(false);

  const handleRemove = async () => {
    setRemoving(true);
    await onRemove(friend.id);
    setRemoving(false);
  };

  return (
    <div className="flex items-center gap-3 py-3 border-b border-neutral-100 dark:border-neutral-800 last:border-0">
      <div
        className="w-9 h-9 rounded-full flex items-center justify-center text-white font-bold text-sm shrink-0"
        style={{ backgroundColor: friend.avatarColor }}
      >
        {friend.fullName.charAt(0).toUpperCase()}
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-semibold text-neutral-900 dark:text-neutral-100 truncate">
          {friend.fullName}
        </p>
        <p className="text-xs text-neutral-500 dark:text-neutral-400 font-mono-num">
          @{friend.username}
        </p>
        {friend.bio && (
          <p className="text-xs text-neutral-400 truncate mt-0.5">{friend.bio}</p>
        )}
      </div>
      <button
        onClick={handleRemove}
        disabled={removing}
        title="Видалити з друзів"
        className="p-1.5 rounded-lg text-neutral-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-500/10 transition disabled:opacity-50"
      >
        {removing ? <Loader2 className="w-4 h-4 animate-spin" /> : <UserX className="w-4 h-4" />}
      </button>
    </div>
  );
}

// ─── Search Result Card ───────────────────────────────────────────────────────

function SearchResultCard({
  user,
  isFriend,
  onAdd,
}: {
  user: FriendProfile;
  isFriend: boolean;
  onAdd: (id: string) => Promise<{ error: string | null }>;
}) {
  const [adding, setAdding] = useState(false);
  const [added, setAdded] = useState(false);

  const handleAdd = async () => {
    setAdding(true);
    const res = await onAdd(user.id);
    setAdding(false);
    if (!res.error) {
      setAdded(true);
    }
  };

  return (
    <div className="flex items-center gap-3 py-3 border-b border-neutral-100 dark:border-neutral-800 last:border-0">
      <div
        className="w-9 h-9 rounded-full flex items-center justify-center text-white font-bold text-sm shrink-0"
        style={{ backgroundColor: user.avatarColor }}
      >
        {user.fullName.charAt(0).toUpperCase()}
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-semibold text-neutral-900 dark:text-neutral-100 truncate">
          {user.fullName}
        </p>
        <p className="text-xs text-neutral-500 dark:text-neutral-400 font-mono-num">
          @{user.username}
        </p>
        {user.bio && (
          <p className="text-xs text-neutral-400 truncate mt-0.5">{user.bio}</p>
        )}
      </div>
      {isFriend ? (
        <span className="flex items-center gap-1 text-[11px] font-medium text-emerald-600 dark:text-emerald-400">
          <UserCheck className="w-3.5 h-3.5" /> Друг
        </span>
      ) : added ? (
        <span className="flex items-center gap-1 text-[11px] font-medium text-neutral-500">
          <UserCheck className="w-3.5 h-3.5" /> Відправлено
        </span>
      ) : (
        <button
          onClick={handleAdd}
          disabled={adding}
          className="flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold btn-accent transition shadow-sm disabled:opacity-60"
        >
          {adding ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <UserPlus className="w-3.5 h-3.5" />}
          Додати
        </button>
      )}
    </div>
  );
}

// ─── Request Card ─────────────────────────────────────────────────────────────

function RequestCard({
  request,
  onAccept,
  onDecline,
}: {
  request: FriendRequest;
  onAccept: (id: string) => void;
  onDecline: (id: string) => void;
}) {
  const [loading, setLoading] = useState<'accept' | 'decline' | null>(null);

  const handle = async (action: 'accept' | 'decline') => {
    setLoading(action);
    if (action === 'accept') await onAccept(request.id);
    else await onDecline(request.id);
    setLoading(null);
  };

  return (
    <div className="flex items-center gap-3 py-3 border-b border-neutral-100 dark:border-neutral-800 last:border-0">
      <div
        className="w-9 h-9 rounded-full flex items-center justify-center text-white font-bold text-sm shrink-0"
        style={{ backgroundColor: request.user.avatarColor }}
      >
        {request.user.fullName.charAt(0).toUpperCase()}
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-semibold text-neutral-900 dark:text-neutral-100 truncate">
          {request.user.fullName}
        </p>
        <p className="text-xs text-neutral-500 dark:text-neutral-400 font-mono-num">
          @{request.user.username}
        </p>
      </div>
      <div className="flex gap-1.5">
        <button
          onClick={() => void handle('accept')}
          disabled={loading !== null}
          className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-emerald-700 dark:text-emerald-300 bg-emerald-500/10 hover:bg-emerald-500/20 transition disabled:opacity-60"
        >
          {loading === 'accept' ? <Loader2 className="w-3 h-3 animate-spin" /> : <UserCheck className="w-3 h-3" />}
          Прийняти
        </button>
        <button
          onClick={() => void handle('decline')}
          disabled={loading !== null}
          className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-rose-600 dark:text-rose-400 bg-rose-500/10 hover:bg-rose-500/20 transition disabled:opacity-60"
        >
          {loading === 'decline' ? <Loader2 className="w-3 h-3 animate-spin" /> : <UserX className="w-3 h-3" />}
          Відхилити
        </button>
      </div>
    </div>
  );
}

// ─── Main Modal ───────────────────────────────────────────────────────────────

export function FriendsModal({ isOpen, onClose }: FriendsModalProps) {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState<FriendsTab>('friends');

  const [friends, setFriends] = useState<FriendProfile[]>([]);
  const [requests, setRequests] = useState<FriendRequest[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<FriendProfile[]>([]);

  const [loadingFriends, setLoadingFriends] = useState(false);
  const [loadingRequests, setLoadingRequests] = useState(false);
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);

  const loadFriends = useCallback(async () => {
    if (!user) return;
    setLoadingFriends(true);
    const list = await getFriendsList(user.id);
    setFriends(list);
    setLoadingFriends(false);
  }, [user]);

  const loadRequests = useCallback(async () => {
    if (!user) return;
    setLoadingRequests(true);
    const list = await getPendingRequests(user.id);
    setRequests(list);
    setLoadingRequests(false);
  }, [user]);

  useEffect(() => {
    if (isOpen && user) {
      void loadFriends();
      void loadRequests();
    }
  }, [isOpen, user, loadFriends, loadRequests]);

  // Пошук з debounce
  useEffect(() => {
    if (!user || searchQuery.trim().length < 2) {
      setSearchResults([]);
      return;
    }
    const timer = setTimeout(async () => {
      setSearching(true);
      setSearchError(null);
      try {
        const results = await searchUsers(searchQuery, user.id);
        setSearchResults(results);
      } catch {
        setSearchError('Помилка пошуку');
      }
      setSearching(false);
    }, 400);
    return () => clearTimeout(timer);
  }, [searchQuery, user]);

  const { showToast } = useToast();

  const handleAddFriend = async (friendId: string): Promise<{ error: string | null }> => {
    if (!user) return { error: 'Потрібна авторизація' };
    const res = await sendFriendRequest(user.id, friendId);
    if (res.error) {
      showToast(res.error, 'error');
    } else {
      showToast('Запит на дружбу надіслано', 'success');
    }
    return { error: res.error ?? null };
  };

  const handleRemoveFriend = async (friendId: string) => {
    if (!user) return;
    await removeFriend(user.id, friendId);
    setFriends((prev) => prev.filter((f) => f.id !== friendId));
  };

  const handleAccept = async (requestId: string) => {
    await respondToFriendRequest(requestId, 'accepted');
    setRequests((prev) => prev.filter((r) => r.id !== requestId));
    await loadFriends();
  };

  const handleDecline = async (requestId: string) => {
    await respondToFriendRequest(requestId, 'declined');
    setRequests((prev) => prev.filter((r) => r.id !== requestId));
  };

  if (!isOpen || !user) return null;

  const friendIds = new Set(friends.map((f) => f.id));

  const tabs: { id: FriendsTab; label: string; count?: number }[] = [
    { id: 'friends', label: 'Мої друзі', count: friends.length },
    { id: 'search', label: 'Пошук' },
    { id: 'requests', label: 'Запити', count: requests.length },
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Друзі"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="bg-white dark:bg-neutral-900 rounded-2xl max-w-md w-full border border-neutral-200 dark:border-neutral-800 shadow-2xl overflow-hidden flex flex-col max-h-[85vh]">
        {/* Header */}
        <div className="flex items-center justify-between p-5 border-b border-neutral-200 dark:border-neutral-800 bg-neutral-50/50 dark:bg-neutral-900/50 shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-neutral-900 dark:bg-white text-white dark:text-neutral-900 flex items-center justify-center">
              <Users className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-bold text-neutral-900 dark:text-neutral-100 text-base">Друзі</h3>
              <p className="text-xs text-neutral-500 dark:text-neutral-400">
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

        {/* Tab Switcher */}
        <div className="flex border-b border-neutral-200 dark:border-neutral-800 shrink-0">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex-1 flex items-center justify-center gap-1.5 px-3 py-2.5 text-xs font-semibold transition border-b-2 ${
                activeTab === tab.id
                  ? 'text-neutral-900 dark:text-neutral-100 border-neutral-900 dark:border-white'
                  : 'text-neutral-500 dark:text-neutral-400 border-transparent hover:text-neutral-700 dark:hover:text-neutral-200'
              }`}
            >
              {tab.label}
              {tab.count !== undefined && tab.count > 0 && (
                <span className={`text-[10px] font-mono-num font-bold px-1.5 py-0.5 rounded-full ${
                  tab.id === 'requests'
                    ? 'bg-accent/15 text-accent'
                    : 'bg-neutral-200 dark:bg-neutral-700 text-neutral-600 dark:text-neutral-300'
                }`}>
                  {tab.count}
                </span>
              )}
            </button>
          ))}
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto">
          {/* Friends Tab */}
          {activeTab === 'friends' && (
            <div className="p-4">
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-medium text-neutral-500 dark:text-neutral-400">
                  {friends.length === 0 ? 'Список порожній' : `${friends.length} друзів`}
                </span>
                <button
                  onClick={() => void loadFriends()}
                  className="p-1 rounded text-neutral-400 hover:text-neutral-700 dark:hover:text-neutral-200 transition"
                  title="Оновити"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${loadingFriends ? 'animate-spin' : ''}`} />
                </button>
              </div>

              {loadingFriends ? (
                <div className="flex justify-center py-8">
                  <Loader2 className="w-5 h-5 animate-spin text-neutral-400" />
                </div>
              ) : friends.length === 0 ? (
                <div className="text-center py-10">
                  <Users className="w-10 h-10 text-neutral-300 dark:text-neutral-600 mx-auto mb-2" />
                  <p className="text-sm text-neutral-500 dark:text-neutral-400">У вас ще немає друзів</p>
                  <p className="text-xs text-neutral-400 mt-1">
                    Перейдіть на вкладку «Пошук», щоб знайти людей
                  </p>
                </div>
              ) : (
                <div>
                  {friends.map((friend) => (
                    <FriendCard
                      key={friend.id}
                      friend={friend}
                      onRemove={handleRemoveFriend}
                    />
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Search Tab */}
          {activeTab === 'search' && (
            <div className="p-4 space-y-4">
              <div className="relative">
                <Search className="w-4 h-4 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="@нікнейм або ім'я..."
                  autoFocus
                  className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-sm focus:outline-none focus:ring-2 focus:ring-neutral-900 dark:focus:ring-white transition"
                />
              </div>

              {searching && (
                <div className="flex justify-center py-6">
                  <Loader2 className="w-5 h-5 animate-spin text-neutral-400" />
                </div>
              )}

              {searchError && (
                <div className="flex items-center gap-2 p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs text-rose-700 dark:text-rose-400">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  {searchError}
                </div>
              )}

              {!searching && searchQuery.trim().length >= 2 && searchResults.length === 0 && (
                <div className="text-center py-8">
                  <Search className="w-8 h-8 text-neutral-300 dark:text-neutral-600 mx-auto mb-2" />
                  <p className="text-sm text-neutral-500 dark:text-neutral-400">Нікого не знайдено</p>
                </div>
              )}

              {!searching && searchResults.length > 0 && (
                <div>
                  {searchResults.map((u) => (
                    <SearchResultCard
                      key={u.id}
                      user={u}
                      isFriend={friendIds.has(u.id)}
                      onAdd={handleAddFriend}
                    />
                  ))}
                </div>
              )}

              {searchQuery.trim().length < 2 && (
                <div className="text-center py-8 text-neutral-400 dark:text-neutral-500">
                  <Search className="w-8 h-8 mx-auto mb-2 opacity-40" />
                  <p className="text-xs">Введіть мінімум 2 символи</p>
                </div>
              )}
            </div>
          )}

          {/* Requests Tab */}
          {activeTab === 'requests' && (
            <div className="p-4">
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-medium text-neutral-500 dark:text-neutral-400">
                  {requests.length === 0 ? 'Нових запитів немає' : `${requests.length} запитів`}
                </span>
                <button
                  onClick={() => void loadRequests()}
                  className="p-1 rounded text-neutral-400 hover:text-neutral-700 dark:hover:text-neutral-200 transition"
                  title="Оновити"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${loadingRequests ? 'animate-spin' : ''}`} />
                </button>
              </div>

              {loadingRequests ? (
                <div className="flex justify-center py-8">
                  <Loader2 className="w-5 h-5 animate-spin text-neutral-400" />
                </div>
              ) : requests.length === 0 ? (
                <div className="text-center py-10">
                  <UserPlus className="w-10 h-10 text-neutral-300 dark:text-neutral-600 mx-auto mb-2" />
                  <p className="text-sm text-neutral-500 dark:text-neutral-400">Нових запитів немає</p>
                </div>
              ) : (
                <div>
                  {requests.map((req) => (
                    <RequestCard
                      key={req.id}
                      request={req}
                      onAccept={handleAccept}
                      onDecline={handleDecline}
                    />
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
