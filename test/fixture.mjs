// Ausgedachte Beispieldaten für Tests und Vorschaubilder. Kinder, Termine, Zeiten und Werte sind erfunden.
export const CONFIG = {
  height: '1024px',
  weather: 'weather.forecast_home',
  store: 'input_text.kinderkarte',
  kids: [
    { name: 'Mia', type: 'school', lessons: 'calendar.stundenplan', dates: 'calendar.schultermine' },
    { name: 'Ben', type: 'kita', calendar: 'calendar.kita', rain: 'Matschhose', pickup: '16:00' },
  ],
  leave: { arrive_by: '07:50', travel: 'sensor.fahrzeit_schule', usual: 12, buffer: 5, kita: '08:15' },
};

/** scene: schule | frei. store = Inhalt des Helfers. */
export function makeHass(now, scene = 'schule', dark = false, store = '', calls = []) {
  const p2 = (n) => String(n).padStart(2, '0');
  const day = (n, h = 0, m = 0) => new Date(now.getFullYear(), now.getMonth(), now.getDate() + n, h, m);
  const date = (d) => `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`;
  const st = (state, attributes = {}) => ({ state: String(state), attributes, last_changed: day(0).toISOString() });
  const ev = (summary, a, b, description) => ({ summary, description, start: { dateTime: a.toISOString() }, end: { dateTime: b.toISOString() } });
  const all = (summary, n, days = 1, description) => ({ summary, description, start: { date: date(day(n)) }, end: { date: date(day(n + days)) } });
  const slots = [[8, 0, 8, 45], [8, 50, 9, 35], [9, 55, 10, 40], [10, 45, 11, 30], [11, 45, 12, 30], [12, 30, 13, 15]];
  const plan = [['Mathe', 'Deutsch', 'Sport', 'Sachkunde', 'Musik', 'Musik'], ['Deutsch', 'Mathe', 'Englisch', 'Kunst', 'Kunst']];
  const lessons = [0, 1, 2, 3, 4, 5, 6, 7, 8].filter((n) => day(n).getDay() % 6).flatMap((n) => plan[n % 2].map((s, i) => ev(s, day(n, slots[i][0], slots[i][1]), day(n, slots[i][2], slots[i][3]))));
  const free = scene === 'frei';
  const CAL = {
    'calendar.stundenplan': lessons,
    'calendar.schultermine': free ? [all('Winterferien', -2, 7)] : [ev('Vorlesetag', day(1, 9), day(1, 10))],
    'calendar.kita': [...(free ? [all('KiTa geschlossen', -2, 7)] : [all('Spielzeugtag', 0, 1, 'Kuscheltier mitbringen'), ev('Turnen', day(0, 10), day(0, 11)), ev('Waldtag', day(1, 9), day(1, 12))]), ...[0, 1, 2, 3].map((n) => ev('Freispiel', day(n, 9), day(n, 10)))],
  };
  const hourly = Array.from({ length: 48 }, (_, i) => {
    const t = new Date(+now + i * 3600000); t.setMinutes(0, 0, 0); const h = t.getHours(); const wet = !free && h >= 5 && h < 9;
    return { datetime: t.toISOString(), temperature: h < 9 ? 2 : h < 12 ? 4 : 6, condition: wet ? 'rainy' : 'sunny', precipitation: wet ? 1.2 : 0, precipitation_probability: wet ? 80 : 10 };
  });
  return {
    themes: { darkMode: dark },
    states: {
      'weather.forecast_home': st(free ? 'sunny' : 'rainy', { temperature: 2.3 }), 'sensor.fahrzeit_schule': st(15), 'input_text.kinderkarte': st(store || 'unknown'),
      ...Object.fromEntries(Object.keys(CAL).map((k) => [k, st('off')])),
    },
    callApi: async (method, path) => CAL[path.split('?')[0].replace('calendars/', '')] || [],
    callService: async (domain, service, data) => { calls.push([domain, service, data]); },
    connection: { subscribeMessage: (cb) => { setTimeout(() => cb({ forecast: hourly }), 5); return Promise.resolve(() => {}); } },
  };
}
