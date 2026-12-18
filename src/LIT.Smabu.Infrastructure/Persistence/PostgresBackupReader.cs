using System.Text.Json;
using LIT.Smabu.UseCases.Backups;
using Npgsql;

namespace LIT.Smabu.Infrastructure.Persistence
{
    public sealed class PostgresBackupReader(NpgsqlDataSource dataSource) : IBackupReader
    {
        public async Task<IReadOnlyList<BackupAggregate>> ReadAsync(CancellationToken cancellationToken)
        {
            await using var command = dataSource.CreateCommand("""
                SELECT aggregate_type, aggregate_id, body::text
                FROM aggregate_documents
                ORDER BY aggregate_type, aggregate_id
                """);
            await using var reader = await command.ExecuteReaderAsync(cancellationToken);
            var aggregates = new List<BackupAggregate>();
            while (await reader.ReadAsync(cancellationToken))
            {
                using var body = JsonDocument.Parse(reader.GetString(2));
                aggregates.Add(new BackupAggregate(reader.GetString(0), reader.GetGuid(1), body.RootElement.Clone()));
            }

            return aggregates;
        }
    }
}
