# Protokoll: Migration von React zu Angular

## Zweck und Verwendung

Dieses Protokoll bewahrt den ursprünglichen Fahrplan und die Arbeitsnotizen dauerhaft als historischen Verlauf. Zwischenstände, Ausgangslage, Entscheidungen und damalige offene Fragen beschreiben jeweils den Zeitpunkt ihres Eintrags und sind nicht automatisch der aktuelle Stand. Neuere Einträge können ältere Angaben ersetzen. Die [Angular-Entwicklungsrichtlinien](../angular-entwicklungsrichtlinien.md) und die regulären READMEs enthalten die dauerhaft gültigen Vorgaben und Startanweisungen.

**Stand 2027-01-01:** Die Migration ist auf ausdrücklichen Nutzerwunsch abgeschlossen. Angular ist das Frontend, die Datenübernahme nach lokalem PostgreSQL ist erfolgt und Export sowie vollständige Wiederherstellung des aktuellen JSON-Sicherungsformats sind umgesetzt. Noch nicht durchgeführte Prüfungen und bewusste Einschränkungen sind im Abschluss von AP 11 dokumentiert. Der Branch `feature/angular-migration` bleibt für spätere Tests und mögliche Nacharbeiten bestehen. Das Protokoll bleibt erhalten.

Ursprünglich sollte ein Arbeitspaket erst nach Überprüfung seiner Abschlusskriterien abgeschlossen werden. Für den Gesamtabschluss am 2027-01-01 hat der Nutzer die unten ausdrücklich aufgeführten noch ausstehenden Prüfungen auf später verschoben; dies ist keine Bestätigung, dass sie bereits durchgeführt oder persönlich abgenommen wurden. Frühere Paketstatus bleiben als historische Einträge erhalten. Keine Zugangsdaten, Tokens oder persönlichen Daten in dieses Dokument eintragen.

## Ziel und vereinbarte Leitplanken

- Angular ist das gewählte Frontend; React wird auf Nutzerentscheidung entfernt. Die Anwendung wird lokal betrieben.
- Alle vorhandenen, tatsächlich nutzbaren Felder, Aktionen und fachlichen Abläufe werden abgedeckt. Die visuelle Gestaltung darf sich ändern und Angular-typisch sein.
- Leere „Coming soon“-Platzhalter werden zunächst nicht übernommen. Existierende Kennzahlen und Diagramme bleiben im Umfang.
- Implementierung vereinfachen: Angular- und Material-Bausteine bevorzugen; eigene Komponenten nur bei erkennbarem Nutzen. Kein zusätzliches State-Management-Framework ohne konkreten Bedarf.
- Angular Material ist die bevorzugte UI-Bibliothek. Eine zusätzliche Chart-Bibliothek und gegebenenfalls erweiterte Tabellenfunktionen werden nach Bedarf ausgewählt.
- OpenAPI und NSwag sollen API-Clients und DTOs generieren. Generierten Code nicht von Hand bearbeiten.
- Bereiche werden Schritt für Schritt lokal getestet; eine produktive Übergangsphase ist nicht erforderlich.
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

## Angular-Struktur- und Stilrichtlinien (historischer Stand)

Die nachfolgenden ursprünglichen Richtlinien bleiben als Teil des Protokolls erhalten. Für die laufende Entwicklung gelten die separat gepflegten [Angular-Entwicklungsrichtlinien](../angular-entwicklungsrichtlinien.md).

- **Nach Fachbereich strukturieren:** Geroutete Ansichten liegen unter `src\app\features\<fachbereich>\pages`, fachbereichsinterne Formulare und UI-Bausteine unter `components`. Die Zuordnung folgt fachlichen Bereichen/Bounded Contexts aus der Domain, nicht einer globalen Sammlung aller Seiten oder einer mechanischen 1:1-Abbildung jeder Backend-Klasse.
- **App-weite Zuständigkeiten trennen:** `core` enthält einmalig benötigte Infrastruktur wie Authentifizierung und App-weite Provider. `shared` enthält nur UI, Utilities oder Styles, die tatsächlich von mindestens zwei unabhängigen Features genutzt werden und fachlich neutral bleiben. Kein Feature darf in ein anderes Feature importieren; gemeinsame Funktionen gehen über `shared` oder eine explizite öffentliche API.
- **Pages und fachliche Abläufe:** Eine Page ist eine geroutete Ansicht und koordiniert Navigation/Seiteneinstieg. Create- und Edit-Routen bleiben getrennte, schlanke Pages, wenn sie unterschiedliche URLs oder Modi darstellen; wiederverwendbare Felder und Ablauf bleiben in einer benannten Form-Komponente wie `customer-editor-form`. Keine künstliche Page pro Use Case, wenn nur ein Modus oder eine Aktion variiert. Fachlogik nicht in globale `shared`-Bausteine verschieben.
- **Benennung:** Ordner und Dateinamen kebab-case; Komponenten-/Klassenname PascalCase. Geroutete Komponenten enden auf `-page` (`customer-create-page.ts`), wiederverwendbare Formulare auf `-form` (`customer-editor-form.ts`), sonstige Komponenten erhalten einen fachlich präzisen Namen. Template-, Style- und Spec-Dateien verwenden denselben Komponentenstamm.
- **API-Integration:** NSwag-generierter Client und DTOs bleiben unter `api\generated` und werden nicht manuell geändert. API-Basisadresse und Provider der generierten Clients werden zentral unter `api` konfiguriert; Features injizieren den passenden Client. Featurebezogene Orchestrierung/Mapping kann bei Bedarf in einem Feature-Service gekapselt werden, nicht in generierten Dateien oder fachfremden globalen Helfern.
- **SCSS:** Globale Styles beschränken sich auf Reset, Theme, Typografie und wenige stabile, fachneutrale Utilities. Wiederkehrende Regeln erst dann in `shared/styles` extrahieren, wenn sie in mehreren Features gleich verwendet werden; Varianten bleiben lokal in Feature-/Komponentenstyles. Keine globalen Selektoren, die Feature- oder Material-Komponenten unbeabsichtigt beeinflussen, und keine bloße Umbenennung/Verallgemeinerung ohne belegte Wiederverwendung.
- **Gemeinsame UI statt CSS-Sammlung:** Wiederkehrendes Markup und allgemeines Verhalten gehören in kleine Komponenten unter `shared\ui`. `StatusMessage` stellt Lade-, Fehler-, Erfolgs-, Leerzustände und neutrale Hinweise (`kind="info"`) dar; fachliche Einschränkungen sind Hinweise, keine Leerzustände oder Fehler. `DeleteConfirmation` stellt die Frage als Material-Dialog dar und meldet Bestätigung/Abbruch; während des Löschens sind Aktionen und Schließen gesperrt. API-Aufruf, Berechtigung und fachliche Löschregeln bleiben im Feature. Ihre Styles sind komponentenlokal, nicht globale Utilities.
- **Formularlayout:** `smabu-form-stack`, `smabu-form-grid` und `smabu-field-wide` aus `shared\styles\_form-layout.scss` definieren das gemeinsame Layout. Das Raster hat eine Spalte, ab 48rem zwei Spalten und einheitliche Abstände. Vollbreite wird am konkreten Feld ausdrücklich festgelegt, nie über `:first-child`. Diese Vereinheitlichung ersetzt die bisherigen unterschiedlichen Formular-Breakpoints (42/48/56rem); komplexe Preisbereiche behalten ihren eigenen 56rem-Breakpoint. Keine zusätzlichen Komponenten um Material-Felder oder Reactive-Forms-Gruppen allein für CSS bauen.
- **Responsive SCSS:** Media Queries werden ausschließlich in `shared\styles\_responsive.scss` definiert: `responsive.compact` bis einschließlich 40rem, `responsive.medium` ab 48rem, `responsive.wide` ab 56rem und `responsive.desktop` ab 64rem. Komponenten binden diese per `@use`/`@include` ein; keine lokalen Media Queries duplizieren. Die App-Shell verwendet dieselbe 64rem-Grenze zusätzlich im `BreakpointObserver`, um zwischen Material-Sidebar und mobilem Drawer umzuschalten; beide Definitionen müssen gemeinsam geändert werden. Layoutselektoren bleiben gekapselt bei der zuständigen Komponente; nur Breakpoint-Definitionen sind zentral. Intrinsische Layouts (`auto-fit`, `minmax`, Flex-Wrapping, `clamp`) bevorzugen, wenn keine feste Umschaltgrenze nötig ist.
- **App-Shell und Theme:** Gemeinsame Navigation und sticky Toolbar gehören in die App-Shell, nicht in einzelne Pages. Ab 64rem bleibt die Navigation seitlich sichtbar, darunter wird sie als schließbarer Material-Drawer geöffnet; aktive Links erhalten `aria-current`. Das Material-Theme nutzt einen lokal verfügbaren Sans-Serif-Font-Stack und gemeinsame Oberflächen; Tabellen verwenden native Material-Zellen.
- **Einheitliches Seitenlayout:** Jede geroutete Ansicht verwendet genau einmal `PageLayout` aus `shared\ui\page-layout`, bei Create-/Edit-Pages indirekt über die gemeinsame Form-Komponente. Header, Body, Footer, Actions sowie seitenweite Lade-, Fehler-, Erfolgs-, Hinweis- und Leerzustände gehören in diesen fachneutralen Rahmen. Keine eigenen Seitenköpfe, Statusblöcke oder Layout-SCSS pro Page. Header-Typografie, Abstände und responsive Actions sind komponentenlokal; `_page-heading.scss` entfällt. Inhalte, Navigation, API-Aufrufe, Validierungen und Berechtigungen bleiben im Feature.
- **Native Eingaben bevorzugen:** Farbauswahl nutzt `mat-form-field` mit `mat-label` und `input matInput type="color"`. Keine eigene `.color-field`-Gestaltung oder zusätzliche Wrapper-Komponente, solange Material und die native Eingabe das benötigte Verhalten abdecken. Reactive-Forms-Bindungen bleiben direkt am Input.
- **Tabellen:** Native `table mat-table` mit Material-Zellen/-Zeilen verwenden. Material übernimmt Theme, Zellabstände und Typografie; keine globalen Zellstyles oder universellen Tabellen-Wrapper bauen. Spaltendefinitionen, Datenquelle und Aktionen bleiben im Feature. Ein gemeinsames Konzept für die Darstellung auf kleinen Bildschirmen wird später systemweit erarbeitet; Sortierung/Paginierung erst bei konkretem Bedarf ergänzen und fachlich korrekt anbinden. Tabellen haben einen zugänglichen Namen und Spaltenüberschriften.
- **Änderungsschutz:** Bei Umstrukturierungen alle Routen, Template-/Style-Referenzen, lazy loading, direkte URL-Aufrufe und Tests anpassen. Generierungs- und Build-Ausgaben nicht als Ersatz für den API-Vertrag verstehen. Änderungen müssen mindestens Lint, Tests und Produktionsbuild des Angular-Projekts bestehen.

