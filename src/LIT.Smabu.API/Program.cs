using LIT.Smabu.UseCases;
using LIT.Smabu.Domain;
using LIT.Smabu.Infrastructure;
using Microsoft.OpenApi;
using Scalar.AspNetCore;
using LIT.Smabu.API.Endpoints;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.IdentityModel.Tokens;
using System.Text;
using LIT.Smabu.API.Middlewares;
using QuestPDF.Infrastructure;
using Microsoft.AspNetCore.Mvc.ModelBinding.Metadata;

QuestPDF.Settings.License = LicenseType.Community;

WebApplicationBuilder builder = WebApplication.CreateSlimBuilder(args);
var openApiGenerationMode = builder.Configuration.GetValue<bool>("OpenApi:GenerationMode");

const string DevCorsPolicy = "DevCors";
const string ProdCorsPolicy = "ProdCors";

builder.Services.AddCors(options =>
{
    if (builder.Environment.IsDevelopment())
    {
        options.AddPolicy(DevCorsPolicy, policy =>
            policy
                .SetIsOriginAllowed(origin =>
                {
                    if (!Uri.TryCreate(origin, UriKind.Absolute, out var uri)) return false;
                    if (!string.Equals(uri.Host, "localhost", StringComparison.OrdinalIgnoreCase)) return false;
                    return uri.Scheme is "http" or "https";
                })
                .WithMethods("GET", "POST", "PUT", "DELETE", "PATCH", "OPTIONS")
                .WithHeaders("Authorization", "Content-Type", "Accept")
                // Nur aktivieren falls du Cookies / SignalR / Authorization Header mit Credentials brauchst:
                //.AllowCredentials()
                .SetPreflightMaxAge(TimeSpan.FromMinutes(30))
        );
    }
    else
    {
        // Produktion: Origins aus Konfiguration (appsettings / Secrets)
        // Example in appsettings:
        // "Cors": { "AllowedOrigins": [ "https://app.example.com", "https://portal.example.com" ] }
        string[] allowed = builder.Configuration
            .GetSection("Cors:AllowedOrigins")
            .Get<string[]>() ?? [];

        options.AddPolicy(ProdCorsPolicy, policy =>
        {
            if (allowed.Length == 0)
            {
                // Failsafe: nichts freigeben, frühzeitig im Log warnen
                policy.WithOrigins("http://invalid-origin.local");
            }
            else
            {
                policy.WithOrigins(allowed)
                      .WithMethods("GET", "POST", "PUT", "DELETE", "PATCH", "OPTIONS")
                      .WithHeaders("Authorization", "Content-Type", "Accept");
            }
            // Kein AllowCredentials standardmäßig in Prod ohne Notwendigkeit
            policy.SetPreflightMaxAge(TimeSpan.FromHours(1));
        });
    }
});

if (openApiGenerationMode)
{
    builder.Services.AddAuthentication(JwtBearerDefaults.AuthenticationScheme)
        .AddJwtBearer();
}
else
{
    var azureClientId = builder.Configuration["AzureAD:ClientId"]!;
    var azureClientSecret = builder.Configuration["AzureAD:ClientSecret"]!;
    var azureIssuer = builder.Configuration["AzureAD:Issuer"]!;

    builder.Services.AddAuthentication(JwtBearerDefaults.AuthenticationScheme)
        .AddJwtBearer(options =>
        {
            options.SaveToken = true;
            options.RequireHttpsMetadata = false;
            options.IncludeErrorDetails = true;
            options.Audience = azureClientId;
            options.Authority = azureIssuer;
            options.TokenValidationParameters.ValidateIssuer = true;
            options.TokenValidationParameters.ValidateAudience = true;
            options.TokenValidationParameters.ValidIssuer = azureIssuer;
            options.TokenValidationParameters.ValidAudience = azureClientId;
            options.TokenValidationParameters.ValidateLifetime = true;

            options.TokenHandlers.Clear();
            options.TokenHandlers.Add(new CustomJwtSecurityTokenHandler());
            options.UseSecurityTokenValidators = false;
            options.TokenValidationParameters.ValidateIssuerSigningKey = true;
            options.TokenValidationParameters.IssuerSigningKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(azureClientSecret));
            options.Validate();
        });
}

