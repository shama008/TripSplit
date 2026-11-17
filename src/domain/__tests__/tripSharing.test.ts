import { describe, it, expect } from 'vitest';
import {
  encodeTripToShareString,
  decodeTripFromShareString,
  buildShareableTripUrl,
  extractSharedTripFromUrl,
  buildTelegramShareUrl,
  buildInvitationMessage,
} from '../tripSharing';
import { DEMO_TRIP } from '../demoData';

describe('tripSharing', () => {
  it('encodes and decodes a trip with Ukrainian characters flawlessly', () => {
    const encoded = encodeTripToShareString(DEMO_TRIP);
    expect(typeof encoded).toBe('string');
    expect(encoded.length).toBeGreaterThan(50);
    // URL-safe checks
    expect(encoded).not.toContain('+');
    expect(encoded).not.toContain('/');
    expect(encoded).not.toContain('=');

    const decoded = decodeTripFromShareString(encoded);
    expect(decoded).not.toBeNull();
    expect(decoded?.name).toBe(DEMO_TRIP.name);
    expect(decoded?.destination).toBe(DEMO_TRIP.destination);
    expect(decoded?.participants.length).toBe(DEMO_TRIP.participants.length);
    expect(decoded?.itinerary.length).toBe(DEMO_TRIP.itinerary.length);
  });

  it('builds and extracts shareable trip URL properly', () => {
    const origin = 'https://tripsplit.app/travel';
    const shareUrl = buildShareableTripUrl(DEMO_TRIP, origin);

    expect(shareUrl.startsWith('https://tripsplit.app/travel#share=')).toBe(true);

    const extracted = extractSharedTripFromUrl(shareUrl);
    expect(extracted).not.toBeNull();
    expect(extracted?.name).toBe(DEMO_TRIP.name);
  });

  it('supports extraction from query string as well', () => {
    const encoded = encodeTripToShareString(DEMO_TRIP);
    const queryUrl = `https://tripsplit.app/?share=${encoded}&utm_source=chat`;

    const extracted = extractSharedTripFromUrl(queryUrl);
    expect(extracted).not.toBeNull();
    expect(extracted?.name).toBe(DEMO_TRIP.name);
  });

  it('returns null on invalid or corrupted string', () => {
    expect(decodeTripFromShareString('invalid-gibberish-string')).toBeNull();
    expect(decodeTripFromShareString('')).toBeNull();
    expect(extractSharedTripFromUrl('https://tripsplit.app/#other-hash')).toBeNull();
  });

  it('builds valid Telegram share URL and invitation message', () => {
    const shareUrl = 'https://tripsplit.app/#share=test12345';
    const tgUrl = buildTelegramShareUrl(DEMO_TRIP, shareUrl);
    expect(tgUrl.startsWith('https://t.me/share/url?')).toBe(true);
    expect(tgUrl).toContain(encodeURIComponent(shareUrl));

    const msg = buildInvitationMessage(DEMO_TRIP, shareUrl);
    expect(msg).toContain(DEMO_TRIP.name);
    expect(msg).toContain(shareUrl);
  });

  it('strips vault items and bank card details when privacy options disable them', () => {
    const tripWithSecrets = {
      ...DEMO_TRIP,
      participants: DEMO_TRIP.participants.map((p, idx) =>
        idx === 0
          ? {
              ...p,
              cardNumber: '4441 1144 8888 9999',
              bankName: 'Monobank',
              paymentLink: 'https://send.monobank.ua/jar/secret',
              iban: 'UA213223130000026007233566001',
            }
          : p
      ),
      vaultItems: [
        {
          id: 'v-secret',
          tripId: DEMO_TRIP.id,
          title: 'Код від дверей',
          category: 'lodging' as const,
          wifiPassword: 'SecretWifiPassword',
          accessCode: '1234#',
          isPinned: true,
          createdAt: '2026-07-01T10:00:00Z',
          updatedAt: '2026-07-01T10:00:00Z',
        },
      ],
    };

    const sanitizedEncoded = encodeTripToShareString(tripWithSecrets, {
      includeVault: false,
      includePaymentDetails: false,
    });
    const decoded = decodeTripFromShareString(sanitizedEncoded);

    expect(decoded).not.toBeNull();
    expect(decoded?.vaultItems).toEqual([]);
    expect(decoded?.participants[0].cardNumber).toBeUndefined();
    expect(decoded?.participants[0].bankName).toBeUndefined();
    expect(decoded?.participants[0].paymentLink).toBeUndefined();
    expect(decoded?.participants[0].iban).toBeUndefined();
  });

  it('produces significantly shorter URLs with compact v2 encoding and still decodes legacy v1 links', () => {
    const rawJson = JSON.stringify(DEMO_TRIP);
    const bytes = new TextEncoder().encode(rawJson);
    let bin = '';
    for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
    const legacyV1 = btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');

    const compactV2 = encodeTripToShareString(DEMO_TRIP);
    expect(compactV2.length).toBeLessThan(legacyV1.length);

    const decodedLegacy = decodeTripFromShareString(legacyV1);
    expect(decodedLegacy).not.toBeNull();
    expect(decodedLegacy?.name).toBe(DEMO_TRIP.name);
  });
});