### PageLayout verwenden

Die Page importiert `PageLayout` und `PageBody`. `title` ist erforderlich; `eyebrow`, `eyebrowLink` und `subtitle` sind optionale Metadaten. Der Inhalt steht in genau einem `<ng-template appPageBody>`, damit er bei initialem Laden, blockierenden Fehlern oder einem seitenweiten Leerzustand tatsächlich nicht instanziert wird. Ein nur bedingt sichtbares `ng-content` bietet diese Garantie nicht.

```html
<app-page-layout
  title="Kunden"
  [isLoading]="loading()"
  [error]="error()"
  [isEmpty]="customers().length === 0"
>
  <ng-container pageHeaderActions>
    <a mat-flat-button routerLink="/customers/new">Kunden anlegen</a>
  </ng-container>
  <ng-template appPageBody>
    <!-- Fachlicher Seiteninhalt -->
  </ng-template>
</app-page-layout>
```

- `pageHeader` und `pageFooter` nehmen zusätzliche Inhalte auf; `pageHeaderActions` und `pageFooterActions` enthalten Aktionen. Bei gesetztem `eyebrowLink` rendert das Layout eine zugängliche Breadcrumb-Navigation; optionale Zwischenstationen werden über `pageBreadcrumbs` projiziert und bleiben im Feature. Für mehrere direkt nebeneinander angeordnete Buttons und optionale Footer-Inhalte `ng-container` verwenden, damit keine leeren Elemente entstehen. Leere Bereiche blendet das Layout selbst aus.
- Seiten binden nur ihre Zustände: `isLoading`, `error`, `success`, `info` und `isEmpty`. Die gemeinsamen Standardtexte sind „Bitte warten“ und „Keine Daten vorhanden.“; `loadingMessage` und `emptyMessage` nur bei begründetem fachlichem Bedarf überschreiben. Fehler haben Vorrang vor Erfolg, Hinweis und Leerzustand. Header und Header-Actions bleiben erreichbar; Body und Footer werden standardmäßig bei Laden, Fehler oder Leerzustand ausgeblendet. Aktionsberechtigungen und Disabled-Bindungen bleiben im Feature.
- Editoren verwenden `retainBodyWhileLoading`, sobald Daten geladen sind; bei Create-Formularen bleibt der Body ebenfalls erhalten. `hideBodyOnError` bleibt bei fehlgeschlagenem initialen Laden aktiv und wird erst für vorhandene oder neue Eingaben deaktiviert. Während eines Requests sind Body und Footer inert, damit keine widersprüchlichen Aktionen oder Änderungen möglich sind. Löschmethoden prüfen auch selbst, ob die Daten geladen sind.
- Reactive Forms umschließen das Layout mit `<form [formGroup]="form" appUnsavedChanges (ngSubmit)="save()" novalidate>`. Ein `canDeactivate`-Guard schützt Änderungen vor Navigation; der Browser warnt vor Schließen/Neuladen. Zusätzliche Daten außerhalb des Reactive Form, etwa Preise, markieren das Formular ebenfalls als geändert. Erst nach erfolgreichem Speichern/Löschen bzw. erfolgreicher bestätigter Aktualisierung wird es wieder pristine gesetzt. Ungültige Formulare fokussieren beim Absenden das erste ungültige Feld. Andere Footer-Aktionen erhalten `type="button"`; keine verschachtelten Formulare.
- `StatusMessage` bleibt für untergeordnete fachliche Bereiche (z. B. leere Preise oder Kataloggruppen) erlaubt. Eingebettete Auswahlbausteine sind keine Seiten und erhalten keinen zweiten PageLayout-Rahmen. Anmeldung verwendet denselben Seitenrahmen wie die übrigen Ansichten.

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

**Status:** Abgenommen

**Abhängigkeiten:** AP 3

Katalog, Gruppen, Artikel und bestehende Preis- und Bearbeitungsfunktionen einschließlich Löschen und relevanter Auswahlabläufe übertragen. Vorher entsprechende API-Verträge prüfen.

