# Temporärer Fahrplan: Migration von React zu Angular

## Zweck und Verwendung

Dieses Dokument ist ein vorübergehender Fahrplan und ein Notizbuch für die Migration. Es dient als Einstiegspunkt für spätere Chats und wird nach jedem Arbeitspaket um Ergebnisse, Entscheidungen, Tests und offene Punkte ergänzt. **Nach Abschluss der Migration und Übernahme dauerhaft relevanter Informationen in die reguläre Dokumentation wird dieses Dokument entfernt.**

Ein Arbeitspaket wird erst als abgeschlossen markiert, wenn seine Abschlusskriterien überprüft sind. Persönliche Abnahme und Tests mit einem echten Microsoft-Konto werden gesondert dokumentiert; nicht ausgeführte Tests werden ausdrücklich genannt. Keine Zugangsdaten, Tokens oder persönlichen Daten in dieses Dokument eintragen.

## Ziel und vereinbarte Leitplanken

- Angular ersetzt langfristig das React-Frontend. Die Anwendung wird lokal betrieben.
- Alle vorhandenen, tatsächlich nutzbaren Felder, Aktionen und fachlichen Abläufe werden abgedeckt. Die visuelle Gestaltung darf sich ändern und Angular-typisch sein.
- Leere „Coming soon“-Platzhalter werden zunächst nicht übernommen. Existierende Kennzahlen und Diagramme bleiben im Umfang.
- Implementierung vereinfachen: Angular- und Material-Bausteine bevorzugen; eigene Komponenten nur bei erkennbarem Nutzen. Kein zusätzliches State-Management-Framework ohne konkreten Bedarf.
- Angular Material ist die bevorzugte UI-Bibliothek. Eine zusätzliche Chart-Bibliothek und gegebenenfalls erweiterte Tabellenfunktionen werden nach Bedarf ausgewählt.
- OpenAPI und NSwag sollen API-Clients und DTOs generieren. Generierten Code nicht von Hand bearbeiten.
- Das React-Frontend bleibt während der Migration erhalten. Bereiche werden Schritt für Schritt lokal getestet; eine produktive Übergangsphase ist nicht erforderlich.
- Das Backend und die gespeicherten Daten bleiben grundsätzlich bestehen. Notwendige Änderungen an API-Vertrag und Authentifizierung werden explizit geprüft und getestet.

## Ausgangslage und Risiken

- React liegt in `src\lit.smabu.react`; die API in `src\LIT.Smabu.API`; Aspire startet derzeit das React-Projekt aus `src\LIT.Smabu.AppHost`.
- Die API bietet bereits OpenAPI, aber einzelne Metadaten stimmen erkennbar nicht mit den Handlern überein: Beispielsweise ist der Einzelabruf eines Auftrags als Array dokumentiert, und Rechnungs-Updates dokumentieren einen Rückgabewert, obwohl sie bei Erfolg `204 No Content` liefern. Katalog- und PDF-Endpunkte sind ebenfalls zu überprüfen. Weitere Abweichungen sind möglich.
- React verwendet MSAL, Microsoft Graph und derzeit ein ID-Token für die eigene API. Die API hat eine eigene JWT-Konfiguration. Der bestehende Ablauf und ein geeigneter Access-Token-Fluss müssen vor einer Änderung gemeinsam mit Entra-Registrierung und API geprüft werden.
- Axios verweist derzeit fest auf Port 5035; der Aspire-AppHost konfiguriert die API mit Port 5100. Eine einheitliche lokale Konfiguration ist erforderlich.
- Die API führt beim Start Datenbank-Seeding aus. Die Erstellung des OpenAPI-Dokuments muss für Entwicklung und CI reproduzierbar sein, ohne unbeabsichtigt reale Daten zu verändern.
- Im React-Frontend wurden bei der Voranalyse keine Testdateien gefunden. Die vorhandene GitHub-Aktion enthält keinen expliziten Frontend-Build- oder Testschritt.

