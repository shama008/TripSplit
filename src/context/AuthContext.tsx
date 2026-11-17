/**
 * Auth Context
 *
 * Централізований стан авторизації для всього додатку.
 *
 * Два режими роботи:
 * 1) CLOUD — коли є живий Supabase: реєстрація / вхід / профіль зберігаються у PostgreSQL.
 * 2) LOCAL — коли ключі не налаштовані: локальні акаунти у localStorage (з підтримкою виходу і повторного входу).
 */

import React, { createContext, useContext, useState, useEffect, useCallback, useMemo } from 'react';
import { getSupabaseClient, isSupabaseConnected } from '../lib/supabase';
import { sanitizeExternalUrl } from '../lib/sanitize';

// ─── Types ───────────────────────────────────────────────────────────────────

export interface UserProfile {
  id: string;
  email: string;
  username: string;
  fullName: string;
  avatarUrl?: string;
  avatarColor: string;
  bankName?: string;
  cardNumber?: string;
  paymentLink?: string;
  iban?: string;
  bio?: string;
  createdAt: string;
}

interface LocalAccountRecord {
  profile: UserProfile;
  passwordLengthCheck: string; // не зберігаємо відкритий пароль у localStorage (лише простий клієнтський хеш-відбиток)
}

interface AuthState {
  user: UserProfile | null;
  loading: boolean;
  isCloud: boolean;

  signUp: (email: string, password: string, fullName: string, username: string) => Promise<{ error?: string }>;
  signIn: (email: string, password: string) => Promise<{ error?: string }>;
  signInWithGoogle: () => Promise<{ error?: string }>;
  signOut: () => Promise<void>;
  updateProfile: (data: Partial<Pick<UserProfile, 'fullName' | 'avatarUrl' | 'avatarColor' | 'bankName' | 'cardNumber' | 'paymentLink' | 'iban' | 'bio'>>) => Promise<{ error?: string }>;
}

const AuthContext = createContext<AuthState | undefined>(undefined);

// ─── Local Storage helpers ───────────────────────────────────────────────────

const LOCAL_PROFILE_KEY = 'tripsplit_local_profile';
const LOCAL_ACCOUNTS_KEY = 'tripsplit_local_accounts_v1';

function simpleHash(str: string): string {
  let hash = 2166136261;
  for (let i = 0; i < str.length; i++) {
    hash ^= str.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0).toString(16);
}

