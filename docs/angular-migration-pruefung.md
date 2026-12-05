# Temporäre Ergänzung: Prüfung des Angular-Migrationsfahrplans

Diese Ergänzung gehört zu `angular-migration.md` und ist vor AP 0 sowie bei der Bearbeitung der betroffenen Arbeitspakete zu berücksichtigen. Sie ist wie der Fahrplan nach Abschluss der Migration zu entfernen, nachdem dauerhaft relevante Informationen in die reguläre Dokumentation übernommen wurden.

## Prüfergebnis vom 2026-12-05

Der Fahrplan wurde anhand ausgewählter API-Endpunkte, des Anmeldecodes, von Aspire, der Datenhaltung und exemplarischer UI-Abläufe geprüft. AP 0 bleibt offen: Diese Prüfung ersetzt keine vollständige Bestandsaufnahme und keine Tests der laufenden Anwendung.

### 1. Daten schützen – vor Start und Schreibtests klären

- Eine lokal gestartete App bedeutet nicht automatisch lokale Datenhaltung: Das Backend registriert `CosmosAggregateRepository`. Abhängig von der Konfiguration kann es auf eine Cosmos-Datenbank zugreifen und bei Bedarf Datenbank und Container erstellen. Welche Datenbank tatsächlich konfiguriert ist, wurde nicht geprüft.
- Der API-Start stößt Seeding und einen möglichen Legacy-Import aus dem persönlichen Verzeichnis an. Der Import kann Datensätze anlegen und die Quelldatei umbenennen. Der Aufruf `SeedDatabaseAsync().GetAwaiter()` wartet nicht ausdrücklich auf den Abschluss.
- In AP 0 die tatsächliche Datenquelle und die Startnebenwirkungen klären, ohne Geheimnisse zu dokumentieren. Vor schreibenden Tests ein isoliertes Testziel, geeignete Testdaten und einen Backup-/Rücksicherungsweg mit dem Nutzer abstimmen. Keine bestehenden Beleg- und Finanzdaten ohne Zustimmung verändern.
- In AP 1 OpenAPI-Erstellung und CI so gestalten, dass sie keine reale Datenbank, keinen Import und kein unbeabsichtigtes Seeding benötigen. Ein gespeicherter Snapshot ist eine Option, belegt aber allein nicht die Übereinstimmung mit der API.

### 2. Anmeldung und paralleler Betrieb

- React sendet aktuell ein ID-Token an die API; Microsoft Graph nutzt einen eigenen Access-Token. Die API hat eine eigene JWT-Konfiguration mit benutzerdefiniertem Token-Handler und symmetrischem Signaturschlüssel. Der bestehende Zustand wurde nicht sicherheitsgeprüft.
- In AP 3 den tatsächlichen Fluss, die Entra-Registrierung und Berechtigungen prüfen; einen API-spezifischen Access-Token-Fluss mit passender Prüfung von Aussteller, Zielgruppe, Signatur, Gültigkeit und Berechtigungen als Zielkonzept bewerten. Graph- und API-Berechtigungen getrennt betrachten.
- Vor Änderungen einen sicheren Weg festlegen, wie React während der schrittweisen Migration weiter nutzbar bleibt beziehungsweise wie ein Rückwechsel erfolgt. Die API-Sicherheit nicht dauerhaft nur für Parallelbetrieb abschwächen. Auswirkungen auf Benutzerinformationen in bestehenden Metadaten prüfen.
- Anmeldung, Logout, Wiederherstellung sowie abgelaufene oder ungültige Tokens und fehlende Berechtigungen testen. Tatsächlicher Login und Entra-Konfiguration erfordern gegebenenfalls Mitwirkung des Nutzers.

### 3. Generierung und technische Integration

- Die API-Metadaten enthalten nachweisbare Abweichungen: Der Einzelabruf eines Auftrags ist als Array dokumentiert, obwohl die Query ein einzelnes DTO liefert. Ein Rechnungs-Update dokumentiert einen Rückgabewert, liefert bei Erfolg aber `204 No Content`. Auch Katalog- und PDF-Metadaten benötigen Prüfung.
- In AP 1 zusätzlich OpenAPI-Version, stabile Operation-IDs, Namenskonflikte, Angular-HttpClient, Datums-/Nullwertkonvertierung, Fehlerantworten und PDF/Blob mit der gewählten NSwag-Version erproben. Vertragskorrekturen vom Ändern des Laufzeitverhaltens unterscheiden.
- Falls die Validierung des Clients ein Angular-Projekt voraussetzt, darf ein minimales Gerüst aus AP 2 frühzeitig erstellt werden. Spätestens in AP 2 müssen Generierung, Kompilierung und HTTP-Integration gemeinsam nachgewiesen sein.
- Die lokale React-Konfiguration verwendet Port 5035; Aspire konfiguriert Port 5100 und setzt `VITE_API_URL`. Tatsächliche Ports, API-Basisadresse, CORS und Redirect-URIs konsistent festlegen.
- Am 2026-12-05 waren Node.js 24.11.0, npm 11.6.1 und .NET-SDKs 10.0.400 und 11.0.100 verfügbar. Die Kompatibilität der später gewählten Angular-/NSwag-Versionen bleibt zu prüfen.

### 4. Inkrementelle Umsetzung und Abnahme

- Separate lokale Adressen für React und Angular sind zunächst ausreichend. Vor AP 2 klären, wie zwischen bereits und noch nicht migrierten Bereichen navigiert und wie Authentifizierung über die Übergänge behandelt wird; dies praktisch testen.
- Aufträge verknüpfen auch Rechnungen, deren Angular-Seiten laut Reihenfolge erst in AP 7 entstehen. In AP 6 Auswahl und Verknüpfungen über die API sowie gegebenenfalls einen abgestimmten Übergang zu React prüfen; den vollständigen Ablauf nach AP 7 erneut testen.
- Das Inventar muss Felder, Aktionen, Validierungen, Routen, fachübergreifende Links und Besonderheiten enthalten. Vorhandenes Verhalten und bewusste Änderungen unterscheiden; persönliche Abnahme und nicht durchgeführte Tests getrennt festhalten.

## Grenzen dieser Prüfung

Es wurden keine Dienste gestartet, keine Tests ausgeführt und keine Cloud-Konfiguration oder Daten verändert. Das Arbeitsverzeichnis enthielt vor der Dokumentprüfung lediglich das unversionierte Migrationsdokument. Die Aussagen zur konkreten Datenbank, Entra-Konfiguration, NSwag-Kompatibilität und zur vollständigen Funktionalität müssen in AP 0–3 überprüft werden.
