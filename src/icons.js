// Symbole, gezeichnet auf 48 × 48. Klasse f = getönte Fläche.
export const ICONS = {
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
export const icon = (n) => (ICONS[n] ? `<svg class="i" viewBox="0 0 48 48" aria-hidden="true">${ICONS[n]}</svg>`
  : /^[a-z]+:[a-z0-9-]+$/.test(n) ? `<ha-icon class="i" icon="${n}"></ha-icon>` : `<svg class="i" viewBox="0 0 48 48" aria-hidden="true">${ICONS.star}</svg>`);

const TOPICS = [
  [/mathe|rechnen/i, 'num'], [/deutsch|schreib|lesen/i, 'abc'], [/schwimm/i, 'swim'], [/sport|turn|bewegung/i, 'ball'], [/sach|natur|wald|garten/i, 'leaf'],
  [/musik|sing|chor|lied/i, 'music'], [/kunst|mal|bastel|werk/i, 'art'], [/englisch|französisch|sprach/i, 'talk'], [/reli|ethik|gottes/i, 'heart'],
  [/spielzeug|kuschel/i, 'bear'], [/fr(ü|ue)hst(ü|ue)ck|essen|koch|back/i, 'food'], [/ausflug|wander|zoo/i, 'shoe'], [/regen|matsch|gummi/i, 'boot'], [/geburtstag|fest|feier/i, 'star'],
];
export const topicIcon = (title) => (TOPICS.find(([re]) => re.test(title)) || [0, 'book'])[1];
