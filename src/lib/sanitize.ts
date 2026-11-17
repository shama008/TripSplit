/**
 * Security & Sanitization Helpers
 *
 * Захист від небезпечних URL-схем (javascript:, data:, vbscript:),
 * фішингу на платіжних посиланнях та PostgREST filter-ін'єкцій.
 */

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Дозволяє виключно http: та https: посилання.
 * Повертає нормалізований URL або null, якщо посилання невалідне чи небезпечне.
 */
export function sanitizeExternalUrl(raw?: string | null): string | null {
  if (!raw || typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      return null;
    }
    return parsed.href;
  } catch {
    return null;
  }
}

/**
 * Повертає чистий hostname без "www." для безпечного відображення домену користувачу.
 */
export function getSafeHostname(rawUrl: string): string | null {
  const safe = sanitizeExternalUrl(rawUrl);
  if (!safe) return null;
  try {
    return new URL(safe).hostname.replace(/^www\./i, '');
  } catch {
    return null;
  }
}

/**
 * Перевіряє, чи належить платіжне посилання до відомого домену Monobank.
 */
export function isMonobankLink(rawUrl: string): boolean {
  const host = getSafeHostname(rawUrl)?.toLowerCase();
  if (!host) return false;
  return host === 'send.monobank.ua' || host === 'monobank.ua' || host.endsWith('.monobank.ua');
}

/**
 * Повертає безпечне label-оформлення для платіжного посилання,
 * щоб зловмисник не міг замаскувати фішинговий домен під "Monobank".
 */
export function getPaymentLinkLabel(rawUrl: string): string {
  if (isMonobankLink(rawUrl)) {
    return 'Оплатити в Monobank';
  }
  const host = getSafeHostname(rawUrl);
  return host ? `Оплатити (${host})` : 'Перейти до оплати';
}

/**
 * Валідує та очищає номер телефону для безпечного href="tel:...".
 */
export function sanitizePhoneHref(raw?: string | null): string | null {
  if (!raw || typeof raw !== 'string') return null;
  const cleaned = raw.replace(/[^+\d()-]/g, '').trim();
  const digitsCount = cleaned.replace(/\D/g, '').length;
  if (digitsCount < 3) return null;
  return `tel:${cleaned}`;
}

/**
 * Перевіряє валідність UUID (для захисту PostgREST-запитів).
 */
export function isValidUuid(value: string): boolean {
  return UUID_REGEX.test(value.trim());
}
