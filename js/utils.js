import { CONFIG } from './config.js';

const BN_MONTHS = [
  'জানুয়ারি', 'ফেব্রুয়ারি', 'মার্চ', 'এপ্রিল', 'মে', 'জুন',
  'জুলাই', 'আগস্ট', 'সেপ্টেম্বর', 'অক্টোবর', 'নভেম্বর', 'ডিসেম্বর'
];

const BN_MONTHS_SHORT = [
  'জানু', 'ফেব্রু', 'মার্চ', 'এপ্রি', 'মে', 'জুন',
  'জুলা', 'আগ', 'সেপ্টে', 'অক্টো', 'নভে', 'ডিসে'
];

export function escapeHtml(value) {
  if (value === null || value === undefined) return '';
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

export function formatMoney(amount, showSign = false) {
  const num = Number(amount) || 0;
  const absFormatted = new Intl.NumberFormat('en-IN', {
    minimumFractionDigits: Math.abs(num % 1) > 0.001 ? 2 : 0,
    maximumFractionDigits: 2,
  }).format(Math.abs(num));

  if (num < -0.005) return `-৳${absFormatted}`;
  if (showSign && num > 0.005) return `+৳${absFormatted}`;
  return `৳${absFormatted}`;
}

export function formatMeal(value) {
  const num = Number(value) || 0;
  return Number.isInteger(num) ? String(num) : num.toFixed(2).replace(/\.?0+$/, '');
}

export function getCurrentDhakaMonth() {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: CONFIG.TIMEZONE,
    year: 'numeric',
    month: '2-digit',
  }).formatToParts(new Date());
  const y = parts.find((p) => p.type === 'year')?.value;
  const m = parts.find((p) => p.type === 'month')?.value;
  return `${y}-${m}`;
}

export function getTodayDhakaDate() {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: CONFIG.TIMEZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(new Date());
  const y = parts.find((p) => p.type === 'year')?.value;
  const m = parts.find((p) => p.type === 'month')?.value;
  const d = parts.find((p) => p.type === 'day')?.value;
  return `${y}-${m}-${d}`;
}

export function addDays(dateStr, delta) {
  const [y, m, d] = String(dateStr).slice(0, 10).split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + delta));
  const yy = dt.getUTCFullYear();
  const mm = String(dt.getUTCMonth() + 1).padStart(2, '0');
  const dd = String(dt.getUTCDate()).padStart(2, '0');
  return `${yy}-${mm}-${dd}`;
}

export function getTomorrowDhakaDate() {
  return addDays(getTodayDhakaDate(), 1);
}

export function addMonths(monthKey, delta) {
  const [yearStr, monthStr] = monthKey.split('-');
  const d = new Date(Date.UTC(Number(yearStr), Number(monthStr) - 1 + delta, 1));
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, '0');
  return `${y}-${m}`;
}

export function formatMonthBn(monthKey) {
  if (!monthKey || !/^\d{4}-\d{2}$/.test(monthKey)) return monthKey || '';
  const [y, m] = monthKey.split('-');
  const idx = Number(m) - 1;
  return `${BN_MONTHS[idx] || m} ${y}`;
}

export function formatDateBn(dateStr) {
  if (!dateStr) return '';
  const clean = String(dateStr).slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(clean)) return clean;
  const [y, m, d] = clean.split('-');
  const idx = Number(m) - 1;
  return `${Number(d)} ${BN_MONTHS_SHORT[idx] || m}, ${y}`;
}

export function formatDateTimeBn(isoStr) {
  if (!isoStr) return '';
  try {
    const dt = new Date(isoStr);
    const datePart = new Intl.DateTimeFormat('en-CA', {
      timeZone: CONFIG.TIMEZONE,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(dt);
    const timePart = new Intl.DateTimeFormat('en-US', {
      timeZone: CONFIG.TIMEZONE,
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
    }).format(dt);
    return `${formatDateBn(datePart)} • ${timePart}`;
  } catch {
    return isoStr;
  }
}

export function getDaysInMonth(monthKey) {
  const [y, m] = monthKey.split('-').map(Number);
  const count = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const days = [];
  for (let d = 1; d <= count; d++) {
    days.push(`${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`);
  }
  return days;
}

export function getMonthOptions(centerMonth) {
  const list = [];
  for (let i = -5; i <= 2; i++) {
    const mk = addMonths(centerMonth, i);
    list.push({ value: mk, label: formatMonthBn(mk) });
  }
  return list;
}

export function getInitials(name) {
  const cleaned = String(name || '?').trim();
  if (!cleaned) return '?';
  const parts = cleaned.split(/\s+/).filter(Boolean);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export function showToast(message, type = 'info') {
  const container = document.getElementById('toast-container');
  if (!container) return;

  const toast = document.createElement('div');
  toast.className = `toast toast-${type}`;
  toast.setAttribute('role', 'status');
  toast.setAttribute('aria-live', 'polite');
  toast.innerHTML = `
    <span class="toast-dot"></span>
    <span class="toast-msg">${escapeHtml(message)}</span>
  `;
  container.appendChild(toast);

  requestAnimationFrame(() => toast.classList.add('show'));
  setTimeout(() => {
    toast.classList.remove('show');
    setTimeout(() => toast.remove(), 260);
  }, 3600);
}

export function exportToCsv(filename, headers, rows) {
  const escapeCell = (val) => {
    const s = String(val ?? '');
    if (/[",\n\r]/.test(s)) return `"${s.replaceAll('"', '""')}"`;
    return s;
  };
  const csvLines = [
    headers.map(escapeCell).join(','),
    ...rows.map((r) => r.map(escapeCell).join(',')),
  ];
  const blob = new Blob(['\uFEFF' + csvLines.join('\r\n')], {
    type: 'text/csv;charset=utf-8;',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export async function copyToClipboard(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand('copy');
    ta.remove();
    return ok;
  }
}

export function getStatusBadge(status) {
  const map = {
    active: { label: 'অ্যাক্টিভ', cls: 'badge-success' },
    pending: { label: 'অ্যাপ্রুভাল পেন্ডিং', cls: 'badge-warning' },
    rejected: { label: 'বাতিল', cls: 'badge-danger' },
    suspended: { label: 'স্থগিত', cls: 'badge-danger' },
    left: { label: 'ছেড়ে চলে গেছেন', cls: 'badge-muted' },
  };
  return map[status] || { label: status, cls: 'badge-muted' };
}

export function getPriorityMeta(priority) {
  const map = {
    urgent: { label: 'জরুরি', cls: 'badge-danger', icon: '🚨' },
    important: { label: 'গুরুত্বপূর্ণ', cls: 'badge-warning', icon: '📌' },
    normal: { label: 'সাধারণ', cls: 'badge-info', icon: 'ℹ️' },
  };
  return map[priority] || map.normal;
}
