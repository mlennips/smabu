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

Für die Angular-Oberfläche allein muss die API nicht gestartet werden. Ein normaler API- oder Aspire-Start führt derzeit Datenbank-Seeding und einen Legacy-Import aus. Vor einem solchen Start die aktive Cosmos-Konfiguration sowie ein Backup und Wiederherstellungsweg prüfen.

Aspire startet Angular zusätzlich zu React und der API:

```powershell
dotnet run --project src\LIT.Smabu.AppHost\LIT.Smabu.AppHost.csproj
```

Dieser vollständige Start startet auch die API mit den oben genannten Startnebenwirkungen. React bleibt unter seinem bisherigen Aspire-Eintrag erhalten.

In Visual Studio ist Angular über `lit.smabu.angular.esproj` unter **1. Presentation** eingebunden. Für den gemeinsamen Start Aspire als Startprojekt verwenden; Angular nicht gleichzeitig separat starten, da beide Port 4200 nutzen. Das JavaScript-Projekt führt bei einem Projektmappen-Build weder `npm install` noch den Angular-Build aus. Abhängigkeiten und Build werden ausdrücklich mit `npm ci` und `npm run build` ausgeführt.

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
