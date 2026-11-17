/**
 * Trip Sharing Engine
 *
 * Provides utilities to:
 * - Serialize a Trip into a compact URL-safe shareable string with privacy filtering
 * - Decode and validate incoming shared trip data (supports both compact v2 and legacy v1 formats)
 * - Build shareable URLs and Telegram / messaging share links
 */

import { Trip } from './types';
import { importTripFromJson } from './dataPortability';

export interface SharePrivacyOptions {
  /** Чи включати документи Сейфу (Wi-Fi паролі, коди кейбоксів, телефони) */
  includeVault?: boolean;
  /** Чи включати номери карток, IBAN, платіжні посилання та email учасників */
  includePaymentDetails?: boolean;
}

interface CompactShareEnvelope {
  _v: 2;
  t: {
    id: string;
    n: string;
    d: string;
    ds?: string;
    c: Trip['baseCurrency'];
    sd?: string;
    ed?: string;
    cr?: Trip['customExchangeRates'];
    b?: Trip['budget'];
    gk?: Trip['groupKitty'];
  };
  p: Array<{
    i: string;
    n: string;
    a: string;
    em?: string;
    cn?: string;
    bn?: string;
    pl?: string;
    ib?: string;
  }>;
  e?: Array<{
    i: string;
    t: string;
    k: Trip['expenses'][number]['category'];
    a: number;
    c: Trip['expenses'][number]['currency'];
    r?: number;
    pb: string;
    st: Trip['expenses'][number]['splitType'];
    sp: Array<{ i: string; a: number; sv?: number }>;
    d: string;
    nt?: string;
  }>;
  s?: Array<{
    i: string;
    f: string;
    t: string;
    a: number;
    c: Trip['baseCurrency'];
    d: string;
    nt?: string;
  }>;
  it?: Array<{
    i: string;
    dn: number;
    tm?: string;
    t: string;
    l?: string;
    la?: number;
    ln?: number;
    nt?: string;
    st?: Trip['itinerary'][number]['status'];
    ce?: number;
  }>;
  pk?: Array<{
    i: string;
    t: string;
    k: Trip['packingList'][number]['category'];
    g?: boolean;
    as?: string;
    pk?: boolean;
  }>;
  vi?: Array<{
    i: string;
    t: string;
    k: NonNullable<Trip['vaultItems']>[number]['category'];
    pr?: string;
    cf?: string;
    ac?: string;
    wn?: string;
    wp?: string;
    ci?: string;
    co?: string;
    sd?: string;
    ad?: string;
    u?: string;
    ph?: string;
    nt?: string;
    pn?: boolean;
  }>;
}

