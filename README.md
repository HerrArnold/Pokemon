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

## Beschlossene Multiplayer-Roadmap (08.12.2026)
Diese Vorgaben ersetzen frühere abweichende Entwürfe. Umsetzung schrittweise, bestehende Daten erhalten.
- Trainingsstudio: nur öffentliche Lobbys, keine sichtbaren Codes, keine privaten Lobbys. Vor Spielbeginn entscheidet der Lobby-Leiter über Beitrittsanfragen und Spieler-/Zuschauerrollen. Laufende Partien ohne Zustimmung beobachtbar; kein festes Zuschauerlimit. Abfragen nur bei sichtbarem Tab, adaptive Intervalle, Cloudflare Free berücksichtigen.
- Jeder Lobbytyp erhält Spielmodus/Format: Catch 4/6 Punkte (10 Min), Mein erstes Spiel (15 Min), kleines TCG 30 Karten (15 Min), grosses TCG 60 Karten (30 Min). Deckgrössen serverseitig validieren. Alle Multiplayer-Aktionszeiten 30 Sekunden mit Warnung ab 10. Catch-Timeout gleichverteilt zufällige gültige Aktion, keine strategische Hilfe.
- Ergebnisse dauerhaft serverseitig und einmalig pro Spiel-ID. Persönliche Gegnerstatistiken, Admin-Übersicht. Replays kompakt als Ausgangszustand und Ereignisse inklusive Zufallsergebnissen, Regelversion; Wiedergabe lokal, Export/Import. Replays dauerhaft solange Speicher reicht. Nur eigene Partien für Kinder, alle für Flamingo. Keine feste Aufbewahrungsfrist.
- Multiplayer-Menü: Trainingsstudio und Turnier beitreten; nur serverseitig autorisierter Flamingo erstellt Turniere. Maximal ein laufendes Turnier. Turniername frei durch Flamingo, Datum in Europe/Zurich sichtbar am Namen, laufend und im Archiv. Neue Turniere zuerst; Turnierarchiv und Ranglisten für alle angemeldeten Tierkonten. Einzelspiel-Replays bleiben zugriffsbeschränkt.
- Turnierlobby erscheint in offener Lobbyübersicht. Alle beigetretenen Kinder sind Teilnehmer. Flamingo entscheidet pro Turnier über eigene Teilnahme. Festes Deck während des Turniers. Swiss-Runden nach Teilnehmerzahl (ceil(log2(n)), mindestens eine Runde für n>=2), Paarungen nach Punkten, Wiederholungen möglichst vermeiden. 3/1/0 Turnierpunkte, Freilos 3 Punkte, möglichst nur einmal pro Person. Bei Gleichstand auf Rang 1 geteilter Sieg erlaubt; keine erzwungene Entscheidungsrunde. Teilnehmer mit Rückzug behalten bisherige Ergebnisse, keine weiteren Paarungen. Nächste Runde automatisch nach 30 Sekunden Pause, Flamingo kann pausieren. Zuschauen während Turnier erst nach eigener beendeter Partie oder Freilos. Keine geheimen Handkarten in MES/TCG an Gegner oder gewöhnliche Live-Zuschauer senden.
- Entwicklungsreihenfolge: Ergebnisse/Statistik, öffentliche Lobby, Rollen/Zuschauer, Replay, Admin, MES-Multiplayer, Swiss-Turniere, weitere Decks und TCG-Formate. Keine nicht implementierten Modi als spielbar anbieten.


## V0.28 Swiss-Turniere

Vor der Freigabe `db/swiss-tournaments.sql` einmal in der Cloudflare-D1-Datenbank `pokemon-tcg` anwenden. Die Migration ergänzt die Turniertabellen und kann erneut ausgeführt werden. Der Turnierpfad verwendet die üblichen LernSafari-Tierkonten und den bestehenden Pausenstatus von Flamingo.

