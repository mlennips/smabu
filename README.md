# Overview
This project serves as a practical exercise to explore Domain-Driven Design (DDD) principles while implementing a Clean Architecture approach. I utilize ASP.NET Core with a Minimal API setup used by a Single Page Application (SPA).

## Features
- Implementation of Domain-Driven Design (DDD) principles
- Clean architecture promoting separation of concerns
- Minimal API structure for streamlined development
- Angular Single Page Application (SPA) with Angular Material
- RESTful API endpoints for client-server communication

## Technologies Used
- ASP.NET Core: A cross-platform framework for building modern web applications.
- Minimal API: A simplified way to build APIs with ASP.NET Core.
- Angular/TypeScript: Front-end SPA.
- PostgreSQL: Local persistence through .NET Aspire; aggregates are stored as JSONB documents.

## Architecture
The project follows a Clean Architecture pattern, which includes:
- Domain Layer: Contains business logic and domain entities.
- Application Layer: Responsible for application-specific logic and use cases.
- Infrastructure Layer: Contains data access and external services.
- Presentation Layer: Handles API endpoints and client-side interactions.

### Further patterns:
- Result
- Mediator
- Command
- CQRS (Approach)

## Angular local development

The Angular workspace is in `src/lit.smabu.angular` and uses Node.js 24 and npm 11.

```powershell
cd src\lit.smabu.angular
npm ci
npm start
```

Open `http://localhost:4200`; the configured API base URL is `http://localhost:5100`. To run Angular and the API through Aspire, use `dotnet run --project src\LIT.Smabu.AppHost\LIT.Smabu.AppHost.csproj`.

**Local database:** Aspire starts PostgreSQL with a persistent Docker volume and provides the `smabu` connection string to the API. The API initializes its JSONB table, seeds the default catalog, and runs the existing legacy `Smabu\Import\Backup.json` importer at startup. The 448 aggregates from the preserved Cosmos emulator dataset have been imported into PostgreSQL and verified. Cosmos is no longer an application dependency; the original local source volume remains untouched. Starting Angular alone does not start the API.

Run the Angular checks from its workspace: `npm run lint`, `npm test`, and `npm run build`. Regenerate the API client from the repository root with `dotnet tool restore` and `scripts\generate-api-client.ps1` after building the API.

### Angular list pages

The customer, offer, order, invoice, payment and annual-statement lists display all loaded records without search or pagination. The shared `.smabu-list-scroll` style provides vertical and horizontal scrolling and defaults to a maximum height of `36rem`, configurable through `--smabu-list-max-height`. Embedded tables are unaffected. Because all records are loaded and rendered client-side, very large datasets may require a future server-side solution.

The migration was closed at the user's request; authenticated responsive/accessibility and end-to-end restore acceptance remain outstanding. The `feature/angular-migration` branch is retained for later testing and fixes. The historical [migration protocol](docs/protokolle/angular-migration.md) records remaining checks and limitations; the current [Angular development guidelines](docs/angular-entwicklungsrichtlinien.md) are maintained separately.

### PostgreSQL data migration

The application targets local PostgreSQL through Aspire; aggregate payloads are stored as JSONB. The Cosmos emulator source contained 448 aggregates (2 annual statements, 1 catalog, 29 customers, 192 invoices, 32 offers and 192 payments). All 448 were imported in a transaction and each JSONB aggregate body was compared with its source. The original `smabu-cosmos-emulator` Docker volume was not modified and remains stopped; dated business backups were not used.

### JSON backup download

After signing in, use the gear icon in the header to open **Einstellungen** (`/settings`). Under **Sicherung**, select **Sicherung erstellen**. The browser offers a timestamped `smabu-backup-*.json` file; its download settings determine the save location or file dialog. The API and PostgreSQL must be running. Exporting does not modify application data.

The UTF-8 JSON file contains `formatVersion` (currently `1`), `createdAtUtc`, `aggregateCount` and `aggregates`. Each aggregate includes `aggregateType`, `aggregateId` and its complete JSONB `body`, including nested data and unknown fields. All stored aggregate types are read directly from PostgreSQL in one consistent query, independently of the in-memory cache. The authenticated `GET /backups` endpoint sends an attachment with `Cache-Control: no-store`.

**The download is unencrypted and contains confidential customer and financial data.** Save it in a protected location outside the database volume. External linked file contents, application credentials, PostgreSQL roles and server configuration are not included. This is a portable application-data export, not a PostgreSQL database dump. There are no scheduled backups or server-side backup files.

### Restore a JSON backup

Under **Einstellungen → Sicherung**, select a JSON file and choose **Wiederherstellen**, then confirm the replacement. **All current aggregate documents are replaced, including records absent from the file; an empty valid backup deletes all records.** First download and securely store a fresh backup. Close other browser tabs and do not save forms containing pre-restore data afterwards.

Only version 1 of the current export is supported; legacy `Backup.json` files are not. Restore checks metadata, counts, duplicate keys, recognized aggregate types, required top-level fields, deserialization and matching IDs before writing. Unknown fields in recognized aggregates are preserved; unknown aggregate types are rejected. Validation cannot prove that the file is complete, trustworthy or semantically consistent. Test recovery with an isolated database before relying on it.

Replacement occurs in one PostgreSQL transaction, followed by invalidation of the current API instance's aggregate cache. The API waits for its in-flight requests and blocks its other requests during restore. This coordination is local to one API process: stop other API instances and direct database writers during restore. If the connection fails around commit, the result may be uncertain; inspect the data before retrying. No external files or configuration are restored. An isolated PostgreSQL integration test verifies replacement and rollback, but a personal authenticated end-to-end restore remains to be accepted. Neither the original `smabu-cosmos-emulator` volume nor the PostgreSQL volume replaces an independent backup.

## Homelab deployment

Setup, releases, updates and data transfer are described in [deploy/homelab](deploy/homelab/README.md).

# Custom License Agreement for smabu

## License Terms

By using, copying, or modifying the code provided in this repository, you agree to the following terms:

1. *Contact Requirement*: 
   - You must contact the author (Matthias Lennips) before using, copying, or modifying this code in any capacity, whether for personal, educational, or commercial purposes.

2. *Usage Agreement*: 
   - Any usage of this code is subject to a separate agreement, which may include terms of payment, credit attribution, or other conditions as determined by the author.

3. *Prohibition Against Redistribution*: 
   - You are not allowed to redistribute this code or any derivative works without explicit written permission from the author.

4. *No Warranty*: 
   - This code is provided "as is," without any warranty of any kind, either express or implied. The author is not liable for any damages arising from the use of this code.

5. *Modification*: 
   - Modifications to the code are permitted only with prior written approval from the author, and must be disclosed as part of the usage agreement.

## Contact Information

For inquiries regarding usage, please contact:

- *Name*: Matthias Lennips
- *Email*: info@lennips.de
