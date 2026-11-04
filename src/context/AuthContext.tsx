/**
 * Auth Context
 *
 * Централізований стан авторизації для всього додатку.
 *
 * Два режими роботи:
 * 1) CLOUD — коли є живий Supabase: реєстрація / вхід / профіль зберігаються у PostgreSQL.
 * 2) LOCAL — коли ключі не налаштовані: легкий mock-профіль у localStorage для безшовної
 *    офлайн-розробки та демо без потреби у зовнішніх сервісах.
 */

import React, { createContext, useContext, useState, useEffect, useCallback, useMemo } from 'react';
import { supabase, isSupabaseConnected } from '../lib/supabase';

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

interface AuthState {
  /** Поточний профіль (null = не авторизований) */
  user: UserProfile | null;
  /** Завантаження стану сесії */
  loading: boolean;
  /** Чи підключено до живої бази Supabase */
  isCloud: boolean;

  // ─── Методи ───
  signUp: (email: string, password: string, fullName: string, username: string) => Promise<{ error?: string }>;
  signIn: (email: string, password: string) => Promise<{ error?: string }>;
  signOut: () => Promise<void>;
  updateProfile: (data: Partial<Pick<UserProfile, 'fullName' | 'avatarUrl' | 'avatarColor' | 'bankName' | 'cardNumber' | 'paymentLink' | 'iban' | 'bio'>>) => Promise<{ error?: string }>;
}

const AuthContext = createContext<AuthState | undefined>(undefined);

// ─── Local Storage helpers ───────────────────────────────────────────────────

const LOCAL_PROFILE_KEY = 'tripsplit_local_profile';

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
  if (profile) {
    localStorage.setItem(LOCAL_PROFILE_KEY, JSON.stringify(profile));
  } else {
    localStorage.removeItem(LOCAL_PROFILE_KEY);
  }
}

// ─── Supabase row → UserProfile mapper ───────────────────────────────────────

function mapRowToProfile(row: Record<string, unknown>): UserProfile {
  return {
    id: String(row.id ?? ''),
    email: String(row.email ?? ''),
    username: String(row.username ?? ''),
    fullName: String(row.full_name ?? ''),
    avatarUrl: row.avatar_url ? String(row.avatar_url) : undefined,
    avatarColor: String(row.avatar_color ?? '#10b981'),
    bankName: row.bank_name ? String(row.bank_name) : undefined,
    cardNumber: row.card_number ? String(row.card_number) : undefined,
    paymentLink: row.payment_link ? String(row.payment_link) : undefined,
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

  // ── Initialise session ────────────────────────────────────────────────────
  useEffect(() => {
    if (isCloud && supabase) {
      // Cloud mode: відновлюємо сесію з Supabase Auth
      const client = supabase;
      client.auth.getSession().then(async ({ data: { session } }) => {
        if (session?.user) {
          const { data } = await client
            .from('profiles')
            .select('*')
            .eq('id', session.user.id)
            .single();
          if (data) setUser(mapRowToProfile(data));
        }
        setLoading(false);
      });

      // Підписка на зміну стану Auth (login / logout / token refresh)
      const { data: { subscription } } = client.auth.onAuthStateChange(
        async (_event, session) => {
          if (session?.user) {
            const { data } = await client
              .from('profiles')
              .select('*')
              .eq('id', session.user.id)
              .single();
            if (data) setUser(mapRowToProfile(data));
          } else {
            setUser(null);
          }
        }
      );

      return () => subscription.unsubscribe();
    } else {
      // Local mode: профіль з localStorage
      const localProfile = loadLocalProfile();
      setUser(localProfile);
      setLoading(false);
    }
  }, [isCloud]);

  // ── Sign Up ───────────────────────────────────────────────────────────────
  const signUp = useCallback(
    async (email: string, password: string, fullName: string, username: string): Promise<{ error?: string }> => {
      const cleanUsername = username.toLowerCase().replace(/[^a-z0-9_]/g, '');
      if (cleanUsername.length < 3) {
        return { error: 'Нікнейм має бути щонайменше 3 символи (лише латиниця, цифри, _)' };
      }

      if (isCloud && supabase) {
        const client = supabase;
        // Перевіряємо унікальність нікнейму
        const { data: existing } = await client
          .from('profiles')
          .select('id')
          .eq('username', cleanUsername)
          .maybeSingle();
        if (existing) {
          return { error: `Нікнейм @${cleanUsername} вже зайнятий. Спробуйте інший.` };
        }

        const { error } = await client.auth.signUp({
          email,
          password,
          options: {
            data: {
              full_name: fullName,
              username: cleanUsername,
              avatar_color: '#10b981',
            },
          },
        });
        if (error) return { error: error.message };
        return {};
      } else {
        // Local mode: створюємо мок-профіль
        const profile: UserProfile = {
          id: `local-${Date.now()}`,
          email,
          username: cleanUsername,
          fullName,
          avatarColor: '#10b981',
          createdAt: new Date().toISOString(),
        };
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
      if (isCloud && supabase) {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) return { error: error.message };
        return {};
      } else {
        // Local mode: шукаємо збережений профіль або створюємо
        const existing = loadLocalProfile();
        if (existing && existing.email === email) {
          setUser(existing);
          return {};
        }
        return { error: 'Користувача з таким email не знайдено. Зареєструйтесь.' };
      }
    },
    [isCloud]
  );

  // ── Sign Out ──────────────────────────────────────────────────────────────
  const signOut = useCallback(async () => {
    if (isCloud && supabase) {
      const client = supabase;
      await client.auth.signOut();
    }
    setUser(null);
    saveLocalProfile(null);
  }, [isCloud]);

  // ── Update Profile ────────────────────────────────────────────────────────
  const updateProfile = useCallback(
    async (data: Partial<Pick<UserProfile, 'fullName' | 'avatarUrl' | 'avatarColor' | 'bankName' | 'cardNumber' | 'paymentLink' | 'iban' | 'bio'>>): Promise<{ error?: string }> => {
      if (!user) return { error: 'Не авторизовано' };

      if (isCloud && supabase) {
        const client = supabase;
        const mapped: Record<string, unknown> = {};
        if (data.fullName !== undefined) mapped.full_name = data.fullName;
        if (data.avatarUrl !== undefined) mapped.avatar_url = data.avatarUrl;
        if (data.avatarColor !== undefined) mapped.avatar_color = data.avatarColor;
        if (data.bankName !== undefined) mapped.bank_name = data.bankName;
        if (data.cardNumber !== undefined) mapped.card_number = data.cardNumber;
        if (data.paymentLink !== undefined) mapped.payment_link = data.paymentLink;
        if (data.iban !== undefined) mapped.iban = data.iban;
        if (data.bio !== undefined) mapped.bio = data.bio;

        const { error } = await client
          .from('profiles')
          .update(mapped)
          .eq('id', user.id);

        if (error) return { error: error.message };

        setUser((prev) => prev ? { ...prev, ...data } : prev);
        return {};
      } else {
        const updated = { ...user, ...data };
        setUser(updated);
        saveLocalProfile(updated);
        return {};
      }
    },
    [user, isCloud]
  );

  const value = useMemo<AuthState>(
    () => ({ user, loading, isCloud, signUp, signIn, signOut, updateProfile }),
    [user, loading, isCloud, signUp, signIn, signOut, updateProfile]
  );

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}

// ─── Hook ────────────────────────────────────────────────────────────────────

export function useAuth(): AuthState {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within <AuthProvider>');
  return ctx;
}