Die Turnierlobby unterstützt Pokémon Catch mit 4 oder 6 Punkten und «Mein erstes Spiel» mit einem festen Starterdeck. Abgeschlossene Turniere stehen angemeldeten Tierkonten im Turnierarchiv zur Verfügung. Für Replays gelten die bestehenden Berechtigungen der Einzelpartien.

## Kleines TCG — Testentwurf

Das kleine TCG hat 30 Karten und im Multiplayer 15 Minuten Spielzeit. Die Startwerte sind vier Handkarten, drei Preiskarten und drei Bankplätze. Der Testentwurf verwendet vorgefertigte Decks aus den vorhandenen Karten für «Mein erstes Spiel». Die endgültigen Decklisten und Karteneffekte werden mit den für dieses Format vorgesehenen Karten festgelegt.

### Spielbeginn

- Mische dein Deck, ziehe vier Handkarten und wähle selbst ein Basis-Pokémon aus deiner Hand als aktives Pokémon.
- Ziehst du kein Basis-Pokémon, mischst du das ganze Deck und ziehst erneut vier Karten.
- Lege nach der Wahl des aktiven Pokémon drei verdeckte Preiskarten beiseite. Auf der Bank gibt es drei Plätze.
- Die gegnerische Hand bleibt verdeckt. Die Online-Partie darf dem Gegner oder Zuschauern die Identität verdeckter Karten nicht ausliefern.

### Zug und Spielende

- Ziehe zu Zugbeginn eine Karte. Hänge bis zu eine Energie aus deiner Hand an ein eigenes Pokémon. Die Energie bleibt an diesem Pokémon.
- Entwicklungen sind ab dem zweiten eigenen Zug erlaubt. Ein Pokémon entwickelt sich frühestens im nächsten eigenen Zug nach dem Ausspielen oder der letzten Entwicklung. Schaden und angehängte Energien bleiben erhalten. Wer beginnt, darf im ersten Zug nicht angreifen. Eine Attacke beendet den Zug.
- Trank heilt bis zu 30 Schaden bei einem deiner Pokémon. Tausch wechselt dein aktives Pokémon mit einem Pokémon auf deiner Bank. Beide Karten kommen nach dem Spielen auf den Ablagestapel.
- Für ein besiegtes Pokémon in den beiden Testdecks darfst du eine deiner verdeckten Preiskarten wählen. Wer alle drei Preise gezogen hat, gewinnt. Wer bei Zugbeginn nicht ziehen kann oder kein Pokémon mehr ins aktive Feld nachrücken lassen kann, verliert.
- Läuft die Multiplayer-Spielzeit ab, gewinnt die Person mit weniger verbleibenden Preisen. Bei gleicher Zahl endet die Partie unentschieden.
- Fähigkeiten, Schwächen, Resistenzen und zusätzliche Karteneffekte werden mit den endgültigen Karten für dieses Format definiert.

### Testdecks

| Glumanda | Anzahl | Schiggy | Anzahl |
| --- | ---: | --- | ---: |
| Glumanda | 4 | Schiggy | 4 |
| Glutexo | 3 | Schillok | 3 |
| Fukano | 3 | Quapsel | 3 |
| Arkani | 2 | Quaputzi | 2 |
| Vulpix | 2 | Karpador | 2 |
| Vulnona | 1 | Garados | 1 |
| Magmar | 1 | Lapras | 1 |
| Feuer-Energie | 10 | Wasser-Energie | 10 |
| Trank | 2 | Trank | 2 |
| Tausch | 2 | Tausch | 2 |
| **Total** | **30** | **Total** | **30** |

Im Entwicklungszweig ist eine lokale Testpartie unter «Gegen Computer spielen → Kleines TCG» möglich. Die Handkarten unterstützen Anklicken und Ziehen. Die Vorschau zeigt gegnerische Handkarten und unerworbene Preise nur verdeckt. Das 30-Karten-Format wird in der Online-Lobby und in Turnieren erst angeboten, wenn der Mehrspielerablauf angeschlossen ist.
