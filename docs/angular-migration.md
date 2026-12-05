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

**Status:** In Arbeit
**Abhängigkeiten:** keine

- Inventar der Seiten, Felder, Aktionen, Validierungen, Routen, Sonderfälle und Schnittstellen erstellen; vorhandene Funktionen von Platzhaltern unterscheiden.
- Lokalen Start, Daten/Testdaten, benötigte Konten, API-Konfiguration und Voraussetzungen dokumentieren.
- Bewusste Vereinfachungen und bestehende Fehler gesondert erfassen; keine fachlichen Funktionen stillschweigend streichen.
- Kompatible, unterstützte Versionen für Angular, Node.js, Angular Material und NSwag anhand der zum Umsetzungszeitpunkt geltenden Anforderungen auswählen.

**Zwischenstand der Bestandsaufnahme (Codeprüfung, 2026-12-05):**

- **Bereiche und Abläufe:** Willkommen/Dashboard und Umsatzübersicht; Kunden; Katalog, Gruppen und Artikel; Angebote mit Positionen und PDF; Aufträge mit Referenzen; Rechnungen mit Positionen, Reihenfolge, Freigabe/Rücknahme und PDF; Zahlungen; Jahresabschlüsse mit Einnahmen/Ausgaben, Transaktionsimport, Abschluss und Wiederöffnung; Profil über Microsoft Graph.
- **Erfasste Felder, vorläufig und nicht vollständig:** Kundenname, Nummer, Branche, Währung, USt-ID, Anschrift, Kommunikation und Corporate Design; Angebot/Rechnung mit Kunde, Währung/Steuer, Datumsangaben und Positionen; Positionen mit Katalogauswahl, Beschreibung, Menge, Einheit und Preis; Aufträge mit Kunde, Datum, Name, Deadline, Bündel-ID, Beschreibung und Referenzen; Zahlungen mit Richtung, Beteiligten, Referenzen, Betrag, Fälligkeit und Status; Jahresabschluss mit Geschäftsjahr/Zeitraum sowie kategorisierten Transaktionen. Validierungen, Auswahlwerte und sämtliche bedingten Felder müssen noch seitenweise geprüft werden.
- **Routen und Schnittstellen:** React-Navigation enthält Listen-/Übersichtsseiten sowie Create-, Detail- und Delete-Routen, einschließlich verschachtelter Positionsrouten. Die API hat entsprechende Gruppen für customers, catalogs, offers, orders, invoices, payments, financial und dashboards sowie common/enums. Vertrag und tatsächliches Verhalten sind noch nicht vollständig abgeglichen.
- **Platzhalter:** Auf Willkommen- und Umsatzübersicht existieren „Coming soon“-Inhalte (u. a. Auftragszahlen, Fortsetzen, Jahreskarten und Statistik); sie sind laut Leitplanke nicht zu übernehmen. Umsatzkennzahlen und vorhandene Diagramme bleiben im Umfang.
- **Lokaler Start:** Aspire startet API auf Port 5100 und React/Vite auf Port 5173 und setzt `VITE_API_URL`. Der direkte API-Start und die React-Axios-Konfiguration verweisen auf Port 5035. CORS erlaubt in Development localhost-Origins; API-Basisadresse und Redirect-URIs sind noch konsistent festzulegen. React und Angular sollen zunächst getrennte lokale Adressen behalten.
- **Daten und Startnebenwirkungen:** Der Nutzer bestätigt, derzeit nur die bestehende Cosmos-Datenbank zu verwenden; sie kann vorerst auch für die Migration weiterverwendet werden. Die API registriert `CosmosAggregateRepository`, das Datenbank und Container bei Bedarf anhand der Cosmos-Konfiguration erstellt. Der genaue konfigurierte Account wurde nicht technisch verifiziert. Beim API-Start werden Default-Katalog-Seeding und ein Import aus dem persönlichen Benutzerordner (`Environment.SpecialFolder.Personal` → `Smabu\Import\Backup.json`) angestoßen; nach erfolgreichem Import wird die Datei in `Backup.json.done` umbenannt. `SeedDatabaseAsync().GetAwaiter()` wartet den Task nicht ausdrücklich ab. Vor schreibenden Tests oder Eingriffen in bestehende Daten zuerst ein Backup und einen Wiederherstellungsweg verifizieren.
- **Backup-Anforderung:** Der Nutzer wünscht eine Backup-Funktion. Vor Implementierung sind Umfang und Betriebsanforderungen festzulegen: manuell oder automatisch, Sicherungsziel, Aufbewahrung/Verschlüsselung, Berechtigungen und Protokollierung sowie insbesondere Wiederherstellung und deren sichere Tests. Bis dahin keine Backup-Implementierung oder schreibenden Tests gegen die einzige Cosmos-Datenbank.
- **Anmeldung:** Der vorhandene React-Code verwendet MSAL; Graph-Aufrufe nutzen einen Access-Token. Die API hat eine eigene JWT-Validierung mit benutzerdefiniertem Handler und konfiguriertem symmetrischem Signaturschlüssel. Tokenfluss, Entra-Registrierung und Berechtigungen müssen in AP 3 gemeinsam geprüft werden; die Architektur wurde hier nicht sicherheitsgeprüft. Keine Geheimnisse in Dokumentation oder Frontend übernehmen.
- **Test- und Werkzeuglage:** .NET-Testprojekte für Domain, Infrastructure und Architektur sind vorhanden. Das React-`package.json` bietet Build und Lint, aber kein Testskript. Node.js 24.11.0, npm 11.6.1 sowie .NET-SDK 10.0.400 und 11.0.100 sind verfügbar; Angular-/NSwag-Kompatibilität ist noch nicht ausgewählt oder geprüft. Keine Tests oder Dienste wurden im Rahmen dieser Bestandsaufnahme ausgeführt.
- **Schutz vor Datenverlust:** Die bestehende Cosmos-Datenbank darf laut Nutzer zunächst weiterverwendet werden. Vor schreibenden Tests oder Änderungen an bestehenden Daten ein funktionierendes Backup samt Wiederherstellungsweg sicherstellen; keine Beleg- oder Finanzdaten ohne Zustimmung ändern. OpenAPI-Generierung/CI in AP 1 ohne reale Datenbank, Legacy-Import oder unbeabsichtigtes Seeding ermöglichen; ein Snapshot allein beweist keine Vertragsübereinstimmung.
- **Übergang und Abnahme:** Separate lokale Adressen sind vorgesehen; Navigation zwischen migrierten und noch nicht migrierten Bereichen sowie Authentifizierungsübergänge vor AP 2 festlegen. Aufträge verknüpfen Rechnungen, deren UI erst in AP 7 migriert wird; Übergang in AP 6 berücksichtigen und Gesamtprozess nach AP 7 testen.