**Startbefund (Codeprüfung, 2026-12-05):** `GET /catalogs/default` liefert Katalog, Gruppen und Artikel; Gruppe und Artikel sind einzeln abrufbar. Erstellen antwortet mit `200` ohne Body, Bearbeiten und Löschen mit `204`; der generierte NSwag-Client bildet diese leeren Antworten als `Observable<void>` ab. Die bisherigen React-Service-Typen erwarten bei Create/Update teilweise DTO-Antworten, die die API nicht liefert.

**Umsetzung:** Geschützte Angular-Katalogansicht mit Umbenennen, Gruppen- und Artikelliste sowie Artikeldetails (Einheit, Aktivstatus, Standardpreise und Kundenpreise) ergänzt. Katalog, Gruppen und Artikel können nach Bestätigung gelöscht werden; Gruppen mit Artikeln sind nicht löschbar. Ein wiederverwendbarer Katalogartikel-Auswahlschritt übernimmt Beschreibung, kundenbezogenen Preis (sonst aktuellen Katalogpreis) und Einheit. Die Integration in Angebotspositionen wurde in AP 5 umgesetzt; Rechnungspositionen folgen in AP 7.

**Verifikation:** 71 Angular-Tests, Lint, Produktionsbuild und Angular-Projektbuild in Visual Studio bestanden; automatisierte Tests verwenden API-Doubles. Der Nutzer bestätigt am 2026-12-05 Erstellen, Bearbeiten und Löschen sowie auf Nachfrage Standard- und Kundenpreise und die Löschsperre bei gefüllten Gruppen. Die konkrete Testumgebung und einzelne Validierungsfälle wurden nicht gesondert benannt. Der Produktionsbuild meldet weiterhin eine Bundle-Warnung (647,48 kB bei 500 kB).

**Persönliche Abnahme:** Der Nutzer bestätigt AP 4 am 2026-12-05 als in Ordnung.

**Übergreifend offen:** Browser-Fokus und Screenreader sind noch nicht gesondert geprüft; systemweites Responsive-Design bleibt in AP 11. Schreibtests nur mit isolierten Testdaten und geklärtem Wiederherstellungsweg durchführen; keine normalen API-Starts gegen Azure ohne verifizierten Wiederherstellungsweg.

**Abschluss:** Erfasste Katalogfelder und Aktionen funktionieren und sind getestet und zur persönlichen Abnahme bereit.

### AP 5 – Angebote

**Status:** Abgenommen (2026-12-17, auf ausdrücklichen Nutzerwunsch)
**Abhängigkeiten:** AP 3 und AP 4

Liste, Erstellen, Bearbeiten und Löschen von Angeboten sowie Positionen, Katalogauswahl und PDF gemäß Bestandsaufnahme übertragen.

**Umsetzung:** Geschützte Angebotsübersicht, Anlage, Bearbeitung und Löschung sowie Angebotspositionen mit Katalogauswahl und PDF implementiert. Angebotsanlage navigiert zum erzeugten Angebot; Angebots- und Positionsänderungen werden über die bestehenden API-Verträge gespeichert. Das beim Update erforderliche Angebotsdatum bleibt erhalten; Fehler beim Löschen referenzierter Angebote werden angezeigt.

**Planprüfung 2026-12-06:** AP 5 bleibt nach AP 3 und dem abgenommenen AP 4 sinnvoll. Die Umsetzung umfasst Angebotserstellung, Details/Bearbeitung und Löschschutz, Positionen mit Katalogauswahl sowie PDF. React zeigte beim Update das Ablaufdatum an, sendete aber das laut API erforderliche `OfferDate` nicht mit; Angular bewahrt das bestehende Angebotsdatum beim Speichern. Fehler beim Löschen referenzierter Angebote bleiben sichtbar. Schreibtests erfolgen ausschließlich mit isolierten Testdaten.

**Verifikation 2026-12-06:** Alle 94 Angular-Tests, Lint, Produktionsbuild und Visual-Studio-Projektbuild erfolgreich. API-Doubles prüfen Vertragspayloads, Datumserhalt, Validierung, Fehler, PDF-Download, Löschschutz, Wiederholung, Katalogauswahl und Navigation. Der Produktionsbuild meldet weiterhin eine Bundlewarnung (653,04 kB bei 500 kB). Kein Laufzeittest gegen die authentifizierte API oder im Browser; keine Daten geändert.

**Persönliche Abnahme:** Der Nutzer schließt AP 5 am 2026-12-17 ausdrücklich ab. Die fehlende Laufzeitprüfung ist dokumentiert; die Umsetzung wurde automatisiert und technisch geprüft.

**Abschluss:** Angebotsablauf einschließlich Positionen, Katalogauswahl und PDF ist implementiert, automatisiert geprüft und auf Nutzerwunsch abgenommen.

### AP 6 – Aufträge

**Status:** Abgenommen (2026-12-17)
**Abhängigkeiten:** AP 3 und AP 5

**Vertragsprüfung:** Die tatsächlichen Endpunkte in `Endpoints\Orders.cs` sind geschützt. Anlage liefert `200` mit der Auftrags-ID; Liste, Einzelabruf und Referenzabruf liefern `200`; Auftrags-Update, Löschen und Referenz-Update liefern `204`, fachliche Fehler `400`. Die NSwag-Methoden und DTOs bilden diese Antworten ab. Die Referenzabfrage stellt Angebote und Rechnungen desselben Kunden mit Auswahlstatus, Datum und Betrag bereit. Beim Löschen verknüpfter Belege kann die API einen fachlichen Fehler liefern.

**Umsetzung:** Geschützte Auftragsliste und Anlage mit Kundenauswahl, Datum und Bezeichnung sowie Bearbeitung von Auftragsnummer, Kunde, Datum, Bündel-ID, Deadline und Beschreibung ergänzt. Änderungen verwenden die bestehenden API-Commands; nach Anlage wird die vom API-Aufruf zurückgegebene ID geöffnet. Angebots- und Rechnungsverknüpfungen lassen sich anzeigen, mit Beträgen zusammenfassen und getrennt speichern. Angebotsziele führen zur migrierten Angebotsansicht; Rechnungsdetails werden erst mit AP 7 navigierbar. Löschen erfordert Bestätigung; API-Fehler, einschließlich Löschfehlern, bleiben sichtbar. Unsaved-Changes-Schutz und Datumskonvertierung berücksichtigen die unterschiedlichen NSwag-Formate für Anlage, Update und Datums-/Zeitfelder.

**Verifikation 2026-12-17:** 99 Angular-Tests, Lint und Produktionsbuild erfolgreich. API-Doubles prüfen Listenfelder, Erstellungs-Payload und Rückgabe-ID, Update-Payload, Referenz-IDs und Erhalt nicht gespeicherter Formularänderungen. Der Build meldet weiterhin eine initiale Bundlewarnung (658,26 kB bei 500 kB). Bei dieser Prüfung erfolgte kein Laufzeittest gegen die authentifizierte API oder im Browser; keine Daten geändert.

**Nachtrag 2026-12-17:** Beim anschließenden Öffnen im Browser verwendete der Auftrags-Client fälschlich die OpenAPI-Generierungsadresse `127.0.0.1:5187`. Die API-Basisadresse wird nun zentral über den NSwag-Injection-Token für sämtliche generierten Clients bereitgestellt. Ein HTTP-Test prüft die konfigurierte Adresse und Tokenweitergabe für Aufträge, Kunden, Angebote und Rechnungen. Nach der Korrektur bestanden 100 Angular-Tests, Lint und Produktionsbuild; die Bundlewarnung bleibt bestehen.

**Persönliche Abnahme:** Der Nutzer bestätigt am 2026-12-17, dass alles funktioniert, und schließt AP 6 ab. Die konkrete Testumgebung und einzelne geprüfte Abläufe wurden nicht gesondert benannt.

