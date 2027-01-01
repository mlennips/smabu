using System.Text.Json;
using LIT.Smabu.Infrastructure.Caching;
using LIT.Smabu.UseCases.Backups;
using Npgsql;
using NpgsqlTypes;

namespace LIT.Smabu.Infrastructure.Persistence
{
    public sealed class PostgresBackupRestorer(NpgsqlDataSource dataSource, AggregateCache cache) : IBackupRestorer
    {
        public async Task RestoreAsync(JsonElement backup, CancellationToken cancellationToken)
        {
            var aggregates = BackupValidator.Validate(backup);
            await using var connection = await dataSource.OpenConnectionAsync(cancellationToken);
            await using var transaction = await connection.BeginTransactionAsync(cancellationToken);
            await using (var delete = new NpgsqlCommand("DELETE FROM aggregate_documents", connection, transaction))
            {
                await delete.ExecuteNonQueryAsync(cancellationToken);
            }

            await using (var insert = new NpgsqlCommand("INSERT INTO aggregate_documents (aggregate_type, aggregate_id, body) VALUES (@type, @id, @body)", connection, transaction))
            {
                var type = insert.Parameters.Add("type", NpgsqlDbType.Text);
                var id = insert.Parameters.Add("id", NpgsqlDbType.Uuid);
                var body = insert.Parameters.Add("body", NpgsqlDbType.Jsonb);
                foreach (var aggregate in aggregates)
                {
                    type.Value = aggregate.AggregateType;
                    id.Value = aggregate.AggregateId;
                    body.Value = aggregate.Body.GetRawText();
                    await insert.ExecuteNonQueryAsync(cancellationToken);
                }
            }

            cancellationToken.ThrowIfCancellationRequested();
            try
            {
                await transaction.CommitAsync(CancellationToken.None);
            }
            finally
            {
                cache.Clear();
            }
        }
    }
}
