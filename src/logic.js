// Reine Logik ohne DOM. Kalender, Stundenplan und Vorhersage wie in ha-evening-card, damit beide Karten dieselben Aussagen treffen.

export const WET_CONDITIONS = ['rainy', 'pouring', 'snowy', 'snowy-rainy', 'hail', 'lightning-rainy'];
export const WD = ['So', 'Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa'];
export const WD_LONG = ['Sonntag', 'Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag'];
export const BAD_STATES = ['unavailable', 'unknown', ''];

export const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const pad = (n) => String(n).padStart(2, '0');
export const hhmm = (d) => `${pad(d.getHours())}:${pad(d.getMinutes())}`;
export const ddmm = (d) => `${pad(d.getDate())}.${pad(d.getMonth() + 1)}.`;
export const startOfDay = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
export const isoDate = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const addDays = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
export const dayDiff = (a, b) => Math.round((startOfDay(a) - startOfDay(b)) / 86400000);
export const num = (v) => { const n = Number(v); return v === null || v === undefined || v === '' || Number.isNaN(n) ? null : n; };

/** Kalendereintrag aus der HA-API in {title, note, start, end, allDay} umrechnen (lokale Zeit). */
export function parseEvent(raw, cal = {}) {
  const part = (p) => {
    if (!p) return null;
    if (p.dateTime) return { d: new Date(p.dateTime), allDay: false };
    if (p.date) { const [y, m, dd] = p.date.split('-').map(Number); return { d: new Date(y, m - 1, dd), allDay: true }; }
    if (typeof p === 'string') return p.length <= 10 ? part({ date: p }) : part({ dateTime: p });
    return null;
  };
  const s = part(raw.start); const e = part(raw.end);
  if (!s) return null;
  return {
    title: raw.summary || '(ohne Titel)', note: raw.description || raw.location || '', start: s.d,
    end: e ? e.d : s.d, allDay: s.allDay, who: cal.name || '', recurring: !!(raw.rrule || raw.recurrence_id),
  };
}

/**
 * Tagesablauf aus einem Kalender entfernen (z. B. Freispiel, Mittagessen, Ruhezeit im KiTa-Kalender):
 * Termine mit Uhrzeit, die sich wiederholen oder deren Titel an mindestens 3 Tagen vorkommt,
 * dazu alles, was ein Wort aus `hide` im Titel trägt.
 */
export function dropRoutine(events, hide = [], routine = true) {
  const words = (Array.isArray(hide) ? hide : [hide]).filter(Boolean).map((w) => String(w).toLowerCase());
  const days = new Map();
  for (const e of events) {
    if (e.allDay) continue;
    const key = e.title.trim().toLowerCase();
    if (!days.has(key)) days.set(key, new Set());
    days.get(key).add(+startOfDay(e.start));
  }
  return events.filter((e) => {
    const t = e.title.toLowerCase();
    if (words.some((w) => t.includes(w))) return false;
    if (!routine || e.allDay) return true;
    return !(e.recurring || days.get(t.trim()).size >= 3);
  });
}

/** Termine, die den Tag `day` berühren, ganztägige zuerst, dann nach Uhrzeit. */
export function eventsForDay(events, day) {
  const from = startOfDay(day); const to = addDays(day, 1);
  return events
    .filter((e) => e.start < to && (e.end > from || (+e.end === +e.start && e.start >= from)))
    .sort((a, b) => (b.allDay - a.allDay) || (a.start - b.start) || a.title.localeCompare(b.title));
}

/** Stundenplan eines Tages: Stunden mit Uhrzeit, Beginn und Schluss. null, wenn keine Schule ist. */
export function schoolDay(events, day) {
  const lessons = eventsForDay(events, day).filter((e) => !e.allDay).sort((a, b) => a.start - b.start);
  if (!lessons.length) return null;
  return { lessons, begin: lessons[0].start, end: new Date(Math.max(...lessons.map((l) => +l.end))) };
}