**Abschluss:** Auftragsablauf einschließlich der bearbeitbaren Angebots- und Rechnungsverknüpfungen ist abgenommen. Rechnungsdetails sind seit AP 7 navigierbar; der vollständige übergreifende Ablauf bis zur Zahlung bleibt Bestandteil von AP 8.

### AP 7 – Rechnungen

**Status:** Abgenommen (2026-12-17)

**Abhängigkeiten:** AP 3, AP 4 und AP 6

Rechnungen und Positionen einschließlich Kopieren, Reihenfolge, Freigabe und Rücknahme, PDF und bestehenden Einschränkungen übertragen.

**Verifikation:** Vor der Korrektur des Freigabefehlers bestanden 103 Angular-Tests, Lint und Produktionsbuild. Nach der Korrektur bestanden neun Infrastrukturtests, ein gezielter Angular-Test, Lint sowie die Builds. Der Angular-Produktionsbuild meldet weiterhin eine Bundlewarnung (664,97 kB bei 500 kB).

**Freigabe-Fehler:** Verschachtelte Speichervorgänge konnten Änderungen doppelt an den Cache melden; außerdem konnte ein nach dem Speichern initialisierter Cache den bereits vorhandenen Eintrag erneut hinzufügen. Beides wird durch isolierte Infrastrukturtests abgedeckt. Rechnung und automatisch angelegte Zahlung werden weiterhin nicht transaktional zusammen gespeichert; bei einem Fehler sind deshalb beide Zustände zu prüfen.

**Persönliche Abnahme:** Der Nutzer bestätigt am 2026-12-17 nach der Korrektur, dass alles funktioniert, und schließt AP 7 ab. Die konkrete Testumgebung und die einzelnen geprüften Abläufe wurden nicht gesondert benannt.

**Abschluss:** AP 7 ist persönlich abgenommen. Der zusammenhängende Ablauf Angebot bis Zahlung bleibt Bestandteil von AP 8.

### AP 8 – Zahlungen

**Status:** Abgeschlossen  
**Abhängigkeiten:** AP 3 und AP 7

Bestehende Zahlungsarten, Erstellen, Bearbeiten, Löschen, Abschließen und Statuswechsel anhand des tatsächlichen Verhaltens übertragen.

**Fortschritt:** Die Angular-Zahlungsübersicht sowie die Seiten zum Anlegen und Bearbeiten sind implementiert. Verfügbar sind eingehende und ausgehende Zahlungen, Rechnungsbezug, Auswahlwerte, Speichern, Abschließen, Wiedereröffnen und Löschen. Navigation und Direktlinks sind verdrahtet.

**Verifikation:** 110 Angular-Tests bestehen. Gezielte Tests decken Zahlungsliste, Anlage einer ausgehenden Zahlung und Abschluss einer Zahlung ab; Lint ist erfolgreich.

**Persönliche Abnahme:** Der Nutzer bestätigt am 2026-12-17, dass alles funktioniert.

**Abschluss:** Zahlungsabläufe einschließlich Liste, Anlage, Bearbeitung, Abschluss, Wiedereröffnung, Löschung und der zusammenhängende Ablauf Angebot bis Zahlung sind abgenommen.

### AP 9 – Jahresabschluss

**Status:** Abgenommen (2026-12-17)
**Abhängigkeiten:** AP 3 und AP 8

Erstellen und Bearbeiten, Transaktionsimport, CSV-Export, Abschließen und Wiederöffnen sowie bestehende Felder und Einschränkungen übertragen.

**Umsetzung:** Angular-Übersicht, Anlage, Detailbearbeitung, Einnahmen/Ausgaben, Import, CSV-Export, Statuswechsel und Löschung sind in der App verdrahtet und über geschützte Routen erreichbar.

**Verifikation 2026-12-17:** 113 Angular-Tests in 31 Dateien, Lint und Produktionsbuild erfolgreich. Der Produktionsbuild meldet weiterhin die bestehende initiale Bundle-Budgetüberschreitung (674,03 kB bei 500 kB Warnschwelle). Keine authentifizierte Browserprüfung, keine API-/Cosmos-Laufzeitprüfung und keine Datenänderungen in dieser Runde.

**Fehlerkorrektur 2026-12-17:** Beim Abschließen wurden eingehende und ausgehende Zahlungen gemeinsam geprüft, obwohl der Jahresabschluss nur eingehende Zahlungen importiert. Die gemeinsame Jahreszahlungs-Spezifikation filtert jetzt auf eingehende, bezahlte Zahlungen des Geschäftsjahrs. Ein Domain-Regressionstest prüft die Abgrenzung. 59 Domain-Tests bestehen.

**Importhinweis 2026-12-17:** Die Jahresabschluss-Detailseite vergleicht bezahlte eingehende Zahlungen des Geschäftsjahrs mit den bereits importierten Zahlungs-IDs. Ein Badge innerhalb des Import-Buttons zeigt die Anzahl neuer Zahlungen; bei null wird es ausgeblendet. Tests prüfen Abgrenzung, Ausgabenzahlungsausschluss und bereits importierte Zahlungen.

**Anlagefehler 2026-12-17:** Beim Anlegen erzeugte die Navigation `NG0408`, wenn die API-ID nicht als Route-Segment verfügbar war. Die Anlage verwendet jetzt die bereits an die API gesendete, lokal erzeugte Jahresabschluss-ID für die Navigation und meldet eine Navigation fehlgeschlagen getrennt von einem API-Anlegefehler.

**Persönliche Abnahme:** Der Nutzer bestätigt am 2026-12-17, dass alles funktioniert, und schließt AP 9 ab. Die konkrete Testumgebung und die einzelnen geprüften Abläufe wurden nicht gesondert benannt.

**Abschluss:** AP 9 ist persönlich abgenommen. Übergreifende Prüfungen bleiben Bestandteil von AP 11.

### AP 10 – Dashboards und Profil

**Status:** Abgenommen (2026-12-17)
**Abhängigkeiten:** AP 3; Dashboard-Abnahme nach den relevanten Fachbereichen

Vorhandene Kennzahlen, Diagramme und Profil-/Microsoft-Graph-Funktion übernehmen. Leere „Coming soon“-Platzhalter ausblenden; eine Chart-Bibliothek nur bei Bedarf auswählen.

**Umsetzung 2026-12-17:** Das Willkommens-Dashboard orientiert sich mit Bild, Jahreskarten, Kennzahlen und Schnellzugriffen an React. Die separate Umsatzübersicht zeigt Umsatzentwicklung, Jahresanteile, Jahresumsätze pro Kunde und Gesamtumsatz pro Kunde mit Chart.js und zugänglichen Datentabellen; Top-Rechnungen wurden auf Nutzerwunsch entfernt. Das Profil ist als geschützte Route mit Microsoft Graph erreichbar. Abgemeldet werden keine Dashboard-API-Anfragen gestellt; API- und Berechtigungsfehler werden unterschieden.

**Startfehler:** Der zuvor generisch angezeigte API-Fehler ließ sich ohne HTTP-Status oder Serverprotokoll nicht eindeutig zuordnen. Ein möglicher Fehlerpfad wurde behoben: Parallele Leser sehen keinen teilweise geladenen Aggregate-Cache mehr; fehlgeschlagene Ladevorgänge können erneut versucht werden. Die Umsatzübersicht verarbeitet außerdem leere und zukünftige Geschäftsjahre. Die Endpunkte werden beim Aufruf der jeweiligen Ansicht unabhängig geladen.

