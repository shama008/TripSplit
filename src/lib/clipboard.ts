/**
 * Safe Clipboard Utility
 *
 * Працює як у HTTPS/localhost (через navigator.clipboard),
 * так і на локальному HTTP (напр. мобільний тест у LAN 192.168.x.x),
 * де navigator.clipboard є undefined.
 */

export async function copyToClipboard(text: string): Promise<boolean> {
  if (!text) return false;

  // 1. Сучасний Clipboard API (тільки Secure Context: HTTPS або localhost)
  if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Переходимо до fallback нижче
    }
  }

  // 2. Fallback через прихований textarea (HTTP LAN / старіші WebView)
  if (typeof document !== 'undefined') {
    try {
      const textarea = document.createElement('textarea');
      textarea.value = text;
      textarea.setAttribute('readonly', '');
      textarea.style.position = 'fixed';
      textarea.style.top = '-9999px';
      textarea.style.left = '-9999px';
      textarea.style.opacity = '0';

      document.body.appendChild(textarea);
      textarea.focus();
      textarea.select();
      const copied = document.execCommand('copy');
      document.body.removeChild(textarea);
      return copied;
    } catch {
      return false;
    }
  }

  return false;
}
