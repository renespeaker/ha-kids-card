# Kinderkarte fürs Wall Panel

Eine Home-Assistant-Dashboard-Karte für die Morgen- und Abendroutine von ein oder zwei Kindern. Große Symbole zum Antippen, auch ohne Lesen verständlich. Eine Seite ohne Scrollen, gestaltet für 1280 × 1024 und auf andere Größen skaliert.

![Morgens](docs/vorschau.png)

| Abhaken mit Konfetti | Abends | Schulfrei |
| --- | --- | --- |
| ![Konfetti](docs/vorschau-konfetti.png) | ![Abends](docs/vorschau-abend.png) | ![Frei](docs/vorschau-frei.png) |

Alle Namen, Termine und Werte in den Bildern sind erfunden.

## Was die Karte zeigt

- **Kopf:** wie lange es noch bis zum Losfahren, Vorlesen oder Schlafen ist.
- **Wetter:** Temperatur, Regen und was die Kinder anziehen sollten.
- **Zeitweg:** Das Auto fährt zur Schule, abends wandert der Mond zum Bett.
- **Je Kind:** Aufgaben zum Antippen. Gelb ist als Nächstes dran, Grün ist erledigt. Noch einmal tippen nimmt das Häkchen zurück.
- **Punkte und Sterne:** ein Punkt je Häkchen, ein Stern für jeden Werktagmorgen, an dem alles geschafft ist. Montags beginnt beides neu.
- **Unten:** Stundenplan und KiTa-Termine. Was mit muss, ist gelb.

Bis `swap` (12:00) zeigt die Karte den Morgen und den heutigen Tag, danach den Abend und den nächsten Tag. An freien Tagen fallen Aufgaben mit `workday: true` weg.

## Installation über HACS

1. HACS → ⋮ → Benutzerdefinierte Repositories → `https://github.com/renespeaker/ha-kids-card`, Typ **Dashboard**.
2. `ha-kids-card` herunterladen und das Dashboard neu laden.
3. Einstellungen → Geräte & Dienste → Helfer → Helfer erstellen → **Text**, Name „Kinderkarte“. Die maximale Länge von 100 Zeichen reicht.
4. Neue Ansicht anlegen und [examples/wandpanel.yaml](examples/wandpanel.yaml) im YAML-Editor der Ansicht einfügen, Entitäten anpassen.

## Optionen

| Option | Bedeutung | Standard |
| --- | --- | --- |
| `kids` | ein oder zwei Kinder, siehe unten | Pflicht |
| `store` | Helfer `input_text` für Häkchen, Punkte und Sterne. Ohne ihn gelten sie nur auf dem jeweiligen Gerät | – |
| `leave` | Losfahren: `arrive_by`, `travel` (Sensor in Minuten), `usual`, `buffer`, oder feste Zeit `time`. `kita`: Zeit, wenn nur die KiTa offen ist | – |
| `wake` | Beginn des Zeitwegs am Morgen | `06:45` |
| `swap` | ab dann gilt der Abend | `12:00` |
| `evening` | Zeiten des Abends: `time`, `name`, `to` („zum Vorlesen“), `icon` | siehe Beispiel |
| `weather`, `weather_link` | Wetter-Entität mit stündlicher Vorhersage, Pfad beim Antippen | `weather.forecast_home`, – |
| `packing` | `{match, item}`: Fach oder Termin beginnt mit `match` → `item` steht dabei | Sport, Schwimmen |
| `points`, `stars`, `confetti` | mit `false` abschalten | `true` |
| `theme`, `height` | `auto`, `light`, `dark`; Höhe der Karte | `auto`, Bildschirmhöhe |

### Je Kind

| Option | Bedeutung |
| --- | --- |
| `name`, `color` | Name und Farbe (`#6FA38C`) |
| `person` oder `photo` | Bild aus der Personen-Entität oder eigener Pfad |
| `type` | `school` oder `kita` |
| `lessons`, `dates` | Schule: Kalender mit Stundenplan und mit Schulterminen. Ganztägige Termine wie „Winterferien“ gelten als frei |
| `calendar`, `hide`, `routine`, `rain` | KiTa: Kalender, auszublendende Wörter, Tagesablauf ausblenden (`true`), was bei Regen mitmuss |
| `pickup` | Abholzeit oder freier Text |
| `morning`, `evening` | eigene Aufgaben, höchstens 9: Symbolname oder `{icon, name, workday}` |

Symbole: `shirt`, `food`, `tooth`, `hair`, `bag`, `shoe`, `pj`, `wc`, `bear`, `ladybug` (Marienkäfer), `book`, `star`, `glove`, `hat`, `jack`, `boot`, `ball`, `music`, `art`, `heart` und jedes `mdi:`-Symbol. Neue Aufgaben am besten hinten anfügen, die Häkchen des laufenden Tages hängen an der Reihenfolge.

## Entwicklung

`npm install`, `npm test`. Vorschaubilder: `npm run build && NODE_PATH=$(npm root -g) node test/preview.mjs`.
