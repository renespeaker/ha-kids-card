import { test, before, afterEach, mock } from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';
import { CONFIG, makeHass } from './fixture.mjs';

const TAG = 'ha-kids-card'; const STORE = 'input_text.kinderkarte';
before(async () => {
  const dom = new JSDOM('<!doctype html><body></body>', { url: 'http://ha.local/' });
  for (const k of ['window', 'document', 'HTMLElement', 'customElements', 'CustomEvent', 'localStorage']) globalThis[k] = dom.window[k];
  await import('../dist/ha-kids-card.js');
});
afterEach(() => { document.querySelectorAll(TAG).forEach((e) => e.remove()); localStorage.clear(); mock.timers.reset(); });

async function mount({ scene = 'schule', config = CONFIG, change = () => {}, time = [14, 7, 12], store = '' } = {}) {
  const now = new Date(2027, 0, ...time); mock.timers.enable({ apis: ['Date'], now });
  const calls = []; const hass = makeHass(now, scene, false, store, calls); change(hass);
  const el = document.createElement(TAG); el.setConfig(config); document.body.appendChild(el); el.hass = hass;
  await new Promise((r) => setTimeout(r, 40));
  const root = el.shadowRoot;
  return { el, hass, calls, root, text: (id) => root.getElementById(id).textContent.replace(/\s+/g, ' '), tap: (k, t) => root.querySelector(`[data-kid="${k}"][data-task="${t}"]`).dispatchEvent(new window.MouseEvent('click', { bubbles: true, composed: true })) };
}

test('Morgen: Losfahrzeit, Wetter, Schule und KiTa', async () => {
  const { text } = await mount();
  assert.match(text('top'), /Noch 18 Minuten bis zum Losfahren.*Mia hat noch 6 Sachen, Ben noch 6 Sachen/);
  assert.match(text('way'), /2°Regen bis 9 Uhr, danach trocken.*Regenjacke.*07:30 losfahren/);
  assert.match(text('kid0'), /bis 13:15 Uhr.*Mathe.*SportTurnbeutel/); assert.match(text('kid1'), /Abholen um 16:00 Uhr.*SpielzeugtagKuscheltier.*Matschhose/); assert.doesNotMatch(text('kid1'), /Freispiel/);
});

test('Abhaken speichert im Helfer, zählt Punkte und gibt den Stern', async () => {
  const { tap, calls, text, root, el, hass } = await mount({ store: '2027-01-14 1f.0 0.0 7.0 12.0' });
  assert.match(text('kid0'), /23Punkte/); tap(0, 5);
  assert.deepEqual(calls, [['input_text', 'set_value', { entity_id: STORE, value: '2027-01-14 3f.0 0.0 f.0 12.0' }]]);
  assert.match(text('kid0'), /fertig24Punkte/); assert.equal(root.querySelectorAll('#kid0 .st .on').length, 4);
  el.hass = { ...hass, states: { ...hass.states, [STORE]: { state: calls[0][2].value, attributes: {} } } }; assert.match(text('kid0'), /fertig/);
});

test('Doppelt getippt bleibt abgehakt, später lässt es sich zurücknehmen', async () => {
  const { tap, calls, text } = await mount();
  tap(0, 0); tap(0, 0); assert.equal(calls.length, 1); assert.match(text('kid0'), /noch 5 von 6/);
  mock.timers.tick(1000); tap(0, 0); assert.match(text('kid0'), /noch 6 von 6/);
});

test('Ein anderes Gerät hakt ab: die Karte folgt dem Helfer', async () => {
  const { el, hass, text } = await mount();
  el.hass = { ...hass, states: { ...hass.states, [STORE]: { state: '2027-01-14 0.3 0.0 0.0 0.0', attributes: {} } } };
  assert.match(text('kid1'), /noch 4 von 6/);
});

test('Speichern klappt nicht: Hinweis, kein falsches Häkchen', async () => {
  const { tap, text } = await mount({ change: (h) => { h.callService = async () => { throw new Error('x'); }; } });
  tap(0, 0); await new Promise((r) => setTimeout(r, 5)); assert.match(text('top'), /nicht gespeichert/); assert.match(text('kid0'), /noch 6 von 6/);
});

test('Ohne Helfer merkt sich das Gerät die Häkchen', async () => {
  const config = { ...CONFIG, store: '' }; const a = await mount({ config }); a.tap(1, 0); assert.equal(a.calls.length, 0); a.el.remove(); mock.timers.reset();
  assert.match((await mount({ config })).text('kid1'), /noch 5 von 6/);
});

test('Eingetragener Helfer fehlt: Hinweis', async () => {
  assert.match((await mount({ change: (h) => { delete h.states[STORE]; } })).text('top'), /Helfer input_text.kinderkarte fehlt/);
});

test('Abend: nächste Zeit, morgen in Schule und KiTa', async () => {
  const { text } = await mount({ time: [14, 18, 5] });
  assert.match(text('top'), /Noch 25 Minuten bis zum Vorlesen/); assert.match(text('kid0'), /Morgen in der Schule.*Vorlesetag/); assert.match(text('kid0'), /Ranzen packen/);
});

test('Frei: kürzere Liste, kein Losfahren, nächster Schultag', async () => {
  const { text } = await mount({ scene: 'frei' });
  assert.match(text('way'), /Heute ist frei/); assert.doesNotMatch(text('kid0'), /Ranzen/); assert.match(text('kid0'), /Winterferien.*Schule wieder am Dienstag, 19.01./);
});

test('Freitagabend: kein Ranzen, Samstag ist frei', async () => {
  const { text } = await mount({ time: [15, 18, 0] }); assert.doesNotMatch(text('kid0'), /Ranzen packen/); assert.match(text('kid0'), /Morgen ist frei/);
});

test('Kalender nicht lesbar: nie „frei“ an einem Werktag', async () => {
  const { text } = await mount({ change: (h) => { h.callApi = async () => { throw new Error('x'); }; } });
  assert.match(text('kid0'), /nicht lesbar/); assert.doesNotMatch(text('way'), /frei/); assert.match(text('kid0'), /Ranzen holen/);
});

test('Namen und Termine werden nicht als HTML gelesen', async () => {
  const config = { ...CONFIG, kids: [{ name: '<img src=x>', type: 'school', morning: [{ icon: '"><script>', name: '<b>x</b>' }], photo: "a') ;x:url('b" }] };
  const { root } = await mount({ config }); assert.equal(root.querySelectorAll('img,script,.tk b').length, 0);
});

test('Falsche Konfiguration wird erklärt', () => {
  const el = document.createElement(TAG); const bad = (c, re) => assert.throws(() => el.setConfig({ ...CONFIG, ...c }), re);
  bad({ kids: [] }, /ein oder zwei/); bad({ kids: [{ type: 'hort' }] }, /school oder kita/); bad({ store: 'sensor.x' }, /input_text/); bad({ wake: '7' }, /Uhrzeit/); bad({ evening: [{ time: 'x' }] }, /time/);
});
