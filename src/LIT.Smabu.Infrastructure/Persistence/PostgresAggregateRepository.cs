using LIT.Smabu.Core;
using LIT.Smabu.Infrastructure.Exceptions;
using Microsoft.Extensions.Logging;
using Npgsql;
using NpgsqlTypes;

namespace LIT.Smabu.Infrastructure.Persistence
{
    public class PostgresAggregateRepository(
        NpgsqlDataSource dataSource,
        ICurrentUser currentUser,
        ILogger<PostgresAggregateRepository> logger) : IAggregateRepository
    {
        private const string TableName = "aggregate_documents";

        public async Task CreateAsync<TAggregate>(TAggregate aggregate)
            where TAggregate : class, IAggregateRoot<IEntityId<TAggregate>>
        {
            if (aggregate.Meta == null)
            {
                aggregate.UpdateMeta(AggregateMeta.CreateFirst(currentUser));
            }

            await using var connection = await dataSource.OpenConnectionAsync();
            await using var command = connection.CreateCommand();
            command.CommandText = $"""
                INSERT INTO {TableName} (aggregate_type, aggregate_id, body)
                VALUES (@aggregate_type, @aggregate_id, @body)
                """;
            AddAggregateParameters(command, aggregate);
            await command.ExecuteNonQueryAsync();
            logger.LogDebug("Created aggregate {type}/{id} successfully", typeof(TAggregate).Name, aggregate.Id);
        }

        public async Task UpdateAsync<TAggregate>(TAggregate aggregate)
            where TAggregate : class, IAggregateRoot<IEntityId<TAggregate>>
        {
            aggregate.UpdateMeta(aggregate.Meta!.Next(currentUser));

            await using var connection = await dataSource.OpenConnectionAsync();
            await using var command = connection.CreateCommand();
            command.CommandText = $"""
                UPDATE {TableName}
                SET body = @body
                WHERE aggregate_type = @aggregate_type AND aggregate_id = @aggregate_id
                """;
            AddAggregateParameters(command, aggregate);
            var updatedRows = await command.ExecuteNonQueryAsync();
            if (updatedRows == 0)
            {
                throw new AggregateNotFoundException(aggregate.Id);
            }

            logger.LogDebug("Updated aggregate {type}/{id} successfully", typeof(TAggregate).Name, aggregate.Id);
        }

        public async Task DeleteAsync<TAggregate>(TAggregate aggregate)
            where TAggregate : class, IAggregateRoot<IEntityId<TAggregate>>
        {
            await using var connection = await dataSource.OpenConnectionAsync();
            await using var command = connection.CreateCommand();
            command.CommandText = $"""
                DELETE FROM {TableName}
                WHERE aggregate_type = @aggregate_type AND aggregate_id = @aggregate_id
                """;
            command.Parameters.AddWithValue("aggregate_type", typeof(TAggregate).Name);
            command.Parameters.AddWithValue("aggregate_id", aggregate.Id.Value);
            var deletedRows = await command.ExecuteNonQueryAsync();
            if (deletedRows == 0)
            {
                throw new AggregateNotFoundException(aggregate.Id);
            }

            logger.LogDebug("Deleted aggregate {type}/{id} successfully", typeof(TAggregate).Name, aggregate.Id);
        }

        public async Task<TAggregate[]> GetAllAsync<TAggregate>()
            where TAggregate : class, IAggregateRoot<IEntityId<TAggregate>>
        {
            await using var connection = await dataSource.OpenConnectionAsync();
            await using var command = connection.CreateCommand();
            command.CommandText = $"""
                SELECT body
                FROM {TableName}
                WHERE aggregate_type = @aggregate_type
                """;
            command.Parameters.AddWithValue("aggregate_type", typeof(TAggregate).Name);
            var result = await ReadAggregatesAsync<TAggregate>(command);
            logger.LogDebug("Get all aggregates of type {type}: {count} items", typeof(TAggregate).Name, result.Length);
            return result;
        }

        public async Task<TAggregate> GetByAsync<TAggregate>(IEntityId<TAggregate> id)
            where TAggregate : class, IAggregateRoot<IEntityId<TAggregate>>
        {
            await using var connection = await dataSource.OpenConnectionAsync();
            await using var command = connection.CreateCommand();
            command.CommandText = $"""
                SELECT body
                FROM {TableName}
                WHERE aggregate_type = @aggregate_type AND aggregate_id = @aggregate_id
                """;
            command.Parameters.AddWithValue("aggregate_type", typeof(TAggregate).Name);
            command.Parameters.AddWithValue("aggregate_id", id.Value);
            var result = await ReadAggregatesAsync<TAggregate>(command);
            logger.LogDebug("Get aggregate {type}/{id}", typeof(TAggregate).Name, id);
            return result.SingleOrDefault() ?? throw new AggregateNotFoundException(id);
        }

        public async Task<TAggregate[]> GetByAsync<TAggregate>(IEnumerable<IEntityId<TAggregate>> ids)
            where TAggregate : class, IAggregateRoot<IEntityId<TAggregate>>
        {
            var aggregateIds = ids.Select(id => id.Value).Distinct().ToArray();
            if (aggregateIds.Length == 0)
            {
                return [];
            }

            await using var connection = await dataSource.OpenConnectionAsync();
            await using var command = connection.CreateCommand();
            command.CommandText = $"""
                SELECT body
                FROM {TableName}
                WHERE aggregate_type = @aggregate_type AND aggregate_id = ANY(@aggregate_ids)
                """;
            command.Parameters.AddWithValue("aggregate_type", typeof(TAggregate).Name);
            command.Parameters.AddWithValue("aggregate_ids", aggregateIds);
            var result = await ReadAggregatesAsync<TAggregate>(command);
            logger.LogDebug("Get aggregates of type {type} by ids. Found {found}/{requested}",
                typeof(TAggregate).Name, result.Length, aggregateIds.Length);
            return result;
        }

        public async Task<int> CountAsync<TAggregate>()
            where TAggregate : class, IAggregateRoot<IEntityId<TAggregate>>
        {
            await using var connection = await dataSource.OpenConnectionAsync();
            await using var command = connection.CreateCommand();
            command.CommandText = $"SELECT COUNT(*) FROM {TableName} WHERE aggregate_type = @aggregate_type";
            command.Parameters.AddWithValue("aggregate_type", typeof(TAggregate).Name);
            var count = (long)(await command.ExecuteScalarAsync())!;
            logger.LogDebug("Count aggregates of type {type}: {count}", typeof(TAggregate).Name, count);
            return checked((int)count);
        }

        public async Task<TAggregate[]> ApplySpecificationTask<TAggregate>(Specification<TAggregate> specification)
            where TAggregate : class, IAggregateRoot<IEntityId<TAggregate>>
        {
            var aggregates = await GetAllAsync<TAggregate>();
            var result = Specifications.SpecificationEvaluator.GetQuery(aggregates.AsQueryable(), specification).ToArray();
            logger.LogDebug("Get aggregates of type {type} by specification '{specification}': {items} items",
                typeof(TAggregate).Name, specification.GetType().Name, result.Length);
            return result;
        }

        private static void AddAggregateParameters<TAggregate>(NpgsqlCommand command, TAggregate aggregate)
            where TAggregate : class, IAggregateRoot<IEntityId<TAggregate>>
        {
            command.Parameters.AddWithValue("aggregate_type", typeof(TAggregate).Name);
            command.Parameters.AddWithValue("aggregate_id", aggregate.Id.Value);
            var bodyParameter = command.Parameters.Add("body", NpgsqlDbType.Jsonb);
            bodyParameter.Value = AggregateJsonConverter.ConvertToJson(aggregate);
        }

        private static async Task<TAggregate[]> ReadAggregatesAsync<TAggregate>(NpgsqlCommand command)
            where TAggregate : class, IAggregateRoot<IEntityId<TAggregate>>
        {
            var result = new List<TAggregate>();
            await using var reader = await command.ExecuteReaderAsync();
            while (await reader.ReadAsync())
            {
                result.Add(AggregateJsonConverter.ConvertFromJson<TAggregate>(reader.GetString(0)));
            }

            return [.. result];
        }
    }
}