**Verifikation 2026-12-17:** 125 Angular-Tests, Lint, Angular-Produktionsbuild, acht gezielte Backend-Tests und API-Build erfolgreich. Die Chart-Komponententests verwenden einen Chart.js-Mock; ein authentifizierter Browser- oder Graph-Test der nachträglich ergänzten Diagramme wurde in dieser Runde nicht durchgeführt. Der Produktionsbuild meldet weiterhin die initiale Bundle-Budgetüberschreitung (676,62 kB bei 500 kB Warnschwelle). In Visual Studio liefen die Änderungen während des Debuggings nicht automatisch in die App ein; für die Backend-Änderungen ist ein Neustart erforderlich.

**Persönliche Abnahme:** Der Nutzer bestätigt am 2026-12-17 „Ok passt soweit“ und wünscht den Abschluss von AP 10. Die konkreten geprüften Abläufe wurden nicht einzeln benannt; übergreifende Browser-, Graph- und Responsive-Prüfungen bleiben Teil von AP 11.

### AP 11 – Gesamtabnahme, Umstellung und Aufräumen

**Status:** Abgeschlossen auf ausdrücklichen Nutzerwunsch (2027-01-01); nachstehende Prüfungen bleiben offen.

**Ursprüngliche Abhängigkeiten:** AP 0–10 technisch geprüft und persönlich abgenommen. Nicht bestätigte Einzelabnahmen und Prüfungen bleiben als solche dokumentiert.

**Frontend-Entscheidung:** Am 2026-12-17 wurde Angular als alleiniges Frontend gewählt. Das versionierte React-Projekt wurde entfernt und aus Solution und Aspire ausgetragen; lokale ignorierte Abhängigkeiten wurden nicht gelöscht. 23 gezielte Angular-Tests, Lint, Angular-Produktionsbuild und AppHost-Build bestanden. Der AppHost wurde nicht gestartet. Die Wahl der Datenbank-Hostingumgebung und ein überprüfter Backup-/Restore-Weg bleiben offen; es wurden keine Datenbankänderungen vorgenommen.

**Beginn:** Auf Nutzerhinweis wird die UI anhand der React-Vorlage überarbeitet. Als erster Schritt verwenden Navigation und Willkommens-Dashboard lokal gebündelte Material-Icons statt eigener SVG-Zeichnungen; Karten und Abstände des Dashboards sind kompakter. Die visuelle und responsive Browser-Abnahme sowie die systemweite Prüfung weiterer Ansichten stehen noch aus.

**Verifikation des ersten Schritts:** 125 Angular-Tests, Lint und Produktionsbuild erfolgreich; die Icon-Schrift ist im Build enthalten. Das initiale Bundle überschreitet weiterhin die Warnschwelle (688,89 kB bei 500 kB). Keine authentifizierte Browser-, API-, Graph- oder Cosmos-Prüfung und keine Datenänderungen in dieser Runde.

**UI-Refactoring (2026-12-17):** Die Material-Farbpalette wurde mit dem offiziellen Schematic aus dem bisherigen React-Teal `#19857b` erzeugt. Roboto und Material Symbols Outlined sind lokal eingebunden; das bestehende Icon-Alias verwendet die neue Symbolschrift. Das Theme verwendet Dichte `-1`, gemeinsame Abstands- und Layout-Tokens sind angelegt. Die App-Shell hat eine helle Toolbar, themabasierte Navigation, ein mobiles Branding und eine beschriftete Abmeldeaktion; der Migrations-Footer entfällt. Im PageLayout stehen Titel und Aktionen ab 48rem auf gleicher Höhe. Bestehende komponentenlokale Farben und Abstände werden erst in den folgenden Schritten ersetzt; die vollständige visuelle Umstellung ist noch offen.

**Verifikation des UI-Zwischenstands:** 126 Angular-Tests, Lint, Produktionsbuild und Visual-Studio-Projektbuild erfolgreich. Die Navigationstests prüfen mobile/desktop Zustände, aktiven Umsatz-Link und Abmeldung. Der lokale Angular-Server lieferte HTTP 200; eine visuelle, authentifizierte Browser- und Screenreader-Abnahme erfolgte nicht. Das Initialbundle beträgt 762,77 kB bei 500 kB Warnschwelle; die lokal gebündelte Material-Symbolschrift ist zusätzlich etwa 4 MB groß und sollte im weiteren Verlauf optimiert werden. Keine API- oder Datenbankstarts.

**Fortsetzung UI-Refactoring:** Material-Tabellen erhalten per offiziellem Override die dezentere Theme-Linie `outline-variant`; die Datentabellen der Diagramme verwenden denselben Farbtoken. Das angemeldete Dashboard zeigt fünf Material-Kennzahlenkarten und ein Menü zum Erstellen statt doppelter Bereichskacheln. Die abgemeldete Startseite hat einen größeren Titelabstand und bleibt bis 48rem einspaltig. Die vorhandenen Dashboard-Daten und -Fehlerzustände bleiben erhalten; keine zusätzlichen API-Aufrufe. 126 Angular-Tests, Lint, Produktionsbuild und Visual-Studio-Projektbuild erfolgreich. Die erzeugte CSS-Datei enthält das Tabellen-Override; eine visuelle und authentifizierte Browserprüfung steht noch aus. Das Initialbundle beträgt 763,20 kB bei 500 kB Warnschwelle.

**Weitere Arbeiten am UI (2026-12-17):** Das bestehende PageLayout stellt getrennte Footer-Bereiche für Gefahr- und übrige Aktionen bereit; die Löschaktionen der Kunden-, Katalog-, Angebots-, Auftrags-, Rechnungs-, Zahlungs- und Jahresabschlusseditoren nutzen sie. Bestehende Lade- und Änderungsschutzmechanismen bleiben erhalten. Freigegebene Rechnungen zeigen einen Sperrhinweis; Positionsaktionen und Reactive-Forms-Felder sind gesperrt und werden nach Rücknahme wieder bedienbar. Drei gleiche Fehlerflächen wurden in eine gemeinsame themabasierte Utility überführt; die Umsatzübersicht nutzt für Flächen, Text und Abstände Theme-Tokens und den zentralen Responsive-Breakpoint. Fachspezifische CSS-Regeln für Preisraster, Diagrammhöhen und Profilbreite bleiben vorerst lokal. Chart.js erhält beim Laden berechnete Material-Theme-Farben; fehlende Theme-Tokens werden als Fehler angezeigt. In Edge wurde geprüft, dass die erzeugten `light-dark(...)`-Tokens in Canvas-Farben aufgelöst werden. 130 Angular-Tests, Lint und Produktionsbuild bestanden; Bundlewarnung 763,09 kB bei 500 kB. Eine visuelle und authentifizierte Browserprüfung steht noch aus.

**Systemaktionen:** Listen- und Detailseiten nutzen die vorhandenen Material-Symbole für Aktualisieren und Anlegen, mit zugänglichen Namen und Tooltiptext. Löschen und Entfernen zeigen Symbol und Text; Speichern und Zurück behalten zur eindeutigen Orientierung neben dem Symbol ihre Beschriftung. Die primäre Anlege- bzw. Speicheraktion steht im Footer nach der Navigation; Gefahr-Aktionen bleiben links. Abschnittsaktionen stehen neben dem Titel. Bestehende Sperren und Bestätigungsdialoge bleiben erhalten. Die authentifizierte visuelle Prüfung der Positionierung steht noch aus.

