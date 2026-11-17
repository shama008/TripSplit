/**
 * friendsService — сервіс системи друзів.
 *
 * Два режими:
 * - CLOUD (Supabase): безпечний пошук через RPC/санітизовані фільтри, захист RLS
 * - LOCAL (mock): localStorage + демонстраційний довідник мандрівників для офлайн-тестування
 */

import { getSupabaseClient, isSupabaseConnected } from '../lib/supabase';
import { isValidUuid, sanitizeExternalUrl } from '../lib/sanitize';

// ─── Types ───────────────────────────────────────────────────────────────────

export interface FriendProfile {
  id: string;
  username: string;
  fullName: string;
  avatarColor: string;
  avatarUrl?: string;
  bio?: string;
  bankName?: string;
  cardNumber?: string;
  paymentLink?: string;
  iban?: string;
}

export interface FriendRequest {
  id: string;
  user: FriendProfile;
  status: 'pending' | 'accepted' | 'declined';
  createdAt: string;
}

// ─── Local mock helpers ───────────────────────────────────────────────────────

const LOCAL_FRIENDS_KEY = 'tripsplit_local_friends';
const LOCAL_REQUESTS_KEY = 'tripsplit_local_requests';

const LOCAL_DEMO_DIRECTORY: FriendProfile[] = [
  {
    id: 'local-demo-taras',
    username: 'taras_karpaty',
    fullName: 'Тарас Бойко',
    avatarColor: '#0ea5e9',
    bio: 'Гід Карпатами, кава на пальнику о 6 ранку',
    bankName: 'Monobank',
    cardNumber: '4441 1144 3301 9912',
  },
  {
    id: 'local-demo-olya',
    username: 'olya_travel',
    fullName: 'Оля Коваленко',
    avatarColor: '#ec4899',
    bio: 'Люблю вікенди у Кракові та Празі',
    bankName: 'ПриватБанк',
    cardNumber: '5168 7573 4421 8805',
  },
  {
    id: 'local-demo-maksym',
    username: 'maksym_road',
    fullName: 'Максим Савчук',
    avatarColor: '#f59e0b',
    bio: 'Автоподорожі, кемпінги та настільні ігри',
    bankName: 'Monobank',
  },
];

function getLocalFriends(): FriendProfile[] {
  try {
    return JSON.parse(localStorage.getItem(LOCAL_FRIENDS_KEY) ?? '[]') as FriendProfile[];
  } catch {
    return [];
  }
}

function saveLocalFriends(friends: FriendProfile[]): void {
  localStorage.setItem(LOCAL_FRIENDS_KEY, JSON.stringify(friends));
}

function getLocalRequests(): FriendRequest[] {
  try {
    return JSON.parse(localStorage.getItem(LOCAL_REQUESTS_KEY) ?? '[]') as FriendRequest[];
  } catch {
    return [];
  }
}

function saveLocalRequests(requests: FriendRequest[]): void {
  localStorage.setItem(LOCAL_REQUESTS_KEY, JSON.stringify(requests));
}

// ─── Cloud helpers ────────────────────────────────────────────────────────────

function mapRowToFriendProfile(row: Record<string, unknown>, includePayments = false): FriendProfile {
  return {
    id: String(row.id ?? ''),
    username: String(row.username ?? ''),
    fullName: String(row.full_name ?? ''),
    avatarColor: String(row.avatar_color ?? '#10b981'),
    avatarUrl: sanitizeExternalUrl(row.avatar_url ? String(row.avatar_url) : undefined) ?? undefined,
    bio: row.bio ? String(row.bio) : undefined,
    ...(includePayments
      ? {
          bankName: row.bank_name ? String(row.bank_name) : undefined,
          cardNumber: row.card_number ? String(row.card_number) : undefined,
          paymentLink: sanitizeExternalUrl(row.payment_link ? String(row.payment_link) : undefined) ?? undefined,
          iban: row.iban ? String(row.iban) : undefined,
        }
      : {}),
  };
}

/**
 * Санітизація пошукового запиту для захисту від PostgREST filter-ін'єкції (,().%_\).
 */
function sanitizeSearchQuery(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/^@/, '')
    .replace(/[^a-zа-яіїєґ0-9_\s-]/gi, '')
    .slice(0, 40)
    .trim();
}