**Noch offen in AP 0:** vollständige Feld-/Validierungs-/Sonderfallaufnahme anhand aller Seiten, technische Verifikation der Cosmos-Konfiguration und Berechtigungen, Backup-/Restore-Anforderungen und sicherer Testweg, konkret reproduzierbare Startanweisung sowie Auswahl kompatibler Angular-/NSwag-Versionen. Die obigen Angaben sind eine vorläufige Codeinventur, keine Laufzeitabnahme.

**Abschluss:** Nachvollziehbare Funktions- und Testübersicht als Grundlage der Migration; offene Konfigurations- und Zugriffsfragen sind festgehalten.

### AP 1 – OpenAPI und NSwag

**Status:** In Arbeit
**Abhängigkeiten:** AP 0

- OpenAPI-Metadaten für den Kundenpilot sowie repräsentative Antwortarten prüfen und korrigieren: JSON, Validierungs-/Fehlerantworten, leere Erfolgsantworten und PDF/Blob.
- Nullbarkeit, optionale Felder, Datums-/Zahlenformate, Statuscodes, Operationen und Dateiantworten mit dem tatsächlichen API-Verhalten vergleichen.
- Eine zum API-Dokument und zu Angular kompatible NSwag-Version und Generator-Konfiguration erproben; generierte Clients und DTOs klar vom handgeschriebenen Code trennen.
- Wiederholbare Generierung und Vertragsprüfungen für lokale Entwicklung und CI einrichten. OpenAPI wird im isolierten Modus ohne Auth-Konfiguration, Seeding oder Legacy-Import bereitgestellt.
- Die übrigen Endpunkte jeweils vor ihrer Migration prüfen; AP 1 bescheinigt nicht pauschal die Korrektheit aller Verträge.

**Abschluss:** Client und DTOs lassen sich reproduzierbar erzeugen; repräsentative Antworten funktionieren und relevante Vertragsprüfungen laufen automatisiert.

### AP 2 – Angular-Grundgerüst

