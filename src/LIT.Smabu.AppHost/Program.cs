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

builder.AddJavaScriptApp("angular", "../lit.smabu.angular", runScriptName: "start")
                 .WithHttpEndpoint(targetPort: 4200, name: "angular-http")
                 .WithExternalHttpEndpoints()
                 .WithReference(api)
                 .WaitFor(api);

builder.Build().Run();
