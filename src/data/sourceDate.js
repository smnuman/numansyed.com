// A source date is "2026-12-25T17:45:00-05:00", a Date header such as "Thu, 25 Dec 2026 17:45:00 -0500 (EST)",
// or a plain 2026-12-25. Quote timestamps: unquoted YAML timestamps lose their offset.
// Times show in the sender's offset. A zone name is used only when the header carries one;
// otherwise the label is "UTC" for +0000 or "UTC−5" style, and a time without an offset is read as UTC.

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const PLAIN_RE = /^(\d{4})-(\d{2})-(\d{2})$/;
const ISO_RE = /^(\d{4})-(\d{2})-(\d{2})[T ](\d{2}):(\d{2})(?::(\d{2}))?(?:\.\d+)?(Z|[+-]\d{2}:?\d{2})?$/i;
const HEADER_RE = /^(?:[A-Za-z]{3},\s*)?(\d{1,2})\s+([A-Za-z]{3})\s+(\d{4})\s+(\d{1,2}):(\d{2})(?::(\d{2}))?(?:\s+([+-]\d{4}|[A-Za-z]{1,5}))?\s*(?:\(([^)]*)\))?$/;
const HEADER_NAMES = { UT: 0, GMT: 0, Z: 0, EST: -300, EDT: -240, CST: -360, CDT: -300, MST: -420, MDT: -360, PST: -480, PDT: -420 };
const ZONE_NAME_RE = /^[A-Z]{2,5}$/;
const pad = (n) => String(n).padStart(2, '0');

function validParts(year, month, day, hour, minute, second) {
  const t = new Date(Date.UTC(year, month - 1, day, hour, minute, second));
  return t.getUTCFullYear() === year && t.getUTCMonth() === month - 1 && t.getUTCDate() === day && hour < 24 && minute < 60 && second < 60;
}

function parseOffset(text) {
  if (!text || /^z$/i.test(text)) return 0;
  const m = /^([+-])(\d{2}):?(\d{2})$/.exec(text);
  if (!m || Number(m[3]) > 59 || Number(m[2]) > 14) return null;
  const minutes = Number(m[2]) * 60 + Number(m[3]);
  return m[1] === '-' ? -minutes : minutes;
}

export function zoneName(value) {
  const name = String(value ?? '').trim().toUpperCase();
  return ZONE_NAME_RE.test(name) ? name : '';
}

function build(year, month, day, hour, minute, second, offset, zone) {
  if (!validParts(year, month, day, hour, minute, second)) return null;
  const known = offset !== null;
  const off = known ? offset : 0;
  const sign = off < 0 ? '-' : '+';
  const abs = Math.abs(off);
  const suffix = known ? sign + pad(Math.floor(abs / 60)) + ':' + pad(abs % 60) : 'Z';
  const date = year + '-' + pad(month) + '-' + pad(day);
  return { date, hour, minute, offset: off, zone, iso: date + 'T' + pad(hour) + ':' + pad(minute) + ':' + pad(second) + suffix };
}

function fromHeader(m) {
  const month = MONTHS.findIndex((name) => name.toLowerCase() === m[2].toLowerCase()) + 1;
  if (!month) return null;
  const zoneText = m[7] || '';
  let offset = null;
  let zone = '';
  if (/^[+-]\d{4}$/.test(zoneText)) offset = zoneText === '-0000' ? null : parseOffset(zoneText);
  else if (zoneText) {
    const upper = zoneText.toUpperCase();
    if (!(upper in HEADER_NAMES)) return null;
    offset = HEADER_NAMES[upper];
    zone = upper === 'UT' || upper === 'Z' ? '' : upper;
  }
  if (offset !== null && zoneName(m[8])) zone = zoneName(m[8]);
  return build(Number(m[3]), month, Number(m[1]), Number(m[4]), Number(m[5]), Number(m[6] || 0), offset, zone);
}

export function parseSourceDate(value) {
  const text = String(value ?? '').trim();
  let m = PLAIN_RE.exec(text);
  if (m) {
    const parsed = build(Number(m[1]), Number(m[2]), Number(m[3]), 0, 0, 0, null, '');
    return parsed && { date: parsed.date, iso: parsed.date, hour: null, minute: null, offset: null, zone: '' };
  }
  m = ISO_RE.exec(text);
  if (m) {
    const offset = m[7] ? parseOffset(m[7]) : null;
    if (m[7] && offset === null) return null;
    return build(Number(m[1]), Number(m[2]), Number(m[3]), Number(m[4]), Number(m[5]), Number(m[6] || 0), offset, '');
  }
  m = HEADER_RE.exec(text);
  return m ? fromHeader(m) : null;
}

export function offsetLabel(offset) {
  if (!offset) return 'UTC';
  const abs = Math.abs(offset);
  const minutes = abs % 60;
  return 'UTC' + (offset < 0 ? '\u2212' : '+') + Math.floor(abs / 60) + (minutes ? ':' + pad(minutes) : '');
}

export function formatDay(date) {
  const m = PLAIN_RE.exec(date || '');
  return m ? Number(m[3]) + ' ' + MONTHS[Number(m[2]) - 1] + ' ' + m[1] : '';
}

export function formatSourceDateTime(value, zone) {
  const parsed = parseSourceDate(value);
  if (!parsed) return '';
  const day = formatDay(parsed.date);
  if (parsed.hour === null) return day;
  const hour12 = parsed.hour % 12 || 12;
  const time = hour12 + ':' + pad(parsed.minute) + ' ' + (parsed.hour < 12 ? 'AM' : 'PM');
  return day + ', ' + time + ' ' + (zoneName(zone) || parsed.zone || offsetLabel(parsed.offset));
}
