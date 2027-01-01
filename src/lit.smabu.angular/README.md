# Smabu Angular

Die [Angular-Entwicklungsrichtlinien](../../docs/angular-entwicklungsrichtlinien.md) beschreiben die dauerhaft gültige Struktur und UI-Konventionen. Der historische Verlauf steht im [Migrationsprotokoll](../../docs/protokolle/angular-migration.md).

## Voraussetzungen

- Node.js 24
- npm 11

## Lokal starten

```powershell
cd src\lit.smabu.angular
npm ci
npm start
```

Die Angular-App läuft unter `http://localhost:4200`. Der API-Client verwendet `http://localhost:5100`; die Basisadresse ist in `src/app/environments/environment.ts` konfiguriert. Das Frontend enthält keine Zugangsdaten.

Der Login verwendet eine öffentliche SPA-Client-ID und den `User.Read`-Login-Scope. Als Redirect-URI dient die Root-Adresse des verwendeten Angular-Origins (z. B. `http://localhost:4200/`); sie muss für die Appregistrierung in Entra unter **Single-page application (SPA)** freigegeben sein. Der Root-Einstieg erkennt Popup- und iframe-Antworten und übergibt sie an die MSAL-Redirect-Bridge, ohne Angular im Callback-Fenster zu starten. Fehlt die passende Registrierung, meldet Microsoft einen Redirect-URI-Fehler. Client-IDs sind keine Geheimnisse; Client-Secrets gehören niemals in Angular.

Für den geschützten Kundenbereich ist der in Entra bestätigte delegierte Scope `api://f5524605-80eb-471a-ae81-8b0c7ea83ad4/access_as_user` als `auth.apiScope` eingetragen. API-Aufrufe erhalten nur für die konfigurierte API-Basisadresse einen per MSAL beschafften Access-Token. Falls eine interaktive Anmeldung oder Zustimmung erforderlich ist, erscheint **API-Zugriff freigeben**; nach der Zustimmung die fehlgeschlagene Aktion erneut ausführen.

Die API validiert Entra-Signatur, Issuer, Audience, Lebenszeit und den Scope und erlaubt nur das konfigurierte Konto. `EntraApi:TenantId` muss die Tenant-ID des für dieses Konto ausgestellten API-Tokens und `EntraApi:OwnerObjectId` dessen `oid` sein; die leeren Standardwerte verhindern den normalen API-Start. Konto und Tenant müssen zuverlässig identifiziert werden – insbesondere kann der Token-Tenant bei persönlichen Microsoft-Konten oder Gastkonten vom Verzeichnis der Appregistrierung abweichen. Keine Tokens oder Geheimnisse teilen. Die Konfiguration kann lokal außerhalb des Repositorys mit User-Secrets erfolgen:

```powershell
dotnet user-secrets set "EntraApi:TenantId" "<Token-Tenant-ID>" --project src\LIT.Smabu.API\LIT.Smabu.API.csproj
dotnet user-secrets set "EntraApi:OwnerObjectId" "<Konto-Objekt-ID>" --project src\LIT.Smabu.API\LIT.Smabu.API.csproj
```

Die End-to-End-Prüfung mit einem echten Konto steht noch aus. Für die Angular-Oberfläche allein muss die API nicht gestartet werden.

## Lokales PostgreSQL mit Aspire

Docker Desktop muss laufen. Aspire startet PostgreSQL in einem lokalen Container, erstellt die Datenbank `smabu` und verbindet die API über die Aspire-Connection-String-Referenz. Das Docker-Volume `smabu-postgres` erhält den PostgreSQL-Datenbestand über Neustarts hinweg; es ist kein Backup.

Beim API-Start wird die JSONB-Tabelle für Aggregate initialisiert und der Standardkatalog angelegt. Der vorhandene Legacy-Importer verarbeitet optional `Smabu\Import\Backup.json` aus dem persönlichen Benutzerordner. Die 448 Aggregate aus der lokalen Cosmos-Emulatorquelle wurden nach PostgreSQL übernommen und inhaltlich verglichen. Cosmos ist aus der Anwendung entfernt; das ursprüngliche Volume bleibt unverändert und gestoppt erhalten.

```powershell
dotnet run --project src\LIT.Smabu.AppHost\LIT.Smabu.AppHost.csproj
```

Für die Angular-App den `angular`-Link im Aspire-Dashboard verwenden. Einen separat gestarteten Angular-Server vorher beenden, da beide Port 4200 nutzen. Nach der Anmeldung öffnet das Zahnrad im Header die Seite **Einstellungen**. Unter **Sicherung** bietet **Sicherung erstellen** alle gespeicherten Aggregate als unverschlüsselte JSON-Datei zum Download an. Die Datei enthält vertrauliche Kunden- und Finanzdaten und muss geschützt gespeichert werden. Extern verlinkte Dateiinhalte und Zugangsdaten sind nicht enthalten. **Wiederherstellen** bleibt bis zur gesonderten Abstimmung deaktiviert. Details zum Dateiformat stehen im Haupt-README.

In Visual Studio ist Angular über `lit.smabu.angular.esproj` unter **1. Presentation** eingebunden. Für den gemeinsamen Start Aspire als Startprojekt verwenden. Das JavaScript-Projekt führt bei einem Projektmappen-Build weder `npm install` noch den Angular-Build aus. Abhängigkeiten und Build werden ausdrücklich mit `npm ci` und `npm run build` ausgeführt.

## Prüfungen

```powershell
npm run lint
npm test
npm run build
```

## API-Client neu generieren

Vom Repository-Stamm aus nach einem erfolgreichen API-Build:

```powershell
dotnet tool restore
.\scripts\generate-api-client.ps1
```

Dateien unter `src/app/api/generated` werden nicht manuell bearbeitet.