// ─── Service Functions ────────────────────────────────────────────────────────

/**
 * Безпечний пошук користувачів за нікнеймом або ім'ям.
 * Повертає до 10 результатів без email та банківських реквізитів.
 */
export async function searchUsers(
  query: string,
  currentUserId: string
): Promise<FriendProfile[]> {
  const q = sanitizeSearchQuery(query);
  if (q.length < 2) return [];

  const supabase = isSupabaseConnected() ? await getSupabaseClient() : null;
  if (supabase) {
    // 1. Основний безпечний шлях: параметризована RPC-функція search_public_profiles
    const rpcRes = await supabase.rpc('search_public_profiles', { p_query: q });
    if (!rpcRes.error && Array.isArray(rpcRes.data)) {
      return (rpcRes.data as Record<string, unknown>[])
        .filter((row) => String(row.id) !== currentUserId)
        .map((row) => mapRowToFriendProfile(row, false));
    }

    // 2. Fallback на санітизований запит (без email та карткових колонок)
    if (!isValidUuid(currentUserId)) return [];
    const { data, error } = await supabase
      .from('profiles')
      .select('id, username, full_name, avatar_color, avatar_url, bio')
      .or(`username.ilike.%${q}%,full_name.ilike.%${q}%`)
      .neq('id', currentUserId)
      .limit(10);

    if (error || !data) return [];
    return (data as Record<string, unknown>[]).map((row) => mapRowToFriendProfile(row, false));
  }

  // Local mock: шукаємо у локальному довіднику + доданих друзях
  const existing = getLocalFriends();
  const merged = new Map<string, FriendProfile>();
  for (const d of LOCAL_DEMO_DIRECTORY) merged.set(d.id, d);
  for (const f of existing) merged.set(f.id, f);

  return Array.from(merged.values()).filter(
    (f) =>
      f.id !== currentUserId &&
      (f.username.toLowerCase().includes(q) || f.fullName.toLowerCase().includes(q))
  );
}

/**
 * Відправити запит дружби.
 */
export async function sendFriendRequest(
  currentUserId: string,
  friendId: string
): Promise<{ error?: string }> {
  if (currentUserId === friendId) {
    return { error: 'Не можна додати себе в друзі' };
  }

  const supabase = isSupabaseConnected() ? await getSupabaseClient() : null;
  if (supabase) {
    if (!isValidUuid(currentUserId) || !isValidUuid(friendId)) {
      return { error: 'Некоректний ідентифікатор користувача' };
    }
    const { error } = await supabase.from('friendships').insert({
      user_id: currentUserId,
      friend_id: friendId,
      status: 'pending',
    });
    if (error) {
      if (error.code === '23505') {
        return { error: 'Запит вже існує або ви вже друзі' };
      }
      return { error: error.message };
    }
    return {};
  }

  // Local mock: додаємо друга з локального довідника
  const friends = getLocalFriends();
  if (friends.some((f) => f.id === friendId)) {
    return { error: 'Користувач уже у списку друзів' };
  }
  const target = LOCAL_DEMO_DIRECTORY.find((d) => d.id === friendId);
  if (!target) return { error: 'Користувача не знайдено' };

  friends.push(target);
  saveLocalFriends(friends);
  return {};
}

/**
 * Отримати список друзів (статус accepted) з дедуплікацією та реквізитами.
 */
export async function getFriendsList(currentUserId: string): Promise<FriendProfile[]> {
  const supabase = isSupabaseConnected() ? await getSupabaseClient() : null;
  if (supabase) {
    if (!isValidUuid(currentUserId)) return [];

    const { data: sent } = await supabase
      .from('friendships')
      .select('friend_id, profiles!friendships_friend_id_fkey(id, username, full_name, avatar_color, avatar_url, bio, bank_name, card_number, payment_link, iban)')
      .eq('user_id', currentUserId)
      .eq('status', 'accepted');

    const { data: received } = await supabase
      .from('friendships')
      .select('user_id, profiles!friendships_user_id_fkey(id, username, full_name, avatar_color, avatar_url, bio, bank_name, card_number, payment_link, iban)')
      .eq('friend_id', currentUserId)
      .eq('status', 'accepted');

    const byId = new Map<string, FriendProfile>();

    for (const rows of [sent, received]) {
      if (!rows) continue;
      for (const row of rows as Record<string, unknown>[]) {
        const profile = row.profiles as Record<string, unknown> | null;
        if (profile) {
          const mapped = mapRowToFriendProfile(profile, true);
          if (mapped.id && !byId.has(mapped.id)) {
            byId.set(mapped.id, mapped);
          }
        }
      }
    }

    return Array.from(byId.values());
  }

  return getLocalFriends();
}

