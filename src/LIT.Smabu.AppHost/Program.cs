using Aspire.Hosting;

var builder = DistributedApplication.CreateBuilder(args);

var cosmos = builder.AddAzureCosmosDB("smabu-emulator")
    .RunAsEmulator(emulator => emulator.WithGatewayPort(8081).WithDataVolume("smabu-cosmos-emulator"));

// API mit festem, benanntem Endpoint
var api = builder.AddDotnetProject("api", "../LIT.Smabu.API/LIT.Smabu.API.csproj")
                 .WithHttpEndpoint(name: "api-http", port: 5100)
                 .WithReference(cosmos)
                 .WithEnvironment("Smabu__UseLocalEmulator", "true")
                 .WaitFor(cosmos);

// React Dev Server (Vite)
// Nutze (falls verfügbar) das Overload mit scriptName: "dev".
builder.AddJavaScriptApp("web", "../lit.smabu.react", runScriptName: "dev")
                 .WithHttpEndpoint(targetPort: 5173) // Vite lauscht strikt auf 5173 (siehe package.json)
                 .WithExternalHttpEndpoints()
                 .WithReference(api)
                 .WithEnvironment("VITE_API_URL", "http://localhost:5100")
                 .WaitFor(api);

builder.AddJavaScriptApp("angular", "../lit.smabu.angular", runScriptName: "start")
                 .WithHttpEndpoint(targetPort: 4200, name: "angular-http")
                 .WithExternalHttpEndpoints()
                 .WithReference(api)
                 .WaitFor(api);

builder.Build().Run();
