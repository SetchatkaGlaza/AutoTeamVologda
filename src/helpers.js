// Хелперы для шаблонов
const TZ = 'Europe/Moscow'; // Вологда живёт по московскому времени
const DAY_NAMES = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'];
const DAY_FULL = ['понедельник', 'вторник', 'среду', 'четверг', 'пятницу', 'субботу', 'воскресенье'];

const NBSP = '\u00A0';

function fmtNum(n) {
  if (n === null || n === undefined || n === '' || Number.isNaN(Number(n))) return '';
  return Math.round(Number(n)).toLocaleString('ru-RU').replace(/\s/g, NBSP);
}

function priceLabel(p) {
  const min = Number(p.min) || 0;
  const max = Number(p.max) || 0;
  if (p.from || !max) return `${p.from ? 'от ' : ''}${fmtNum(min)}${NBSP}₽`;
  return `${fmtNum(min)}–${fmtNum(max)}${NBSP}₽`;
}

function minPrice(service) {
  const list = (service.prices || []).map((p) => Number(p.min)).filter((n) => n > 0);
  return list.length ? Math.min(...list) : null;
}

const digits = (s) => String(s || '').replace(/[^\d+]/g, '');

function telHref(phone) {
  let d = digits(phone);
  if (d.startsWith('8') && d.length === 11) d = `+7${d.slice(1)}`;
  if (!d.startsWith('+')) d = `+${d}`;
  return `tel:${d}`;
}

function messengers(s) {
  const list = [];
  const wa = digits(s.whatsapp).replace('+', '');
  // Готовое приветствие: клиенту проще начать, владелец видит, что человек пришёл с сайта
  const waText = encodeURIComponent('Здравствуйте! Пишу с сайта. Хочу узнать стоимость ремонта — сейчас пришлю фото.');
  if (wa) list.push({ id: 'whatsapp', name: 'WhatsApp', href: `https://wa.me/${wa}?text=${waText}` });
  if (s.telegram) {
    const tg = String(s.telegram).trim();
    const href = /^https?:/.test(tg) ? tg : `https://t.me/${tg.replace(/^@/, '')}`;
    list.push({ id: 'telegram', name: 'Telegram', href });
  }
  if (s.max) list.push({ id: 'max', name: 'MAX', href: s.max });
  if (s.vk) {
    const m = String(s.vk).match(/vk\.com\/([\w.]+)/);
    list.push({ id: 'vk', name: 'ВКонтакте', href: m ? `https://vk.me/${m[1]}` : s.vk });
  }
  return list;
}

function nowInTz() {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: TZ,
    weekday: 'short',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).formatToParts(new Date());
  const get = (t) => parts.find((p) => p.type === t)?.value;
  const map = { Mon: 0, Tue: 1, Wed: 2, Thu: 3, Fri: 4, Sat: 5, Sun: 6 };
  return { day: map[get('weekday')], minutes: Number(get('hour')) * 60 + Number(get('minute')) };
}

const toMin = (t) => {
  const [h, m] = String(t || '0:0').split(':').map(Number);
  return (h || 0) * 60 + (m || 0);
};

function openStatus(hours = []) {
  if (!hours.length) return { open: false, text: '' };
  const { day, minutes } = nowInTz();
  const today = hours[day];
  if (today && !today.off && minutes >= toMin(today.open) && minutes < toMin(today.close)) {
    return { open: true, text: `Открыто до ${today.close}` };
  }
  if (today && !today.off && minutes < toMin(today.open)) {
    return { open: false, text: `Откроемся сегодня в ${today.open}` };
  }
  for (let i = 1; i <= 7; i += 1) {
    const idx = (day + i) % 7;
    const h = hours[idx];
    if (h && !h.off) {
      return { open: false, text: i === 1 ? `Откроемся завтра в ${h.open}` : `Откроемся в ${DAY_FULL[idx]} в ${h.open}` };
    }
  }
  return { open: false, text: 'Сейчас закрыто' };
}

// Группирует расписание: «Пн–Пт 09:00–21:00», «Сб–Вс выходной»
function hoursSummary(hours = []) {
  const groups = [];
  hours.forEach((h, i) => {
    const key = h.off ? 'off' : `${h.open}–${h.close}`;
    const last = groups[groups.length - 1];
    if (last && last.key === key) last.to = i;
    else groups.push({ key, from: i, to: i });
  });
  if (groups.length === 1) return [{ days: 'Ежедневно', time: groups[0].key === 'off' ? 'выходной' : groups[0].key }];
  return groups.map((g) => ({
    days: g.from === g.to ? DAY_NAMES[g.from] : `${DAY_NAMES[g.from]}–${DAY_NAMES[g.to]}`,
    time: g.key === 'off' ? 'выходной' : g.key,
  }));
}

// <img> с адаптивным srcset: рядом с каждой картинкой лежит уменьшенная копия *-sm.webp
function smallSrc(src) {
  return /\.webp$/.test(src || '') ? src.replace(/\.webp$/, '-sm.webp') : src;
}

function escapeAttr(s) {
  return String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
}

function img(src, alt = '', { cls = '', sizes = '100vw', eager = false, attrs = '' } = {}) {
  if (!src) return '';
  const sm = smallSrc(src);
  const srcset = sm !== src ? ` srcset="${escapeAttr(sm)} 800w, ${escapeAttr(src)} 1600w" sizes="${sizes}"` : '';
  return `<img src="${escapeAttr(src)}"${srcset} alt="${escapeAttr(alt)}"${cls ? ` class="${cls}"` : ''} ${
    eager ? 'fetchpriority="high"' : 'loading="lazy"'
  } decoding="async" ${attrs}>`;
}

function paragraphs(text = '') {
  return String(text)
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean)
    .map((p) => `<p>${escapeAttr(p).replace(/\n/g, '<br>')}</p>`)
    .join('');
}

function plural(n, forms) {
  const a = Math.abs(n) % 100;
  const b = a % 10;
  if (a > 10 && a < 20) return forms[2];
  if (b > 1 && b < 5) return forms[1];
  if (b === 1) return forms[0];
  return forms[2];
}

function fmtDate(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleDateString('ru-RU', { month: 'long', year: 'numeric' });
}

// Разбивает слово на буквы для выравнивания по ширине (подпись логотипа)
function spread(text = '') {
  return Array.from(String(text)).map((ch) => `<i>${escapeAttr(ch)}</i>`).join('');
}

module.exports = {
  spread,
  NBSP,
  DAY_NAMES,
  fmtNum,
  priceLabel,
  minPrice,
  telHref,
  messengers,
  openStatus,
  hoursSummary,
  img,
  smallSrc,
  paragraphs,
  plural,
  fmtDate,
  escapeAttr,
  toMin,
};
