# Filmbegleitende Materialien (FBM): Anpassungen am Bestand

Stand: 2026-12-07. Arbeitsgrundlage für Issue #243 (FBM-01) und #244 (IMG-01). Die bestehende Darstellung (Liste, Filter, Karten, Reiter am Werk) ist mit den Fachexperten abgestimmt und bleibt die Grundlage.

Regel: Umgesetzt werden nur Beschlüsse und Updates. Fehlt eine Definition oder ein Beschluss, wird das hier als **Offen** notiert und nicht aus dem Frontend heraus ergänzt, auch nicht vorläufig.

## 1. Quellen

| Quelle | Stand / Rang |
| --- | --- |
| Seite "Beschlüsse / Vorgaben AVefi+" | Export vom 2026-12-01. Maßgeblich bei Abweichungen |
| Metadatenfachgruppe 2026-11-12 | Beschluss (Rollen, Provenance Event, Zugangsstatus) |
| Metadatenfachgruppe 2026-12-03 | Beschluss (Bildcaching, Rechteklärung bei Datengebern, Orientierung an DDB und museum-digital); Aufträge (Anzeigefelder FBM, Lizenzprüfung) |
| Issue #243, Updates vom 2026-11-04 und 2026-11-16 | Beschluss und Abgleich |
| Seite "Filmbegl. Materialien JSON-Mockup" mit Fragenliste und Kommentaren | Export vom 2026-12-07 (zuletzt geändert 2026-11-18), inhaltlich älter. Abgehakte Antworten zur Orientierung; Kommentare (u. a. Notizen vom 2026-07-02, Entscheidungsbaum vom 2026-06-04) sind Diskussionsstand, kein Beschluss |
| av-efi-schema, Branch `film-related-materials-extension` | Commit vom 2026-11-12, nicht in `main` |
| Mockup `avefi-mockup-2026-11-12.json` mit Transformationsdokumentation und Begleitmail der Deutschen Kinemathek | Stand 2026-11-12, siehe Abschnitt 4 |
| Issue #244 (Bildcaching), Kommentar vom 2026-11-10 | Konzept |

## 2. Umgesetzt