function packCompactEnvelope(trip: Trip, includeVault: boolean, includePayments: boolean): CompactShareEnvelope {
  const nowFallback = trip.createdAt || new Date().toISOString();
  void nowFallback;

  const env: CompactShareEnvelope = {
    _v: 2,
    t: {
      id: trip.id,
      n: trip.name,
      d: trip.destination,
      ...(trip.description ? { ds: trip.description } : {}),
      c: trip.baseCurrency,
      ...(trip.startDate ? { sd: trip.startDate } : {}),
      ...(trip.endDate ? { ed: trip.endDate } : {}),
      ...(trip.customExchangeRates && Object.keys(trip.customExchangeRates).length > 0
        ? { cr: trip.customExchangeRates }
        : {}),
      ...(trip.budget ? { b: trip.budget } : {}),
      ...(trip.groupKitty?.isEnabled ? { gk: trip.groupKitty } : {}),
    },
    p: trip.participants.map((p) => ({
      i: p.id,
      n: p.name,
      a: p.avatarColor,
      ...(includePayments
        ? {
            ...(p.email ? { em: p.email } : {}),
            ...(p.cardNumber ? { cn: p.cardNumber } : {}),
            ...(p.bankName ? { bn: p.bankName } : {}),
            ...(p.paymentLink ? { pl: p.paymentLink } : {}),
            ...(p.iban ? { ib: p.iban } : {}),
          }
        : {}),
    })),
  };

  if (trip.expenses?.length) {
    env.e = trip.expenses.map((e) => ({
      i: e.id,
      t: e.title,
      k: e.category,
      a: e.amount,
      c: e.currency,
      ...(e.exchangeRateToBase !== 1 ? { r: e.exchangeRateToBase } : {}),
      pb: e.paidById,
      st: e.splitType,
      sp: e.splits.map((s) => ({
        i: s.participantId,
        a: s.amount,
        ...(s.specifiedValue !== undefined ? { sv: s.specifiedValue } : {}),
      })),
      d: e.date,
      ...(e.notes ? { nt: e.notes } : {}),
    }));
  }

  if (trip.settlements?.length) {
    env.s = trip.settlements.map((s) => ({
      i: s.id,
      f: s.fromParticipantId,
      t: s.toParticipantId,
      a: s.amount,
      c: s.currency,
      d: s.date,
      ...(s.notes ? { nt: s.notes } : {}),
    }));
  }

  if (trip.itinerary?.length) {
    env.it = trip.itinerary.map((it) => ({
      i: it.id,
      dn: it.dayNumber,
      ...(it.time ? { tm: it.time } : {}),
      t: it.title,
      ...(it.location ? { l: it.location } : {}),
      ...(it.lat !== undefined ? { la: it.lat } : {}),
      ...(it.lng !== undefined ? { ln: it.lng } : {}),
      ...(it.notes ? { nt: it.notes } : {}),
      ...(it.status !== 'planned' ? { st: it.status } : {}),
      ...(it.costEstimate !== undefined ? { ce: it.costEstimate } : {}),
    }));
  }

  if (trip.packingList?.length) {
    env.pk = trip.packingList.map((pk) => ({
      i: pk.id,
      t: pk.title,
      k: pk.category,
      ...(pk.isGroupItem ? { g: true } : {}),
      ...(pk.assignedToParticipantId ? { as: pk.assignedToParticipantId } : {}),
      ...(pk.isPacked ? { pk: true } : {}),
    }));
  }

  if (includeVault && trip.vaultItems?.length) {
    env.vi = trip.vaultItems.map((v) => ({
      i: v.id,
      t: v.title,
      k: v.category,
      ...(v.provider ? { pr: v.provider } : {}),
      ...(v.confirmationNumber ? { cf: v.confirmationNumber } : {}),
      ...(v.accessCode ? { ac: v.accessCode } : {}),
      ...(v.wifiNetwork ? { wn: v.wifiNetwork } : {}),
      ...(v.wifiPassword ? { wp: v.wifiPassword } : {}),
      ...(v.checkInTime ? { ci: v.checkInTime } : {}),
      ...(v.checkOutTime ? { co: v.checkOutTime } : {}),
      ...(v.seatDetails ? { sd: v.seatDetails } : {}),
      ...(v.address ? { ad: v.address } : {}),
      ...(v.url ? { u: v.url } : {}),
      ...(v.contactPhone ? { ph: v.contactPhone } : {}),
      ...(v.notes ? { nt: v.notes } : {}),
      ...(v.isPinned ? { pn: true } : {}),
    }));
  }

  return env;
}

