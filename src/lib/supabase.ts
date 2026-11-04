/**
 * Supabase Client
 *
 * Створює клієнта Supabase для взаємодії з PostgreSQL, Auth та Realtime.
 * Якщо змінні середовища не налаштовані — повертає null,
 * що дозволяє додатку працювати у локальному офлайн-режимі.
 */

import { createClient, SupabaseClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

function isConfigured(): boolean {
  return !!(
    supabaseUrl &&
    supabaseAnonKey &&
    supabaseUrl !== 'https://your-project.supabase.co' &&
    supabaseAnonKey !== 'your-anon-key' &&
    supabaseUrl.startsWith('https://')
  );
}

/**
 * Supabase client — null коли ключі не налаштовані (працює в офлайн-режимі).
 */
export const supabase: SupabaseClient | null = isConfigured()
  ? createClient(supabaseUrl!, supabaseAnonKey!, {
      auth: {
        autoRefreshToken: true,
        persistSession: true,
        detectSessionInUrl: true,
      },
    })
  : null;

/**
 * Повертає true, якщо Supabase клієнт підключено до живої бази даних.
 */
export function isSupabaseConnected(): boolean {
  return supabase !== null;
}

