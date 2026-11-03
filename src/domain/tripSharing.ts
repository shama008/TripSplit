/**
 * Trip Sharing Engine
 *
 * Provides utilities to:
 * - Serialize and compress a Trip into a URL-safe shareable string
 * - Decode and validate incoming shared trip data
 * - Build shareable URLs and Telegram / messaging share links
 */

import { Trip } from './types';
import { importTripFromJson } from './dataPortability';

/**
 * Encodes a Trip object into a URL-safe Base64 string supporting Unicode / Ukrainian text.
 */
export function encodeTripToShareString(trip: Trip): string {
  // Minimize payload slightly by stripping empty optional fields
  const cleanTrip: Trip = {
    ...trip,
    expenses: trip.expenses || [],
    itinerary: trip.itinerary || [],
    packingList: trip.packingList || [],
    settlements: trip.settlements || [],
    vaultItems: trip.vaultItems || [],
  };

  const json = JSON.stringify(cleanTrip);
  const bytes = new TextEncoder().encode(json);
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  const base64 = btoa(binary);
  // URL-safe Base64: + -> -, / -> _, strip padding =
  return base64.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

/**
 * Decodes a URL-safe Base64 string back into a validated Trip object.
 * Returns null if the data is corrupted or invalid.
 */
export function decodeTripFromShareString(encoded: string): Trip | null {
  try {
    let base64 = encoded.replace(/-/g, '+').replace(/_/g, '/');
    while (base64.length % 4 !== 0) {
      base64 += '=';
    }
    const binary = atob(base64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    const json = new TextDecoder().decode(bytes);
    const result = importTripFromJson(json);
    if (result.success && result.trip) {
      return result.trip;
    }
    return null;
  } catch {
    return null;
  }
}

/**
 * Builds a full shareable URL containing the encoded trip in the hash fragment.
 */
export function buildShareableTripUrl(trip: Trip, origin?: string): string {
  const baseOrigin =
    origin || (typeof window !== 'undefined' ? window.location.origin + window.location.pathname : 'https://tripsplit.app');
  const encoded = encodeTripToShareString(trip);
  return `${baseOrigin}#share=${encoded}`;
}

/**
 * Extracts and decodes trip from the current URL hash or given string.
 */
export function extractSharedTripFromUrl(urlOrHash: string): Trip | null {
  const hashIndex = urlOrHash.indexOf('#share=');
  if (hashIndex === -1) {
    // Also support ?share= query param
    const queryIndex = urlOrHash.indexOf('share=');
    if (queryIndex === -1) return null;
    const part = urlOrHash.slice(queryIndex + 6).split('&')[0];
    return decodeTripFromShareString(part);
  }
  const hashPart = urlOrHash.slice(hashIndex + 7).split('&')[0];
  return decodeTripFromShareString(hashPart);
}

/**
 * Builds a Telegram share URL with pre-filled message text.
 */
export function buildTelegramShareUrl(trip: Trip, shareUrl: string): string {
  const text = `✈️ Запрошую до спільної подорожі в TripSplit: "${trip.name}" (${trip.destination})!\nВідкривай за посиланням, щоб переглянути маршрут, розклад і чеки:`;
  return `https://t.me/share/url?url=${encodeURIComponent(shareUrl)}&text=${encodeURIComponent(text)}`;
}

/**
 * Builds a clean invitation message for copying to clipboard.
 */
export function buildInvitationMessage(trip: Trip, shareUrl: string): string {
  return `✈️ Привіт! Долучайся до нашої подорожі "${trip.name}" (${trip.destination}) у TripSplit:\n\n🔗 ${shareUrl}\n\nТут наш маршрут, розклад по днях, спільний бюджет і розподіл чеків без втрати копійок.`;
}

