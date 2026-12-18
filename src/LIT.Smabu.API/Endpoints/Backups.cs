using System.Globalization;
using System.Text.Json;
using System.Text.Json.Serialization;
using LIT.Smabu.UseCases.Backups;

namespace LIT.Smabu.API.Endpoints
{
    public static class Backups
    {
        public static void RegisterBackupsEndpoints(this IEndpointRouteBuilder routes)
        {
            routes.MapGroup("/backups")
                .WithTags("Backups")
                .RequireAuthorization()
                .MapGet("/", async (CreateBackup createBackup, HttpContext context, CancellationToken cancellationToken) =>
                {
                    var backup = await createBackup.ExecuteAsync(cancellationToken);
                    var json = JsonSerializer.SerializeToUtf8Bytes(backup, BackupJsonContext.Default.BackupResponse);
                    var timestamp = backup.CreatedAtUtc.ToString("yyyyMMdd'T'HHmmssfff'Z'", CultureInfo.InvariantCulture);
                    context.Response.Headers.CacheControl = "no-store";
                    return Results.File(json, "application/json", $"smabu-backup-{timestamp}.json");
                })
                .Produces<Microsoft.AspNetCore.Http.HttpResults.FileContentHttpResult>(StatusCodes.Status200OK, "application/json");
        }
    }

    [JsonSourceGenerationOptions(PropertyNamingPolicy = JsonKnownNamingPolicy.CamelCase, WriteIndented = true)]
    [JsonSerializable(typeof(BackupResponse))]
    internal sealed partial class BackupJsonContext : JsonSerializerContext;
}
