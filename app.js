'use strict';

const MAX_INT_DIGITS = 15;
const MAX_FRAC_DIGITS = 10; // precision limit for both input and output

const MESSAGES = {
  invalid: 'فقط عدد مثبت وارد کنید.',
  range: 'عدد خیلی بزرگ است یا بیش از ۱۰ رقم اعشار دارد.'
};

/** Converts Persian/Arabic digits and decimal marks to ASCII; drops spaces and grouping marks. */
function normalize(text) {
  return String(text)
    .replace(/[\u06F0-\u06F9]/g, (c) => c.charCodeAt(0) - 0x06f0)
    .replace(/[\u0660-\u0669]/g, (c) => c.charCodeAt(0) - 0x0660)
    .replace(/[\u066B\u060C,]/g, '.')
    .replace(/[\u066C\s\u200C\u200E\u200F]/g, '');
}

const toPersianDigits = (text) => text.replace(/\d/g, (d) => String.fromCharCode(0x06f0 + Number(d)));

/**
 * (x / 1.15) * 0.90 equals x * 18 / 23. It is computed with BigInt integers, so no
 * binary floating-point error is possible; the only rounding is the final
 * half-up rounding to 10 decimals.
 */
function evaluate(raw) {
  const s = normalize(raw);
  if (s === '') return { status: 'empty' };
  if (!/^(\d+\.?\d*|\.\d+)$/.test(s)) return { status: 'invalid' };

  const [whole = '', fraction = ''] = s.split('.');
  const frac = fraction.replace(/0+$/, '');
  if (whole.replace(/^0+/, '').length > MAX_INT_DIGITS || frac.length > MAX_FRAC_DIGITS) {
    return { status: 'range' };
  }

  const n = BigInt(whole + frac);
  const inScale = BigInt('1' + '0'.repeat(frac.length));
  const outScale = BigInt('1' + '0'.repeat(MAX_FRAC_DIGITS));
  const num = n * BigInt(18) * outScale;
  const den = BigInt(23) * inScale;
  const q = (num * BigInt(2) + den) / (den * BigInt(2));

  const intPart = (q / outScale).toString();
  const fracPart = (q % outScale).toString().padStart(MAX_FRAC_DIGITS, '0').replace(/0+$/, '');
  const grouped = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, '\u066C');
  return {
    status: 'ok',
    plain: fracPart ? intPart + '.' + fracPart : intPart,
    display: toPersianDigits(grouped + (fracPart ? '\u066B' + fracPart : ''))
  };
}

function legacyCopy(text) {
  const area = document.createElement('textarea');
  area.value = text;
  area.setAttribute('readonly', '');
  area.style.cssText = 'position:fixed;top:0;left:0;opacity:0;font-size:16px';
  document.body.appendChild(area);
  area.select();
  area.setSelectionRange(0, text.length);
  let ok = false;
  try { ok = document.execCommand('copy'); } catch (e) { /* ignored */ }
  document.body.removeChild(area);
  return ok;
}

function init() {
  const $ = (id) => document.getElementById(id);
  const input = $('amount');
  const clearBtn = $('clear');
  const copyBtn = $('copy');
  const resultEl = $('result');
  const hint = $('hint');
  const COPY_LABEL = copyBtn.textContent;
  let plain = '';
  let labelTimer;

  function render() {
    const r = evaluate(input.value);
    const ok = r.status === 'ok';
    plain = ok ? r.plain : '';
    resultEl.textContent = ok ? r.display : '—';
    resultEl.classList.toggle('is-empty', !ok);
    resultEl.classList.toggle('is-long', ok && r.display.length > 14);
    copyBtn.disabled = !ok;
    clearBtn.hidden = input.value === '';
    hint.textContent = MESSAGES[r.status] || '';
    input.setAttribute('aria-invalid', MESSAGES[r.status] ? 'true' : 'false');
  }

  input.addEventListener('input', render);

  clearBtn.addEventListener('click', () => {
    input.value = '';
    render();
    input.focus();
  });

  copyBtn.addEventListener('click', async () => {
    if (!plain) return;
    let ok = false;
    try {
      await navigator.clipboard.writeText(plain);
      ok = true;
    } catch (e) {
      ok = legacyCopy(plain);
    }
    copyBtn.textContent = ok ? 'کپی شد ✓' : 'کپی نشد';
    clearTimeout(labelTimer);
    labelTimer = setTimeout(() => { copyBtn.textContent = COPY_LABEL; }, 1500);
  });

  render();

  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('service-worker.js').catch(() => {});
    });
  }
}

if (typeof module !== 'undefined') module.exports = { evaluate };
else init();