export const WET_HOURLY_MM = 0.1;
export function normHourly(hourly) {
  return (hourly || [])
    .map((h) => ({ t: new Date(h.datetime).getTime(), mm: Number(h.precipitation) || 0, cond: h.condition, temp: num(h.temperature), prob: num(h.precipitation_probability) }))
    .filter((h) => !Number.isNaN(h.t))
    .sort((a, b) => a.t - b.t);
}
export function precipWord(cond) {
  if (cond === 'snowy') return 'Schnee';
  if (cond === 'snowy-rainy') return 'Schneeregen';
  if (cond === 'hail') return 'Hagel';
  return 'Regen';
}
export const isWet = (h) => h.mm >= WET_HOURLY_MM || (h.mm === 0 && h.prob != null && h.prob >= 50 && WET_CONDITIONS.includes(h.cond));

export const CLOUD = 'M18 50h30a11 11 0 0 0 1-22 15 15 0 0 0-29-3 12.5 12.5 0 0 0-2 25z';
export const sunG = (cx, cy, r) => {
  const rays = Array.from({ length: 8 }, (_, i) => {
    const a = (i * Math.PI) / 4;
    const p = (k) => [cx + Math.cos(a) * r * k, cy + Math.sin(a) * r * k].map((v) => v.toFixed(1)).join(' ');
    return `M${p(1.45)}L${p(1.95)}`;
  }).join('');
  return `<circle cx="${cx}" cy="${cy}" r="${r}" fill="var(--sun)"/><path d="${rays}" stroke="var(--sun)" stroke-width="${(r / 3.4).toFixed(1)}" stroke-linecap="round"/>`;
};
export const moonG = (cx, cy, r) => `<path d="M${cx + r * 0.35} ${cy - r}a${r} ${r} 0 1 0 ${r * 0.65} ${r * 1.55}A${r * 0.85} ${r * 0.85} 0 0 1 ${cx + r * 0.35} ${cy - r}z" fill="var(--moon)"/>`;
export const cloudG = (dark, dy = 0) => `<path d="${CLOUD}" transform="translate(0 ${dy})" fill="var(${dark ? '--cloud-dark' : '--cloud'})"/>`;
export const drops = (n) => (n === 3 ? [22, 33, 44] : [18, 26, 34, 42, 50]).map((x) => `<path d="M${x} 48l-3 9" stroke="var(--rain)" stroke-width="3.2" stroke-linecap="round"/>`).join('');
export const flakes = (xs) => xs.map((x, i) => `<circle cx="${x}" cy="${i % 2 ? 57 : 52}" r="2.8" fill="var(--snow)" stroke="var(--cloud-dark)" stroke-width=".8"/>`).join('');
export const bolt = '<path d="M34 40l-7 12h6l-3 10 10-14h-6l4-8z" fill="var(--sun)"/>';

/** Wettersymbol, gleiche Zeichnung wie in ha-weather-card. */
export function wxIcon(cond, size = 48) {
  let g;
  switch (cond) {
    case 'sunny': g = sunG(32, 32, 12); break;
    case 'clear-night': g = moonG(30, 32, 16); break;
    case 'partlycloudy': g = `${sunG(24, 24, 9)}${cloudG(false, 6)}`; break;
    case 'cloudy': g = `<path d="${CLOUD}" transform="translate(8 -8) scale(.8)" fill="var(--cloud-dark)"/>${cloudG(false, 4)}`; break;
    case 'rainy': g = `${cloudG(true, -6)}${drops(3)}`; break;
    case 'pouring': g = `${cloudG(true, -6)}${drops(5)}`; break;
    case 'snowy': g = `${cloudG(false, -6)}${flakes([22, 33, 44])}`; break;
    case 'snowy-rainy': g = `${cloudG(true, -6)}<path d="M24 48l-3 9M44 48l-3 9" stroke="var(--rain)" stroke-width="3.2" stroke-linecap="round"/>${flakes([33])}`; break;
    case 'hail': g = `${cloudG(true, -6)}${[22, 33, 44].map((x, i) => `<circle cx="${x}" cy="${i % 2 ? 56 : 52}" r="3" fill="var(--snow)" stroke="var(--rain)" stroke-width="1.4"/>`).join('')}`; break;
    case 'lightning': g = `${cloudG(true, -6)}${bolt}`; break;
    case 'lightning-rainy': g = `${cloudG(true, -6)}${bolt}<path d="M20 48l-3 9M47 48l-3 9" stroke="var(--rain)" stroke-width="3.2" stroke-linecap="round"/>`; break;
    case 'fog': g = `${cloudG(false, -8)}<path d="M14 48h36M20 55h30" stroke="var(--cloud-dark)" stroke-width="3.4" stroke-linecap="round"/>`; break;
    case 'windy':
    case 'windy-variant': g = '<path d="M8 26h30a7 7 0 1 0-7-7M8 36h40a7 7 0 1 1-7 7M8 46h22" fill="none" stroke="var(--cloud-dark)" stroke-width="4" stroke-linecap="round"/>'; break;
    case 'exceptional': g = '<path d="M32 10l24 42H8z" fill="var(--accent)"/><path d="M32 26v12M32 44v1" stroke="#0F1418" stroke-width="4" stroke-linecap="round"/>'; break;
    default: g = cloudG(false, 0);
  }
  return `<svg class="wx" width="${size}" height="${size}" viewBox="0 0 64 64" aria-hidden="true">${g}</svg>`;
}