**Status:** Technisch geprüft
**Abhängigkeiten:** AP 0; Integration des generierten Clients auf Grundlage von AP 1

- Angular-Projekt parallel zu React erstellen; Material, responsives Layout und Routing einrichten.
- API-Basisadresse und lokale Umgebungen konfigurieren; keine geheimen Werte im Frontend ablegen.
- Aspire so anbinden, dass Angular lokal getestet werden kann, ohne React vorzeitig zu entfernen. Startbefehle und Ports dokumentieren.
- Frontend-Build, Lint und Testgrundlage sowie geeignete CI-Schritte einrichten.

**Abschluss:** Angular-App startet lokal, navigiert zwischen Grundseiten und besteht die eingerichteten Prüfungen; React bleibt nutzbar.

### AP 3 – Anmeldung und Kundenpilot

**Status:** Technisch geprüft
**Abhängigkeiten:** AP 1 und AP 2

**Startbefund (statische Codeprüfung, 2026-12-05; Laufzeitverhalten nicht verifiziert):**

- React initialisiert MSAL mit einer Client-ID im Frontend, dem `common`-Authority-Endpunkt und nur `User.Read` als Login-Scope. Graph-Aufrufe holen einen Access-Token; der API-Axios-Client hängt dagegen den in `localStorage` gespeicherten ID-Token an.
- Die API schützt Kundenrouten mit `RequireAuthorization`. Im normalen Modus validiert sie Issuer und Audience aus `AzureAD` und verwendet den konfigurierten `AzureAD:ClientSecret` zugleich als symmetrischen Signaturschlüssel. Das ist nicht ohne Weiteres mit einem üblichen von Entra ausgestellten, asymmetrisch signierten API-Access-Token vereinbar. Die tatsächliche Entra-Registrierung, Konfigurationswerte und erfolgreiche Tokenvalidierung sind nicht geprüft.
- Angular hatte zu Beginn AP 3 noch keine Authentifizierung. Der generierte NSwag-Client enthält die Kundenoperationen. Laut API-Vertrag liefert Create `200` mit `CustomerId`, Update und Delete `204`; alle Kundenrouten sind geschützt.
- React zeigt beim Kunden mindestens Nummer/Währung (schreibgeschützt), Name, Branche, USt-ID, Zahlungsweise/-konditionen, Anschrift, Kommunikation und Corporate Design mit Farben/Logo. Die Angular-Umsetzung übernimmt diese Felder; Auswahlwerte werden über den bestehenden Common-Enums-Endpunkt geladen.

**Arbeitsannahmen bis zur Abstimmung:** Ziel ist MSAL mit einem von Entra ausgestellten Access-Token für die API; Graph erhält separat angeforderte Berechtigungen. Keine schreibenden Tests, solange Testdaten und ein funktionierender Backup-/Restore-Weg nicht verifiziert sind. Diese Annahmen sind keine Freigabe, die bestehende Entra-Registrierung oder API-Authentifizierung umzustellen.

**Geplanter Ablauf und Start:**

