import { test } from 'node:test';
import assert from 'node:assert/strict';
import { phase, durText, departure, schoolFree, clothes, encode, decode, points, hhmm, isoDate, parseEvent } from '../src/logic.js';

const D = (d, h = 0, m = 0) => new Date(2027, 0, d, h, m);

test('Tageszeit: morgens heute, ab Mittag morgen, Tageswechsel um 4 Uhr', () => {
  assert.deepEqual([phase(D(14, 7)).mode, isoDate(phase(D(14, 7)).target)], ['m', '2027-01-14']);
  assert.deepEqual([phase(D(14, 18)).mode, isoDate(phase(D(14, 18)).target)], ['a', '2027-01-15']);
  const n = phase(D(15, 1)); assert.deepEqual([n.mode, isoDate(n.day), isoDate(n.target)], ['a', '2027-01-14', '2027-01-15']);
});

test('Minuten als Text', () => {
  assert.equal(durText(1), '1 Minute'); assert.equal(durText(18), '18 Minuten'); assert.equal(durText(60), '1 Stunde'); assert.equal(durText(125), '2 Stunden 5 Minuten');
});

test('Losfahren: Live-Fahrzeit vor üblicher, feste Zeit geht vor', () => {
  const l = { arrive_by: '07:50', usual: 12, buffer: 5 };
  assert.equal(hhmm(departure(l, D(14), 15)), '07:30'); assert.equal(hhmm(departure(l, D(14), null)), '07:33');
  assert.equal(hhmm(departure({ time: '07:25' }, D(14), 15)), '07:25'); assert.equal(departure({ arrive_by: '07:50' }, D(14), null), null);
});

test('Ferien erkennen, ähnliche Titel nicht', () => {
  const day = (t) => schoolFree([parseEvent({ summary: t, start: { date: '2027-01-14' }, end: { date: '2027-01-15' } })], D(14));
  for (const t of ['Weihnachtsferien NRW', 'Ferien', 'Beweglicher Ferientag', 'Schulfrei']) assert.equal(day(t), t);
  for (const t of ['Anmeldung Ferienbetreuung', 'Ferienbetreuung', 'Letzter Schultag vor den Ferien', 'Schwimmfest']) assert.equal(day(t), '');
});

test('Kleidung nach Wetter', () => {
  const n = (...a) => clothes(...a).map((x) => x[1]);
  assert.deepEqual(n(2, 6, true), ['Mütze', 'Regenjacke', 'Stiefel']); assert.deepEqual(n(-1, 3, false), ['Mütze', 'Winterjacke', 'Handschuhe']);
  assert.deepEqual(n(10, 15, false), ['Jacke', 'Pullover']); assert.deepEqual(n(19, 27, false, 'sunny'), ['T-Shirt', 'Sonnenhut']); assert.deepEqual(n(null, 5), []);
});

test('Speichern: Häkchen gelten einen Tag, Punkte und Sterne eine Woche', () => {
  const s = { day: '2027-01-14', m: [63, 7], a: [3, 0], s: [8, 0], p: [18, 16] };
  assert.equal(encode(s), '2027-01-14 3f.7 3.0 8.0 12.10'); assert.deepEqual(decode(encode(s), D(14), 2), s); assert.equal(points(s, 0), 26);
  const fr = decode(encode(s), D(15), 2); assert.deepEqual([fr.m, fr.a, fr.s, fr.p], [[0, 0], [0, 0], [8, 0], [26, 19]]);
  const mo = decode(encode(s), D(18), 2); assert.deepEqual([mo.s, mo.p], [[0, 0], [0, 0]]);
  for (const bad of ['unknown', '', null, 'Hallo']) assert.equal(points(decode(bad, D(14), 2), 0), 0);
  const full = encode({ day: '2027-01-14', m: [511, 511], a: [511, 511], s: [31, 31], p: [255, 255] }); assert.ok(full.length <= 100, 'passt in einen Helfer mit 100 Zeichen');
});
