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

The authenticated responsive/accessibility acceptance and a verified PostgreSQL backup and restore remain outstanding. PostgreSQL is currently local through Aspire; backup/restore is intentionally deferred. Keep the migration notes until those items are resolved.

### PostgreSQL data migration and backup

The application targets local PostgreSQL through Aspire; aggregate payloads are stored as JSONB. The Cosmos emulator source contained 448 aggregates (2 annual statements, 1 catalog, 29 customers, 192 invoices, 32 offers and 192 payments). All 448 were imported in a transaction and each JSONB aggregate body was compared with its source. The original `smabu-cosmos-emulator` Docker volume was not modified and remains stopped; dated business backups were not used. Backup/restore is deferred by agreement; neither Aspire volume is a backup strategy.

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