const CLOSED = /geschlossen|schlie(ß|ss)|ferien|feiertag|keine kita/i;
/** KiTa zu? Wochenende oder ein ganztägiger Termin wie „Schließtag“. */
export function kitaClosed(events, day) {
  return day.getDay() % 6 === 0 || eventsForDay(events, day).some((e) => e.allDay && CLOSED.test(e.title));
}

/** Gleiche Fächer hintereinander zusammenfassen: [{ title, from, to, notes }] mit Stundennummern. */
export function mergeLessons(lessons) {
  const out = [];
  lessons.forEach((l, i) => {
    const last = out[out.length - 1];
    if (last && last.title === l.title) { last.to = i + 1; if (l.note) last.notes.push(l.note); }
    else out.push({ title: l.title, from: i + 1, to: i + 1, notes: l.note ? [l.note] : [] });
  });
  return out;
}

const plain = (v) => (String(v || '').replace(/<[^>]*>/g, ' ').split('\n').map((x) => x.trim()).filter(Boolean)[0] || '').replace(/\s*(bitte )?(mitbringen|mitnehmen|nicht vergessen)[.!]*$/i, '');
const startsWord = (text, word) => {
  const t = String(text).toLowerCase(); const w = String(word).toLowerCase();
  for (let i = t.indexOf(w); w && i >= 0; i = t.indexOf(w, i + 1)) if (i === 0 || !/[a-zäöüß0-9]/.test(t[i - 1])) return true;
  return false;
};

/** Vorhersage eines Tages: Stunden, Regen am Morgen (6–10 Uhr), deutlicher Regen (6–18 Uhr) und ein Satz dazu. */
export function dayForecast(hourly, day, minMm = 1) {
  const hrs = normHourly(hourly).map((h) => ({ ...h, d: new Date(h.t) })).filter((h) => +startOfDay(h.d) === +startOfDay(day)).map((h) => ({ ...h, h: h.d.getHours() }));
  const active = hrs.filter((h) => h.h >= 6 && h.h <= 20);
  const wet = active.filter(isWet);
  let text = '';
  if (active.length && !wet.length) text = active[active.length - 1].h >= 18 ? 'Bleibt trocken' : 'Erst mal trocken';
  else if (wet.length) {
    const word = precipWord(wet[0].cond);
    const dry = active.find((h) => h.h > wet[0].h && !isWet(h));
    if (wet[0].h <= 7) {
      const again = dry && active.some((h) => h.h > dry.h && isWet(h));
      text = !dry ? `${word} hält an` : again ? `${word} bis ${dry.h} Uhr, später wieder` : `${word} bis ${dry.h} Uhr, danach trocken`;
    } else text = `Trocken, ab ${wet[0].h} Uhr ${word}`;
  }
  return {
    hours: hrs, text,
    wetMorning: active.some((h) => h.h <= 9 && isWet(h)),
    gear: active.some((h) => h.h <= 18 && (h.mm >= minMm || ['pouring', 'hail', 'lightning-rainy'].includes(h.cond) || (h.prob != null && h.prob >= 80 && h.mm >= 0.5))),
    /** Wert der Stunde h oder der nächstgelegenen (höchstens 2 Stunden entfernt). */
    at: (h) => hrs.filter((x) => Math.abs(x.h - h) <= 2).sort((a, b) => Math.abs(a.h - h) - Math.abs(b.h - h))[0] || null,
  };
}