1. **Tokenvertrag verifizieren (Voraussetzung für Login/API-Änderungen):** Entra-Clientregistrierung, Authority/Tenant, API-Audience und freigegebener API-Scope sowie die serverseitige Signatur-/Issuer-/Audience-Prüfung anhand der Arbeitsannahmen mit dem Nutzer abgleichen. Keine Geheimnisse im Frontend oder in dieser Dokumentation ablegen. Bis zur Verifikation weder Entra noch produktive Auth-Konfiguration ändern.
2. **Authentifizierung implementieren:** vereinbarten MSAL-Flow in Angular konfigurieren; Login, Logout und Wiederherstellung abdecken; API-Aufrufe ausschließlich mit dem vereinbarten API-Access-Token versehen; geschützte Routen und sichtbare 401-/403-/Netzwerkfehler ergänzen. Graph-Berechtigungen getrennt vom API-Scope behandeln.
3. **Kundenpilot implementieren:** Liste, Anlegen, Anzeigen/Bearbeiten und Löschen anhand des generierten Clients umsetzen; Felder, Auswahlwerte und Validierung aus React und tatsächlichem API-Vertrag abgleichen; Lade-, Leer-, Erfolgs- und Fehlerzustände ergänzen.
4. **Sicher verifizieren:** Build/Lint und gezielte Tests ausführen. Für schreibende CRUD- und Login-Prüfungen vorher ein geeignetes Testkonto, Testdaten und einen verifizierten Backup-/Restore-Weg festlegen; nicht gegen die einzige Cosmos-Datenbank schreiben, bevor dieser Schutz bestätigt ist. Persönlichen Entra-Login separat abnehmen.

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
- **Datenbank vor der Umstellung erneut behandeln:** Zielkonfiguration für die bestehende Azure-Cosmos-Datenbank, sicheren Wechsel vom lokalen Emulator sowie Seeding und Legacy-Import prüfen und mit dem Nutzer abstimmen. Backup-Konzept und einen verifizierten Wiederherstellungsweg einschließlich Datenbank-/Container-Einstellungen festlegen; der DMT-JSON-Import in den Emulator ist kein vollständiger Azure-Restore-Nachweis. Bis zur Klärung keine schreibenden Tests oder normalen API-Starts gegen Azure.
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
- **Entschieden:** laut Nutzer wird derzeit nur die bestehende Cosmos-Datenbank verwendet; sie kann vorerst für die Migration weitergenutzt werden.
- **Anforderung:** Backup-Funktion für die Cosmos-Daten; Zeitpunkt, Sicherungsziel, Aufbewahrung und Restore-Ablauf sind noch festzulegen.
- **Zu klären:** konkrete Entra-Registrierung, API-Berechtigung, Tokenvalidierung und gegebenenfalls erforderliche Änderungen.
- **Zu klären:** tatsächliche Testdaten, Chart-/Tabellenanforderungen und endgültige lokale Ports.
- **Aufwand:** Frühere Schätzung von 8–14 Wochen Vollzeit war lediglich eine grobe Orientierung, keine Zusage. Nach AP 3 anhand der tatsächlichen Ergebnisse neu einschätzen.

## Arbeitsnotizen

### 2026-12-05 – AP 0 begonnen

- Die separate Prüfergänzung wurde in diesen Fahrplan integriert; es gibt damit eine maßgebliche Migrationsnotiz. Sie ist nach Abschluss der Migration zusammen mit diesem temporären Fahrplan zu entfernen, nachdem dauerhaft relevante Informationen übernommen wurden.
- React-Navigation, exemplarische Formulare/Dashboards, API-Endpunktgruppen, Aspire-Start und Repository-/Seeding-Code wurden statisch geprüft. Der AP-0-Zwischenstand oben hält den daraus gewonnenen Funktionsumfang und die Risiken fest.
- Verfügbare Versionen geprüft: Node.js 24.11.0, npm 11.6.1, .NET-SDKs 10.0.400 und 11.0.100.
- Keine Dienste gestartet, keine Tests ausgeführt, keine Cloud-Konfiguration oder Daten verändert. Cosmos-Nutzung und Weiterverwendung der bestehenden Datenbank sind vom Nutzer bestätigt; technische Verifikation der Konfiguration, Backup-/Restore-Konzept, Entra-Einstellungen und vollständige Feld-/Validierungsübersicht bleiben offen.
- Nächster Schritt: Backup-Anforderungen und Restore-Sicherheit konkretisieren und das UI-Inventar vervollständigen. Vor einem normalen API-Start weiterhin klären, ob die bestehenden Startnebenwirkungen (Datenbankzugriff, Seeding und Legacy-Import) in der vorhandenen Umgebung erwünscht und sicher sind.

### AP 1 – OpenAPI und NSwag (Zwischenstand)

- NSwag 14.8.0 ist als lokales .NET-Tool fixiert. `nswag.json` erzeugt ressourcenbezogene Angular-Services und DTOs unter `src\lit.smabu.angular\src\app\api\generated`; Angular-`InjectionToken` wird für aktuelle Angular-Versionen genutzt; generierten Code nicht manuell bearbeiten.
- `scripts\generate-api-client.ps1` startet die gebaute API auf `127.0.0.1:5187` im OpenAPI-Generierungsmodus, aktualisiert den versionierten Snapshot und generiert den Client. Der Modus verwendet eine leere Bearer-Konfiguration ohne konfigurierte Signaturschlüssel, lässt die produktive Auth-Konfiguration, Seeding und Legacy-Import aus und gibt API-Fachrouten ohne Authentifizierung mit `401` zurück. Das Skript prüft diese Sperre, beendet den gestarteten Prozess und stellt seine Umgebungsvariablen wieder her.
- Repräsentative falsche Erfolgsantworten und fehlende Fehlerantworten wurden für Kunden, Kataloge, Angebote, Aufträge und Rechnungen korrigiert. PDF-Endpunkte dokumentieren PDF-Inhalt als Binärdatei, damit NSwag Angular `Blob`-Antworten erzeugt; automatisierte Skriptprüfungen kontrollieren IDs, PDF-MIME/Schema, Kunden-Update-Statuscodes sowie öffentliche und geschützte Operationen.
- Generierung und API-Build waren erfolgreich. Der Angular-Client wurde in AP 2 erfolgreich kompiliert; eine vollständige Vertragsprüfung aller Routen bleibt offen.

