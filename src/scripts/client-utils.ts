let toastTimer: number | undefined;
let clearToastTimer: number | undefined;

export function showToast(msg: string): void {
  const toast = document.getElementById('toast');
  if (!toast) return;
  window.clearTimeout(toastTimer);
  window.clearTimeout(clearToastTimer);
  toast.textContent = '';
  void toast.offsetWidth;
  toast.textContent = msg;
  toast.classList.add('show');
  toastTimer = window.setTimeout(() => {
    toast.classList.remove('show');
    clearToastTimer = window.setTimeout(() => {
      if (!toast.classList.contains('show')) {
        toast.textContent = '';
      }
    }, 220);
  }, 2200);
}

function fallbackCopy(text: string): boolean {
  try {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.top = '-9999px';
    ta.style.left = '-9999px';
    document.body.appendChild(ta);
    ta.select();
    ta.setSelectionRange(0, text.length);
    const legacyDoc = document as unknown as { execCommand?: (command: string) => boolean };
    const ok = typeof legacyDoc.execCommand === 'function' && legacyDoc.execCommand('copy');
    document.body.removeChild(ta);
    return Boolean(ok);
  } catch {
    return false;
  }
}

export async function copyText(text: string): Promise<boolean> {
  if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      return fallbackCopy(text);
    }
  }
  return fallbackCopy(text);
}
