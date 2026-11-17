/**
 * Supabase Client (Lazy-loaded)
 *
 * Завантажує SDK `@supabase/supabase-js` динамічно ЛИШЕ коли налаштовані
 * реальні змінні середовища, щоб не обтяжувати початковий бандл в офлайн-режимі.
 */

import type { SupabaseClient } from '@supabase/supabase-js';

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

let cachedClientPromise: Promise<SupabaseClient | null> | null = null;

/**
 * Повертає true, якщо змінні середовища Supabase налаштовані.
 */
export function isSupabaseConnected(): boolean {
  return isConfigured();
}

/**
 * Повертає ініціалізований клієнт Supabase або null (ліниво підвантажуючи SDK).
 */
export async function getSupabaseClient(): Promise<SupabaseClient | null> {
  if (!isConfigured()) return null;

  if (!cachedClientPromise) {
    cachedClientPromise = import('@supabase/supabase-js')
      .then(({ createClient }) =>
        createClient(supabaseUrl!, supabaseAnonKey!, {
          auth: {
            autoRefreshToken: true,
            persistSession: true,
            detectSessionInUrl: true,
          },
        })
      )
      .catch((err) => {
        console.error('Failed to lazy-load Supabase client:', err);
        cachedClientPromise = null;
        return null;
      });
  }

  return cachedClientPromise;
}
