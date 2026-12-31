/* ha-kids-card – erzeugt aus src/, nicht von Hand ändern */
(() => {
// Reine Logik ohne DOM. Kalender, Stundenplan und Vorhersage wie in ha-evening-card, damit beide Karten dieselben Aussagen treffen.

const WET_CONDITIONS = ['rainy', 'pouring', 'snowy', 'snowy-rainy', 'hail', 'lightning-rainy'];
const WD = ['So', 'Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa'];
const WD_LONG = ['Sonntag', 'Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag'];
const BAD_STATES = ['unavailable', 'unknown', ''];

const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const pad = (n) => String(n).padStart(2, '0');
const hhmm = (d) => `${pad(d.getHours())}:${pad(d.getMinutes())}`;
const ddmm = (d) => `${pad(d.getDate())}.${pad(d.getMonth() + 1)}.`;
const startOfDay = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
const isoDate = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const addDays = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
const dayDiff = (a, b) => Math.round((startOfDay(a) - startOfDay(b)) / 86400000);
const num = (v) => { const n = Number(v); return v === null || v === undefined || v === '' || Number.isNaN(n) ? null : n; };

/** Kalendereintrag aus der HA-API in {title, note, start, end, allDay} umrechnen (lokale Zeit). */
function parseEvent(raw, cal = {}) {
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
function dropRoutine(events, hide = [], routine = true) {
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
function eventsForDay(events, day) {
  const from = startOfDay(day); const to = addDays(day, 1);
  return events
    .filter((e) => e.start < to && (e.end > from || (+e.end === +e.start && e.start >= from)))
    .sort((a, b) => (b.allDay - a.allDay) || (a.start - b.start) || a.title.localeCompare(b.title));
}

/** Stundenplan eines Tages: Stunden mit Uhrzeit, Beginn und Schluss. null, wenn keine Schule ist. */
function schoolDay(events, day) {
  const lessons = eventsForDay(events, day).filter((e) => !e.allDay).sort((a, b) => a.start - b.start);
  if (!lessons.length) return null;
  return { lessons, begin: lessons[0].start, end: new Date(Math.max(...lessons.map((l) => +l.end))) };
}

const WET_HOURLY_MM = 0.1;
function normHourly(hourly) {
  return (hourly || [])
    .map((h) => ({ t: new Date(h.datetime).getTime(), mm: Number(h.precipitation) || 0, cond: h.condition, temp: num(h.temperature), prob: num(h.precipitation_probability) }))
    .filter((h) => !Number.isNaN(h.t))
    .sort((a, b) => a.t - b.t);
}
function precipWord(cond) {
  if (cond === 'snowy') return 'Schnee';
  if (cond === 'snowy-rainy') return 'Schneeregen';
  if (cond === 'hail') return 'Hagel';
  return 'Regen';
}
const isWet = (h) => h.mm >= WET_HOURLY_MM || (h.mm === 0 && h.prob != null && h.prob >= 50 && WET_CONDITIONS.includes(h.cond));

const CLOUD = 'M18 50h30a11 11 0 0 0 1-22 15 15 0 0 0-29-3 12.5 12.5 0 0 0-2 25z';
const sunG = (cx, cy, r) => {
  const rays = Array.from({ length: 8 }, (_, i) => {
    const a = (i * Math.PI) / 4;
    const p = (k) => [cx + Math.cos(a) * r * k, cy + Math.sin(a) * r * k].map((v) => v.toFixed(1)).join(' ');
    return `M${p(1.45)}L${p(1.95)}`;
  }).join('');
  return `<circle cx="${cx}" cy="${cy}" r="${r}" fill="var(--sun)"/><path d="${rays}" stroke="var(--sun)" stroke-width="${(r / 3.4).toFixed(1)}" stroke-linecap="round"/>`;
};
const moonG = (cx, cy, r) => `<path d="M${cx + r * 0.35} ${cy - r}a${r} ${r} 0 1 0 ${r * 0.65} ${r * 1.55}A${r * 0.85} ${r * 0.85} 0 0 1 ${cx + r * 0.35} ${cy - r}z" fill="var(--moon)"/>`;
const cloudG = (dark, dy = 0) => `<path d="${CLOUD}" transform="translate(0 ${dy})" fill="var(${dark ? '--cloud-dark' : '--cloud'})"/>`;
const drops = (n) => (n === 3 ? [22, 33, 44] : [18, 26, 34, 42, 50]).map((x) => `<path d="M${x} 48l-3 9" stroke="var(--rain)" stroke-width="3.2" stroke-linecap="round"/>`).join('');
const flakes = (xs) => xs.map((x, i) => `<circle cx="${x}" cy="${i % 2 ? 57 : 52}" r="2.8" fill="var(--snow)" stroke="var(--cloud-dark)" stroke-width=".8"/>`).join('');
const bolt = '<path d="M34 40l-7 12h6l-3 10 10-14h-6l4-8z" fill="var(--sun)"/>';

/** Wettersymbol, gleiche Zeichnung wie in ha-weather-card. */
function wxIcon(cond, size = 48) {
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
function kitaClosed(events, day) {
  return day.getDay() % 6 === 0 || eventsForDay(events, day).some((e) => e.allDay && CLOSED.test(e.title));
}

/** Gleiche Fächer hintereinander zusammenfassen: [{ title, from, to, notes }] mit Stundennummern. */
function mergeLessons(lessons) {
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
function dayForecast(hourly, day, minMm = 1) {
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

const HM = /^([01]?\d|2[0-3]):([0-5]\d)$/;
const atTime = (day, t) => { const m = HM.exec(String(t || '')); return m ? new Date(day.getFullYear(), day.getMonth(), day.getDate(), Number(m[1]), Number(m[2])) : null; };

/**
 * Welche Routine gilt: { day, mode: 'm'|'a', target }.
 * Der Tag wechselt erst um 4 Uhr. Morgens geht es um heute, ab `swap` (Mittag) um morgen.
 */
function phase(now, swap = '12:00') {
  const day = addDays(now, now.getHours() < 4 ? -1 : 0);
  const mode = now < atTime(day, swap) ? 'm' : 'a';
  return { day, mode, target: mode === 'm' ? day : addDays(day, 1) };
}

function durText(min) {
  const h = Math.floor(min / 60); const m = min % 60;
  const mt = `${m} Minute${m === 1 ? '' : 'n'}`;
  return h ? `${h} Stunde${h === 1 ? '' : 'n'}${m ? ` ${mt}` : ''}` : mt;
}

/** Abfahrt: Ankunft minus Fahrzeit (live, sonst üblich) minus Puffer. null, wenn etwas fehlt. */
function departure(leave, day, live) {
  if (!leave) return null;
  if (leave.time) return atTime(day, leave.time);
  const arrive = atTime(day, leave.arrive_by); const min = live ?? num(leave.usual);
  if (!arrive || min == null) return null;
  return new Date(+arrive - (Math.round(min) + (num(leave.buffer) ?? 5)) * 60000);
}

const FREE = /^(\S*\s?ferien|\S*\s?ferientage?|\S*feiertag|schulfrei|unterrichtsfrei)\b/i;
/** Ganztägiger Schultermin, der schulfrei bedeutet („Weihnachtsferien“, „Beweglicher Ferientag“), sonst ''. */
function schoolFree(dates, day) {
  const e = eventsForDay(dates, day).find((x) => x.allDay && FREE.test(x.title.trim()));
  return e ? e.title : '';
}

/**
 * Tag eines Schulkinds: { state: open|free, end, reason, next, items: [{ title, sub, hot }] }.
 * hot = etwas muss mit (Regel aus `rules` oder kurze Notiz in der Stunde) oder ein besonderer Termin.
 */
function schoolInfo(lessons, dates, day, rules = []) {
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
function kitaInfo(events, day, cfg = {}, rules = [], wet = false) {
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
function clothes(temp, max, wet, cond) {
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
const weekIndex = (d) => (d.getDay() + 6) % 7;
const bits = (n) => { let c = 0; for (let x = n; x; x >>= 1) c += x & 1; return c; };
const hex = (a) => a.map((n) => n.toString(16)).join('.');
/**
 * Gespeicherte Form, z. B. „2027-01-14 f.7 0.0 7.7 12.f“, je Kind als Hexzahl:
 * Tag, Häkchen morgens, abends (Bitmuster), Sterne (Bit 0 = Montag), Punkte der früheren Tage dieser Woche.
 */
const encode = (s) => `${s.day} ${hex(s.m)} ${hex(s.a)} ${hex(s.s)} ${hex(s.p)}`;

/** Lesen für den Tag `day`: Häkchen gelten nur an diesem Tag, Sterne und Punkte die ganze Woche. */
function decode(text, day, kids) {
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
const points = (s, i) => s.p[i] + bits(s.m[i]) + bits(s.a[i]);

// Symbole, gezeichnet auf 48 × 48. Klasse f = getönte Fläche.
const ICONS = {
  shirt: '<path class="f" d="M17 7 6 13l4 9 5-2v21h18V20l5 2 4-9-11-6c-1 4-4 6-7 6s-6-2-7-6z"/>',
  food: '<path class="f" d="M6 24h36c0 9-6 16-14 16h-8C12 40 6 33 6 24z"/><path d="M16 17c-2-3 2-5 0-8M24 17c-2-3 2-5 0-8M32 17c-2-3 2-5 0-8M16 44h16"/>',
  tooth: '<path class="f" d="M5 28h38a3 3 0 0 1 0 7H5a3 3 0 0 1 0-7z"/><path class="f" d="M5 18h15v10H5z"/><path d="M10 18v10M15 18v10M9 11h.01M16 8h.01M23 12h.01"/>',
  hair: '<path class="f" d="M6 13h36v10H6z"/><path d="M9 23v13M14 23v13M19 23v13M24 23v13M29 23v13M34 23v13M39 23v13"/>',
  bag: '<path class="f" d="M10 20a10 10 0 0 1 10-10h8a10 10 0 0 1 10 10v22H10z"/><path d="M18 10V7a3 3 0 0 1 3-3h6a3 3 0 0 1 3 3v3M16 29h16v13M16 29v13M16 19h16M24 29v4"/>',
  shoe: '<path class="f" d="M5 16c4 3 9 3 12-1l10 10c3 3 8 3 12 4 4 1 5 4 5 8H5z"/><path d="M5 31h38M21 25l4-4M25 28l4-4"/>',
  pj: '<path class="f" d="M17 5 6 11l4 9 5-2v17h18V18l5 2 4-9-11-6-7 7z"/><path d="M24 12v23M19 23h.01M29 23h.01M19 29h.01M29 29h.01M15 39h18v4H15z"/>',
  wc: '<path class="f" d="M12 5h12v17H12z"/><path class="f" d="M10 22h30c0 8-5 13-12 13H20c-6 0-10-5-10-13z"/><path d="M18 35l-2 8h18l-2-9M17 10h3"/>',
  book: '<path class="f" d="M24 12c-5-4-11-5-19-5v30c8 0 14 1 19 5 5-4 11-5 19-5V7c-8 0-14 1-19 5z"/><path d="M24 12v30M11 15c3 0 5 1 7 2M11 23c3 0 5 1 7 2M37 15c-3 0-5 1-7 2M37 23c-3 0-5 1-7 2"/>',
  home: '<path class="f" d="M8 22v20h32V22"/><path d="M4 25 24 7l20 18M20 42V30h8v12"/>',
  school: '<path class="f" d="M5 22h38v20H5z"/><path class="f" d="M15 22 24 13l9 9v20H15z"/><path d="M24 13V4h8v5h-8M21 42v-8h6v8M24 25h.01M9 29h2M9 35h2M37 29h2M37 35h2"/>',
  car: '<path class="f" d="M5 33v-8l5-2 5-9h16l7 9 5 2v8z"/><path d="M13 23h23M25 14v9"/><circle cx="14" cy="34" r="4" fill="currentColor"/><circle cx="34" cy="34" r="4" fill="currentColor"/>',
  moon: '<path class="f" d="M40 29A17 17 0 0 1 19 8a17 17 0 1 0 21 21z"/>',
  bed: '<path class="f" d="M5 26h38v10H5z"/><path d="M5 10v32M43 36v6M43 26c0-5-3-7-8-7H20v7"/><circle class="f" cx="12" cy="20" r="4"/>',
  hat: '<path class="f" d="M9 32c0-12 6-18 15-18s15 6 15 18z"/><path class="f" d="M6 32h36v8H6z"/><circle class="f" cx="24" cy="9" r="4.500"/>',
  jack: '<path class="f" d="M16 10 7 15 4 35h7l2-10v18h22V25l2 10h7l-3-20-9-5"/><path class="f" d="M16 10c0-7 16-7 16 0 0 5-4 7-8 7s-8-2-8-7z"/><path d="M24 17v26"/>',
  boot: '<path class="f" d="M14 5h15v22c2 3 13 3 13 14H14z"/><path d="M14 12h15M14 36h27"/>',
  num: '<rect class="f" x="7" y="7" width="34" height="34" rx="5"/><path d="M15 16v7M11.500 19.500h7M29 19.500h7M12 29l6 6M18 29l-6 6M29 30h7M29 35h7"/>',
  abc: '<path class="f" d="m8 40 2-10L32 8l8 8-22 22z"/><path d="m27 13 8 8M10 30l8 8"/>',
  ball: '<circle class="f" cx="24" cy="24" r="18"/><path d="m24 16 8 6-3 9H19l-3-9zM24 16V6M32 22l9-4M29 31l6 8M19 31l-6 8M16 22l-9-4"/>',
  music: '<path d="M18 36V10l20-4v26"/><circle class="f" cx="13" cy="36" r="5"/><circle class="f" cx="33" cy="32" r="5"/>',
  leaf: '<path class="f" d="M8 40C4 18 18 6 42 7c0 24-12 36-30 29"/><path d="M8 42c4-12 12-20 22-24"/>',
  // Teddy und Käfer haben eigene Farben (Klassen teddy, snout, red, dot, spot) statt der Kinderfarbe
  bear: '<circle class="teddy" cx="12" cy="13" r="6"/><circle class="teddy" cx="36" cy="13" r="6"/><circle class="teddy" cx="24" cy="26" r="16"/><ellipse class="snout" cx="24" cy="31.500" rx="8" ry="6.500"/><g class="spot"><path d="M17.500 21h.01M30.500 21h.01M24 30v2.500M21 34c2 1.500 4 1.500 6 0M22.500 29h3"/></g>',
  ladybug: '<path d="M19 9c-1-3-3-5-6-5M29 9c1-3 3-5 6-5M9 21l-5-3M7 29H2M10 37l-4 4M39 21l5-3M41 29h5M38 37l4 4"/><path class="dot" d="M14 17c0-6 4-9 10-9s10 3 10 9z"/><circle class="red" cx="24" cy="29" r="16"/><g class="spot"><path d="M24 13v32"/><circle cx="17" cy="23" r="2.200"/><circle cx="31" cy="23" r="2.200"/><circle cx="15" cy="32" r="2.200"/><circle cx="33" cy="32" r="2.200"/><circle cx="19.500" cy="38.500" r="1.800"/><circle cx="28.500" cy="38.500" r="1.800"/></g>',
  sing: '<path class="f" d="M5 18h7l12-9v30l-12-9H5z"/><path d="M31 17c4 4 4 10 0 14M37 11c7 7 7 19 0 26"/>',
  star: '<path d="m24 5 6 12.500 13.500 2-9.800 9.600 2.300 13.500L24 36.200 12 42.600l2.300-13.500L4.500 19.500l13.500-2z"/>',
  check: '<path d="m10 25 10 10 19-21"/>',
  glove: '<path class="f" d="M13 34V13a4 4 0 0 1 8 0V9a4 4 0 0 1 8 0v4a4 4 0 0 1 7 2v19z"/><path class="f" d="M13 27 7 21a3.500 3.500 0 0 0-3 6l9 9M12 34h25v8H12z"/>',
  sweat: '<path class="f" d="M17 7 8 12 4 36h8l2-10v16h20V26l2 10h8l-4-24-9-5c-1 4-4 5-7 5s-6-1-7-5z"/><path d="M14 36h20"/>',
  cap: '<path class="f" d="M12 30c0-14 5-19 12-19s12 5 12 19"/><path class="f" d="M4 32c8-4 32-4 40 0-6 7-34 7-40 0z"/>',
  sun: '<circle class="f" cx="24" cy="24" r="9"/><path d="M24 5v5M24 38v5M5 24h5M38 24h5M10.500 10.500l3.500 3.500M34 34l3.500 3.500M37.500 10.500 34 14M14 34l-3.500 3.500"/>',
  art: '<path class="f" d="M24 6C13 6 5 14 5 24s8 18 18 18c4 0 4-3 3-5-2-4 1-7 5-7h5c4 0 7-3 7-8C43 12 35 6 24 6z"/><path d="M14 22h.01M19 14h.01M29 13h.01M36 20h.01" stroke-width="5"/>',
  swim: '<circle class="f" cx="34" cy="17" r="5"/><path d="M6 26l12-9 9 9M5 33c4-4 7-4 10 0s6 4 9 0 6-4 9 0 6 4 10 0M5 41c4-4 7-4 10 0s6 4 9 0 6-4 9 0 6 4 10 0"/>',
  talk: '<path class="f" d="M6 9h36v24H22l-9 8v-8H6z"/><path d="M14 18h20M14 25h12"/>',
  heart: '<path class="f" d="M24 41C10 31 5 24 5 17a9.500 9.500 0 0 1 19-3 9.500 9.500 0 0 1 19 3c0 7-5 14-19 24z"/>',
};

/** Symbol aus dem eigenen Satz oder ein mdi:-Symbol von Home Assistant. */
const icon = (n) => (ICONS[n] ? `<svg class="i" viewBox="0 0 48 48" aria-hidden="true">${ICONS[n]}</svg>`
  : /^[a-z]+:[a-z0-9-]+$/.test(n) ? `<ha-icon class="i" icon="${n}"></ha-icon>` : `<svg class="i" viewBox="0 0 48 48" aria-hidden="true">${ICONS.star}</svg>`);

const TOPICS = [
  [/mathe|rechnen/i, 'num'], [/deutsch|schreib|lesen/i, 'abc'], [/schwimm/i, 'swim'], [/sport|turn|bewegung/i, 'ball'], [/sach|natur|wald|garten/i, 'leaf'],
  [/musik|sing|chor|lied/i, 'music'], [/kunst|mal|bastel|werk/i, 'art'], [/englisch|französisch|sprach/i, 'talk'], [/reli|ethik|gottes/i, 'heart'],
  [/spielzeug|kuschel/i, 'bear'], [/fr(ü|ue)hst(ü|ue)ck|essen|koch|back/i, 'food'], [/ausflug|wander|zoo/i, 'shoe'], [/regen|matsch|gummi/i, 'boot'], [/geburtstag|fest|feier/i, 'star'],
];
const topicIcon = (title) => (TOPICS.find(([re]) => re.test(title)) || [0, 'book'])[1];


const VERSION = '0.1.1';
const DESIGN_W = 1280;
const DESIGN_H = 1024;
const STORE = 'ha-kids-card';
const MAX_TASKS = 9;

const TASKS = {
  shirt: 'Anziehen', food: 'Frühstück', tooth: 'Zähne putzen', hair: 'Haare kämmen', bag: 'Tasche holen', shoe: 'Schuhe, Jacke',
  pj: 'Schlafanzug', wc: 'Toilette', bear: 'Kuscheltier', ladybug: 'Kuscheltier', book: 'Vorlesen',
};
const bag = { school: 'Ranzen', kita: 'Rucksack' };
const DEFAULT_TASKS = (type) => ({
  morning: ['shirt', 'food', 'tooth', 'hair', { icon: 'bag', name: `${bag[type]} holen`, workday: true }, { icon: 'shoe', name: TASKS.shoe, workday: true }],
  evening: [{ icon: 'food', name: 'Abendessen' }, 'pj', 'tooth', 'wc', type === 'school' ? { icon: 'bag', name: 'Ranzen packen', workday: true } : 'bear', 'book'],
});

const DEFAULTS = {
  theme: 'auto', // light | dark | auto
  height: 'calc(100vh - var(--header-height, 56px))',
  weather: 'weather.forecast_home',
  weather_link: '', // Pfad beim Tippen aufs Wetter
  store: '', // Helfer input_text: Häkchen, Punkte und Sterne gelten dann auf allen Geräten
  kids: [], // [{ name, type: school|kita, color, person, photo, lessons, dates, calendar, hide, routine, rain, pickup, morning, evening }]
  leave: null, // { arrive_by, travel, usual, buffer } oder { time }, dazu kita: '08:15' für Tage nur mit KiTa
  wake: '06:45', // Beginn des Zeitwegs am Morgen
  swap: '12:00', // ab dann zeigt die Karte den Abend
  evening: [
    { time: '17:00', name: 'Abendessen', to: 'zum Abendessen', icon: 'food' },
    { time: '18:00', name: 'Fertig machen', to: 'zum Fertigmachen', icon: 'tooth' },
    { time: '18:30', name: 'Vorlesen', to: 'zum Vorlesen', icon: 'book' },
    { time: '19:30', name: 'Schlafen', to: 'zum Schlafen', icon: 'bed' },
  ],
  packing: [{ match: 'Sport', item: 'Turnbeutel' }, { match: 'Schwimm', item: 'Schwimmsachen' }],
  points: true,
  stars: true,
  confetti: true,
};
const COLORS = ['#6FA38C', '#C98572'];

const STYLE = `
:host{display:block;position:relative;overflow:hidden;box-sizing:border-box;font-family:Inter,Roboto,system-ui,sans-serif;background:var(--bg);
  --bg:#F2F4F6;--card:#FFFFFF;--inner:#EEF1F4;--line:#D9DFE5;--text:#16202A;--muted:#55626E;--border:#B5C0CA;
  --accent:#F2B544;--accent-soft:#FDEFD0;--accent-text:#8A5800;--good:#1E9E7A;--good-soft:#E0F1EB;--good-text:#126B53;--bad-text:#B42F2F;
  --rain:#3D8FE6;--rain-text:#2A6DB5;--sun:#F2B544;--moon:#B9C3CD;--cloud:#CBD3DB;--cloud-dark:#97A4B1;--snow:#FFFFFF;--on:#FFFFFF}
:host([data-theme="dark"]){--bg:#0F1418;--card:#182028;--inner:#1F2933;--line:#26313B;--text:#E8EEF2;--muted:#9AA8B4;--border:#33414D;
  --accent-soft:#46391E;--accent-text:#F2B544;--good:#5FD4B1;--good-soft:#22393A;--good-text:#5FD4B1;--bad-text:#FF8A8A;
  --rain:#6CB6FF;--rain-text:#8CC4FF;--moon:#E8EEF2;--cloud:#8896A3;--cloud-dark:#5E6B77;--snow:#E8EEF2;--on:#0F1418}
*{box-sizing:border-box}
.stage{position:absolute;left:0;top:0;width:${DESIGN_W}px;height:${DESIGN_H}px;transform-origin:0 0;padding:16px;display:grid;gap:12px;
  grid-template-columns:repeat(var(--kids),minmax(0,1fr));grid-template-rows:112px 132px 724px;background:var(--bg);color:var(--text);font-size:16px;line-height:1.3;font-variant-numeric:tabular-nums}
.card{background:var(--card);border-radius:12px;overflow:hidden;min-width:0;min-height:0}
.i{width:24px;height:24px;fill:none;stroke:currentColor;stroke-width:2.4;stroke-linecap:round;stroke-linejoin:round;flex:none;display:block}
.i .f{fill:var(--tint,transparent)}.i .red{fill:#e2574c}.i .teddy{fill:#8a5630}.i .snout{fill:#e6c7a0;stroke:none}.i .dot,.i .spot{fill:#17212b}.i .spot{stroke:#17212b}.tk.d :is(.red,.teddy,.snout){fill:transparent}.tk.d .dot,.tk.d .spot{fill:currentColor;stroke:currentColor}
ha-icon.i{display:grid;place-items:center}
h2{font-size:12px;font-weight:700;letter-spacing:1px;text-transform:uppercase;color:var(--muted);margin:0;display:flex;align-items:center;white-space:nowrap}
h2 .r{margin-left:auto;letter-spacing:0;text-transform:none;font-size:14px}
.cut{min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
[data-go]{cursor:pointer}
button{font:inherit;color:inherit;border:0;background:none;padding:0;cursor:pointer;-webkit-tap-highlight-color:transparent}
button:focus-visible{outline:4px solid var(--text);outline-offset:-4px}
#top{grid-column:1/-1;display:flex;align-items:center;gap:20px;padding:0 20px}
.sign{width:64px;height:64px;border-radius:14px;display:grid;place-items:center;flex:none}.sign .i{width:42px;height:42px}
.y{background:var(--accent-soft);color:var(--accent-text)}.g{background:var(--good-soft);color:var(--good-text)}
.t{flex:1;min-width:0}.ttl{font-size:32px;font-weight:800;letter-spacing:-.5px;line-height:1.25}.subl{color:var(--muted);margin-top:3px}
.hint{color:var(--bad-text);font-weight:600}
.field{height:80px;flex:none;background:var(--inner);border-radius:12px;padding:0 18px;display:flex;flex-direction:column;justify-content:center}.field h2{font-size:11px}.clock{font-size:32px;font-weight:800;line-height:1.1}
/* Wetter links, Zeitweg rechts */
#way{grid-column:1/-1;display:grid;grid-template-columns:612px minmax(0,1fr)}
.wx-b{display:flex;align-items:center;gap:14px;padding:0 20px;min-width:0}.wx{flex:none}
.wx-b .deg{font-size:50px;font-weight:800;line-height:1;letter-spacing:-1px;flex:none}
.wx-b .say{font-size:17px;font-weight:700;line-height:1.25;flex:1;min-width:0}.wx-b .say span{display:block;font-size:14px;font-weight:500;color:var(--muted);margin-top:2px}
.wear{display:flex;gap:12px;flex:none}.wear div{display:flex;flex-direction:column;align-items:center;gap:3px;font-size:13.5px;font-weight:600;min-width:62px}.wear .i{width:54px;height:54px;--tint:color-mix(in srgb,currentColor 14%,transparent)}.wear .wet .i{color:var(--rain-text)}
.road{border-left:1px solid var(--line);margin:16px 0;padding:0 20px;display:flex;align-items:center;gap:18px;min-width:0}.road>.i{width:56px;height:56px;--tint:color-mix(in srgb,currentColor 14%,transparent)}
.trk{flex:1;position:relative;height:100px}
.trk .ln{position:absolute;top:30px;height:16px;border-radius:8px;background:var(--inner);left:0;right:0}.trk .ln.r{background:var(--accent)}
.nd{position:absolute;top:21px;width:34px;height:34px;border-radius:50%;background:var(--card);border:3px solid var(--accent);display:grid;place-items:center;transform:translateX(-50%)}.nd.p{border-color:var(--border)}.nd .i{width:20px;height:20px;stroke-width:3.4}
.me{position:absolute;top:4px;width:68px;height:68px;border-radius:50%;background:var(--text);color:var(--card);display:grid;place-items:center;transform:translateX(-50%);transition:left .6s}.me .i{width:46px;height:46px;--tint:color-mix(in srgb,currentColor 22%,transparent)}
.lb{position:absolute;bottom:0;font-size:14px;color:var(--muted);font-weight:600;white-space:nowrap}
.free{display:flex;align-items:center;gap:16px;font-size:24px;font-weight:800}.free .i{width:60px;height:60px;color:var(--accent-text);--tint:var(--accent)}.free span{display:block;font-size:15px;font-weight:500;color:var(--muted)}
/* Kind */
.kid{padding:12px 18px 16px;display:flex;flex-direction:column;border-top:8px solid var(--p)}
.kh{display:flex;align-items:center;gap:14px;height:66px;margin-bottom:12px;flex:none}
.av{width:60px;height:60px;border-radius:50%;background:var(--p) center/cover;color:#16202A;font-size:28px;font-weight:700;display:grid;place-items:center;flex:none}
.nm{min-width:0;flex:1}.nm b{font-size:30px;line-height:1.1;display:block}.nm span{color:var(--muted)}.nm .ok{color:var(--good-text);font-weight:700}
.pts{flex:none;text-align:center;background:var(--accent-soft);color:var(--accent-text);border-radius:12px;min-width:76px;height:60px;padding:0 10px;display:flex;flex-direction:column;justify-content:center;font-size:13px;font-weight:700}.pts b{font-size:27px;line-height:1}
.st{display:flex;gap:5px;text-align:center;font-size:13px;color:var(--muted);font-weight:600;flex:none}.st .i{width:32px;height:32px;stroke:var(--border);stroke-width:2}.st .on .i{fill:var(--accent);stroke:var(--accent)}.st .td{color:var(--text);font-weight:800}
.tl{display:grid;gap:10px;flex:1;min-height:0;grid-auto-rows:minmax(0,1fr)}
.tk{border-radius:12px;background:var(--inner);position:relative;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;font-size:18px;font-weight:700;text-align:center;border:3px solid transparent;padding:0 6px;min-width:0;line-height:1.2;--tint:color-mix(in srgb,var(--p) 55%,var(--card));touch-action:manipulation;user-select:none;-webkit-user-select:none}
.tk>.i{width:104px;height:104px;stroke-width:1.9;--mdc-icon-size:92px}.tl.many .tk{gap:4px;font-size:16px}.tl.many .tk>.i{width:68px;height:68px;--mdc-icon-size:60px}
:host([data-theme="dark"]) .tk:not(.d){--tint:color-mix(in srgb,var(--p) 85%,var(--card))}
.tl.four .tk{font-size:16px;padding:0 2px}.tl.four .tk>.i{width:90px;height:90px;--mdc-icon-size:80px}
.tk:active{transform:scale(.96)}
.tk.nx{background:var(--accent-soft);border-color:var(--accent)}
.tk.d{background:var(--good-soft);color:var(--good-text);--tint:transparent}.tk.d>.i{opacity:.45}
.tk em{position:absolute;top:8px;right:8px;width:44px;height:44px;border-radius:50%;background:var(--good);color:var(--on);display:grid;place-items:center}.tk em .i{width:30px;height:30px;stroke-width:5}
.sec{border-top:1px solid var(--line);margin-top:14px;padding-top:12px;flex:none}
.rw{display:grid;grid-auto-flow:column;grid-auto-columns:minmax(0,1fr);gap:8px;margin-top:9px;height:108px}
.rw>div{background:var(--inner);border-radius:10px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:5px;font-size:14px;font-weight:600;text-align:center;line-height:1.15;padding:0 4px;min-width:0;overflow:hidden;--tint:color-mix(in srgb,var(--p) 40%,var(--card))}
.rw .i{width:42px;height:42px}.rw .n{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;overflow-wrap:anywhere;hyphens:auto;max-width:100%}
.rw small{font-size:13px;color:var(--muted);font-weight:500;max-width:100%}.rw .hot{background:var(--accent-soft)}.rw .hot small{color:var(--accent-text);font-weight:700}
.rw>.one{flex-direction:row;gap:16px;font-size:18px;text-align:left}.rw .one small{display:block;font-size:15px;margin-top:3px}
.rw.x6>div{font-size:12.5px}
#fx{position:absolute;inset:0;pointer-events:none;overflow:hidden}#fx i{position:absolute;display:block}#fx b{position:absolute;font-size:40px;font-weight:800;color:var(--accent-text);transform:translate(-50%,-50%);text-shadow:0 0 8px var(--card),0 0 8px var(--card)}
`;

const cssUrl = (u) => String(u).replace(/[\\'"()<>\s]/g, (ch) => `%${ch.charCodeAt(0).toString(16).padStart(2, '0')}`);
const list = (v, what) => { if (v !== undefined && !Array.isArray(v)) throw new Error(`"${what}" muss eine Liste sein`); return v; };
const task = (x) => {
  const t = typeof x === 'string' ? { icon: x } : { ...x };
  if (!t.icon && !t.name) throw new Error('Jede Aufgabe braucht "icon" oder "name"');
  return { icon: t.icon || 'star', name: t.name || TASKS[t.icon] || t.icon, workday: !!t.workday };
};

class HaKidsCard extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: 'open' });
    this._cal = {}; this._sig = {}; this._timers = []; this._unsubs = [];
    this.shadowRoot.addEventListener('click', (ev) => this._onClick(ev));
  }

  static getStubConfig() { return { kids: [{ name: 'Mia', type: 'school' }, { name: 'Ben', type: 'kita' }] }; }

  getCardSize() { return 12; }

  setConfig(config) {
    if (!config || typeof config !== 'object') throw new Error('Ungültige Konfiguration');
    const c = { ...DEFAULTS, ...config };
    for (const k of ['kids', 'evening', 'packing']) list(c[k] ?? null, k);
    if (c.kids.length < 1 || c.kids.length > 2) throw new Error('"kids" braucht ein oder zwei Kinder');
    c.kids = c.kids.map((k, i) => {
      const type = k.type || 'school';
      if (!bag[type]) throw new Error(`"type" muss school oder kita sein, nicht "${k.type}"`);
      const def = DEFAULT_TASKS(type); const out = { ...k, type, name: k.name || `Kind ${i + 1}`, color: /^#[\da-f]{3,8}$/i.test(k.color || '') ? k.color : COLORS[i] };
      for (const r of ['morning', 'evening']) {
        out[r] = (list(k[r], `kids.${r}`) || def[r]).map(task);
        if (!out[r].length || out[r].length > MAX_TASKS) throw new Error(`"${r}" braucht 1 bis ${MAX_TASKS} Aufgaben`);
      }
      return out;
    });
    c.evening = c.evening.map((s) => { if (!HM.test(s.time || '')) throw new Error('Jeder Eintrag unter "evening" braucht "time" wie "17:00"'); return s; });
    if (c.evening.length < 2) throw new Error('"evening" braucht mindestens zwei Zeiten');
    for (const k of ['wake', 'swap']) if (!HM.test(c[k])) throw new Error(`"${k}" muss eine Uhrzeit wie "06:45" sein`);
    if (c.store && !/^input_text\./.test(c.store)) throw new Error('"store" muss ein Helfer input_text.… sein');
    this._config = c; this._built = false; this._sig = {}; this._cal = {};
    if (this._hass) this._update();
    if (this._started) this._loadAll();
  }

  set hass(hass) {
    const first = !this._hass;
    this._hass = hass;
    if (!this._config) return;
    this._update();
    if (first && this.isConnected) this._start();
  }

  connectedCallback() {
    if (typeof ResizeObserver !== 'undefined' && !this._ro) { this._ro = new ResizeObserver(() => this._fit()); this._ro.observe(this); }
    if (this._hass && this._config) this._start();
  }

  disconnectedCallback() {
    this._timers.forEach(clearInterval); this._timers = [];
    this._unsubs.forEach((p) => p.then((u) => u && u()).catch(() => {})); this._unsubs = [];
    if (this._ro) { this._ro.disconnect(); this._ro = null; }
    this._started = false;
  }

  _start() {
    if (this._started) return;
    this._started = true;
    this._timers.push(setInterval(() => this._tick(), 5000), setInterval(() => this._loadAll(), 5 * 60000));
    this._loadAll(); this._subscribeForecast(); this._fit();
  }

  _tick() {
    if (this._loadedDay && this._loadedDay !== +this._phase().day) this._loadAll();
    this._renderAll();
  }

  _phase() { return phase(new Date(), this._config.swap); }

  _fit() {
    const stage = this.shadowRoot.querySelector('.stage');
    const w = this.clientWidth; const h = this.clientHeight;
    if (!stage || !w || !h) return;
    const k = Math.min(w / DESIGN_W, h / DESIGN_H);
    stage.style.transform = `translate(${Math.max(0, (w - DESIGN_W * k) / 2)}px, ${Math.max(0, (h - DESIGN_H * k) / 2)}px) scale(${k})`;
  }

  // ---------- Daten ----------

  _state(id) { return id && this._hass ? this._hass.states[id] : undefined; }

  _number(id) { const s = this._state(id); return !s || BAD_STATES.includes(s.state) ? null : num(s.state); }

  async _fetchCal(entity, from, to) {
    const hass = this._hass;
    if (!hass.states[entity]) return 'missing';
    try {
      const raw = await hass.callApi('GET', `calendars/${entity}?start=${encodeURIComponent(from.toISOString())}&end=${encodeURIComponent(to.toISOString())}`);
      return (raw || []).map((e) => { const x = parseEvent(e); return x && { ...x, note: e.description || '' }; }).filter(Boolean);
    } catch (err) { return 'error'; }
  }

  async _loadAll() {
    const c = this._config;
    if (!this._hass) return;
    const { day } = this._phase(); this._loadedDay = +day;
    const ids = [...new Set(c.kids.flatMap((k) => (k.type === 'school' ? [k.lessons, k.dates] : [k.calendar])).filter(Boolean))];
    const got = await Promise.all(ids.map((id) => this._fetchCal(id, day, addDays(day, 29))));
    if (this._config !== c) return; // inzwischen neu konfiguriert
    // Kurze Aussetzer nicht zeigen: letzter guter Stand desselben Tages bleibt.
    this._cal = Object.fromEntries(ids.map((id, i) => [id, got[i] === 'error' && this._calDay === +day && Array.isArray(this._cal[id]) ? this._cal[id] : got[i]]));
    this._calDay = +day;
    this._renderAll();
  }

  _subscribeForecast() {
    const c = this._config; const hass = this._hass;
    if (!hass.connection || !this._state(c.weather)) return;
    try {
      const p = hass.connection.subscribeMessage((msg) => { this._hourly = msg.forecast || []; this._renderAll(); },
        { type: 'weather/subscribe_forecast', forecast_type: 'hourly', entity_id: c.weather });
      p.catch(() => {}); this._unsubs.push(p);
    } catch (err) { /* ohne Vorhersage weiter */ }
  }

  // ---------- Häkchen ----------

  _helper() { const s = this._state(this._config.store); return s && s.state !== 'unavailable' ? s : null; }

  _saved() {
    const { day } = this._phase(); const h = this._helper(); let text;
    if (this._pend && h && h.state !== this._pend.text && Date.now() < this._pend.until) text = this._pend.text; // Home Assistant hat noch nicht geantwortet
    else if (h) { this._pend = null; text = h.state; } else { try { text = localStorage.getItem(STORE); } catch (err) { text = this._mem; } }
    return decode(text, day, this._config.kids.length);
  }

  _save(s) {
    const text = encode(s);
    if (this._helper()) {
      const pend = { text, until: Date.now() + 8000 }; this._pend = pend; this._saveFail = false;
      Promise.resolve(this._hass.callService('input_text', 'set_value', { entity_id: this._config.store, value: text }))
        .catch(() => { if (this._pend === pend) this._pend = null; this._saveFail = true; this._renderAll(); });
    } else { this._mem = text; try { localStorage.setItem(STORE, text); } catch (err) { /* nur bis zum Neuladen */ } }
  }

  _toggle(kid, idx) {
    // Kinder tippen gern doppelt: der zweite Tipp auf dieselbe Kachel soll das Häkchen nicht gleich wieder wegnehmen.
    const key = `${kid}.${idx}`; const at = Date.now();
    if (this._tap && this._tap.key === key && at - this._tap.at < 800) return;
    this._tap = { key, at };
    const { day, mode } = this._phase(); const s = this._saved(); const p = this._plan(s); const k = p.kids[kid];
    if (!k || !k.tasks.some((t) => t.i === idx)) return;
    const on = !(s[mode][kid] & (1 << idx));
    s[mode][kid] ^= 1 << idx;
    const all = k.tasks.every((t) => s[mode][kid] & (1 << t.i));
    if (mode === 'm') { const b = 1 << weekIndex(day); s.s[kid] = all ? s.s[kid] | b : s.s[kid] & ~b; }
    this._save(s); this._renderAll();
    if (on) this._party(kid, idx, all);
  }

  // ---------- Konfetti ----------

  _party(kid, idx, all) {
    const c = this._config; const fx = this.shadowRoot.getElementById('fx'); const el = this.shadowRoot.querySelector(`[data-kid="${kid}"][data-task="${idx}"]`);
    if (!fx || !el || !fx.animate) return;
    const k = fx.getBoundingClientRect(); const b = el.getBoundingClientRect(); const z = k.width / DESIGN_W || 1;
    const x = (b.left + b.width / 2 - k.left) / z; const y = (b.top + b.height / 2 - k.top) / z;
    const calm = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const run = (n, frames, ms, delay = 0) => { fx.append(n); const a = n.animate(frames, { duration: ms, delay, easing: 'cubic-bezier(.2,.7,.4,1)', fill: 'both' }); a.onfinish = () => n.remove(); a.oncancel = a.onfinish; };
    if (c.points) {
      const n = document.createElement('b'); n.textContent = '+1'; n.style.cssText = `left:${x}px;top:${y - 30}px`;
      run(n, calm ? [{ opacity: 1 }, { opacity: 0 }] : [{ opacity: 0, transform: 'translate(-50%,0) scale(.5)' }, { opacity: 1, transform: 'translate(-50%,-50px) scale(1.2)', offset: 0.3 }, { opacity: 0, transform: 'translate(-50%,-110px) scale(1)' }], 1300);
    }
    if (!c.confetti || calm) return;
    const colors = ['#F2B544', '#F7D486', '#1E9E7A', '#B49CFF', c.kids[kid].color]; const rnd = (a, z2) => a + Math.random() * (z2 - a);
    const piece = (left, top) => { const n = document.createElement('i'); const s = rnd(9, 17); n.style.cssText = `left:${left}px;top:${top}px;width:${s}px;height:${Math.random() < 0.3 ? s : s * 0.55}px;border-radius:${Math.random() < 0.3 ? '50%' : '2px'};background:${colors[Math.floor(Math.random() * colors.length)]}`; return n; };
    for (let i = 0; i < 28; i++) {
      const a = rnd(0, Math.PI * 2); const d = rnd(70, 190); const dx = Math.cos(a) * d; const dy = Math.sin(a) * d - 50; const r = rnd(-540, 540);
      run(piece(x, y), [{ transform: 'translate(0,0)', opacity: 1 }, { transform: `translate(${dx}px,${dy}px) rotate(${r}deg)`, opacity: 1, offset: 0.55 }, { transform: `translate(${dx * 1.15}px,${dy + 170}px) rotate(${r * 1.6}deg)`, opacity: 0 }], rnd(900, 1500));
    }
    if (!all) return;
    const w = DESIGN_W / c.kids.length; // alles geschafft: Regen über die ganze Seite des Kindes
    for (let i = 0; i < 80; i++) {
      const drift = rnd(-90, 90);
      run(piece(rnd(w * kid + 20, w * (kid + 1) - 20), -30), [{ transform: 'translate(0,0)', opacity: 1 }, { transform: `translate(${drift}px,${DESIGN_H * 0.8}px) rotate(${rnd(-900, 900)}deg)`, opacity: 1, offset: 0.85 }, { transform: `translate(${drift}px,${DESIGN_H}px)`, opacity: 0 }], rnd(2000, 3600), rnd(0, 900));
    }
  }

  // ---------- Auswertung ----------

  _plan(saved) {
    const c = this._config; const now = new Date(); const { day, mode, target } = phase(now, c.swap);
    const fc = dayForecast(this._hourly, target); const cal = this._cal;
    const read = (id) => (id ? cal[id] : []);
    const kids = c.kids.map((k, i) => {
      const src = k.type === 'school' ? [k.lessons, k.dates] : [k.calendar]; const data = src.map(read);
      let info;
      if (!src[0]) info = { state: target.getDay() % 6 ? 'open' : 'free', items: [] }; // ohne Kalender zählt das Wochenende
      else if (!Array.isArray(data[0])) info = { state: data[0] === undefined ? 'load' : data[0], items: [] };
      else info = k.type === 'school' ? schoolInfo(data[0], Array.isArray(data[1]) ? data[1] : [], target, c.packing) : kitaInfo(data[0], target, k, c.packing, fc.wetMorning || fc.gear);
      if (info.state === 'open' && data[1] && !Array.isArray(data[1])) info.warn = 'Schultermine nicht lesbar';
      // Ohne lesbaren Kalender nie „frei“ behaupten, außer am Wochenende.
      const open = info.state === 'open' || (info.state !== 'free' && target.getDay() % 6 !== 0);
      const tasks = k[mode === 'm' ? 'morning' : 'evening'].map((t, n) => ({ ...t, i: n })).filter((t) => open || !t.workday);
      const mask = saved[mode][i];
      return { ...k, info, open, tasks, mask, left: tasks.filter((t) => !(mask & (1 << t.i))).length, stars: saved.s[i], points: points(saved, i) };
    });
    let leave = null;
    if (mode === 'm' && c.leave) {
      if (kids.some((k) => k.open && k.type === 'school')) leave = departure(c.leave, day, this._number(c.leave.travel));
      else if (kids.some((k) => k.open)) leave = atTime(day, c.leave.kita) || departure(c.leave, day, this._number(c.leave.travel));
    }
    return { now, day, mode, target, fc, kids, leave };
  }

  // ---------- Aufbau ----------

  _update() {
    const c = this._config; const hass = this._hass;
    const dark = c.theme === 'dark' || (c.theme === 'auto' && hass.themes && hass.themes.darkMode);
    this.setAttribute('data-theme', dark ? 'dark' : 'light');
    if (!this._built) {
      this.style.height = c.height;
      this.shadowRoot.innerHTML = `<style>${STYLE}</style><div class="stage" lang="de" style="--kids:${c.kids.length}"><section class="card" id="top"></section><section class="card" id="way"></section>${c.kids.map((k, i) => `<section class="card kid" id="kid${i}" style="--p:${k.color}"></section>`).join('')}<div id="fx" aria-hidden="true"></div></div>`;
      this._built = true; this._fit();
    }
    this._renderAll();
  }

  _set(id, html) {
    if (this._sig[id] === html) return;
    this._sig[id] = html; this.shadowRoot.getElementById(id).innerHTML = html;
  }

  _renderAll() {
    if (!this._built || !this._hass) return;
    const p = this._plan(this._saved());
    this._set('top', this._top(p)); this._set('way', this._weather(p) + this._road(p));
    p.kids.forEach((k, i) => this._set(`kid${i}`, this._kid(p, k, i)));
  }

  _steps(p) { return this._config.evening.map((s) => ({ ...s, at: atTime(p.day, s.time) })).sort((a, b) => a.at - b.at); }

  _top(p) {
    const { now, kids, mode, leave } = p; const c = this._config; const mins = (d) => Math.ceil((d - now) / 60000);
    const all = kids.every((k) => !k.left); let title; let sub; let sign = mode === 'm' ? 'car' : 'moon'; let cls = 'y';
    const rest = kids.map((k, i) => (k.left ? `${k.name} ${i && kids[0].left ? '' : 'hat '}noch ${k.left} ${k.left === 1 ? 'Sache' : 'Sachen'}` : `${k.name} ist fertig`)).join(', ');
    if (mode === 'm') {
      const left = leave && mins(leave);
      if (!leave) {
        const free = kids.every((k) => !k.open); sign = 'sun';
        title = all ? 'Alles geschafft!' : 'Guten Morgen!'; sub = all ? (free ? 'Heute ist frei, viel Spaß!' : 'Super gemacht!') : rest;
      } else if (left > 0) { title = all ? 'Alles geschafft!' : `Noch ${durText(left)} bis zum Losfahren`; sub = all ? `Noch ${durText(left)} zum Spielen, um ${hhmm(leave)} geht es los` : rest; } else if (left > -20) { title = 'Jetzt geht es los!'; sub = all ? 'Alles geschafft, gute Fahrt!' : rest; } else { title = 'Schönen Tag!'; sub = all ? 'Heute früh habt ihr alles geschafft' : rest; }
    } else {
      const steps = this._steps(p); const next = steps.find((s) => s.at > now);
      if (!next) { title = 'Gute Nacht!'; sub = all ? 'Alles geschafft, schlaft gut' : rest; } else if (next === steps[0] && mins(next.at) > 60) { title = 'Schönen Nachmittag!'; sub = `Um ${hhmm(next.at)} Uhr: ${next.name || ''}`; sign = 'sun'; } else {
        title = all ? 'Alles geschafft!' : `Noch ${durText(mins(next.at))} bis ${next.to || `„${next.name || hhmm(next.at)}“`}`;
        sub = all ? `Noch ${durText(mins(next.at))} bis ${next.to || next.name || hhmm(next.at)}` : rest;
      }
    }
    if (all) { cls = 'g'; sign = 'check'; }
    const warn = this._saveFail ? 'Häkchen nicht gespeichert, bitte noch einmal tippen' : c.store && !this._helper() ? `Helfer ${c.store} fehlt, Häkchen gelten nur auf diesem Gerät` : '';
    return `<div class="sign ${cls}" style="--tint:color-mix(in srgb,currentColor 14%,transparent)">${icon(sign)}</div><div class="t"><div class="ttl cut">${esc(title)}</div><div class="subl cut">${warn ? `<span class="hint">${esc(warn)}</span>` : esc(sub)}</div></div>
      <div class="field"><h2>${WD_LONG[now.getDay()]}, ${ddmm(now)}</h2><div class="clock">${hhmm(now)}</div></div>`;
  }

  _weather(p) {
    const c = this._config; const { fc, mode } = p; const s = this._state(c.weather); const go = c.weather_link ? ` data-go="${esc(c.weather_link)}"` : '';
    const live = s && !BAD_STATES.includes(s.state); const at = fc.at(8) || (mode === 'm' ? fc.hours[0] : null);
    const temp = mode === 'm' ? num(live ? s.attributes.temperature : null) ?? (at && at.temp) : at && at.temp;
    const day = fc.hours.filter((h) => h.h >= 7 && h.h <= 17); const temps = day.map((h) => h.temp).filter((x) => x != null); const max = temps.length ? Math.max(...temps) : null;
    if (temp == null) return `<div class="wx-b"${go}><div class="say">Kein Wetter<span>${s ? 'Vorhersage lädt' : `${esc(c.weather)} nicht gefunden`}</span></div></div>`;
    const wetNow = mode === 'm' && live && isWet({ mm: 0, prob: 100, cond: s.state });
    const wear = clothes(Math.min(temp, at && at.temp != null ? at.temp : temp), max ?? temp, wetNow || day.some(isWet), at ? at.cond : s && s.state);
    const cond = mode === 'm' && live ? s.state : at && at.cond;
    return `<div class="wx-b"${go}>${wxIcon(cond, 84)}<div class="deg">${Math.round(temp)}°</div><div class="say">${esc(fc.text || (mode === 'm' ? 'Wetter jetzt' : 'Morgen früh'))}<span>${mode === 'm' ? (max != null ? `heute bis ${Math.round(max)}°` : 'jetzt') : `morgen früh${max != null ? `, bis ${Math.round(max)}°` : ''}`}</span></div>
      <div class="wear">${wear.map(([i, n, r]) => `<div class="${r ? 'wet' : ''}">${icon(i)}${n}</div>`).join('')}</div></div>`;
  }

  _road(p) {
    const { now, mode, leave, day } = p;
    const pct = (a, b, x) => Math.min(100, Math.max(0, ((x - a) / (b - a)) * 100));
    const draw = (from, to, start, end, me, nodes, l1, l2) => {
      const w = pct(from, to, now); // Das Symbol bleibt ganz auf dem Weg.
      return `<div class="road">${icon(start)}<div class="trk"><div class="ln"></div><div class="ln r" style="left:${w.toFixed(1)}%"></div>${nodes.map((n) => `<div class="nd ${n.at <= now ? 'p' : ''}" style="left:${pct(from, to, n.at).toFixed(1)}%">${icon(n.icon)}</div>`).join('')}<div class="me" style="left:${Math.min(94, Math.max(6, w)).toFixed(1)}%">${icon(me)}</div><span class="lb" style="left:0">${l1}</span><span class="lb" style="right:0">${l2}</span></div>${icon(end)}</div>`;
    };
    if (mode === 'a') {
      const s = this._steps(p); const a = s[0]; const z = s[s.length - 1];
      return draw(a.at, z.at, a.icon || 'food', z.icon || 'bed', 'moon', s.slice(1, -1).map((x) => ({ at: x.at, icon: x.icon || 'star' })), `${hhmm(a.at)} ${esc(a.name)}`, `${hhmm(z.at)} ${esc(z.name)}`);
    }
    if (!leave) {
      const free = p.kids.every((k) => !k.open);
      return `<div class="road free">${icon('sun')}<div>${free ? 'Heute ist frei' : 'Los geht’s in den Tag'}<span>${free ? 'Kein Losfahren am Morgen' : 'Keine Losfahrzeit eingetragen'}</span></div></div>`;
    }
    const wake = atTime(day, this._config.wake); const from = wake < leave ? wake : new Date(+leave - 45 * 60000);
    return draw(from, leave, 'home', p.kids.some((k) => k.open && k.type === 'school') ? 'school' : 'bear', 'car', [], `${hhmm(from)} aufstehen`, `${hhmm(leave)} losfahren`);
  }

  _kid(p, k, i) {
    const c = this._config; const today = weekIndex(p.day); const next = k.tasks.find((t) => !(k.mask & (1 << t.i))); const n = k.tasks.length;
    const person = this._state(k.person); const pic = k.photo || (person && person.attributes.entity_picture) || '';
    const stars = c.stars ? `<div class="st">${[1, 2, 3, 4, 5].map((d) => `<div class="${k.stars & (1 << (d - 1)) ? 'on' : ''} ${today === d - 1 ? 'td' : ''}">${icon('star')}${WD[d]}</div>`).join('')}</div>` : '';
    const cols = n <= 2 || n === 4 ? Math.min(2, n) : n === 7 || n === 8 ? 4 : 3;
    return `<div class="kh"><div class="av"${pic ? ` style="background-image:url('${cssUrl(pic)}')"` : ''}>${pic ? '' : esc(k.name[0])}</div>
      <div class="nm"><b class="cut">${esc(k.name)}</b><span class="${k.left ? '' : 'ok'}">${k.left ? `noch ${k.left} von ${n}` : 'fertig'}</span></div>${c.points ? `<div class="pts"><b>${k.points}</b>${k.points === 1 ? 'Punkt' : 'Punkte'}</div>` : ''}${stars}</div>
      <div class="tl ${Math.ceil(n / cols) > 2 ? 'many' : cols === 4 ? 'four' : ''}" style="grid-template-columns:repeat(${cols},minmax(0,1fr))">${k.tasks.map((t) => { const d = !!(k.mask & (1 << t.i)); return `<button class="tk ${d ? 'd' : t === next ? 'nx' : ''}" data-kid="${i}" data-task="${t.i}" aria-pressed="${d}">${icon(t.icon)}${esc(t.name)}${d ? `<em>${icon('check')}</em>` : ''}</button>`; }).join('')}</div>${this._today(p, k)}`;
  }

  _today(p, k) {
    const f = k.info; const word = p.mode === 'm' ? 'Heute' : 'Morgen'; const where = k.type === 'school' ? 'in der Schule' : 'in der KiTa';
    const one = (ic, a, b = '') => `<div class="one">${icon(ic)}<div>${esc(a)}${b ? `<small>${esc(b)}</small>` : ''}</div></div>`;
    let right = ''; let body; let x6 = '';
    if (f.state === 'load') body = one('book', 'Kalender lädt');
    else if (f.state === 'missing' || f.state === 'error') body = one('book', `Kalender ${f.state === 'missing' ? 'nicht gefunden' : 'nicht lesbar'}`, (k.type === 'school' ? k.lessons : k.calendar));
    else if (f.state === 'free') {
      const d = f.next && dayDiff(f.next, p.day); const at = f.next && `${WD_LONG[f.next.getDay()]}, ${ddmm(f.next)}`;
      body = one('sun', `${word} ist frei${f.reason ? `: ${f.reason}` : ''}`, f.next ? `${k.type === 'school' ? 'Schule' : 'KiTa'} wieder am ${at}${d > 1 ? `, noch ${d}-mal schlafen` : ''}` : '');
    } else {
      right = f.warn ? `<span class="hint">${f.warn}</span>` : f.end ? `bis ${hhmm(f.end)} Uhr` : HM.test(k.pickup || '') ? `Abholen um ${k.pickup} Uhr` : esc(k.pickup || '');
      const show = f.items.length > 6 ? [...f.items.slice(0, 5), { title: `und ${f.items.length - 5} mehr`, icon: 'star' }] : f.items; x6 = show.length > 5 ? 'x6' : '';
      body = show.length ? show.map((t) => `<div class="${t.hot ? 'hot' : ''}">${icon(t.icon || (t.special && topicIcon(t.title) === 'book' ? 'star' : topicIcon(t.title)))}<span class="n">${esc(t.title)}</span>${t.sub ? `<small class="cut">${esc(t.sub)}</small>` : ''}</div>`).join('')
        : one(k.type === 'school' ? 'school' : 'bear', k.type === 'school' ? 'Schule' : 'Ein ganz normaler KiTa-Tag');
    }
    return `<div class="sec"><h2>${f.state === 'free' ? word : `${word} ${where}`}<span class="r">${right}</span></h2><div class="rw ${x6}">${body}</div></div>`;
  }

  _onClick(ev) {
    const el = ev.target.closest && ev.target.closest('[data-task],[data-go]');
    if (!el) return;
    if (el.dataset.task !== undefined) this._toggle(Number(el.dataset.kid), Number(el.dataset.task));
    else { window.history.pushState(null, '', el.dataset.go); window.dispatchEvent(new CustomEvent('location-changed', { detail: { replace: false } })); }
  }
}

if (!customElements.get('ha-kids-card')) customElements.define('ha-kids-card', HaKidsCard);
window.customCards = window.customCards || [];
if (!window.customCards.some((c) => c.type === 'ha-kids-card')) window.customCards.push({ type: 'ha-kids-card', name: 'ha-kids-card', description: 'Kinderkarte fürs Wandpanel: Morgen- und Abendroutine zum Abhaken, Wetter, Schule und KiTa.' });
console.info(`%c ha-kids-card %c ${VERSION} `, 'background:#F2B544;color:#0F1418;font-weight:700', 'background:#16202A;color:#fff');

})();