// ---------- Tag und Tageszeit ----------

export const HM = /^([01]?\d|2[0-3]):([0-5]\d)$/;
export const atTime = (day, t) => { const m = HM.exec(String(t || '')); return m ? new Date(day.getFullYear(), day.getMonth(), day.getDate(), Number(m[1]), Number(m[2])) : null; };

/**
 * Welche Routine gilt: { day, mode: 'm'|'a', target }.
 * Der Tag wechselt erst um 4 Uhr. Morgens geht es um heute, ab `swap` (Mittag) um morgen.
 */
export function phase(now, swap = '12:00') {
  const day = addDays(now, now.getHours() < 4 ? -1 : 0);
  const mode = now < atTime(day, swap) ? 'm' : 'a';
  return { day, mode, target: mode === 'm' ? day : addDays(day, 1) };
}

export function durText(min) {
  const h = Math.floor(min / 60); const m = min % 60;
  const mt = `${m} Minute${m === 1 ? '' : 'n'}`;
  return h ? `${h} Stunde${h === 1 ? '' : 'n'}${m ? ` ${mt}` : ''}` : mt;
}

/** Abfahrt: Ankunft minus Fahrzeit (live, sonst üblich) minus Puffer. null, wenn etwas fehlt. */
export function departure(leave, day, live) {
  if (!leave) return null;
  if (leave.time) return atTime(day, leave.time);
  const arrive = atTime(day, leave.arrive_by); const min = live ?? num(leave.usual);
  if (!arrive || min == null) return null;
  return new Date(+arrive - (Math.round(min) + (num(leave.buffer) ?? 5)) * 60000);
}

const FREE = /^(\S*\s?ferien|\S*\s?ferientage?|\S*feiertag|schulfrei|unterrichtsfrei)\b/i;
/** Ganztägiger Schultermin, der schulfrei bedeutet („Weihnachtsferien“, „Beweglicher Ferientag“), sonst ''. */
export function schoolFree(dates, day) {
  const e = eventsForDay(dates, day).find((x) => x.allDay && FREE.test(x.title.trim()));
  return e ? e.title : '';
}

/**
 * Tag eines Schulkinds: { state: open|free, end, reason, next, items: [{ title, sub, hot }] }.
 * hot = etwas muss mit (Regel aus `rules` oder kurze Notiz in der Stunde) oder ein besonderer Termin.
 */
export function schoolInfo(lessons, dates, day, rules = []) {
  const reason = schoolFree(dates, day);
  const school = reason ? null : schoolDay(lessons, day);
  if (!school) {
    let next = null;
    for (let d = 1; d <= 27 && !next; d++) { const x = addDays(day, d); if (!schoolFree(dates, x) && schoolDay(lessons, x)) next = x; }
    return { state: 'free', reason, next, items: [] };
  }
  const extra = eventsForDay(dates, day).map((e) => ({ title: e.title, sub: e.allDay ? 'heute' : hhmm(e.start), hot: true, special: true }));
  const items = mergeLessons(school.lessons).map((l) => {
    const rule = rules.find((r) => startsWord(l.title, r.match)); const note = l.notes.map(plain).find((n) => n && n.length <= 40);
    const bring = [...new Set([rule && rule.item, note].filter(Boolean))].join(', ');
    return { title: l.title, sub: bring, hot: !!bring };
  });
  return { state: 'open', end: school.end, items: [...extra, ...items] };
}

