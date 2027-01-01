using System.Text.Json;

namespace LIT.Smabu.UseCases.Backups
{
    public sealed record BackupResponse(
        int FormatVersion,
        DateTimeOffset CreatedAtUtc,
        int AggregateCount,
        IReadOnlyList<BackupAggregate> Aggregates);

    public sealed record BackupAggregate(string AggregateType, Guid AggregateId, JsonElement Body);
}
