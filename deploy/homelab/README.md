# smabu im Homelab

Zwei Dockge-Stacks: `proxy` (Caddy) und `smabu` (API und Angular). PostgreSQL läuft im bestehenden Stack `datenbank`. Nur der Proxy veröffentlicht Ports, gebunden an die Heimnetz-IP. Keine Portfreigabe und keinen öffentlichen Tunnel für smabu einrichten. Der öffentliche DNS-Eintrag enthält die private IP, ist aber keine Zugriffskontrolle. Router und Firewall einschließlich IPv6 prüfen. Microsoft-Anmeldung und Zertifikatserneuerung benötigen Internet.

## Einrichten

1. Eigene Domain für Homelab-Apps registrieren, Cloudflare-DNS einrichten und `*.<HOME_DOMAIN>` als A-Record auf die feste VM-IP setzen (nur DNS). `lennips.de` bleibt unverändert. Cloudflare-Token auf die Zone begrenzen: `Zone.Zone:Read`, `Zone.DNS:Edit`.
2. VM-IP im Router reservieren; auf jedem Gerät muss `nslookup smabu.<HOME_DOMAIN>` die VM-IP ergeben. Bei Bedarf eine enge DNS-Rebind-Ausnahme setzen. Bestehende Portfreigaben und Firewalls für IPv4 und IPv6 überprüfen.
3. In Entra `https://smabu.<HOME_DOMAIN>/` als SPA-Redirect-URI ergänzen; localhost für die Entwicklung behalten.
4. Datenbank und Benutzer in pgAdmin anlegen; Befehle einzeln ausführen:

   ```sql
   CREATE ROLE smabu LOGIN PASSWORD 'AENDERN';
   CREATE DATABASE smabu OWNER smabu;
   REVOKE CONNECT ON DATABASE smabu FROM PUBLIC;
   ```

   `smabu` in die Datenbankliste von `pgbackup` aufnehmen. Verbindung und Leserechte des Backup-Benutzers prüfen und bei Bedarf gezielt vergeben. Dump und Rücksicherung in einer separaten Testdatenbank prüfen.
5. Ports 80 und 443 und PostgreSQL-Netzwerknamen (`docker network ls`) prüfen. `proxy/Caddyfile`, `proxy/compose.yaml` und eine aus `proxy/.env.example` angelegte `.env` im Dockge-Stackordner ablegen. `LAN_IP`, Domain, E-Mail und Token eintragen; Datei nur für den ausführenden Administrator lesbar machen, z. B. `chmod 600 .env`. Stack starten und Wildcard-Zertifikat im Log prüfen.
6. Erfolgreichen Release abwarten. `smabu/compose.yaml` und eine aus `smabu/.env.example` angelegte `.env` im Stackordner ablegen. Feste Version beider Images, Datenbank-Netzwerk und Zugangsdaten eintragen und Datei schützen. Stack starten, Zertifikat, Anmeldung und API-Zugriff im Browser prüfen.
7. In der lokalen App eine Sicherung exportieren und im Homelab importieren. **Der Import ersetzt alle Daten.** Danach Datensatzanzahl und Rechnungs- und Angebots-PDFs prüfen. Einen neuen Datenbank-Dump erstellen und in einer separaten Testdatenbank zurückspielen.

Die API legt ihre Tabelle beim Start an; Datenbank und Benutzer müssen bereits bestehen. Die API benötigt `ConnectionStrings__smabu`, `EntraApi__TenantId` und `EntraApi__OwnerObjectId`. Die Client-ID steht in der Anwendungskonfiguration. Rechnungs- und Angebotsdaten über `Reports__...` setzen. Bisherige lokale Werte lassen sich mit `dotnet user-secrets list --project src/LIT.Smabu.API` einsehen; Ausgabe nicht in Logs, Chat oder Repo kopieren. Der Export enthält unverschlüsselte Kunden- und Finanzdaten.

## Release und Betrieb

Jeder Merge in `main` startet den Release-Workflow. Jedes Image erhält `1.0.<Laufnummer>-<Versuch>` und `latest`. Nur die feste gemeinsame Version eines vollständig erfolgreichen Laufs deployen. Bei privaten GHCR-Paketen den von Dockge verwendeten Docker-Client mit einem Token mit `read:packages` anmelden und den Pull beider Images prüfen.

Vor Updates eine Sicherung herunterladen und geschützt aufbewahren. Neue feste Version in `.env` setzen, Stack aktualisieren und die App prüfen. Zum Rollback die vorherige gemeinsame Version setzen und erneut deployen. Ein Image-Rollback setzt weder Daten noch Schema zurück: bei inkompatiblen Änderungen ist eine getestete Datenbank-Rücksicherung erforderlich; sie ersetzt auch alle Änderungen seit der Sicherung. Ein App-Export genügt nur bei kompatiblem Restore-Format.

`/health` prüft nur den API-Prozess, nicht die Datenbank; während eines langen Restores kann die Restore-Sperre ihn verzögern. Docker startet einen nur `unhealthy` gewordenen Container nicht allein deswegen neu. Nach Docker-Neustart ist die Compose-Startreihenfolge nicht garantiert. Bei Startproblemen Logs prüfen und gegebenenfalls den Stack neu starten.

Dumps regelmäßig geschützt auf ein anderes Gerät kopieren und Rücksicherung testen. `docker image prune -a` entfernt alle ungenutzten Images einschließlich lokaler Rollback-Versionen; diese müssen gegebenenfalls erneut geladen werden. Caddy im Proxy-Ordner mit `docker compose build --pull --no-cache && docker compose up -d` aktualisieren. Den Release-Workflow gelegentlich auf `main` manuell starten, um Basis-Images zu aktualisieren. Logs: `docker compose logs smabu-api` bzw. `docker compose logs caddy`.

Lokale Entwicklung bleibt auf Aspire und der lokalen Datenbank. Die Rechnungsfreigabe verwendet für neue UTC-Zeitpunkte das Kalenderdatum in `Europe/Berlin`; explizite Rechnungsdaten bleiben unverändert. PDFs verwenden deutsche Zahlen- und Datumsformate.

## Vor produktiver Nutzung prüfen

- Aspire und lokales Docker-Debugging, .NET- und Angular-Tests sowie beide Container-Builds.
- PostgreSQL-Restore-Integrationstests mit `SMABU_RESTORE_TEST_CONNECTION` gegen eine separate Testdatenbank; ohne Variable sind sie `Inconclusive`.
- Wildcard-Zertifikat, Login, API, Deep Links, Upload und PDFs im Linux-Container.
- Neustart bei verspäteter Datenbank, externen Nichtzugriff, Datenübernahme, Backup, Update und Rollback.
