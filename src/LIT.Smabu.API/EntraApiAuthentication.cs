using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.Authorization;

namespace LIT.Smabu.API;

public static class EntraApiAuthentication
{
    public const string Scheme = "Entra";

    public static void AddEntraApiAuthentication(this IServiceCollection services, IConfiguration configuration)
    {
        if (!Guid.TryParse(configuration["EntraApi:ClientId"], out var apiClientId) || apiClientId == Guid.Empty)
        {
            throw new InvalidOperationException("EntraApi:ClientId must contain the API application ID.");
        }

        if (!Guid.TryParse(configuration["EntraApi:TenantId"], out var tenantId) || tenantId == Guid.Empty)
        {
            throw new InvalidOperationException("EntraApi:TenantId must contain the authorized account's token tenant ID.");
        }

        if (!Guid.TryParse(configuration["EntraApi:OwnerObjectId"], out var ownerObjectId) || ownerObjectId == Guid.Empty)
        {
            throw new InvalidOperationException("EntraApi:OwnerObjectId must contain the authorized account's object ID.");
        }

        services.AddAuthentication(Scheme)
            .AddJwtBearer(Scheme, options =>
            {
                options.Authority = $"https://login.microsoftonline.com/{tenantId:D}/v2.0";
                options.MapInboundClaims = false;
                options.IncludeErrorDetails = false;
                options.TokenValidationParameters.ValidIssuers =
                [
                    $"https://login.microsoftonline.com/{tenantId:D}/v2.0",
                    $"https://sts.windows.net/{tenantId:D}/"
                ];
                options.TokenValidationParameters.ValidAudiences = [$"{apiClientId:D}", $"api://{apiClientId:D}"];
                options.TokenValidationParameters.ValidateIssuer = true;
                options.TokenValidationParameters.ValidateAudience = true;
                options.TokenValidationParameters.ValidateLifetime = true;
                options.TokenValidationParameters.ValidateIssuerSigningKey = true;
            });
        services.AddAuthorization(options =>
        {
            options.DefaultPolicy = new AuthorizationPolicyBuilder(Scheme)
                .RequireAuthenticatedUser()
                .RequireAssertion(context =>
                    Guid.TryParse(context.User.FindFirst("tid")?.Value, out var tokenTenantId) && tokenTenantId == tenantId &&
                    Guid.TryParse(context.User.FindFirst("oid")?.Value, out var tokenObjectId) && tokenObjectId == ownerObjectId &&
                    context.User.FindAll("scp").Any(claim => claim.Value.Split(' ', StringSplitOptions.RemoveEmptyEntries)
                        .Contains("access_as_user", StringComparer.Ordinal)))
                .Build();
        });
    }
}