function unpackCompactEnvelope(env: CompactShareEnvelope): Trip {
  const now = new Date().toISOString();
  const tripId = env.t.id;

  return {
    id: tripId,
    name: env.t.n,
    destination: env.t.d,
    description: env.t.ds,
    baseCurrency: env.t.c,
    startDate: env.t.sd,
    endDate: env.t.ed,
    customExchangeRates: env.t.cr,
    budget: env.t.b,
    groupKitty: env.t.gk,
    participants: (env.p || []).map((p) => ({
      id: p.i,
      name: p.n,
      avatarColor: p.a,
      email: p.em,
      cardNumber: p.cn,
      bankName: p.bn,
      paymentLink: p.pl,
      iban: p.ib,
    })),
    expenses: (env.e || []).map((e) => ({
      id: e.i,
      tripId,
      title: e.t,
      category: e.k,
      amount: e.a,
      currency: e.c,
      exchangeRateToBase: e.r ?? 1,
      paidById: e.pb,
      splitType: e.st,
      splits: (e.sp || []).map((s) => ({
        participantId: s.i,
        amount: s.a,
        specifiedValue: s.sv,
      })),
      date: e.d,
      notes: e.nt,
      createdAt: now,
    })),
    settlements: (env.s || []).map((s) => ({
      id: s.i,
      tripId,
      fromParticipantId: s.f,
      toParticipantId: s.t,
      amount: s.a,
      currency: s.c,
      date: s.d,
      notes: s.nt,
    })),
    itinerary: (env.it || []).map((it) => ({
      id: it.i,
      tripId,
      dayNumber: it.dn,
      time: it.tm,
      title: it.t,
      location: it.l,
      lat: it.la,
      lng: it.ln,
      notes: it.nt,
      status: it.st ?? 'planned',
      costEstimate: it.ce,
    })),
    packingList: (env.pk || []).map((pk) => ({
      id: pk.i,
      tripId,
      title: pk.t,
      category: pk.k,
      isGroupItem: Boolean(pk.g),
      assignedToParticipantId: pk.as,
      isPacked: Boolean(pk.pk),
    })),
    vaultItems: (env.vi || []).map((v) => ({
      id: v.i,
      tripId,
      title: v.t,
      category: v.k,
      provider: v.pr,
      confirmationNumber: v.cf,
      accessCode: v.ac,
      wifiNetwork: v.wn,
      wifiPassword: v.wp,
      checkInTime: v.ci,
      checkOutTime: v.co,
      seatDetails: v.sd,
      address: v.ad,
      url: v.u,
      contactPhone: v.ph,
      notes: v.nt,
      isPinned: Boolean(v.pn),
      createdAt: now,
      updatedAt: now,
    })),
    createdAt: now,
    updatedAt: now,
  };
}

/**
 * Encodes a Trip object into a compact URL-safe Base64 string supporting Unicode / Ukrainian text.
 * Uses compact envelope v2 to significantly shorten `#share=` URLs and QR code density.
 */
export function encodeTripToShareString(
  trip: Trip,
  options: SharePrivacyOptions = { includeVault: true, includePaymentDetails: true }
): string {
  const includeVault = options.includeVault ?? true;
  const includePaymentDetails = options.includePaymentDetails ?? true;

  const compact = packCompactEnvelope(trip, includeVault, includePaymentDetails);
  const json = JSON.stringify(compact);
  const bytes = new TextEncoder().encode(json);
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  const base64 = btoa(binary);
  return base64.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

/**
 * Decodes a URL-safe Base64 string (compact v2 or legacy v1 JSON) back into a validated Trip object.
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
    const rawParsed = JSON.parse(json) as unknown;

    if (
      typeof rawParsed === 'object' &&
      rawParsed !== null &&
      (rawParsed as { _v?: number })._v === 2 &&
      (rawParsed as { t?: unknown }).t
    ) {
      const unpacked = unpackCompactEnvelope(rawParsed as CompactShareEnvelope);
      const result = importTripFromJson(JSON.stringify(unpacked));
      return result.success && result.trip ? result.trip : null;
    }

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
 * Builds a full shareable URL containing the encoded trip in the hash fragment (#share=...).
 * Hash fragments are never transmitted in HTTP requests to servers.
 */
export function buildShareableTripUrl(
  trip: Trip,
  origin?: string,
  options?: SharePrivacyOptions
): string {
  const baseOrigin =
    origin || (typeof window !== 'undefined' ? window.location.origin + window.location.pathname : 'https://tripsplit.app');
  const encoded = encodeTripToShareString(trip, options);
  return `${baseOrigin}#share=${encoded}`;
}

/**
 * Extracts and decodes trip from the current URL hash or given string.
 */
export function extractSharedTripFromUrl(urlOrHash: string): Trip | null {
  const hashIndex = urlOrHash.indexOf('#share=');
  if (hashIndex === -1) {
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
