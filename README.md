# Pokémon – Trainer-Arena V0.23

## Ziel
Separate Cloudflare-Pages-Webseite mit den bestehenden LernSafari-Tierlogins. Keine Änderung am bestehenden LernSafari-Projekt. Gastdaten bleiben ausschliesslich lokal; neue Tierkonten erhalten ein leeres Profil. Keine Registrierung durch Kinder. Klassen- und Flamingo-Zugänge sind noch nicht freigegeben.

## Inhalt
- `site/`: statische Spielwebseite und alle mitgelieferten Bilder.
- `functions/api/[[route]].js`: serverseitige Anmeldung, Sitzung, Speichern und Laden.
- `db/schema.sql`: separates D1-Datenbankschema.
- `tests/`: automatisierte Tests (Node 22, `npm test`).

## Veröffentlichung über Cloudflare Pages (Git-Integration)
1. Neues GitHub-Repository im Konto HerrArnold erstellen, z.B. `Pokemon` (zunächst privat). Inhalt dieses Ordners in die Repository-Wurzel hochladen, nicht nur `site/`. Die bestehende LernSafari nicht überschreiben.
2. Cloudflare Dashboard > Workers & Pages > D1: separate Datenbank `pokemon-tcg` erstellen. In der D1-Konsole den Inhalt von `db/schema.sql` ausführen. Keine LernSafari-Tabellen importieren.
3. Cloudflare Pages: neues Projekt mit dem neuen GitHub-Repository verbinden. Framework-Preset: None; Produktionsbranch: main; Build-Befehl: leer; Build-Ausgabeverzeichnis: `site`; Root: Repository-Wurzel. Git-Deployment verwenden, nicht bloss statischen ZIP-Upload, damit Pages Functions bereitgestellt werden.
4. Projekt > Settings > Bindings: D1-Binding mit Variablennamen `TCG_DB`, Datenbank `pokemon-tcg` wählen. Für Production und ggf. Preview konfigurieren (Preview möglichst eigene Test-DB). Falls erforderlich neu deployen. `LERNSAFARI_API` ist optional; Standard ist die bestehende öffentlich konfigurierte Worker-Adresse. Keine Passwörter, Tokens oder API-Schlüssel in GitHub eintragen.
5. Bei der ersten Bereitstellung das Projekt nicht an die Klasse verteilen. Mit autorisierten Test-Tierkonten die Checkliste unten prüfen. Für echte Online-Tests keine privaten Zugangsdaten in einen Chat kopieren. Erst nach erfolgreichem Test den Link in der LernSafari ergänzen.

## Login und Speicherung
Die Pages Function delegiert die Anmeldung an den vorhandenen LernSafari-Worker (`/login`) und prüft die Sitzung über `/me`. Nur die Rolle `child` ist zugelassen. Die Anmeldung benutzt ein HttpOnly-, Secure-, SameSite-Strict-Cookie. Passwörter werden nicht in Pokémon gespeichert. Der Worker `/logout` wird beim Abmelden aufgerufen. Der Browser speichert bei Tierkonten keine Gastwerte und synchronisiert ausschliesslich sein angemeldetes Profil. Die Datenbank identifiziert Konten anhand der vom Worker gelieferten ID, falls vorhanden, sonst anhand des serverseitig bestätigten Benutzernamens. Vor Veröffentlichung prüfen, ob diese ID über Kontoumbenennungen hinweg stabil ist. Schreibkonflikte werden durch Revisionsnummern abgefangen; bei einem Konflikt nicht blind überschreiben. Eine Speicherung kann über den Statusknopf wiederholt werden. Bei fehlgeschlagener Speicherung und Abmeldung wird ausdrücklich nachgefragt, ob die ungespeicherten Änderungen verworfen werden sollen.

## Checkliste vor Freigabe
- [ ] Bestehendes Tierkonto meldet sich mit seinen bisherigen Zugangsdaten an.
- [ ] Falsches Passwort wird abgelehnt; bestehender Login-Schutz und Klassenbeschränkungen greifen wie vorgesehen.
- [ ] Gast mit Test-Siegen; Tier A beginnt mit 0, Standard-Accessoires und leeren Tutorials.
- [ ] Tier A spielt eine Partie; nach Abmelden und Anmeldung auf Gerät 2 ist der Fortschritt vorhanden.
- [ ] Tier B auf Gerät 1 beginnt ebenfalls mit 0. Zugriff auf fremde Profildaten ist nicht möglich.
- [ ] Zwei Geräte mit demselben Konto: alte Revision wird beim Speichern abgelehnt.
- [ ] Anmeldung/Abmeldung in Pokémon beeinträchtigt die LernSafari-Sitzung nicht ungewollt.
- [ ] Auf Schullaptops Darstellung, Browser-Kompatibilität und Ladezeit prüfen.
- [ ] Vor öffentlicher Bereitstellung Nutzungsrechte der Pokémon-Kartenbilder und Accessoires sowie schulische Datenschutzvorgaben prüfen; für die Klasse ggf. Zugriff zusätzlich beschränken.

## Noch nicht Bestandteil
- Flamingo-Verwaltung, Zurücksetzen und Freischalten über Admin-API.
- Multiplayer, Lobbys, serverseitige Spielregeln und Turniere.
- Statistiken der Einzelspieler werden vom Client berechnet und sind daher nicht manipulationssicher. Vor wettbewerbsorientiertem Multiplayer müssen Ergebnisse serverseitig validiert werden. Keine öffentliche Rangliste.
- Live-Integration mit echtem LernSafari-Worker und realer D1-Datenbank noch nicht getestet; die Verbindung ist vorbereitet, nicht deployed.
- Der lokale Gastmodus bleibt zum Testen erhalten. Echte Tierlogins funktionieren erst über HTTPS mit eingerichtetem Backend.

## Verbindliche Spielmodus-Vorgaben (V0.26.4)

- Catch: kurze Runde 4 Punkte, lange Runde 6 Punkte; Multiplayer-Spielzeit 10 Minuten ab Spielstart (Münzwurf ausgenommen). Bei Ablauf gewinnt der höhere Punktestand, bei Gleichstand unentschieden.
- Multiplayer-Aktionszeit: 30 Sekunden. Bei Ablauf in Catch automatisch einen gültigen Spielzug ausführen; für spätere Modi die modusspezifische Timeout-Aktion separat definieren.
- Alle zukünftigen Multiplayer-Modi: Aktionszeit prominent mindestens so gross wie das Spielziel anzeigen, Spielzeit kleiner. In den letzten 10 Sekunden rot und pulsierend, bei reduzierter Bewegung statisch rot. Aktiver Spieler eindeutig benannt. Server ist Zeitautorität; lokale Anzeige ohne zusätzliche Abfrage pro Sekunde. CSS-Klassen `actionClock`, `urgent`, `matchClock` wiederverwenden.
- Nur Catch: offene gegnerische Energie-Handkarten (Computer und Multiplayer), gemeinsame einsehbare Energieablage.
- Mein erstes Spiel und reguläres Pokémon TCG: gegnerische Handkarten sind verdeckt, sowohl gegen Computer als auch Multiplayer. Online-API darf dem Gegner keine Kartenidentitäten der Hand senden; nur Anzahl und gegebenenfalls öffentliche Sleeves.
- Zeitlimits der anderen Spielmodi werden separat festgelegt; die zehn Minuten gelten nur für Catch. 
