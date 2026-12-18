# Angular-Entwicklungsrichtlinien

Diese Richtlinien halten die vereinbarten, weiterhin gültigen Struktur- und Stilentscheidungen fest. Die Entstehung und frühere Zwischenstände stehen im [Migrationsprotokoll](protokolle/angular-migration.md). Start, Konfiguration und Prüfungen sind im [Angular-README](../src/lit.smabu.angular/README.md) beschrieben.

## Struktur und Zuständigkeiten

- **Fachbereiche:** Geroutete Ansichten liegen unter `src/app/features/<fachbereich>/pages`, fachbereichsinterne Formulare und UI-Bausteine unter `components`. Die Zuordnung folgt fachlichen Bereichen, nicht einer globalen Seitensammlung oder einer mechanischen 1:1-Abbildung von Backend-Klassen.
- **App-weite Zuständigkeiten:** `core` enthält einmalig benötigte Infrastruktur wie Authentifizierung und appweite Provider. `shared` enthält fachneutrale UI, Utilities und Styles, die tatsächlich von mindestens zwei unabhängigen Features genutzt werden. Features importieren nicht direkt voneinander; gemeinsame Funktionen gehen über `shared` oder eine explizite öffentliche API.
- **Pages und Formulare:** Eine Page koordiniert Navigation und Seiteneinstieg. Create- und Edit-Routen bleiben bei unterschiedlichen URLs oder Modi getrennte, schlanke Pages; gemeinsame Felder und Abläufe gehören in eine benannte Form-Komponente. Keine künstliche Page pro Use Case und keine Fachlogik in globalen `shared`-Bausteinen.
- **Benennung:** Ordner und Dateinamen verwenden kebab-case, Klassen- und Komponentennamen PascalCase. Geroutete Komponenten enden auf `-page`, wiederverwendbare Formulare auf `-form`. Template, Styles und Spec verwenden denselben Komponentenstamm.
- **API:** NSwag-generierter Client und DTOs liegen unter `api/generated` und werden nicht manuell geändert. API-Basisadresse und Provider sind zentral unter `api` konfiguriert; Features injizieren den passenden Client. Featurebezogene Orchestrierung und Mapping bleiben bei Bedarf in einem Feature-Service.

## UI und Layout

- Angular Material und native HTML-Elemente bevorzugen; zusätzliche Komponenten nur bei erkennbarem Nutzen einführen. Globale Styles auf Reset, Theme, Typografie und wenige stabile fachneutrale Utilities beschränken. Wiederkehrende Regeln erst bei tatsächlicher gemeinsamer Nutzung extrahieren; fachliche Varianten bleiben lokal.
- `StatusMessage` stellt Lade-, Fehler-, Erfolgs-, Leerzustände und neutrale Hinweise dar. `DeleteConfirmation` zeigt den Bestätigungsdialog; API-Aufruf, Berechtigungen und fachliche Löschregeln bleiben im Feature. Aktionen und Schließen sind während des Löschens gesperrt.
- `smabu-form-stack`, `smabu-form-grid` und `smabu-field-wide` aus `shared/styles/_form-layout.scss` definieren das gemeinsame Formularlayout. Das Raster hat eine Spalte, ab 48rem zwei; Vollbreite wird am konkreten Feld festgelegt. Komplexe Preisbereiche dürfen ihren 56rem-Breakpoint behalten.
- Responsive Media Queries werden in `shared/styles/_responsive.scss` gebündelt: `compact` bis einschließlich 40rem, `medium` ab 48rem, `wide` ab 56rem und `desktop` ab 64rem. Die App-Shell verwendet die 64rem-Grenze zusätzlich im `BreakpointObserver`; beide Definitionen gemeinsam ändern. Intrinsische Layouts bevorzugen, wenn keine feste Umschaltgrenze nötig ist.
- Navigation und Toolbar gehören in die App-Shell. Ab 64rem ist die Navigation seitlich sichtbar, darunter als schließbarer Drawer; aktive Links erhalten `aria-current`. Das Theme verwendet lokal eingebundenes Roboto und Material Symbols.
- Tabellen verwenden native `table mat-table` mit Material-Zellen und zugänglichen Namen und Spaltenüberschriften. Spalten, Daten und Aktionen bleiben im Feature. Keine universellen Tabellen-Wrapper; Sortierung und Paginierung nur bei Bedarf fachlich korrekt ergänzen. Die eigenständigen Listen nutzen den gemeinsamen Scrollbereich; eingebettete Tabellen bleiben davon unberührt.
- Native Eingaben bevorzugen, zum Beispiel `input matInput type="color"` im `mat-form-field` statt einer zusätzlichen Wrapper-Komponente.