**UI-Nachbesserungen:** Gruppennamen und mehrzeilige Beschreibung stehen untereinander; Formularfelder werden nicht mehr durch benachbarte Textbereiche gestreckt. Katalogdetails erhalten Abstand unter dem Titel, Gruppenaktionen stehen im Kartenkopf. Kunden- und Artikelnummern sind direkte Links statt einer separaten Bearbeitungsspalte. Die abgemeldete Startseite erklärt die Funktionen, ohne geschützte Daten abzufragen. Buttons wurden verkürzt und Symbole zentriert; Mini-FABs verwenden keinen Schatten. In einem lokalen Edge-Browser ergaben Messungen bei 375 und 1280 CSS-Pixeln keinen horizontalen Überlauf der Startseite und eine zentrierte Icon-Fläche. Eine authentifizierte Sichtprüfung bleibt offen.

**Navigation und Dashboard:** Die Kopfaktionen aller Feature-Seiten wurden auf doppelte Rücknavigation geprüft. In Angebots- und Rechnungspositionen führt jetzt der Breadcrumb zum jeweiligen Beleg und der Footer zurück; Wiederholaktionen bei Ladefehlern bleiben erhalten. Das angemeldete Dashboard bietet wieder Links zu den acht Fachbereichen, auch während Kennzahlen laden oder fehlschlagen, ohne zusätzliche API-Aufrufe. Im Artikeleditor steht der Aktiv-Status als Material-Schalter im Kopf; die Änderung wird erst beim Speichern übernommen und der Schalter während des Speicherns gesperrt. 137 Angular-Tests, Lint und Produktionsbuild bestanden; die Initialbundle-Warnung besteht bei 775,73 kB. Eine authentifizierte visuelle und responsive Abnahme steht weiterhin aus.

**Listen und vorläufiger Abschlussstand:** Auf Nutzerentscheidung erhalten die sechs eigenständigen Listen für Kunden, Angebote, Aufträge, Rechnungen, Zahlungen und Jahresabschlüsse eine clientseitige Suche über sichtbare Spaltenwerte. Es gibt keine Paginierung; eine gemeinsame CSS-Variable begrenzt die Höhe des vertikal und horizontal scrollbar gestalteten Tabellenbereichs. Eingebettete Tabellen bleiben unverändert. Eine interaktive Sortierung ist noch nicht umgesetzt; bestehende Reihenfolgen bleiben erhalten. Die dauerhafte Bedienungs- und Konfigurationsinformation steht im README. Die persönliche und responsive Gesamtabnahme sowie Backup und Restore wurden auf später verschoben. Angular ist als Frontend entschieden; die Wahl zwischen Cloud- und lokaler Datenbank bleibt offen. AP 11 bleibt deshalb insgesamt offen.

**Verifikation der Listen:** 145 Angular-Tests, Lint, Produktionsbuild und Visual-Studio-Projektbuild erfolgreich. Die Tests prüften damals alle sechs Suchfelder, keine Treffer, Aktualisierung und 25 Einträge ohne Paginierung. Ein isolierter lokaler Edge-Test mit der erzeugten CSS-Datei und 25 künstlichen Zeilen bestätigte die maximale Höhe von 36rem sowie vertikales und bei schmalem Fenster horizontales Scrollen; dies ersetzt keine authentifizierte Seitenabnahme. Die Initialbundle-Warnung bestand bei 777,43 kB. Keine API- oder Cosmos-Starts.

**Änderung der Listensuche (2026-12-17):** Auf Nutzerwunsch wurde die eigenständige Suchkomponente samt Filter aus den sechs Listen entfernt. Eine Suche soll künftig nur angeboten werden, wenn die Tabelle sie selbst bereitstellt. Die Scrollbereiche und der Verzicht auf Paginierung bleiben bestehen.

**PostgreSQL-Umstellung und Datenübernahme (2026-12-17):** Der Nutzer hat lokales PostgreSQL über Aspire und JSONB-Aggregate bestätigt. Der isoliert gestartete Cosmos-Emulator aus einer schreibgeschützten Kopie des Volumes `smabu-cosmos-emulator` lieferte 448 Aggregate: 2 Jahresabschlüsse, 1 Katalog, 29 Kunden, 192 Rechnungen, 32 Angebote und 192 Zahlungen. Alle Aggregate wurden typisiert deserialisiert, IDs geprüft, in einer PostgreSQL-Transaktion upsertet und anschließend dokumentweise inhaltlich gegen JSONB zurückgelesen; alle 448 Vergleiche bestanden. Das ursprüngliche Cosmos-Volume blieb unangetastet und ist gestoppt erhalten; die älteren `Backup.json`-Sicherungen wurden nicht verwendet. Die Cosmos-Anbindung ist aus der Anwendung entfernt. PostgreSQL-Backup/Restore war zu diesem Zeitpunkt zurückgestellt. Build, 84 bestehende .NET-Tests und ein HTTP-200-Smoke-Test der API waren erfolgreich.

**Abschluss und spätere Nacharbeiten (2027-01-01):** Der Nutzer schließt die Migration ab und behält den Branch für spätere Tests und gegebenenfalls nötige Korrekturen. Der Abschluss ersetzt keine der nachfolgend genannten Prüfungen. Die zuletzt dokumentierten Prüfungen umfassen Solution-Build, Angular-Lint und -Produktionsbuild, 15 gezielte Backup-Tests einschließlich Austausch und Rollback mit isoliertem PostgreSQL sowie 10 Tests der Einstellungsseite. Die API-Generierung war erfolgreich; der AppHost und ein authentifizierter End-to-End-Restore wurden in dieser Prüfrunde nicht gestartet bzw. durchgeführt. Das Angular-Initialbundle überschritt weiterhin das Warnbudget.

**Offene Prüfungen und bewusste Einschränkungen:**

- Zentrale fachliche Abläufe, Direktlinks/Browser-Refresh, Fehlerfälle, responsive Darstellung und Tastaturbedienung lokal prüfen.
- Ein systemweites Responsive-Konzept für Navigation, Seitenlayouts, Formulare und Tabellen erarbeiten und auf kleinen und großen Viewports einschließlich Tastaturbedienung prüfen. Die eigenständigen Listen besitzen wieder horizontale Scrollbereiche; andere breite Tabellen sind noch nicht abgenommen.
- Build, Lint, automatisierte Tests, API-Generierung und Aspire-Konfiguration überprüfen; nicht ausgeführte Prüfungen offenlegen.
- **PostgreSQL-Datenübernahme:** Erledigt. 448 Aggregate aus der Cosmos-Emulatorquelle sind in PostgreSQL vorhanden; Typverteilung und sämtliche JSONB-Dokumente wurden geprüft. Das ursprüngliche Emulator-Volume bleibt als unveränderte Quelle erhalten.
- **Sicherung:** Die authentifizierte Seite **Einstellungen** bietet den versionierten, unverschlüsselten JSON-Export und nach Warnung und Bestätigung die vollständige Wiederherstellung an. Nur das aktuelle Format wird unterstützt. Austausch und Rollback wurden mit isoliertem PostgreSQL geprüft; persönliche authentifizierte End-to-End-Abnahme steht aus. Details und Schutzempfehlungen stehen im Haupt-README.
- Dauerhaft relevante Start-, Konfigurations- und Generierungsanweisungen in der regulären Projektdokumentation hinterlegen.
- Die auf später verschobenen Abnahmen nachholen, einschließlich Screenreader- und authentifizierter Graph-Prüfung.
- Listen bieten derzeit weder Suche noch interaktive Sortierung oder Paginierung; diese Funktionen sind nicht Teil des jetzigen Abschlusses. Die eigenständige Suche wurde auf Nutzerwunsch entfernt.
- Automatische oder verschlüsselte Backups, Import älterer Sicherungsformate und instanzübergreifende Restore-Koordination sind nicht implementiert. Die Betriebsgrenzen des vorhandenen Restore stehen im README.
- Das Migrationsprotokoll dauerhaft erhalten; gültige Entwicklungsrichtlinien separat pflegen.

