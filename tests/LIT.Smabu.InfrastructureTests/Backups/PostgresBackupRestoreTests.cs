using System.Text.Json;
using LIT.Smabu.Core;
using LIT.Smabu.Domain.CatalogAggregate;
using LIT.Smabu.Domain.CustomerAggregate;
using LIT.Smabu.Infrastructure.Caching;
using LIT.Smabu.Infrastructure.Persistence;
using LIT.Smabu.UseCases.Backups;
using Microsoft.Extensions.Logging.Abstractions;
using Moq;
using Npgsql;

namespace LIT.Smabu.InfrastructureTests.Backups
{
    [TestClass]
    public class PostgresBackupRestoreTests
    {
        [TestMethod]
        public async Task Restore_ReplacesAllDataAndInvalidatesLoadedCache()
        {
            await WithIsolatedSchema(async dataSource =>
            {
                var original = new Catalog(new CatalogId(Guid.NewGuid()), "Original", []);
                var replacement = new Catalog(new CatalogId(Guid.NewGuid()), "Restored", []);
                await Insert(dataSource, replacement);
                await using (var addField = dataSource.CreateCommand("UPDATE aggregate_documents SET body = body || '{\"futureField\": \"preserved\"}'::jsonb"))
                    await addField.ExecuteNonQueryAsync();
                var exported = await new CreateBackup(new PostgresBackupReader(dataSource), TimeProvider.System).ExecuteAsync(CancellationToken.None);
                var backup = JsonSerializer.SerializeToElement(exported, new JsonSerializerOptions { PropertyNamingPolicy = JsonNamingPolicy.CamelCase });
                await using (var delete = dataSource.CreateCommand("DELETE FROM aggregate_documents")) await delete.ExecuteNonQueryAsync();
                await Insert(dataSource, original);
                var store = new Mock<IAggregateRepository>();
                store.SetupSequence(x => x.GetAllAsync<Catalog>()).ReturnsAsync([original]).ReturnsAsync([replacement]);
                var factory = new Mock<IAggregateRepositoryFactory>();
                factory.Setup(x => x.Create()).Returns(store.Object);
                var cache = new AggregateCache(NullLogger<AggregateCache>.Instance, factory.Object);
                cache.Clear();
                Assert.AreEqual("Original", (await cache.GetAllAsync<Catalog>()).Single().Name);

                await new PostgresBackupRestorer(dataSource, cache).RestoreAsync(backup, CancellationToken.None);

                var restored = await new PostgresBackupReader(dataSource).ReadAsync(CancellationToken.None);
                Assert.AreEqual(1, restored.Count);
                Assert.AreEqual(replacement.Id.Value, restored[0].AggregateId);
                Assert.AreEqual("Restored", restored[0].Body.GetProperty("Name").GetString());
                Assert.AreEqual("preserved", restored[0].Body.GetProperty("futureField").GetString());
                Assert.AreEqual("Restored", (await cache.GetAllAsync<Catalog>()).Single().Name);
            });
        }

        [TestMethod]
        public async Task Restore_WhenInsertFails_RollsBackDeletionAndPriorInserts()
        {
            await WithIsolatedSchema(async dataSource =>
            {
                var original = new Catalog(new CatalogId(Guid.NewGuid()), "Original", []);
                var replacement = new Catalog(new CatalogId(Guid.NewGuid()), "Replacement", []);
                var customer = Customer.Create(new CustomerId(Guid.NewGuid()), new CustomerNumber(1), "Customer", "");
                await Insert(dataSource, original);
                await using (var constraint = dataSource.CreateCommand("ALTER TABLE aggregate_documents ADD CONSTRAINT reject_customer CHECK (aggregate_type <> 'Customer')"))
                    await constraint.ExecuteNonQueryAsync();
                var factory = new Mock<IAggregateRepositoryFactory>();
                var cache = new AggregateCache(NullLogger<AggregateCache>.Instance, factory.Object);

                await Assert.ThrowsExactlyAsync<PostgresException>(() =>
                    new PostgresBackupRestorer(dataSource, cache).RestoreAsync(Backup(replacement, customer), CancellationToken.None));

                var remaining = await new PostgresBackupReader(dataSource).ReadAsync(CancellationToken.None);
                Assert.AreEqual(1, remaining.Count);
                Assert.AreEqual(original.Id.Value, remaining[0].AggregateId);
                Assert.AreEqual("Original", remaining[0].Body.GetProperty("Name").GetString());
            });
        }

        private static async Task WithIsolatedSchema(Func<NpgsqlDataSource, Task> test)
        {
            var connectionString = Environment.GetEnvironmentVariable("SMABU_RESTORE_TEST_CONNECTION");
            if (string.IsNullOrEmpty(connectionString))
            {
                Assert.Inconclusive("Set SMABU_RESTORE_TEST_CONNECTION to an isolated test database to run PostgreSQL restore tests.");
                return;
            }

            var schema = "restore_test_" + Guid.NewGuid().ToString("N");
            await using var admin = NpgsqlDataSource.Create(connectionString);
            await using (var create = admin.CreateCommand($"CREATE SCHEMA {schema}")) await create.ExecuteNonQueryAsync();
            try
            {
                var builder = new NpgsqlConnectionStringBuilder(connectionString) { SearchPath = schema };
                await using var dataSource = NpgsqlDataSource.Create(builder.ConnectionString);
                await new PostgresDatabaseInitializer(dataSource, NullLogger<PostgresDatabaseInitializer>.Instance).InitializeAsync();
                await test(dataSource);
            }
            finally
            {
                await using var drop = admin.CreateCommand($"DROP SCHEMA {schema} CASCADE");
                await drop.ExecuteNonQueryAsync();
            }
        }

        private static async Task Insert(NpgsqlDataSource dataSource, Catalog catalog)
        {
            await using var command = dataSource.CreateCommand("INSERT INTO aggregate_documents VALUES (@type, @id, @body::jsonb)");
            command.Parameters.AddWithValue("type", nameof(Catalog));
            command.Parameters.AddWithValue("id", catalog.Id.Value);
            command.Parameters.AddWithValue("body", AggregateJsonConverter.ConvertToJson(catalog));
            await command.ExecuteNonQueryAsync();
        }

        private static JsonElement Backup(params IAggregateRoot[] aggregates) => JsonSerializer.SerializeToElement(new
        {
            formatVersion = 1,
            createdAtUtc = DateTimeOffset.UtcNow,
            aggregateCount = aggregates.Length,
            aggregates = aggregates.Select(a => new
            {
                aggregateType = a.GetType().Name,
                aggregateId = a.DisplayId,
                body = JsonSerializer.Deserialize<JsonElement>(AggregateJsonConverter.ConvertToJson(a))
            }).ToArray()
        });
    }
}