## PageLayout und Formulare

Jede geroutete Ansicht verwendet einmal `PageLayout` aus `shared/ui/page-layout`; Create-/Edit-Pages können es indirekt über ihre gemeinsame Form-Komponente nutzen. Eingebettete Auswahlbausteine erhalten keinen zweiten Seitenrahmen. Die Page importiert `PageLayout` und `PageBody`; `title` ist erforderlich. Der Inhalt steht in einem `<ng-template appPageBody>`, damit er bei initialem Laden, blockierendem Fehler oder Leerzustand nicht instanziiert wird.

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

- `pageHeader`, `pageFooter`, `pageFooterStart`, `pageHeaderActions` und `pageFooterActions` nehmen zusätzliche Inhalte beziehungsweise Aktionen auf. Bei `eyebrow` und `eyebrowLink` erscheint eine Breadcrumb-Navigation; weitere Stationen können über `pageBreadcrumbs` projiziert werden.
- Zustände über `isLoading`, `error`, `success`, `info` und `isEmpty` binden. Standardtexte sind „Bitte warten“ und „Keine Daten vorhanden.“; abweichende Texte nur bei Bedarf setzen. Header-Aktionen bleiben erreichbar. Body und Footer werden standardmäßig bei Laden, blockierendem Fehler oder Leerzustand ausgeblendet. Lade- und Fehlermeldungen können gleichzeitig sichtbar sein; Erfolg, Hinweis und Leerzustand werden während Laden oder Fehler unterdrückt.
- Für Editoren `retainBodyWhileLoading` verwenden, sobald Daten geladen sind, und bei Create-Formularen den Body erhalten. `hideBodyOnError` bleibt für fehlgeschlagenes initiales Laden aktiv und wird für vorhandene oder neue Eingaben deaktiviert. Während eines Requests sind Body und Footer inert; Aktionen prüfen ihre Voraussetzungen auch selbst.
- Reactive Forms umschließen das Layout mit `<form [formGroup]="form" appUnsavedChanges (ngSubmit)="save()" novalidate>`. Ein `canDeactivate`-Guard schützt vor Navigation, der Browser vor Schließen oder Neuladen. Zusätzliche Daten außerhalb des Formulars markieren es ebenfalls als geändert. Erst nach erfolgreichem Speichern/Löschen oder bestätigter Aktualisierung wird es wieder pristine gesetzt. Ungültige Formulare fokussieren beim Absenden das erste ungültige Feld. Andere Footer-Aktionen erhalten `type="button"`; keine verschachtelten Formulare.

## Qualitätssicherung

Bei Umstrukturierungen Routen, Template-/Style-Referenzen, Lazy Loading, direkte URL-Aufrufe und Tests berücksichtigen. Generierungs- und Build-Ausgaben ersetzen keine Prüfung des API-Vertrags. Für Angular-Änderungen Lint, relevante Tests und Produktionsbuild ausführen; Ergebnisse und nicht ausgeführte Prüfungen transparent festhalten. Persönliche Abnahme und Tests mit echtem Konto sind nicht durch automatisierte Tests ersetzt.