### AP 2 – Angular-Grundgerüst (Ergebnis)

- Angular 21, Angular Material 21, ESLint und Vitest sind im neuen Workspace `src\lit.smabu.angular` eingerichtet. React bleibt unverändert erhalten.
- Die responsive Standalone-App enthält Material-Navigation, Dashboard- und Projektinfo-Route sowie einen Fallback. Der API-Client wird per Angular-`InjectionToken` konfiguriert; lokale API-Basis ist `http://localhost:5100`. Das Frontend enthält keine Geheimnisse.
- Aspire startet Angular separat auf Zielport 4200 neben React auf 5173 und der bestehenden API auf 5100. Lokale Befehle und die API-Startnebenwirkungen sind in den READMEs festgehalten.
- Verifikation: `npm ci`, `npm run lint`, `npm test` (2 Tests bestanden), `npm run build`, API-/AppHost-Build und ein HTTP-Smoke-Test für `/project-info` waren erfolgreich. Die vollständige Aspire-App wurde nicht gestartet, da der API-Start Cosmos-Seeding und Legacy-Import ausführt. Keine Cosmos-Daten wurden gelesen oder verändert.
- `npm audit --omit=dev` meldet keine Produktionsabhängigkeitsprobleme. Der vollständige Audit findet 19 moderate und 1 hohe Warnung in Entwicklungsabhängigkeiten (`tar` unter Angular CLI). Eine automatische Korrektur würde einen nicht kompatiblen Downgrade auf Angular CLI 18 erfordern; daher wurde keine erzwungene Aktualisierung vorgenommen.

### 2026-12-05 – AP 3 begonnen und Umsetzung gestartet