Diese Angaben sind die Ausgangsanalyse, keine vollständige Bestandsaufnahme. Tatsächliches Laufzeitverhalten, Entwicklungsumgebung und Konfiguration sind vor Änderungen zu prüfen.

## Arbeitsweise

1. Das jeweils nächste Paket und seine Abhängigkeiten lesen; das Projekt und vorhandene Änderungen vor der Bearbeitung prüfen.
2. Für den betroffenen Bereich Felder, Aktionen, Validierung, Routen, API-Verhalten und Besonderheiten anhand von Code und soweit möglich laufender Anwendung erfassen.
3. API-Verträge vor der Generierung mit dem tatsächlichen Verhalten abgleichen. Verhaltensänderungen nicht als reine Metadatenkorrektur ausgeben.
4. Angular-Funktionalität implementieren und mit vorhandenen Werkzeugen gezielt testen. Abweichungen, nicht verfügbare Prüfungen und bewusste Vereinfachungen festhalten.
5. Ergebnisse und persönliche Abnahme nach dem Paket dokumentieren; danach das nächste Paket auswählen. Nach dem Kundenpilot Aufwand und Architektur erneut bewerten.

Status je Paket: **Offen**, **In Arbeit**, **Technisch geprüft**, **Abgenommen** oder **Blockiert**. „Technisch geprüft“ ersetzt nicht die persönliche Abnahme.

## Arbeitspakete

### AP 0 – Bestandsaufnahme und Festlegungen

**Status:** Offen  
**Abhängigkeiten:** keine

- Inventar der Seiten, Felder, Aktionen, Validierungen, Routen, Sonderfälle und Schnittstellen erstellen; vorhandene Funktionen von Platzhaltern unterscheiden.
- Lokalen Start, Daten/Testdaten, benötigte Konten, API-Konfiguration und Voraussetzungen dokumentieren.
- Bewusste Vereinfachungen und bestehende Fehler gesondert erfassen; keine fachlichen Funktionen stillschweigend streichen.
- Kompatible, unterstützte Versionen für Angular, Node.js, Angular Material und NSwag anhand der zum Umsetzungszeitpunkt geltenden Anforderungen auswählen.

**Abschluss:** Nachvollziehbare Funktions- und Testübersicht als Grundlage der Migration; offene Konfigurations- und Zugriffsfragen sind festgehalten.

### AP 1 – OpenAPI und NSwag

**Status:** Offen  
**Abhängigkeiten:** AP 0

- OpenAPI-Metadaten für den Kundenpilot sowie repräsentative Antwortarten prüfen und korrigieren: JSON, Validierungs-/Fehlerantworten, leere Erfolgsantworten und PDF/Blob.
- Nullbarkeit, optionale Felder, Datums-/Zahlenformate, Statuscodes, Operationen und Dateiantworten mit dem tatsächlichen API-Verhalten vergleichen.
- Eine zum API-Dokument und zu Angular kompatible NSwag-Version und Generator-Konfiguration erproben; generierte Clients und DTOs klar vom handgeschriebenen Code trennen.
- Einen wiederholbaren Generierungs- und Prüfprozess für lokale Entwicklung und CI festlegen. Prüfen, wie OpenAPI ohne unbeabsichtigtes Seeding bereitgestellt wird; ein versionierter Snapshot ist eine Option, keine Vorentscheidung.
- Die übrigen Endpunkte jeweils vor ihrer Migration prüfen; AP 1 bescheinigt nicht pauschal die Korrektheit aller Verträge.

**Abschluss:** Client und DTOs lassen sich reproduzierbar erzeugen; repräsentative Antworten funktionieren und relevante Vertragsprüfungen laufen automatisiert.

### AP 2 – Angular-Grundgerüst

**Status:** Offen  
**Abhängigkeiten:** AP 0; Integration des generierten Clients auf Grundlage von AP 1