/** Tag eines KiTa-Kinds, gleiche Form wie schoolInfo. */
export function kitaInfo(events, day, cfg = {}, rules = [], wet = false) {
  if (kitaClosed(events, day)) {
    const closed = eventsForDay(events, day).find((e) => e.allDay && CLOSED.test(e.title));
    let next = null; for (let d = 1; d <= 27 && !next; d++) if (!kitaClosed(events, addDays(day, d))) next = addDays(day, d);
    return { state: 'free', reason: closed ? closed.title : '', next, items: [] };
  }
  const items = eventsForDay(dropRoutine(events, cfg.hide, cfg.routine !== false), day).map((e) => {
    const rule = rules.find((r) => startsWord(e.title, r.match)); const note = plain(e.note);
    const bring = (rule && rule.item) || (note.length <= 40 ? note : '');
    return { title: e.title, sub: bring || (e.allDay ? '' : hhmm(e.start)), hot: !!bring };
  });
  if (wet && cfg.rain) items.push({ title: cfg.rain, sub: 'mitnehmen', hot: true, icon: 'boot' });
  return { state: 'open', items };
}

/** Passende Kleidung aus der Vorhersage, höchstens drei: [[symbol, name, regen?]]. */
export function clothes(temp, max, wet, cond) {
  if (temp == null) return [];
  const out = [];
  if (temp <= 6) out.push(['hat', 'Mütze']);
  if (wet) out.push(['jack', 'Regenjacke', true], ['boot', 'Stiefel', true]);
  else if (temp <= 6) out.push(['jack', 'Winterjacke'], ['glove', 'Handschuhe']);
  else if (temp <= 13) out.push(['jack', 'Jacke']);
  if (temp > 6 && temp <= 18) out.push(['sweat', 'Pullover']);
  if (max >= 22 && !wet) { out.push(['shirt', 'T-Shirt']); if (['sunny', 'partlycloudy'].includes(cond)) out.push(['cap', 'Sonnenhut']); }
  if (temp > 18 && !out.some((x) => x[0] === 'shirt')) out.push(['shirt', 'T-Shirt']);
  return out.slice(0, 3);
}

// ---------- Häkchen, Punkte und Sterne ----------

const monday = (d) => addDays(d, -((d.getDay() + 6) % 7));
export const weekIndex = (d) => (d.getDay() + 6) % 7;
export const bits = (n) => { let c = 0; for (let x = n; x; x >>= 1) c += x & 1; return c; };
const hex = (a) => a.map((n) => n.toString(16)).join('.');
/**
 * Gespeicherte Form, z. B. „2027-01-14 f.7 0.0 7.7 12.f“, je Kind als Hexzahl:
 * Tag, Häkchen morgens, abends (Bitmuster), Sterne (Bit 0 = Montag), Punkte der früheren Tage dieser Woche.
 */
export const encode = (s) => `${s.day} ${hex(s.m)} ${hex(s.a)} ${hex(s.s)} ${hex(s.p)}`;

/** Lesen für den Tag `day`: Häkchen gelten nur an diesem Tag, Sterne und Punkte die ganze Woche. */
export function decode(text, day, kids) {
  const zero = () => Array(kids).fill(0); const out = { day: isoDate(day), m: zero(), a: zero(), s: zero(), p: zero() };
  const m = /^(\d{4})-(\d\d)-(\d\d) ([\da-f.]+) ([\da-f.]+) ([\da-f.]+) ([\da-f.]+)$/.exec(String(text || ''));
  if (!m) return out;
  const at = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  const list = (v) => { const p = v.split('.').map((x) => parseInt(x, 16) || 0); return zero().map((z, i) => p[i] || 0); };
  const old = { m: list(m[4]), a: list(m[5]), s: list(m[6]), p: list(m[7]) };
  if (+at === +day) return { ...out, ...old };
  if (+at < +day && +monday(at) === +monday(day)) { out.s = old.s; out.p = old.p.map((p, i) => p + bits(old.m[i]) + bits(old.a[i])); }
  return out;
}
/** Punkte der Woche: ein Punkt je Häkchen. */
export const points = (s, i) => s.p[i] + bits(s.m[i]) + bits(s.a[i]);