builder.Services.AddMemoryCache();
builder.Services.AddAuthorization();
AddOpenApiDocument(builder);
builder.Services.AddHttpContextAccessor();
builder.Services.AddInfrastructureServices(builder.Configuration);
builder.Services.AddDomainServices();
builder.Services.AddUseCasesServices();

WebApplication app = builder.Build();

if (app.Environment.IsDevelopment() || openApiGenerationMode)
{
    app.MapOpenApi();
}

if (app.Environment.IsDevelopment())
{
    app.MapScalarApiReference(options => options.AddPreferredSecuritySchemes("Bearer"));
}

if (openApiGenerationMode)
{
    app.UseAuthentication();
    app.UseAuthorization();
}

if (!openApiGenerationMode)
{
    await app.SeedDatabaseAsync();

    // CORS muss vor Auth/Endpoints bleiben
    app.UseCors(builder.Environment.IsDevelopment() ? DevCorsPolicy : ProdCorsPolicy);
    app.UseAuthentication();
    app.UseAuthorization();
    app.UseMiddleware<ExceptionHandlingMiddleware>();
}

app.RegisterCommonEndpoints();
app.RegisterDashboardEndpoints();
app.RegisterCatalogsEndpoints();
app.RegisterCustomersEndpoints();
app.RegisterInvoicesEndpoints();
app.RegisterOrdersEndpoints();
app.RegisterOffersEndpoints();
app.RegisterPaymentsEndpoints();
app.RegisterFinancialEndpoints();

app.Run();

static void AddOpenApiDocument(WebApplicationBuilder builder)
{
    builder.Services.AddOpenApi(options =>
    {
        options.AddDocumentTransformer((document, _, _) =>
        {
            document.Components ??= new OpenApiComponents();
            document.Components.SecuritySchemes = new Dictionary<string, IOpenApiSecurityScheme>
            {
                ["Bearer"] = new OpenApiSecurityScheme
                {
                    Description = "Please enter token",
                    Type = SecuritySchemeType.Http,
                    BearerFormat = "JWT",
                    Scheme = "bearer"
                }
            };

            foreach (var path in document.Paths)
            {
                if (path.Value is not { } pathItem)
                {
                    continue;
                }

                if (pathItem.Operations is not { } operations)
                {
                    continue;
                }

                foreach (var operationEntry in operations)
                {
                    var operation = operationEntry.Value;
                    var pathSegments = path.Key.Split('/', StringSplitOptions.RemoveEmptyEntries);
                    var controllerName = $"{char.ToUpperInvariant(pathSegments[0][0])}{pathSegments[0][1..]}";
                    var actionName = string.Concat(pathSegments.Skip(1).Select(segment =>
                        segment.StartsWith('{') && segment.EndsWith('}')
                            ? $"By{char.ToUpperInvariant(segment[1])}{segment[2..^1]}"
                            : $"{char.ToUpperInvariant(segment[0])}{segment[1..]}"));
                    var httpMethod = char.ToUpperInvariant(operationEntry.Key.ToString()[0])
                        + operationEntry.Key.ToString()[1..].ToLowerInvariant();
                    operation.OperationId ??= $"{controllerName}_{httpMethod}{actionName}";

                    if (!path.Key.StartsWith("/common/", StringComparison.Ordinal))
                    {
                        operation.Security =
                        [
                            new OpenApiSecurityRequirement
                            {
                                [new OpenApiSecuritySchemeReference("Bearer", document)] = []
                            }
                        ];
                    }
                }
            }

            return Task.CompletedTask;
        });
    });
}