- Angular-Projekt parallel zu React erstellen; Material, responsives Layout und Routing einrichten.
- API-Basisadresse und lokale Umgebungen konfigurieren; keine geheimen Werte im Frontend ablegen.
- Aspire so anbinden, dass Angular lokal getestet werden kann, ohne React vorzeitig zu entfernen. Startbefehle und Ports dokumentieren.
- Frontend-Build, Lint und Testgrundlage sowie geeignete CI-Schritte einrichten.

**Abschluss:** Angular-App startet lokal, navigiert zwischen Grundseiten und besteht die eingerichteten Prüfungen; React bleibt nutzbar.

### AP 3 – Anmeldung und Kundenpilot

**Status:** Offen  
**Abhängigkeiten:** AP 1 und AP 2

- Bestehenden Anmelde-, API- und Graph-Tokenfluss einschließlich API-Validierung untersuchen. Geeigneten Zielzustand festlegen; erforderliche Anpassungen in Entra, Angular und API koordiniert vornehmen und mit dem Nutzer abstimmen.
- Login, Logout, Sitzungswiederherstellung, geschützte Aufrufe und sichtbare Fehler umsetzen.
- Kundenliste, Erstellen, Anzeigen/Bearbeiten und Löschen einschließlich aller vorhandenen Felder, Auswahlwerte und Validierung übernehmen.
- Lade-, Leer-, Erfolgs- und Fehlerzustände sowie Navigation und lokale Tests berücksichtigen.

**Abschluss:** Kundenablauf funktioniert gegen die lokale API; Authentifizierung und relevante Tests sind geprüft. Persönlicher Login-Test und Abnahme sind gesondert vermerkt. Danach Entscheidung über Vorgehen und Schätzung für AP 4–11.

### AP 4 – Katalog

**Status:** Offen  
**Abhängigkeiten:** AP 3

Katalog, Gruppen, Artikel und bestehende Preis- und Bearbeitungsfunktionen einschließlich Löschen und relevanter Auswahlabläufe übertragen. Vorher entsprechende API-Verträge prüfen.

**Abschluss:** Erfasste Katalogfelder und Aktionen funktionieren und sind getestet und zur persönlichen Abnahme bereit.

### AP 5 – Angebote

**Status:** Offen  
**Abhängigkeiten:** AP 3 und AP 4

Liste, Erstellen, Bearbeiten und Löschen von Angeboten sowie Positionen, Katalogauswahl und PDF gemäß Bestandsaufnahme übertragen.

**Abschluss:** Angebotsablauf einschließlich Positionen und PDF ist geprüft und zur persönlichen Abnahme bereit.

### AP 6 – Aufträge

**Status:** Offen  
**Abhängigkeiten:** AP 3 und AP 5

Aufträge einschließlich bestehender Verknüpfungen zu Angeboten und Rechnungen übertragen; API-Verträge und fachliche Abhängigkeiten prüfen.

**Abschluss:** Aufträge und Verknüpfungen sind geprüft und zur persönlichen Abnahme bereit. Der vollständige übergreifende Ablauf wird nach AP 7 erneut geprüft.

### AP 7 – Rechnungen

**Status:** Offen  
**Abhängigkeiten:** AP 3, AP 4 und AP 6

Rechnungen und Positionen einschließlich Kopieren, Reihenfolge, Freigabe und Rücknahme, PDF und bestehenden Einschränkungen übertragen.

**Abschluss:** Rechnungsablauf und relevante Verknüpfungen sind geprüft und zur persönlichen Abnahme bereit.

### AP 8 – Zahlungen

**Status:** Offen  
**Abhängigkeiten:** AP 3 und AP 7

Bestehende Zahlungsarten, Erstellen, Bearbeiten, Löschen, Abschließen und Statuswechsel anhand des tatsächlichen Verhaltens übertragen.

**Abschluss:** Zahlungsabläufe sind geprüft und zur persönlichen Abnahme bereit; der zusammenhängende Ablauf Angebot bis Zahlung ist getestet.

### AP 9 – Jahresabschluss

**Status:** Offen  
**Abhängigkeiten:** AP 3 und AP 8

Erstellen und Bearbeiten, Transaktionsimport, CSV-Export, Abschließen und Wiederöffnen sowie bestehende Felder und Einschränkungen übertragen.