- AP 3 auf **In Arbeit** gesetzt. Der Startbefund oben basiert auf der statischen Prüfung der React-MSAL-Konfiguration, des API-Axios-Headers, der API-JWT-Konfiguration und der geschützten Kundenrouten sowie der vorhandenen generierten Angular-Kundenoperationen.
- MSAL Browser wurde ergänzt. Angular bietet nun Login/Logout, Sitzungswiederherstellung über MSAL-Session-Cache, geschützte Kundenrouten und einen API-Interceptor, der einen still erneuerten Access-Token ausschließlich an die konfigurierte API-Basisadresse sendet. Die bestehende öffentliche SPA-Client-ID und der Login-Scope `User.Read` wurden aus der React-Konfiguration übernommen. Als Redirect-URI wird die Root-Adresse des Angular-Origins verwendet; Popup- und iframe-Antworten werden an die MSAL-Redirect-Bridge übergeben, ohne Angular im Callback-Fenster zu starten. Der zunächst leere API-Scope ist inzwischen anhand der Entra-Ansicht eingetragen. Graph-Berechtigungen werden nicht mit dem API-Scope vermischt.
- Kundenliste und Create/Edit/Delete-Oberfläche nutzen den generierten NSwag-Client und die API-Enumauswahl. Stammdaten, Zahlungsweisen/-konditionen, Anschrift, Kommunikation und Corporate Design sind enthalten; Löschen verlangt eine Bestätigung.
- Nach Nutzerentscheidung wird zunächst nur ein Konto zugelassen; React muss nicht mehr funktionieren. Die API validiert Entra-Access-Tokens und verlangt den delegierten Scope sowie die konfigurierte Kombination aus Token-Tenant-ID und Konto-Objekt-ID. Fehlende IDs blockieren den normalen API-Start vor dem Seeding. Angular bietet bei nötiger Zustimmung eine explizite Popup-Aktion an. Die Anmelde-IDs sind lokal in User-Secrets konfiguriert; der Nutzer erreichte die leere Kundenliste mit seinem Konto.
- Verifikation: `npm run lint`, `npm test` (11 Tests bestanden) und `npm run build` sowie API-Build erfolgreich. Ein isolierter HTTP-Test mit künstlichen signierten Tokens prüfte erfolgreiche v1-/v2-Tokens sowie Ablehnung bei falscher Signatur, Issuer, Audience, Lebenszeit, Tenant, Konto und Scope. Erneute Prüfung am 2026-12-05: Angular-Lint, alle 11 Tests, Angular-Build und API-Build erfolgreich. Die erneute CRUD-Prüfung gegen den Emulator war in dieser Sitzung nicht möglich: Angular, API und Emulator lauschten nicht auf den lokalen Ports 4200, 5100 und 8081. Daher keine API-/Cosmos-Aufrufe und keine Datenänderungen in dieser Prüfrunde.
- Fehleranalyse nach Login-Versuch: Das Popup lud den Angular-SPA-Einstieg als Callback und dessen zweite MSAL-Instanz meldete `no_token_request_cache_error`. Die anschließend versuchte statische Callback-URI `/msal-redirect.html` wurde von Microsoft als nicht registriert abgelehnt; zudem benötigt MSAL 5 eine Redirect-Bridge. Daher nutzt die App wieder die Root-URI, die beim vorherigen Versuch eine Authentifizierungsantwort erhielt, und leitet Popup-/iframe-Antworten vor dem Angular-Bootstrap an die MSAL-Bridge weiter.
- Der Nutzer bestätigt, dass die persönliche Anmeldung nun funktioniert. Die Kundenliste meldete zunächst den fehlenden API-Scope. Die Entra-Ansicht zeigt den aktivierten Scope `api://f5524605-80eb-471a-ae81-8b0c7ea83ad4/access_as_user`; er wurde in Angular eingetragen. Die andere Registrierung `LIT.Smabu-Client` ist dort autorisiert, während Angular derzeit `LIT.Smabu` verwendet. Keine Tokens oder Geheimnisse anfordern oder dokumentieren.
- Aspire startet für lokale Tests einen Docker-Cosmos-Emulator mit persistentem Volume. Die API wird ausschließlich auf den lokalen Emulator verdrahtet; Seeding und Legacy-Import sind in diesem Modus abgeschaltet. Eine nicht authentifizierte API-Anfrage wurde mit 401 abgelehnt; der Nutzer sah die zunächst leere Kundenliste.
- Der DMT-JSON-Export wurde in den zuvor leeren lokalen Emulator importiert. Alle 448 Dokumente wurden einzeln zurückgelesen und mit dem Export verglichen; die Quelldatei blieb unverändert. Das tatsächliche Repository las anschließend 29 Kunden. Der Nutzer bestätigt, dass die Kundenansicht mit den importierten Daten funktioniert. Der Import beweist keine vollständige Wiederherstellung aller Azure-Einstellungen.
- Bei der Vorbereitung des CRUD-Tests wurde ein Fehler beim Anlegen reproduziert: Nur beim Bearbeiten sichtbare Pflichtfelder blockierten das Formular. Diese Felder sind nun beim Anlegen deaktiviert und werden beim Bearbeiten mit Pflichtvalidierung aktiviert. Regressionstests prüfen das Anlegen mit Name, die Namenspflicht und die Bearbeitungspflichten. Angular-Lint, 14 Tests und Angular-Build bestanden. Aspire wurde lokal gestartet; Angular antwortet mit HTTP 200 und die API weist anonyme Kundenabfragen mit 401 ab.
- Persönlicher Praxistest am 2026-12-05: Der Nutzer bestätigt erfolgreiches Anlegen, Ändern und Löschen eines Kunden in der lokalen Emulator-Umgebung. Die persönliche Anmeldung und die Kundenansicht wurden bereits zuvor bestätigt. Ein gesonderter Browser-Refresh-Test wurde nicht bestätigt; eine ausdrückliche persönliche Gesamtabnahme von AP 3 steht noch aus.
- Weiteres Vorgehen: AP 4 als nächstes Paket; API-Vertrag und Katalogfunktionen vor der Übernahme prüfen. Aufwand für AP 4–11 bleibt mangels belastbarer Zeitmessung des Piloten offen und wird nach der Bestandsaufnahme von AP 4 neu eingeschätzt. Das Datenbankthema wird auf Wunsch des Nutzers in AP 11 erneut behandelt; bis dahin bleiben schreibende Prüfungen und normale API-Starts gegen Azure ohne verifizierten Wiederherstellungsweg ausgeschlossen.
