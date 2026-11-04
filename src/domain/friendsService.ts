/**
 * friendsService — сервіс системи друзів.
 *
 * Два режими:
 * - CLOUD (Supabase): friendships таблиця з RLS-захистом
 * - LOCAL (mock): localStorage, для офлайн-розробки без Supabase
 */

import { supabase, isSupabaseConnected } from '../lib/supabase';

// ─── Types ───────────────────────────────────────────────────────────────────

export interface FriendProfile {
  id: string;
  username: string;
  fullName: string;
  avatarColor: string;
  avatarUrl?: string;
  bio?: string;
  email?: string;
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

function mapRowToFriendProfile(row: Record<string, unknown>): FriendProfile {
  return {
    id: String(row.id ?? ''),
    username: String(row.username ?? ''),
    fullName: String(row.full_name ?? ''),
    avatarColor: String(row.avatar_color ?? '#10b981'),
    avatarUrl: row.avatar_url ? String(row.avatar_url) : undefined,
    bio: row.bio ? String(row.bio) : undefined,
    email: row.email ? String(row.email) : undefined,
  };
}

// ─── Service Functions ────────────────────────────────────────────────────────

/**
 * Пошук користувачів за нікнеймом або email.
 * Повертає не більше 10 результатів.
 */
export async function searchUsers(
  query: string,
  currentUserId: string
): Promise<FriendProfile[]> {
  const q = query.trim().toLowerCase().replace(/^@/, '');
  if (q.length < 2) return [];

  if (isSupabaseConnected() && supabase) {
    const { data, error } = await supabase
      .from('profiles')
      .select('id, username, full_name, avatar_color, avatar_url, bio, email')
      .or(`username.ilike.%${q}%,full_name.ilike.%${q}%`)
      .neq('id', currentUserId)
      .limit(10);

    if (error || !data) return [];
    return (data as Record<string, unknown>[]).map(mapRowToFriendProfile);
  }

  // Local mock: повертаємо вже збережених друзів як результат пошуку
  const friends = getLocalFriends();
  return friends.filter(
    (f) =>
      f.username.toLowerCase().includes(q) ||
      f.fullName.toLowerCase().includes(q)
  );
}

/**
 * Відправити запит дружби.
 */
export async function sendFriendRequest(
  currentUserId: string,
  friendId: string
): Promise<{ error?: string }> {
  if (isSupabaseConnected() && supabase) {
    const { error } = await supabase.from('friendships').insert({
      user_id: currentUserId,
      friend_id: friendId,
      status: 'pending',
    });
    if (error) return { error: error.message };
    return {};
  }

  // Local mock
  const requests = getLocalRequests();
  const already = requests.find(
    (r) => r.user.id === friendId && r.status === 'pending'
  );
  if (already) return { error: 'Запит вже відправлено' };
  // В локальному режимі просто додаємо як прийнятого друга (спрощення)
  const friends = getLocalFriends();
  const existing = friends.find((f) => f.id === friendId);
  if (!existing) return { error: 'Користувача не знайдено' };
  return {};
}

/**
 * Отримати список друзів (статус accepted).
 */
export async function getFriendsList(currentUserId: string): Promise<FriendProfile[]> {
  if (isSupabaseConnected() && supabase) {
    // Друзі, яких ми додали
    const { data: sent } = await supabase
      .from('friendships')
      .select('friend_id, profiles!friendships_friend_id_fkey(id, username, full_name, avatar_color, avatar_url, bio, email)')
      .eq('user_id', currentUserId)
      .eq('status', 'accepted');

    // Друзі, які додали нас
    const { data: received } = await supabase
      .from('friendships')
      .select('user_id, profiles!friendships_user_id_fkey(id, username, full_name, avatar_color, avatar_url, bio, email)')
      .eq('friend_id', currentUserId)
      .eq('status', 'accepted');

    const result: FriendProfile[] = [];

    if (sent) {
      for (const row of sent as Record<string, unknown>[]) {
        const profile = row.profiles as Record<string, unknown> | null;
        if (profile) result.push(mapRowToFriendProfile(profile));
      }
    }
    if (received) {
      for (const row of received as Record<string, unknown>[]) {
        const profile = row.profiles as Record<string, unknown> | null;
        if (profile) result.push(mapRowToFriendProfile(profile));
      }
    }

    return result;
  }

  return getLocalFriends();
}

/**
 * Отримати вхідні запити (pending) від інших до нас.
 */
export async function getPendingRequests(currentUserId: string): Promise<FriendRequest[]> {
  if (isSupabaseConnected() && supabase) {
    const { data, error } = await supabase
      .from('friendships')
      .select('id, created_at, profiles!friendships_user_id_fkey(id, username, full_name, avatar_color, avatar_url, bio)')
      .eq('friend_id', currentUserId)
      .eq('status', 'pending');

    if (error || !data) return [];

    return (data as Record<string, unknown>[]).map((row) => ({
      id: String(row.id ?? ''),
      user: mapRowToFriendProfile(row.profiles as Record<string, unknown>),
      status: 'pending' as const,
      createdAt: String(row.created_at ?? ''),
    }));
  }

  return getLocalRequests().filter((r) => r.status === 'pending');
}

/**
 * Відповісти на запит дружби: accept / decline.
 */
export async function respondToFriendRequest(
  requestId: string,
  action: 'accepted' | 'declined'
): Promise<{ error?: string }> {
  if (isSupabaseConnected() && supabase) {
    const { error } = await supabase
      .from('friendships')
      .update({ status: action })
      .eq('id', requestId);
    if (error) return { error: error.message };
    return {};
  }

  // Local mock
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
  if (isSupabaseConnected() && supabase) {
    // Видаляємо обидва напрямки
    await supabase
      .from('friendships')
      .delete()
      .or(
        `and(user_id.eq.${currentUserId},friend_id.eq.${friendId}),and(user_id.eq.${friendId},friend_id.eq.${currentUserId})`
      )
      .eq('status', 'accepted');
    return {};
  }

  const friends = getLocalFriends().filter((f) => f.id !== friendId);
  saveLocalFriends(friends);
  return {};
}

