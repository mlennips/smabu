# Smabu Angular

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

Der Login verwendet dieselbe öffentliche SPA-Client-ID und den `User.Read`-Login-Scope wie das bestehende React-Frontend. Als Redirect-URI dient die Root-Adresse des verwendeten Angular-Origins (z. B. `http://localhost:4200/`); sie muss für die Appregistrierung in Entra unter **Single-page application (SPA)** freigegeben sein. Der Root-Einstieg erkennt Popup- und iframe-Antworten und übergibt sie an die MSAL-Redirect-Bridge, ohne Angular im Callback-Fenster zu starten. Fehlt die passende Registrierung, meldet Microsoft einen Redirect-URI-Fehler. Client-IDs sind keine Geheimnisse; Client-Secrets gehören niemals in Angular.

Für den geschützten Kundenbereich ist der in Entra bestätigte delegierte Scope `api://f5524605-80eb-471a-ae81-8b0c7ea83ad4/access_as_user` als `auth.apiScope` eingetragen. API-Aufrufe erhalten nur für die konfigurierte API-Basisadresse einen per MSAL beschafften Access-Token. Falls eine interaktive Anmeldung oder Zustimmung erforderlich ist, erscheint **API-Zugriff freigeben**; nach der Zustimmung die fehlgeschlagene Aktion erneut ausführen.

Die API validiert Entra-Signatur, Issuer, Audience, Lebenszeit und den Scope und erlaubt nur das konfigurierte Konto. `EntraApi:TenantId` muss die Tenant-ID des für dieses Konto ausgestellten API-Tokens und `EntraApi:OwnerObjectId` dessen `oid` sein; die leeren Standardwerte verhindern den normalen API-Start. Konto und Tenant müssen zuverlässig identifiziert werden – insbesondere kann der Token-Tenant bei persönlichen Microsoft-Konten oder Gastkonten vom Verzeichnis der Appregistrierung abweichen. Keine Tokens oder Geheimnisse teilen. Die Konfiguration kann lokal außerhalb des Repositorys mit User-Secrets erfolgen:

```powershell
dotnet user-secrets set "EntraApi:TenantId" "<Token-Tenant-ID>" --project src\LIT.Smabu.API\LIT.Smabu.API.csproj
dotnet user-secrets set "EntraApi:OwnerObjectId" "<Konto-Objekt-ID>" --project src\LIT.Smabu.API\LIT.Smabu.API.csproj
```

Die End-to-End-Prüfung mit einem echten Konto steht noch aus. Reacts bisheriger ID-Token-Zugriff wird von der neuen API-Authentifizierung nicht mehr unterstützt. Für die Angular-Oberfläche allein muss die API nicht gestartet werden.

## Lokaler Cosmos-Emulator mit Aspire

Docker Desktop muss laufen. Aspire startet den Cosmos-Emulator als lokalen Container und verbindet die API ausschließlich mit diesem. Die API verwendet die lokale Datenbank `SmabuLocal` und den Container `Aggregates` mit Partitionsschlüssel `/partitionKey`. Das Docker-Volume `smabu-cosmos-emulator` erhält die Testdaten über Neustarts hinweg. Es enthält möglicherweise vertrauliche Daten; nicht veröffentlichen oder ohne Backup löschen. Der Emulator setzt keine Zugriffskontrolle durch und darf nicht ungeschützten Netzwerken ausgesetzt werden.

Im Emulator-Modus bleiben automatisches Seeding und der Legacy-Import aus. Die API akzeptiert hierfür nur eine HTTPS-Loopback-Adresse und darf ausschließlich in `Development` gestartet werden; ein fehlender oder ungültiger Emulator-Anschluss verursacht einen Fehler statt eines Rückfalls auf Azure. Die lokale Zertifikatausnahme gilt nur für Loopback-Anfragen. Ein direkter API-Start ohne Emulator-Modus verwendet hingegen die bisherige Cosmos-Konfiguration und führt weiterhin Seeding und Legacy-Import aus. Deshalb vor einem solchen Start aktives Ziel, Backup und Wiederherstellungsweg prüfen.

```powershell
dotnet run --project src\LIT.Smabu.AppHost\LIT.Smabu.AppHost.csproj
```

Aspire startet auch React, dessen bisheriger API-Zugriff nicht mehr unterstützt wird. Für die Angular-App den `angular`-Link im Aspire-Dashboard verwenden. Einen separat gestarteten Angular-Server vorher beenden, da beide Port 4200 nutzen. Die Datenbank ist zunächst leer; der DMT-JSON-Export wird nicht automatisch importiert. Ein Import in `SmabuLocal` muss separat und nur nach Prüfung des Ziels erfolgen. Ein erfolgreicher lokaler Import beweist nicht die Wiederherstellung aller Azure-Einstellungen.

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
