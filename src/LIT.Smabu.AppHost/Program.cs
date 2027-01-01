using Aspire.Hosting;

var builder = DistributedApplication.CreateBuilder(args);

var postgres = builder.AddPostgres("postgres")
    .WithDataVolume("smabu-postgres");
var database = postgres.AddDatabase("smabu");

// API mit festem, benanntem Endpoint
var api = builder.AddDotnetProject("api", "../LIT.Smabu.API/LIT.Smabu.API.csproj")
                 .WithHttpEndpoint(name: "api-http", port: 5100)
                 .WithReference(database)
                 .WaitFor(database);

builder.AddJavaScriptApp("angular", "../lit.smabu.angular", runScriptName: "start")
                 .WithHttpEndpoint(targetPort: 4200, name: "angular-http")
                 .WithExternalHttpEndpoints()
                 .WithReference(api)
                 .WaitFor(api);

builder.Build().Run();