function loadLocalProfile(): UserProfile | null {
  try {
    const raw = localStorage.getItem(LOCAL_PROFILE_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as UserProfile;
  } catch {
    return null;
  }
}

function saveLocalProfile(profile: UserProfile | null): void {
  try {
    if (profile) {
      localStorage.setItem(LOCAL_PROFILE_KEY, JSON.stringify(profile));
    } else {
      localStorage.removeItem(LOCAL_PROFILE_KEY);
    }
  } catch {
    // ignore quota errors
  }
}

function loadLocalAccounts(): Record<string, LocalAccountRecord> {
  try {
    const raw = localStorage.getItem(LOCAL_ACCOUNTS_KEY);
    if (!raw) return {};
    return JSON.parse(raw) as Record<string, LocalAccountRecord>;
  } catch {
    return {};
  }
}

function saveLocalAccounts(accounts: Record<string, LocalAccountRecord>): void {
  try {
    localStorage.setItem(LOCAL_ACCOUNTS_KEY, JSON.stringify(accounts));
  } catch {
    // ignore quota errors
  }
}

// ─── Supabase row → UserProfile mapper ───────────────────────────────────────

function mapRowToProfile(row: Record<string, unknown>): UserProfile {
  return {
    id: String(row.id ?? ''),
    email: String(row.email ?? ''),
    username: String(row.username ?? ''),
    fullName: String(row.full_name ?? ''),
    avatarUrl: sanitizeExternalUrl(row.avatar_url ? String(row.avatar_url) : undefined) ?? undefined,
    avatarColor: String(row.avatar_color ?? '#10b981'),
    bankName: row.bank_name ? String(row.bank_name) : undefined,
    cardNumber: row.card_number ? String(row.card_number) : undefined,
    paymentLink: sanitizeExternalUrl(row.payment_link ? String(row.payment_link) : undefined) ?? undefined,
    iban: row.iban ? String(row.iban) : undefined,
    bio: row.bio ? String(row.bio) : undefined,
    createdAt: String(row.created_at ?? new Date().toISOString()),
  };
}

// ─── Provider ────────────────────────────────────────────────────────────────

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const isCloud = isSupabaseConnected();
  const [user, setUser] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;
    let unsubscribe: (() => void) | undefined;

    if (isCloud) {
      getSupabaseClient()
        .then(async (client) => {
          if (!mounted || !client) {
            if (mounted) setLoading(false);
            return;
          }

          try {
            const {
              data: { session },
            } = await client.auth.getSession();
            if (mounted && session?.user) {
              const { data } = await client
                .from('profiles')
                .select('*')
                .eq('id', session.user.id)
                .single();
              if (mounted && data) setUser(mapRowToProfile(data));
            }
          } catch (err) {
            console.error('Supabase session restore failed:', err);
          } finally {
            if (mounted) setLoading(false);
          }

          const {
            data: { subscription },
          } = client.auth.onAuthStateChange(async (_event, session) => {
            if (!mounted) return;
            if (session?.user) {
              const { data } = await client
                .from('profiles')
                .select('*')
                .eq('id', session.user.id)
                .single();
              if (mounted && data) setUser(mapRowToProfile(data));
            } else {
              setUser(null);
            }
          });

          unsubscribe = () => subscription.unsubscribe();
        })
        .catch(() => {
          if (mounted) setLoading(false);
        });

      return () => {
        mounted = false;
        unsubscribe?.();
      };
    } else {
      const localProfile = loadLocalProfile();
      setUser(localProfile);
      setLoading(false);
    }
  }, [isCloud]);

  // ── Sign Up ───────────────────────────────────────────────────────────────
  const signUp = useCallback(
    async (
      email: string,
      password: string,
      fullName: string,
      username: string
    ): Promise<{ error?: string }> => {
      const normalizedEmail = email.trim().toLowerCase();
      const cleanUsername = username.toLowerCase().replace(/[^a-z0-9_]/g, '');
      if (cleanUsername.length < 3) {
        return { error: 'Нікнейм має бути щонайменше 3 символи (лише латиниця, цифри, _)' };
      }

      const client = isCloud ? await getSupabaseClient() : null;
      if (client) {
        // Опціональна перевірка через RPC (працює навіть для anon)
        const availRes = await client.rpc('is_username_available', {
          p_username: cleanUsername,
        });
        if (!availRes.error && availRes.data === false) {
          return { error: `Нікнейм @${cleanUsername} вже зайнятий. Спробуйте інший.` };
        }

        const { error } = await client.auth.signUp({
          email: normalizedEmail,
          password,
          options: {
            data: {
              full_name: fullName.trim(),
              username: cleanUsername,
              avatar_color: '#10b981',
            },
          },
        });
        if (error) {
          if (error.message.toLowerCase().includes('already registered')) {
            return { error: 'Користувач із таким email вже зареєстрований.' };
          }
          if (error.message.includes('duplicate') || error.message.includes('Database error')) {
            return { error: `Нікнейм @${cleanUsername} або email вже зайнятий.` };
          }
          return { error: error.message };
        }
        return {};
      } else {
        const accounts = loadLocalAccounts();
        if (accounts[normalizedEmail]) {
          return { error: 'Локальний акаунт із таким email уже існує. Увійдіть.' };
        }
        const usernameTaken = Object.values(accounts).some(
          (acc) => acc.profile.username === cleanUsername
        );
        if (usernameTaken) {
          return { error: `Нікнейм @${cleanUsername} вже зайнятий.` };
        }

        const profile: UserProfile = {
          id: `local-${Date.now()}`,
          email: normalizedEmail,
          username: cleanUsername,
          fullName: fullName.trim(),
          avatarColor: '#10b981',
          createdAt: new Date().toISOString(),
        };

        accounts[normalizedEmail] = {
          profile,
          passwordLengthCheck: simpleHash(`${normalizedEmail}:${password}`),
        };
        saveLocalAccounts(accounts);
        setUser(profile);
        saveLocalProfile(profile);
        return {};
      }
    },
    [isCloud]
  );

  // ── Sign In ───────────────────────────────────────────────────────────────
  const signIn = useCallback(
    async (email: string, password: string): Promise<{ error?: string }> => {
      const normalizedEmail = email.trim().toLowerCase();

      const client = isCloud ? await getSupabaseClient() : null;
      if (client) {
        const { error } = await client.auth.signInWithPassword({
          email: normalizedEmail,
          password,
        });
        if (error) return { error: error.message };
        return {};
      } else {
        const accounts = loadLocalAccounts();
        const record = accounts[normalizedEmail];
        if (record) {
          if (record.passwordLengthCheck !== simpleHash(`${normalizedEmail}:${password}`)) {
            return { error: 'Невірний пароль для локального акаунту.' };
          }
          setUser(record.profile);
          saveLocalProfile(record.profile);
          return {};
        }

        // Fallback для акаунтів, створених до оновлення LOCAL_ACCOUNTS_KEY
        const existing = loadLocalProfile();
        if (existing && existing.email.toLowerCase() === normalizedEmail) {
          setUser(existing);
          return {};
        }
        return { error: 'Користувача з таким email не знайдено. Зареєструйтесь.' };
      }
    },
    [isCloud]
  );

  // ── Google OAuth ──────────────────────────────────────────────────────────
  const signInWithGoogle = useCallback(async (): Promise<{ error?: string }> => {
    const client = isCloud ? await getSupabaseClient() : null;
    if (!client) {
      return { error: 'Google OAuth доступний лише після підключення Supabase.' };
    }
    const { error } = await client.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: typeof window !== 'undefined' ? window.location.origin : undefined,
      },
    });
    if (error) return { error: error.message };
    return {};
  }, [isCloud]);

  // ── Sign Out ──────────────────────────────────────────────────────────────
  const signOut = useCallback(async () => {
    const client = isCloud ? await getSupabaseClient() : null;
    if (client) {
      await client.auth.signOut();
    }
    setUser(null);
    // Очищаємо тільки поточну сесію, але зберігаємо запис в LOCAL_ACCOUNTS_KEY для повторного входу
    saveLocalProfile(null);
  }, [isCloud]);

  // ── Update Profile ────────────────────────────────────────────────────────
  const updateProfile = useCallback(
    async (
      data: Partial<
        Pick<
          UserProfile,
          'fullName' | 'avatarUrl' | 'avatarColor' | 'bankName' | 'cardNumber' | 'paymentLink' | 'iban' | 'bio'
        >
      >
    ): Promise<{ error?: string }> => {
      if (!user) return { error: 'Не авторизовано' };

      const cleanPaymentLink =
        data.paymentLink !== undefined
          ? data.paymentLink
            ? sanitizeExternalUrl(data.paymentLink)
            : undefined
          : undefined;

      if (data.paymentLink && !cleanPaymentLink) {
        return { error: 'Некоректне платіжне посилання. Використовуйте https://...' };
      }

      const sanitizedData = {
        ...data,
        ...(data.paymentLink !== undefined ? { paymentLink: cleanPaymentLink ?? undefined } : {}),
      };

      const client = isCloud ? await getSupabaseClient() : null;
      if (client) {
        const mapped: Record<string, unknown> = {};
        if (sanitizedData.fullName !== undefined) mapped.full_name = sanitizedData.fullName;
        if (sanitizedData.avatarUrl !== undefined) mapped.avatar_url = sanitizedData.avatarUrl;
        if (sanitizedData.avatarColor !== undefined) mapped.avatar_color = sanitizedData.avatarColor;
        if (sanitizedData.bankName !== undefined) mapped.bank_name = sanitizedData.bankName;
        if (sanitizedData.cardNumber !== undefined) mapped.card_number = sanitizedData.cardNumber;
        if (sanitizedData.paymentLink !== undefined) mapped.payment_link = sanitizedData.paymentLink ?? null;
        if (sanitizedData.iban !== undefined) mapped.iban = sanitizedData.iban;
        if (sanitizedData.bio !== undefined) mapped.bio = sanitizedData.bio;

        const { error } = await client
          .from('profiles')
          .update(mapped)
          .eq('id', user.id);

        if (error) return { error: error.message };

        setUser((prev) => (prev ? { ...prev, ...sanitizedData } : prev));
        return {};
      } else {
        const updated = { ...user, ...sanitizedData };
        setUser(updated);
        saveLocalProfile(updated);

        const accounts = loadLocalAccounts();
        const key = updated.email.toLowerCase();
        if (accounts[key]) {
          accounts[key].profile = updated;
          saveLocalAccounts(accounts);
        }
        return {};
      }
    },
    [user, isCloud]
  );

  const value = useMemo<AuthState>(
    () => ({ user, loading, isCloud, signUp, signIn, signInWithGoogle, signOut, updateProfile }),
    [user, loading, isCloud, signUp, signIn, signInWithGoogle, signOut, updateProfile]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

// ─── Hooks ───────────────────────────────────────────────────────────────────

export function useAuth(): AuthState {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within <AuthProvider>');
  return ctx;
}

export function useOptionalAuth(): AuthState | null {
  return useContext(AuthContext) ?? null;
}
