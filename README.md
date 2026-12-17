# Overview
This project serves as a practical exercise to explore Domain-Driven Design (DDD) principles while implementing a Clean Architecture approach. I utilize ASP.NET Core with a Minimal API setup used by a Single Page Application (SPA).

## Features
- Implementation of Domain-Driven Design (DDD) principles
- Clean architecture promoting separation of concerns
- Minimal API structure for streamlined development
- React Single Page Application (SPA), retained during the gradual migration to Angular
- Angular Single Page Application (SPA) foundation with Angular Material
- RESTful API endpoints for client-server communication

## Technologies Used
- ASP.NET Core: A cross-platform framework for building modern web applications.
- Minimal API: A simplified way to build APIs with ASP.NET Core.
- React/TypeScript: Existing front-end SPA, retained during migration.
- Angular/TypeScript: New front-end SPA, migrated incrementally.
- Azure CosmosDB: Database for persistence.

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

Open `http://localhost:4200`; the configured API base URL is `http://localhost:5100`. To run Angular with the existing React app and API through Aspire, use `dotnet run --project src\LIT.Smabu.AppHost\LIT.Smabu.AppHost.csproj`. React remains available as a separate AppHost resource.

**Data safety:** A normal API/AppHost start currently runs Cosmos seeding and a legacy import. Verify the active Cosmos configuration and a recoverable backup before starting the full AppHost. Starting the Angular dev server alone does not start the API.

Run the Angular checks from its workspace: `npm run lint`, `npm test`, and `npm run build`. Regenerate the API client from the repository root with `dotnet tool restore` and `scripts\generate-api-client.ps1` after building the API.

### Angular list pages

The customer, offer, order, invoice, payment and annual-statement lists filter their already loaded records in the browser. Search is case-insensitive, matches the displayed column values and makes no additional API request. There is no pagination; the shared `.smabu-list-scroll` style provides vertical and horizontal scrolling and defaults to a maximum height of `36rem`, configurable through `--smabu-list-max-height`. Embedded tables are unaffected. Because all records are loaded and rendered client-side, very large datasets may require a future server-side solution.

The authenticated responsive/accessibility acceptance, Cosmos backup and verified restore, and the final Angular/React cutover decision remain outstanding. Keep both front ends and the migration notes until those items are resolved.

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