**Abschlussentscheidung:** Die ursprünglich vorgesehene persönliche Gesamtabnahme und alle oben genannten Prüfungen sind nicht vollständig nachgewiesen. Der Nutzer schließt die Migration dennoch ab; mögliche Ergebnisse späterer Tests werden bei Bedarf auf dem erhaltenen Branch bearbeitet.

## Qualitätsmaßstab pro Paket

- Erfasste Felder, Aktionen und fachliche Einschränkungen sind abgedeckt; bewusste Änderungen sind dokumentiert.
- Fehler und Ladezustände sind sichtbar; fehlgeschlagene API-Aufrufe werden nicht als Erfolg dargestellt.
- Für geänderte Logik und Schnittstellen werden gezielte automatisierte Tests ausgeführt; zentrale Abläufe werden lokal funktional geprüft.
- Ergebnisse, offene Punkte und nicht ausführbare Tests werden festgehalten. Zugang zu Entra bzw. einem Testkonto kann persönliche Mitwirkung erfordern.

## Entscheidungen und offene Fragen

- **Entschieden:** Angular Material als bevorzugte Basis; optische Abweichungen von React sind erlaubt.
- **Entschieden:** vorhandene Felder und nutzbare Funktionen übernehmen; leere Platzhalter vorerst ausblenden.
- **Entschieden:** Angular als Frontend; React wird entfernt.
- **Entschieden:** lokales PostgreSQL über Aspire. Geschäftsdaten wurden aus der Cosmos-Emulatorquelle übernommen und verifiziert; die Cosmos-Anbindung ist entfernt, das Quell-Volume bleibt unverändert erhalten.
- **Umgesetzt:** JSON-Sicherungsexport und vollständige Wiederherstellung des aktuellen Formats unter **Einstellungen → Sicherung**. Ein isolierter PostgreSQL-Test prüft Ersatz und Rollback; die persönliche authentifizierte Abnahme bleibt offen.
- **Zu klären:** konkrete Entra-Registrierung, API-Berechtigung, Tokenvalidierung und gegebenenfalls erforderliche Änderungen.
- **Zu klären:** tatsächliche Testdaten, Chart-/Tabellenanforderungen und endgültige lokale Ports.
- **Aufwand:** Frühere Schätzung von 8–14 Wochen Vollzeit war lediglich eine grobe Orientierung, keine Zusage. Nach AP 3 anhand der tatsächlichen Ergebnisse neu einschätzen.

## Arbeitsnotizen

### 2026-12-05 – AP 0 begonnen

- Die separate Prüfergänzung wurde in diesen Fahrplan integriert; es gibt damit eine maßgebliche Migrationsnotiz. Damals war vorgesehen, sie nach Abschluss zu entfernen; seit 2026-12-18 wird sie auf Nutzerwunsch dauerhaft als Protokoll aufbewahrt.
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
- Weiteres Vorgehen: AP 4 wurde begonnen; Aufwand für AP 4–11 bleibt mangels belastbarer Zeitmessung des Piloten offen und wird nach der Bestandsaufnahme von AP 4 neu eingeschätzt. Das Datenbankthema wird auf Wunsch des Nutzers in AP 11 erneut behandelt; bis dahin bleiben schreibende Prüfungen und normale API-Starts gegen Azure ohne verifizierten Wiederherstellungsweg ausgeschlossen.

### 2026-12-05 – AP 4 begonnen