| Grundlage | Umsetzung |
| --- | --- |
| Erweitertes Schema, neues Mockup | Datenmodell umgestellt. Die Daten kommen über `/api/film-related-materials/[prefix]/[id]` aus dem Mockup, nicht mehr aus dem Browser-Bundle. Ein Backend gibt es weiterhin nicht. |
| Inventarnummer wird als `LocalResource` aufgenommen, aber nicht angezeigt | Anzeige entfernt. |
| 7 Objektkategorien; Konvolute/Sets und Einzelobjekte in eigenem Typ-Feld | `type` und `has_record_type` als Kennzeichen und Filter. |
| Objekttyp als Freitext vollständig anzeigen (#243) | Eigene Zeile aus `has_object_type`. |
| Material, Technik, Maße als wiederholbare Gruppen; vereinfachte Darstellung zulässig (#243) | Modell umgestellt. Die bisherigen drei Zeilen fassen die Werte aller Gruppen zusammen. |
| Sammlung getrennt von Provenienz | Zeile "Sammlung" (vorhandener Schlüssel `Collection`) mit dem Namen. |
| Zugangsstatus auch für FBM, wie bei Exemplaren (`has_access_status`) | Zeile "Status". Das Mockup enthält keinen Wert, abgedeckt nur durch Tests. |
| Verlinkung nur zur Landingpage des Datengebers (`has_webresource`) | Link "Datensatz öffnen" nutzt `has_webresource`. Ohne Wert gibt es keinen Link. |
| `MediaResource` mit Webressource und Alternativtext | Vorschau und Alternativtext aus `has_mediaresource`; ohne Mediendatei der bestehende Platzhalter. |
| Filter nach Institution | Gruppiert nach ISIL, weil die Daten den Namen unterschiedlich schreiben. |
| Kein Filter "Nur Materialien mit Bild", kein Ranking-Bonus, kein Audio/Video | Nicht vorhanden. |
| Keine Dubletten, keine Behandlung widersprüchlicher Daten (wie bei Exemplaren) | Keine Zusammenführung im Frontend. |
| Werksbezug sichtbar, Trennung von FBM und Film-Metadaten (Notizen 2026-07-02) | Eigener Reiter am Werk, eigene Farbe, Zeile mit dem Werksbezug. |
| Bild lädt nicht (#244: Platzhalter auf Karten) | Nach einem Ladefehler erscheint der bestehende Platzhalter statt eines defekten Bildes. Die Bild-URL entsteht nur in `getPreviewSrc`; ein späterer Bilddienst ändert nur diese Stelle. |

Die Suche bleibt bis zum Konzepttermin (Dezember/Januar) unverändert: keine Änderung an `searchConfig_avefi.ts` oder `InstantSearchTemplateAVefi.vue`.

Mit dem Wechsel entfallen die alten Mockups in der Darstellung, einschließlich der beiden Testwerke aus `filmrelated_materials_mockup_06052026.json`, und die Angabe "PID-Typ" (nicht Teil des Schemas).

## 3. Widersprüche

- **Notiz zur Sammlung:** #243 (2026-11-04) nennt ein vorläufiges Note-Feld bei Collection. Die Beschlussseite beschreibt ein "einfaches Textfeld mit webresource". Der Schema-Branch hat für `Collection` nur `has_name` und `has_webresource`.
- **Mediendateien:** Beschlossen sind nur Mediendateien mit Webressource, Rechteangabe und Landingpage. Im Mockup haben von 1.201 Mediendateien 1.070 keine Rechteangabe und 915 keine Landingpage. **Offen:** ob das eine Vorgabe für die Datenannahme ist oder ob das Frontend solche Mediendateien ausblenden muss. Derzeit zeigt es sie an.
- **Zugangsstatus-Vokabular:** Beschlossen ist ein Feld ohne eigenes differenziertes Vokabular. Der Schema-Branch gibt `has_access_status` den Wertebereich `ItemAccessStatusEnum` der Exemplare. Mit der Fachgruppe bestätigen.
- **Schlagwörter am Material:** #243 führt `has_subject` auf Materialebene als offen (Frage der technischen Gruppe vom 2026-06-23). Das Frontend zeigt die Schlagwörter aus dem Schema-Branch an; 1.417 von 2.138 Datensätzen im Mockup haben welche. Mit der Fachgruppe bestätigen oder Anzeige entfernen.
- **Inventarnummer als Titel:** Laut Transformationsdokumentation dient bei 10 Datensätzen ohne verwendbaren Titel die Inventar- bzw. Objektnummer als `SuppliedDevisedTitle` (bestätigt, alle aus dem Testexport "Lost Objects"). Damit wird sie dort angezeigt, obwohl die Inventarnummer nicht im Frontend erscheinen soll. Das Frontend zeigt den gelieferten Titel unverändert. In den Daten oder per Beschluss zu klären.

## 4. Mockup und Schema

- 2.138 `FilmRelatedMaterial` und ein `WorkVariant`: die bisherigen Metropolis-Datensätze (1.090), ans neue Schema angepasst, und 1.048 Datensätze aus "Lost Objects", einem Testexport aus dem SDK-Filmarchiv.
- Bei der Transformation nicht übernommen: 831 weitere Bildverweise, weil das Modell je Material nur eine `MediaResource` mit einer `has_webresource` erlaubt; 103 Maße ohne gültige Einheit, Dimension oder Zahl; 11 Genauigkeitsangaben wie "mindestens". Zehn Erzeugerrollen wurden als `Creator` übernommen. Die Darstellung dieser Daten lässt sich mit dem Mockup nicht beurteilen.
- Die bisherige Anzeige mehrerer Vorschaubilder je Material entfällt mit dem neuen Modell. **Offen:** ob ein Material mehrere Mediendateien haben soll.
- Die Bildlinks sind nicht erreichbarkeitsgeprüft (Zeitüberschreitung bei der Stichprobe laut Mail und Dokumentation).
- Größe und Prüfsumme der vorliegenden Datei weichen von der Transformationsdokumentation ab, auch nach Bereinigung der Zeilenenden. **Offen:** ob es die dokumentierte Fassung ist.
- Nicht enthalten: Zugangsstatus, Provenance Event, Notiz oder Link zur Sammlung, Normdaten (`same_as`) bei Material, Technik und Objekttyp.
- Hierarchie: 926 Datensätze haben ein übergeordnetes Objekt, 5 haben zwei, 1.207 keines. Tiefere Verschachtelung lässt sich mit dem Mockup nicht beurteilen.
- Merkmalsgruppen: 95 Datensätze haben mehrere Gruppen, 272 Gruppen haben einen Namen.
- Vorschaubilder sind Picsum-Platzhalter. Der Browser lädt sie direkt beim externen Dienst (#244). Bildlinks der Datengeber fehlen, daher lassen sich deren Server (Ladezeit, Sperren) nicht testen.
- Die Deutsche Kinemathek (`DE-MUS-407010`) kommt mit Bindestrich (Metropolis) und mit Gedankenstrich ("Lost Objects") vor. Der Filter zeigt die zuerst vorkommende Schreibweise, die Karten zeigen den gelieferten Wert.
- Datensätze erscheinen teils mehrfach unter verschiedenen Institutionen mit gleicher Quell-ID, dabei teils mit abweichendem Ereignisjahr (z. B. "Arbeiter und Söhne": ohne Jahr bei der Deutschen Kinemathek, 2026 beim Filmmuseum). Vermutlich Testdaten; mit der Deutschen Kinemathek klären, bevor daran Darstellung oder Sortierung beurteilt wird.
- Der Schema-Branch lag am 2026-12-01 51 Commits hinter `main`. Das TypeScript-Modell in `composables/useFilmRelatedMaterials.ts` ist von Hand daraus abgeleitet.

## 5. Offen: Definition oder Beschluss fehlt

### Darstellung

1. **Merkmalsgruppen:** Wie werden mehrere Gruppen auf der Karte dargestellt, und gibt es eine ausführliche Detailansicht? Solange das offen ist, sind Gruppenname (`has_name`), Gruppennotiz (`has_note`) und die Zuordnung der Werte zu einer Gruppe nicht sichtbar. Laut Fragenliste werden auch Teile eines Objekts (z. B. Kamera: Gehäuse, Linse) über Merkmalsgruppen beschrieben; in der zusammengefassten Darstellung geht die Zuordnung zum Teil verloren.
2. **Doppelte Angaben bei Material und Technik:** "ggf. im Frontend behandeln" ist nicht definiert. Im Mockup kommt derselbe Wert in keinem Datensatz in beiden Feldern vor.
3. **Rechte an Mediendateien:** Anzeige von `has_rights_statement` und Rechteinhabern (`has_event`) ist nicht definiert; beides wird nicht angezeigt (#149, #244). Beschlossen (2026-12-03): Rechteklärung bleibt bei den Datengebern, Orientierung an DDB und museum-digital. Als Vorlage für die Entscheidung, was ohne geklärte Rechte angezeigt wird, liegt der Entscheidungsbaum in den Kommentaren der Mockup-Seite vor (Vorschlag, nicht beschlossen).
4. **Sammlung:** Wird `has_webresource` verlinkt? Wird Sammlung eine eigene Ebene mit PID?
5. **Provenienz:** Eigene Darstellung und Angaben des Provenance Event sind nicht definiert. Ereignisse liefen durch die allgemeine Ereigniszeile; ungeprüft, weil das Mockup keines enthält.
6. **Zugangsstatus:** Gilt "wie bei Items" auch für den Hinweis bei `Removed`?
7. **Markierung "Ohne Metadaten":** Laut Fragenliste gewollt. Kriterium, Wortlaut und Ort fehlen. Nicht umgesetzt.
8. **Weitere Schemafelder:** Alternativtitel (im Mockup vorhanden) und alternative Namen werden nicht angezeigt. Bei mehreren `is_part_of` (5 Datensätze) erscheint wie bisher nur ein übergeordneter Titel.
9. **Verschachtelung:** Maximale Tiefe und Darstellung geschachtelter Konvolute. Diskussionsstand (Notizen 2026-07-02): höchstens 2–3 Ebenen, Hierarchie in den Daten erhalten, Konvolute eher nachrangig; Darstellung als Badge "Ebene 2" und "Ist Teil von:" vermutlich ausreichend. Darstellung soll separat besprochen werden. Das Frontend zeigt nur "Ist Teil von:" mit dem ersten übergeordneten Titel.
10. **Repräsentatives Bild und Anzeigereihenfolge** für Konvolut. Für das Werk laut Fragenliste: nein, Rückfrage offen.
11. **Fehlender Alternativtext:** Umgang ist nicht definiert; das Bild erhält dann ein leeres `alt`. Im Mockup haben alle Mediendateien einen Alternativtext.
12. **Reiter am Werk:** FBM sind eigene Datensätze auf Exemplarebene. Entspricht die Position der Ebene? Laut Mockup-Seite bleibt AVefi werkzentriert, eine Verknüpfung mit Manifestationen muss vorerst nicht abgebildet werden. In den Notizen vom 2026-07-02 offen: Platzierung semantisch bei Manifestation und Exemplar?
13. **Normdaten bei Material, Technik und Objekttyp:** Laut Fragenliste vorgesehen, laut #243 (2026-11-04) optionale Ergänzung zum Freitext. Die Anzeige ist nicht definiert; die Karten zeigen nur den Namen. Schlagwörter und Orte zeigen Normdaten bereits als "Name (GND: …)".
14. **Werksbezug:** Die Zeile zeigt die AVefi-ID des Werks, nicht den Titel. Ob der Titel oder ein Link gewünscht ist, ist nicht definiert.
15. **Laden und Fehler:** Nicht definiert. Bis die Daten da sind und bei einem Fehler erscheint der Reiter nicht. Ob ein Deep Link auf `#film-related-materials` danach noch anspringt, ist ungeprüft.

### Begriffe und Beschriftungen

16. **Rohwerte:** Fehlende Übersetzungen werden nicht über das Frontend ausgeglichen. In den vorhandenen Meldungen fehlen am 2026-12-01 Einträge für Objektkategorien, Datensatzart, Dimensionen, Einheiten, die Rollen `Author` und `Printer`, `ManufactureEvent`, `LocalResource` und `has_object_type`. Der FBM-Branch des Schemas enthält davon die Bezeichnungen für Objektkategorien, Datensatzart, Dimensionen, Einheiten, beide Rollen und den Objekttyp (z. B. "Plakate", "Objektgruppe"; die Beschlüsse sprechen von "Konvolute/Sets"). Ein Merge allein reicht nicht: Auch im Branch enthält `project/typescript/locale_messages.json` keinen der stichprobenartig geprüften FBM-Einträge, weil nur `model.yaml` und `vocab.yaml` geändert wurden. **Rückgabe an das Schema-Team:** Branch mergen, abgeleitete Dateien neu erzeugen, fehlende deutsche Bezeichnungen ergänzen und prüfen, ob die Datei auch einen Eintrag für das Feld `has_object_type` liefert. Danach genügt im Frontend die Aktualisierung der Datei.
    Abgleich am 2026-12-01: `main` (Schema-Version 2.0) enthält keine FBM-Klassen und keine zusätzlichen deutschen Bezeichnungen für FBM-Werte. Nur der FBM-Branch hat Bezeichnungen für Objektkategorien, Datensatzart, Dimensionen, Einheiten sowie die Rollen `Author` und `Printer`. In beiden fehlen deutsche Bezeichnungen für `ManufactureEvent`, `PublicationEvent` und `LocalResource`, im Branch außerdem für `ProvenanceEvent` und `ProvenanceActivity`. Zu klären: `Creator` hat im Branch zwei Bezeichnungen ("Autor/Schöpfer", "Urheber/Schöpfer"); die Einheit `Number` heißt dort "Nummer", im Mockup steht sie bei Zählwerten.
17. Beschriftung "Datensatz öffnen" (Copy, Handbuch).
18. "Filmbegleitmaterialien" (Oberfläche) oder "filmbegleitende Materialien" (Issues, Beschlüsse).

Regel für Übersetzungen: Die Karten schlagen Schema-Werte in den vorhandenen Meldungen nach. Neue Schlüssel werden dafür im Frontend nicht angelegt. Ohne Eintrag erscheint der gelieferte Wert. Das gilt auch für die Beschriftungen der Zeilen (entschieden am 2026-12-03): Attribute, die nur FBM nutzt, haben keine eigenen Einträge in den Frontend-Locales mehr und zeigen ohne Meldung den Feldnamen (`has_issuer_id`, `has_source_key`, `has_object_type`, `has_material`, `has_technique`, `has_activity`, `is_film_related_material_of`). Bereits vorhandene, auch anderswo genutzte Meldungen gelten weiter (u. a. Herausgeber, Status, Ereignis, Notiz, Länge / Größe, Sammlung, Schlagwörter). Ein Hinweistext im Bereich macht das transparent; einzelne Attribute werden nicht markiert.

### Suche, Sortierung, Daten

19. **Durchsuchbare Felder:** Die Listensuche deckt nur die Nachfolger der bisher durchsuchten Felder ab, einschließlich Inventarnummer. Objekttyp, Sammlung sowie Gruppenname und -notiz sind nicht durchsuchbar. **Offen:** welche Felder durchsuchbar sein sollen und ob die Inventarnummer dazugehört.
20. **Sortierung "neueste/älteste":** Grundlage ist nicht definiert. Das Mockup hat keinen Zeitstempel wie die alten Mockups, daher greift die bisherige Ersatzregel (Jahr des ersten datierten Ereignisses). `described_by.last_modified` wird nicht genutzt.
21. **Bilder:** Beschlossen (2026-12-03): Caching verkleinerter Bilder ist vorgesehen, technische Umsetzung offen; Lizenzprüfung (Speichern, Verkleinern, Ausliefern) durch Jonas in #244. Offen: Umsetzung des Bilddiensts (Kick-off Backend 2026-12-09), Datenschutz, Dateiformate ("Nur jpg" nicht abgehakt), eigene Thumbnails. Ein Thumbnail-Feld gibt es vorerst nicht.
22. Facetten (laut Fragenliste "generell: ja"; Felder offen), FBM in der Suche und Export: noch offen. Die Feldübersicht für Suche und Detailansicht ergänzt Jonas bis zum nächsten Treffen der Fachgruppe.

### Offene Fragen an die Metadatenfachgruppe (Abgleich Mockup-Seite, Stand 18.11.)

Interne Notiz, noch nicht im Issue gestellt.

- Schlagwörter am Material: Frontend zeigt sie (Schema-Branch), laut #243 offen. Bestätigen?
- Normdaten bei Material, Technik, Objekttyp: Anzeige wie bei Schlagwörtern ("Name (GND: …)")?
- Merkmalsgruppen und Teile (Gehäuse, Linse): Darstellung offen, aktuell zusammengefasst
- Verschachtelung: max. 2–3 Ebenen, Badge "Ebene" (Notizen 02.07.) bestätigen?
- Markierung "Ohne Metadaten": Kriterium und Wortlaut fehlen
- Mediendateien ohne Rechteangabe: Entscheidungsbaum (Kommentar 04.06.) als Vorlage?
- Bild lädt nicht: gleicher Platzhalter "Keine Vorschau" wie ohne Bild. Unterscheiden (z. B. "Vorschau nicht verfügbar")? Wortlaut laut Handbuch?
- Mockup-Seite: Bildcaching und DDB-Orientierung (03.12.) noch nicht eingetragen

## 6. Weitere Arbeitspakete

- Bildkomponente mit serverseitigem Caching (#244, neue Dependency `@nuxt/image` nötig). Wartet auf Kick-off Backend (2026-12-09) und Lizenzprüfung.
- Alte Mockup-Dateien unter `assets/data/` entfernen, wenn sie nicht mehr gebraucht werden.