/**
 * Отримати вхідні запити (pending) від інших до нас.
 */
export async function getPendingRequests(currentUserId: string): Promise<FriendRequest[]> {
  const supabase = isSupabaseConnected() ? await getSupabaseClient() : null;
  if (supabase) {
    if (!isValidUuid(currentUserId)) return [];

    // Спробуємо RPC для вхідних запитів (працює навіть при строгому RLS на profiles)
    const rpcRes = await supabase.rpc('get_pending_friend_requests');
    if (!rpcRes.error && Array.isArray(rpcRes.data)) {
      return (rpcRes.data as Record<string, unknown>[]).map((row) => ({
        id: String(row.request_id ?? ''),
        user: mapRowToFriendProfile({
          id: row.sender_id,
          username: row.username,
          full_name: row.full_name,
          avatar_color: row.avatar_color,
          avatar_url: row.avatar_url,
          bio: row.bio,
        }),
        status: 'pending' as const,
        createdAt: String(row.created_at ?? ''),
      }));
    }

    const { data, error } = await supabase
      .from('friendships')
      .select('id, created_at, profiles!friendships_user_id_fkey(id, username, full_name, avatar_color, avatar_url, bio)')
      .eq('friend_id', currentUserId)
      .eq('status', 'pending');

    if (error || !data) return [];

    return (data as Record<string, unknown>[]).map((row) => ({
      id: String(row.id ?? ''),
      user: mapRowToFriendProfile((row.profiles as Record<string, unknown>) || {}),
      status: 'pending' as const,
      createdAt: String(row.created_at ?? ''),
    }));
  }

  return getLocalRequests().filter((r) => r.status === 'pending');
}

/**
 * Відповісти на запит дружби: accepted / declined.
 */
export async function respondToFriendRequest(
  requestId: string,
  action: 'accepted' | 'declined'
): Promise<{ error?: string }> {
  const supabase = isSupabaseConnected() ? await getSupabaseClient() : null;
  if (supabase) {
    if (!isValidUuid(requestId)) return { error: 'Некоректний ID запиту' };
    const { error } = await supabase
      .from('friendships')
      .update({ status: action })
      .eq('id', requestId);
    if (error) return { error: error.message };
    return {};
  }

  const requests = getLocalRequests();
  const idx = requests.findIndex((r) => r.id === requestId);
  if (idx === -1) return { error: 'Запит не знайдено' };

  if (action === 'accepted') {
    const req = requests[idx];
    const friends = getLocalFriends();
    if (!friends.find((f) => f.id === req.user.id)) {
      friends.push(req.user);
      saveLocalFriends(friends);
    }
  }

  requests.splice(idx, 1);
  saveLocalRequests(requests);
  return {};
}

/**
 * Видалити з друзів.
 */
export async function removeFriend(
  currentUserId: string,
  friendId: string
): Promise<{ error?: string }> {
  const supabase = isSupabaseConnected() ? await getSupabaseClient() : null;
  if (supabase) {
    if (!isValidUuid(currentUserId) || !isValidUuid(friendId)) {
      return { error: 'Некоректний ідентифікатор користувача' };
    }
    const { error } = await supabase
      .from('friendships')
      .delete()
      .or(
        `and(user_id.eq.${currentUserId},friend_id.eq.${friendId}),and(user_id.eq.${friendId},friend_id.eq.${currentUserId})`
      )
      .eq('status', 'accepted');
    if (error) return { error: error.message };
    return {};
  }

  const friends = getLocalFriends().filter((f) => f.id !== friendId);
  saveLocalFriends(friends);
  return {};
}
