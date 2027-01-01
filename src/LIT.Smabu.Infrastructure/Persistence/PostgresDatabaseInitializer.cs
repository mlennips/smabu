using Microsoft.Extensions.Logging;
using Npgsql;

namespace LIT.Smabu.Infrastructure.Persistence
{
    public class PostgresDatabaseInitializer(NpgsqlDataSource dataSource, ILogger<PostgresDatabaseInitializer> logger)
    {
        public async Task InitializeAsync(CancellationToken cancellationToken = default)
        {
            await using var command = dataSource.CreateCommand("""
                CREATE TABLE IF NOT EXISTS aggregate_documents (
                    aggregate_type text NOT NULL,
                    aggregate_id uuid NOT NULL,
                    body jsonb NOT NULL,
                    CONSTRAINT pk_aggregate_documents PRIMARY KEY (aggregate_type, aggregate_id)
                )
                """);
            await command.ExecuteNonQueryAsync(cancellationToken);
            logger.LogInformation("PostgreSQL aggregate storage is ready.");
        }
    }
}