**Abschluss:** Finanzabläufe einschließlich Import, Export und Statuswechsel sind geprüft und zur persönlichen Abnahme bereit.

### AP 10 – Dashboards und Profil

**Status:** Offen  
**Abhängigkeiten:** AP 3; Dashboard-Abnahme nach den relevanten Fachbereichen

Vorhandene Kennzahlen, Diagramme und Profil-/Microsoft-Graph-Funktion übernehmen. Leere „Coming soon“-Platzhalter ausblenden; eine Chart-Bibliothek nur bei Bedarf auswählen.

**Abschluss:** Vereinbarte bestehende Informationen werden korrekt angezeigt; Graph-Anbindung und Diagramme sind geprüft und zur persönlichen Abnahme bereit.

### AP 11 – Gesamtabnahme, Umstellung und Aufräumen

**Status:** Offen  
**Abhängigkeiten:** AP 0–10 technisch geprüft und persönlich abgenommen

- Zentrale fachliche Abläufe, Direktlinks/Browser-Refresh, Fehlerfälle, responsive Darstellung und Tastaturbedienung lokal prüfen.
- Build, Lint, automatisierte Tests, API-Generierung und Aspire-Konfiguration überprüfen; nicht ausgeführte Prüfungen offenlegen.
- Dauerhaft relevante Start-, Konfigurations- und Generierungsanweisungen in der regulären Projektdokumentation hinterlegen.
- Umstellung auf Angular und Umgang mit React ausdrücklich mit dem Nutzer abstimmen. React nicht vor dieser Entscheidung entfernen.
- Nach Abschluss der Arbeiten und Übernahme dauerhafter Informationen dieses temporäre Dokument entfernen.

**Abschluss:** Angular ist persönlich abgenommen, die vereinbarte lokale Umstellung funktioniert und temporäre Migrationsunterlagen sind entfernt.

## Qualitätsmaßstab pro Paket

- Erfasste Felder, Aktionen und fachliche Einschränkungen sind abgedeckt; bewusste Änderungen sind dokumentiert.
- Fehler und Ladezustände sind sichtbar; fehlgeschlagene API-Aufrufe werden nicht als Erfolg dargestellt.
- Für geänderte Logik und Schnittstellen werden gezielte automatisierte Tests ausgeführt; zentrale Abläufe werden lokal funktional geprüft.
- Ergebnisse, offene Punkte und nicht ausführbare Tests werden festgehalten. Zugang zu Entra bzw. einem Testkonto kann persönliche Mitwirkung erfordern.

## Entscheidungen und offene Fragen

- **Entschieden:** Angular Material als bevorzugte Basis; optische Abweichungen von React sind erlaubt.
- **Entschieden:** vorhandene Felder und nutzbare Funktionen übernehmen; leere Platzhalter vorerst ausblenden.
- **Entschieden:** lokaler Betrieb und schrittweises Testen; React bis zur späteren Umstellungsentscheidung erhalten.
- **Zu klären:** konkrete Entra-Registrierung, API-Berechtigung, Tokenvalidierung und gegebenenfalls erforderliche Änderungen.
- **Zu klären:** sichere und reproduzierbare OpenAPI-Erstellung trotz API-Start/Seeding sowie kompatible Generatorversion.
- **Zu klären:** tatsächliche Testdaten, Chart-/Tabellenanforderungen und endgültige lokale Ports.
- **Aufwand:** Frühere Schätzung von 8–14 Wochen Vollzeit war lediglich eine grobe Orientierung, keine Zusage. Nach AP 3 anhand der tatsächlichen Ergebnisse neu einschätzen.

## Arbeitsnotizen

### 2026-12-05 – Planung

- Dieses Dokument als temporären Fahrplan und Notizbuch vereinbart; nach Abschluss entfernen.
- Keine Umsetzung und keine technische Validierung der Migration im Rahmen der Planung erfolgt.
- Nächster Schritt: AP 0 beginnen und Bestandsaufnahme ergänzen.
