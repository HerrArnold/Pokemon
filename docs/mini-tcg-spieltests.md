# Mini-TCG · Spieltests der acht Decks

Die acht eingereichten Listen stehen in [mini-tcg-catalog.js](../site/src/mini-tcg-catalog.js). Jedes Deck hat 30 Karten. Eine Partie beginnt mit vier Starthandkarten und drei verdeckten Preisen. Jede Seite hat drei Bankplätze.

Das Kampfdeck nutzt **Sonnfel MEG 075**. Im Unlichtdeck fällt **Forschung des Professors BRS 147** weg. Beim Pokémon-GO-Promodruck im Pflanzendeck führt Limitless die Nummer SWSH178 unter **SP 178**. Alle 93 Bildadressen der deutschen Drucke haben im Test eine PNG-Datei geliefert. Die Spielansicht lädt sie von Limitless. [Sonnfel MEG 075](https://limitlesstcg.com/cards/de/MEG/75) · [Promodruck SP 178](https://limitlesstcg.com/cards/de/SP/178)

## Resultate der Vergleichspartien

Der Simulator hat 8'960 Partien mit der Engine der Browser-Version gespielt. Pro Paarung waren es 320 Partien. Beide Seiten begannen gleich oft. Die beiden Computerstrategien **Tempo** und **Aufbau** wurden gleichmässig gegeneinander verteilt. Tempo nutzt früher verfügbare Attacken und Wechsel, Aufbau gewichtet die Entwicklung und Energieversorgung der Bank stärker. Reproduzierbar mit `node scripts/mini-tcg-matchups.mjs 320`.

| Deck | Siege | Gesamt | Tempo | Aufbau |
| --- | ---: | ---: | ---: | ---: |
| Drachen / Grandiras | 1425 von 2240 | 63,6 % | 64,5 % | 62,8 % |
| Feuer / Panferno | 1423 von 2240 | 63,5 % | 64,6 % | 62,4 % |
| Kampf / Sonnfel | 1380 von 2240 | 61,6 % | 62,9 % | 60,4 % |
| Psycho / Simsala | 1193 von 2240 | 53,3 % | 54,0 % | 52,5 % |
| Kampf / Lucario | 1162 von 2240 | 51,9 % | 52,9 % | 50,9 % |
| Pflanze / Chelterrar | 814 von 2240 | 36,3 % | 37,3 % | 35,4 % |
| Käfer / Maskeregen | 795 von 2240 | 35,5 % | 34,1 % | 36,9 % |
| Unlicht / Olangaar | 754 von 2240 | 33,7 % | 35,7 % | 31,6 % |

Siege sind als Anteil aller Partien angegeben. Die 14 Unentschieden zählen als eigene Ergebnisse. Das führende Deck und Feuer trennen zwei Siege. Die Ergebnisse messen die beiden programmierten Spielweisen. Entscheidungen am Tisch und stärker spezialisierte Strategien können die Reihenfolge verändern.

### Alle Paarungen

Die Zeile zeigt die Siegquote des genannten Decks gegen das Deck in der Spalte. Bei Unentschieden ergeben die zwei zugehörigen Werte zusammen weniger als 100 %.

| Deck | Feuer | Unlicht | Pflanze | Lucario | Käfer | Drachen | Sonnfel | Psycho |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Feuer | – | 75,6 % | 78,8 % | 54,7 % | 83,4 % | 48,1 % | 45,9 % | 58,1 % |
| Unlicht | 24,4 % | – | 43,8 % | 38,1 % | 38,8 % | 22,8 % | 21,9 % | 45,9 % |
| Pflanze | 21,3 % | 56,3 % | – | 36,3 % | 52,5 % | 21,3 % | 35,6 % | 31,3 % |
| Lucario | 44,7 % | 61,6 % | 63,4 % | – | 70,6 % | 38,1 % | 38,1 % | 46,6 % |
| Käfer | 16,6 % | 61,3 % | 47,5 % | 29,4 % | – | 32,5 % | 30,6 % | 30,6 % |
| Drachen | 51,9 % | 77,2 % | 78,8 % | 61,9 % | 67,5 % | – | 47,5 % | 60,6 % |
| Sonnfel | 53,4 % | 77,8 % | 63,4 % | 61,6 % | 69,4 % | 52,2 % | – | 53,4 % |
| Psycho | 41,9 % | 54,1 % | 68,8 % | 53,4 % | 69,4 % | 39,4 % | 45,9 % | – |

## Spielweise pro Deck

| Deck | Spielplan | Ergebnis aus dem Test |
| --- | --- | --- |
| Feuer / Panferno | Lavabecken lädt Lavados auf der Bank und aktiviert mit zwei Schadensmarken dessen Bonus. Panferno kann mit einer Feuer-Energie die Deckoberseite einsetzen oder mit zwei Energien sicher 160 Schaden machen und alle Energien ablegen. | Gewann 252 von 320 gegen Pflanze und 267 gegen Käfer. Gegen Sonnfel und Drachen hatte Feuer eine negative Bilanz. |
| Unlicht / Olangaar | Bähmon lädt die Bank mit seinem Suchangriff. Kleoparda tauscht eine Karte gegen zwei und kann damit Unlicht-Energie für Finsterpflaster ablegen. Olangaar greift mit zwei Energien zuverlässig an oder zielt mit mehr Unlicht-Energien auf ein verwundetes Bank-Pokémon. | Tempo erzielte 400 Siege, Aufbau 354. Gegen Psycho blieb das Deck mit 147 von 320 nah an der Hälfte. Gegen Sonnfel und Drachen gewann es je unter 25 %. |
| Pflanze / Chelterrar | Chelcarain sucht die nächste Pflanzenentwicklung, Bidifas füllt die Hand auf. Ab zwei Entwicklungen im Spiel verursacht Chelterrars günstige Attacke 100 Schaden. Bei drei Bankplätzen ist die Wahl der Entwicklungslinien entscheidend. | Schlug Unlicht mit 180 und Käfer mit 168 Siegen. Gegen Feuer und Drachen waren es jeweils 68 Siege. |
| Kampf / Lucario | Milza kann über seine Münzwurf-Attacke direkt Maxax werden. Ein frühes Maxax greift mit einer beliebigen Energie für 60 an. Lucario bündelt Kampf-Energie für einen grossen Treffer und legt sie danach ab. | Erzielte 226 Siege gegen Käfer und 203 gegen Pflanze. Gegen Drachen und Sonnfel waren es jeweils 122. Die zwei Metall-Energien bleiben für Maxax wertvoll. |
| Käfer / Maskeregen | Apoquallyp und Kombu legen passende Pokémon unter das Deck. Maskeregen kann den Angriff des verteidigenden Pokémon für einen Zug sperren oder mit einer Pflanzen-Energie die Unterseite des Decks nutzen. Nach dem Stapeln können Suchkarten und Misch-Effekte die Vorbereitung aufheben. | Aufbau gewann 413 Partien, Tempo 382. Gegen Unlicht gewann Aufbau 107 von 160, Tempo 89 von 160. Gegen Feuer gewann das Deck insgesamt 53 von 320. |
| Drachen / Grandiras | Phandra filtert Karten für die Hand. Grandiras beschleunigt Basis-Energien auf Drachen-Pokémon. Rayquaza profitiert davon, im richtigen Zug von der Bank in die Aktive Position zu wechseln. Leucht-Energie hilft, Blitz- und Kampf-Anforderungen zu decken, je Anhang mit einer Einheit. | Höchste Gesamtzahl an Siegen. Gegen Pflanze waren es 252 von 320. Sonnfel hielt das Deck bei 152 von 320. Gegen Psycho gewann die Tempo-Variante 107 von 160 und Aufbau 87 von 160. |
| Kampf / Sonnfel | Sonnfel greift für eine Kampf-Energie an, sobald Lunastein auf der Bank ist. Lunastein kann eine Basis-Kampf-Energie gegen drei Karten tauschen. Hariyama zieht eine gegnerische Bankkarte nach vorne. Schwerkraftberg senkt Phase-2-KP und erleichtert K. o. gegen Entwicklungen. | Einziges Deck mit positiver Bilanz gegen alle sieben Gegner, darunter Feuer mit 171 und Drachen mit 167 Siegen. |
| Psycho / Simsala | Abra gezielt suchen und Kadabra sowie Simsala aus der Hand entwickeln, damit ihre Fähigkeiten Karten nachziehen. Simsala legt pro Handkarte zwei Schadensmarken. Evoli bietet aus der Aktiven Position schnellen Zugang zu Feelinara, das die gegnerische Bank stören kann. | Gewann 222 Partien gegen Käfer und 220 gegen Pflanze. Gegen Drachen gewann es 126, gegen Feuer 134. |

Mit den gelieferten Energien sind **Sanfter Hieb** von Apoquallyp, **Giftstachel** von Webarak, **Brandrodung** von Thermopod und **Gedankenherrscher** von Skelabra in ihren Decks nicht bezahlbar. Die Karten haben weiter ihre anderen Aufgaben. Apoquallyp bereitet die Unterseite des Decks vor, Webarak und Thermopod zählen für «Bug Out», Skelabra kann Karten ziehen lassen.

## Geprüfte Sonderregeln

- **Lillys Entschlossenheit** darf die letzte Handkarte sein. Danach wird das Deck gemischt. Es werden bis zu sechs Karten gezogen. Der gedruckte Bonus greift bei genau sechs verbleibenden Preisen und ist bei drei Startpreisen unerreichbar. [Compendium](https://compendium.pokegym.net/ruling/2420/) · [Offizielles Regelhandbuch, Seite 71](https://asia.pokemon-card.com/sg/wp-content/uploads/sites/6/2025/10/EN_advanced_manual-2025.pdf#page=71)
- **Nachahmerin** mischt auch ohne weitere eigene Handkarten. Hat der Gegner eine leere Hand, zieht man null. [Letzte eigene Handkarte](https://compendium.pokegym.net/ruling/969/) · [Leere gegnerische Hand](https://compendium.pokegym.net/ruling/970/)
- **Bug Out** zählt nur aufgedeckte Pokémon mit dieser Attacke für den Schaden. Jedes aufgedeckte Pokémon wird zurückgemischt. Andere aufgedeckte Karten gehen auf die Ablage. [Compendium](https://compendium.pokegym.net/ruling/2401/)
- **Kombu** braucht zwei weitere Karten auf der Hand, die in gewählter Reihenfolge unter das Deck kommen. **Hyperball** braucht zwei andere Handkarten für die Ablage und ein Deck, das durchsucht werden kann. [Kombu](https://limitlesstcg.com/cards/de/SCR/138) · [Hyperball bei leerem Deck](https://compendium.pokegym.net/ruling/1188/) · [Reihenfolge beim Ausspielen](https://compendium.pokegym.net/ruling/916/)
- **Sonderbonbon** setzt ein bereits liegendes Basis-Pokémon und die passende Phase 2 aus der Hand voraus. Es funktioniert ab dem zweiten eigenen Zug. **Milzas Attacke** und **Evolis Fähigkeit in der Aktiven Position** haben eigene Entwicklungsregeln. **Grandiras** entwickelt sich regulär aus Mediras. Limitless nennt in der Textansicht abweichend Miniras. [Sonderbonbon](https://compendium.pokegym.net/ruling/750/) · [Entwicklungsattacken](https://compendium.pokegym.net/ruling/801/) · [Evoli](https://compendium.pokegym.net/ruling/2327/) · [Grandiras](https://bulbapedia.bulbagarden.net/wiki/Kommo-o_(Delta_Reign_75))
- **Leucht-Energie** liefert eine Energieeinheit. Zusammen mit einer weiteren Spezial-Energie liefert sie nur Farblos-Energie. **Zünd-Energie** liefert an einem entwickelten Pokémon drei farblose Einheiten, an einem Basis-Pokémon eine. Sie geht am eigenen Zugende auf die Ablage. [Leucht-Energie](https://compendium.pokegym.net/ruling/2170/) · [Zündenergie](https://compendium.pokegym.net/ruling/2185/) · [Gedruckter Zünd-Energie-Effekt](https://limitlesstcg.com/cards/de/WHT/86)
- **Sonnfels Kosmischer Strahl** benötigt Lunastein auf der eigenen Bank. Der Schaden wird ohne Schwäche und Resistenz berechnet. **Lunasteins Ziehfähigkeit** benötigt Sonnfel irgendwo im eigenen Spiel, eine Basis-Kampf-Energie aus der Hand und ist insgesamt einmal pro Zug einsetzbar. [Sonnfel](https://limitlesstcg.com/cards/de/MEG/75) · [Lunastein](https://limitlesstcg.com/cards/de/MEG/74)
- **Nachttrage** holt ein Pokémon oder eine Basis-Energie aus dem Ablagestapel. Der Errata-Text von **Energieaufbereitung** erlaubt, bis zu fünf Basis-Energien zurückzumischen. [Nachttrage](https://limitlesstcg.com/cards/de/SFA/61) · [Energieaufbereitung](https://compendium.pokegym.net/ruling/1504/)
