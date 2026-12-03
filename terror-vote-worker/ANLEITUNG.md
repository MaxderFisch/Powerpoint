# Terror: Live-Abstimmung online stellen

Die Folien (`terror.html`) und die Handy-Seite (`vote.html`) liegen auf GitHub Pages.
Gezählt wird auf einem kleinen Cloudflare Worker mit D1-Datenbank (dieser Ordner).
Beides ist kostenlos.

## 1. Cloudflare einrichten (einmalig, ca. 10 Minuten)

1. Kostenloses Konto auf https://dash.cloudflare.com anlegen.
2. Terminal öffnen und in diesen Ordner gehen:

   ```bash
   cd "/Users/maxaulinger/Desktop/Dateien/Dateien/Schule/Sydkorea/Global English/Powerpoint/terror-vote-worker"
   ```

3. Einloggen (öffnet den Browser):

   ```bash
   npx wrangler login
   ```

4. Datenbank anlegen:

   ```bash
   npx wrangler d1 create terror-vote
   ```

   Es wird eine `database_id` ausgegeben. Diese in `wrangler.toml` bei `database_id = "…"` eintragen.
   (Die Tabellen legt der Worker beim ersten Aufruf selbst an.)

5. Admin-Passwort festlegen. Damit kann nur deine Präsentation Fragen freischalten und zurücksetzen.
   Denk dir etwas aus, das niemand rät, und schreib es dir auf:

   ```bash
   npx wrangler secret put ADMIN_KEY
   ```

6. Hochladen:

   ```bash
   npx wrangler deploy
   ```

   Am Ende steht eine Adresse wie `https://terror-vote.DEIN-NAME.workers.dev`.

7. Diese Adresse in `terror-assets/config.js` bei `apiBase` eintragen.

## 2. Auf GitHub hochladen

`terror.html`, `vote.html` und den Ordner `terror-assets/` committen und pushen, wie bei den anderen Präsentationen.
Danach ist alles erreichbar unter:

- Präsentation: https://maxderfisch.github.io/Powerpoint/terror.html
- Handy-Seite (der QR-Code zeigt automatisch dorthin): https://maxderfisch.github.io/Powerpoint/vote.html

`node_modules/`, `.wrangler/`, `.dev.vars` und `.claude/` stehen in `.gitignore` und werden nicht hochgeladen.

> Achtung: Auf deinem Mac ist `git` gerade kaputt (Xcode-Fehler „Symbol not found: _XPCTypeBool“).
> Meist hilft: Xcode im App Store aktualisieren und einmal öffnen, oder im Terminal `xcode-select --install`.
> Alternativ: mit GitHub Desktop pushen oder die Dateien auf github.com hochladen.

## 3. Am Lehrer-PC (vor der Stunde)

1. `https://maxderfisch.github.io/Powerpoint/terror.html` öffnen und `F` für Vollbild drücken.
2. `S` drücken, dein Admin-Passwort eintragen, dann **Test connection** klicken.
   Wenn dort „Everything works“ steht, ist alles bereit. (Das Passwort bleibt nur in diesem Browser gespeichert.)
3. Unten links steht der Status: grün „live · 12 jurors online“ bedeutet, dass alles läuft.

## So läuft eine Abstimmung

- Folie 1: Alle scannen den QR-Code **einmal**. Die Handy-Seite bleibt offen und jede neue Frage erscheint dort von selbst.
- Auf einer Abstimm-Folie:
  1. `→` (oder Klick auf **▶ Send question to phones**): Die Frage erscheint auf allen Handys.
  2. Während abgestimmt wird, sieht man nur die Zahl der Stimmen.
  3. `→`: Die Balken werden aufgedeckt.
  4. `→`: nächste Folie.
- `L` oder ein Klick auf den grünen Knopf schließt bzw. öffnet die Abstimmung wieder.
- Jedes Handy kann pro Frage nur einmal abstimmen.

## Plan B (WLAN oder Server streikt)

Unten links steht dann rot „offline“. Auf der Abstimm-Folie `M` drücken, per Handzeichen zählen, Zahlen eintippen
und **Show these numbers** klicken. Die Balken zeigen dann deine Zahlen (Hinweis „counted by hand“).
Mit **Back to live votes** kommen wieder die echten Stimmen.

## Testlauf (vorher, mit mindestens 3 Handys)

1. Präsentation öffnen, mit 3 Handys scannen, alle Fragen einmal durchklicken und abstimmen.
2. Danach: `S` drücken, **Reset all votes**. Das löscht alle Stimmen. Die Test-Handys können danach wieder abstimmen.

## Anpassen

- Fragen und Texte: `terror-assets/config.js` (danach nur zu GitHub pushen, am Worker muss nichts geändert werden).
- Folie 4 (Brücke) weglassen: in `terror.html` beim Abschnitt `data-poll="bridge"` das Wort `hidden` in den `<section …>`-Tag schreiben.
- Frage schon beim Betreten der Folie automatisch aufs Handy schicken: in `config.js` `autoOpenOnSlide: true`.
- Balken von Anfang an live zeigen: `hideResultsUntilReveal: false`.

## Lokal testen (ohne Cloudflare-Konto)

```bash
npm install
npm run dev
```

Im zweiten Terminal im Ordner `Powerpoint` einen Webserver starten, dann
`http://localhost:8000/terror.html?api=http://localhost:8787` öffnen. Das Admin-Passwort lokal ist `local-test-key` (steht in `.dev.vars`).