- API-Verträge anhand der Endpoint-Implementierung und des generierten NSwag-Clients geprüft. Insbesondere liefern Create-Operationen keinen Antwort-DTO-Body; die Angular-Oberflächen verlassen sich nicht auf einen solchen Body.
- Angular-Katalogansicht, Gruppen- und Artikelbearbeitung einschließlich Preislisten und Löschbestätigung sowie geschützte Routen und Navigation ergänzt. Gruppenlöschung wird bei enthaltenen Artikeln verhindert.
- Wiederverwendbare Artikelauswahl ergänzt; Angebots-/Rechnungsintegration bleibt den jeweiligen Arbeitspaketen vorbehalten.
- Artikel-Anlegen korrigiert: Das nur bei der Bearbeitung sichtbare Pflichtfeld Einheit blockierte zuvor das Anlegen. Ein Regressionstest prüft das Anlegen mit Name und Beschreibung sowie die Navigation zum neuen Artikel.
- Strukturrefaktorierung gemäß den obigen Richtlinien umgesetzt: Seiten in Fachbereichsordner verschoben, Create-/Edit-Routen auf schlanke Pages mit gemeinsam genutzten Form-Komponenten umgestellt, generierte API-Clients zentral registriert und wiederkehrende SCSS-Muster in `shared/styles` gebündelt. Nicht mehr referenzierte lokale Styles entfernt; Auth-Popup-Callback-Import an die neue `core/auth`-Struktur angepasst.
- Querschnitts-UI ergänzt: Gemeinsame Statusanzeige in Anmeldung, Kunden-/Angebotsliste, Katalogübersicht und Katalogformularen/-auswahl; gemeinsame Löschbestätigung für Kunden, Katalog, Gruppen und Artikel. Globale Status-/Bestätigungsstyles und duplizierte Formularraster entfernt. Kunden-, Gruppen- und Artikelformulare verwenden das gemeinsame Layout; Preisgestaltung bleibt fachbereichslokal. Alle bestehenden Kunden-Vollbreitenfelder sind jetzt ausdrücklich markiert.
- Farbfelder anschließend auf native `input matInput type="color"` in Material-Formularfeldern umgestellt. Die Kundenformular-SCSS-Datei ist dadurch vollständig entfallen. Alle fünf Kundenformular-Tests, Lint, Angular-Produktionsbuild und Visual-Studio-Build bestanden; der neue Regressionstest prüft Werte in beide Richtungen, Label-Zuordnung, Touched- und Disabled-Zustand.
- Verifikation nach der Querschnitts-UI-Umstellung: `npm test` (33 Tests bestanden), `npm run lint`, `npm run build` und Visual-Studio-Build erfolgreich. Regressionstests prüfen verschachtelte Reactive-Forms-Bindungen, Statusrollen/-texte, Bestätigung/Abbruch, gesperrte Aktionen während des Löschens und das Ausbleiben unbeabsichtigter Formular-Submits. Ein isolierter Edge-Smoke-Test mit dem kompilierten Formular-CSS prüfte bei exakt 600/767/768/1200px Viewportbreite die Spaltenzahl, Vollbreitenfelder und fehlenden horizontalen Überlauf. Temporäre Browser-Testdateien/-profile wurden entfernt.
- Kunden-, Angebots- und gruppenbezogene Katalogartikeltabellen anschließend direkt auf `MatTable` umgestellt, ohne zusätzliche Sortierung/Paginierung. Eigene Zell-/Rahmen-/Typografieregeln entfernt; Scrollcontainer und bisherige Mindestbreiten bleiben erhalten. Spaltenfolge, Werte, Preis-/Einheiten-Fallbacks, Aktivstatus und Bearbeitungslinks sind durch DOM-Regressionstests geprüft, einschließlich getrennter Tabellen pro Gruppe und erneutem Laden. Alle 36 Angular-Tests, Lint, Produktionsbuild und Visual-Studio-Build bestanden.
- Vollständige Angular-SCSS-Prüfung: `.constraint-message` durch `StatusMessage` mit `kind="info"` ersetzt und die Gruppenformular-SCSS-Datei entfernt. Die fachliche Löschsperre bleibt im Feature und ist mit dem angezeigten Hinweistext getestet. Doppelte Seitenkopf-Regeln aus Dashboard/Projektinfo nach `shared\styles\_page-heading.scss` extrahiert. Sämtliche Media Queries liegen jetzt in `_responsive.scss`; ein Sass-Ausgabevergleich bestätigt für Shell, Formularraster, Katalogformular und Preisraster exakt identisches CSS gegenüber den bisherigen lokalen Media Queries. Die zentrale Mixindatei erzeugt allein kein CSS. Alle 38 Angular-Tests, Lint, Produktionsbuild und Visual-Studio-Build bestanden.
- Verbleibende SCSS-Dateien sind bewusst nötig: `styles.scss` für Material-Theme/Reset, `app-shell.scss` für Navigation und App-Rahmen; `shared\styles` für Formular-/Tabellenlayout und Responsive-Definitionen; `shared\ui` für komponenteneigene Seitenlayout-/Status-/Bestätigungsdarstellung. Featurestyles bleiben für Dashboard-Kartenraster/-texte, Projektinfo-Listentexte, Login-Karteninhalte, Kataloggruppenlayout, Preiszeilen/-raster und Katalogauswahl/-aktionen. Seitentypografie und Aktionsabstände gehören ausschließlich in PageLayout; das zentrierte Login-Sonderlayout und eigene Katalogformular-Aktionsstyles sind entfallen. Einzelne lokale Karten-Inhaltsabstände rechtfertigen keine zusätzliche Wrapper-Komponente. Keine unreferenzierten Styles oder Feature-eigenen Media-Query-Definitionen gefunden.
- Der Produktionsbuild meldet weiterhin eine Überschreitung des bestehenden initialen Bundle-Budgets (nach SCSS-Prüfung 638,11 kB bei 500 kB Warnschwelle; nach MatTable-Umstellung 637,76 kB). Keine authentifizierte Browser-Gesamtprüfung, Screenreader-Abnahme oder API-/Cosmos-Laufzeitprüfung und keine Datenänderungen in dieser Runde. AP 4 bleibt **In Arbeit**.
- PageLayout umgesetzt: Alle zwölf gerouteten Angular-Ansichten verwenden genau einen gemeinsamen Rahmen mit Header, Body, Footer und optionalen Aktionen; Create-/Edit-Wrapper verwenden ihn über ihre Form-Komponenten. Seitenweite Statusblöcke entfallen, Header-Metadaten verwenden gemeinsame Typografie. Anmeldung folgt demselben Rahmen; Katalog-Speichern/Löschen liegt im Footer. Initiales Laden instanziert den Body nicht, Speichern erhält bestehende Eingaben und Formular-Submits aus dem Footer funktionieren unverändert.
- Verifikation nach PageLayout: `npm test` (56 Tests in 15 Dateien bestanden), `npm run lint`, `npm run build`, Angular-Projektbuild in Visual Studio und `git diff --check` erfolgreich. Tests prüfen alle zwölf Seitenrouten, Slots, Lade-/Fehler-/Leerzustände, Statuspriorität, Body-Instanziierung/-Erhalt und Footer-Submit. Der Produktionsbuild warnt weiterhin beim bestehenden Bundle-Budget (636,62 kB bei 500 kB Warnschwelle). Eine authentifizierte Browser-Gesamtprüfung einschließlich Responsive-/Screenreader-Abnahme steht aus; die Route-Integration verwendet ausschließlich lokale API-Doubles und ersetzt die Guards nur innerhalb des Tests. Keine API-/Cosmos-Datenänderungen; kein neues AP.
- App-Shell und Theme überarbeitet: dunkle sticky Toolbar, sichtbare Desktop-Navigation und mobiler Drawer, aktive Navigationskennzeichnung, konsistenter lokaler Sans-Serif-Font-Stack und gemeinsame Tabellenoberflächen. Ein isolierter Edge-Lauf ohne API prüfte bei 1440px die dauerhafte Navigation und unveränderte Toolbar-Position nach 500px Scrollen sowie bei 390px Öffnen/Schließen des Drawers, Navigation und fehlenden horizontalen Überlauf. 58 Angular-Tests, Lint, Produktionsbuild und Visual-Studio-Projektbuild bestanden. Das bestehende Bundle-Warnbudget wird mit 642,71 kB bei 500 kB weiter überschritten. Eine authentifizierte visuelle Gesamt- und Screenreader-Abnahme steht aus.
- UI-Schutz ergänzt: Editoren blockieren bei fehlgeschlagenem initialen Laden und Löschmethoden verlangen geladene Daten. `appUnsavedChanges` schützt Editor- und Preisänderungen bei Navigation und Browser-Schließen; Katalog-Aktualisierung fragt bei Änderungen nach und erhält sie bei einem Fehler. Während Requests bleiben Eingaben erhalten, sind aber nicht bedienbar. Leere/ungültige Preis- und Datumsfelder verhindern jetzt Speichern mit Fehlermeldung. Das Dashboard verlinkt vorhandene Funktionen statt technischer Platzhalter. Keine API-/Backendänderung.
- Auf Nutzerwunsch die Tabellen-Scrollcontainer, Mindestbreiten und daran gebundenen Styles wieder entfernt; Material-Tabellen bleiben bestehen. Die frühere Scroll- und Viewport-Prüfung belegt nicht das Verhalten der Tabellen nach dieser Änderung. Responsive Darstellung wird systemweit in AP 11 behandelt, ohne neues Arbeitspaket. Nach der Änderung bestanden 66 Angular-Tests, Lint, Produktionsbuild und Visual-Studio-Projektbuild; die Bundle-Warnung bleibt bestehen (643,86 kB bei 500 kB).
- Artikelansicht optisch überarbeitet: Das gemeinsame Formularraster setzt sich nun gegen Material-Kartenstyles durch, Karteninhalte haben Abstand zum Titel, Artikelbeschreibung nutzt die volle Rasterbreite, Preisaktionen sind ausgerichtet und Breadcrumb-Links sowie Löschaktionen einheitlich gestaltet. Ein isolierter Edge-Test mit dem gebauten CSS und einem statischen Material-Kartenfixture prüft Raster, Abstände und Link-/Aktionsgestaltung; er ersetzt keine authentifizierte visuelle Abnahme. Keine API- oder Backendänderung.
- Löschbestätigungen für Kunden, Kataloge, Gruppen und Artikel auf den gemeinsamen Material-Dialog umgestellt. Tests prüfen Bestätigung, Abbruch, Escape, Sperrung während des Requests und Formular-Integration. 71 Angular-Tests, Lint, Produktionsbuild und Visual-Studio-Projektbuild bestanden; die Bundlewarnung bleibt (647,48 kB bei 500 kB). Eine tatsächliche Browserprüfung von Fokus und Screenreader steht noch aus.
- Persönliche Rückmeldung am 2026-12-05: Erstellen, Bearbeiten und Löschen funktionieren; auf Nachfrage bestätigt der Nutzer auch Standard- und Kundenpreise sowie die Löschsperre gefüllter Gruppen. Die Testumgebung und einzelne Validierungsfälle wurden nicht gesondert benannt. Der Nutzer bestätigt anschließend „AP4 ist ok“; AP 4 ist persönlich abgenommen.
- Übergreifend offen: gesonderte Browser-, Tastatur- und Screenreader-Prüfung. Responsive Darstellung wird systemweit in AP 11 behandelt.
