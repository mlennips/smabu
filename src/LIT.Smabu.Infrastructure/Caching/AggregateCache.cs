using LIT.Smabu.Core;
using LIT.Smabu.Infrastructure.Messaging;
using MediatR;
using Microsoft.Extensions.Caching.Memory;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Logging;
using System;
using System.Collections.Concurrent;
using System.Collections.Generic;
using System.Linq;
using System.Reflection;
using System.Text;
using System.Threading.Tasks;

namespace LIT.Smabu.Infrastructure.Caching
{
    public class AggregateCache(ILogger<AggregateCache> logger,
        Persistence.IAggregateRepositoryFactory aggregateStoreFactory) : IAggregateCache,
            IRequestHandler<InformativeNotification.AggregateCreatedEvent, VoidResult>,
            IRequestHandler<InformativeNotification.AggregateUpdatedEvent, VoidResult>,
            IRequestHandler<InformativeNotification.AggregateDeletedEvent, VoidResult>
    {
        readonly static ConcurrentDictionary<Type, ConcurrentDictionary<Guid, IAggregateRoot>> _cache = new();
        readonly static ConcurrentDictionary<Type, SemaphoreSlim> _cacheLocks = new();

        public void Clear() => _cache.Clear();

        public async Task<TAggregate[]> GetAllAsync<TAggregate>()
            where TAggregate : class, IAggregateRoot<IEntityId<TAggregate>>
        {
            var allItems = await BrowseAsync<TAggregate>();
            return [.. allItems];
        }

        public async Task<TAggregate> GetByAsync<TAggregate>(IEntityId<TAggregate> id)
            where TAggregate : class, IAggregateRoot<IEntityId<TAggregate>>
        {
            var cache = await EnsureCacheAsync<TAggregate>();
            var result = cache.TryGetValue(id.Value, out IAggregateRoot? value)
                ? value as TAggregate 
                : null;
            return result ?? throw new InvalidOperationException($"Aggregate with Id {id.Value} not found");
        }

        public async Task<TAggregate[]> GetByAsync<TAggregate>(IEnumerable<IEntityId<TAggregate>> ids)
            where TAggregate : class, IAggregateRoot<IEntityId<TAggregate>>
        {
            var cache = await EnsureCacheAsync<TAggregate>();
            var result = cache.Values.OfType<TAggregate>()
                .Where(x => ids.Contains(x.Id));
            return [.. result];
        }

        public async Task<TAggregate[]> ApplySpecificationTask<TAggregate>(Specification<TAggregate> specification)
            where TAggregate : class, IAggregateRoot<IEntityId<TAggregate>>
        {
            var result = await BrowseAsync(specification);
            return [.. result];
        }

        public async Task<int> CountAsync<TAggregate>()
            where TAggregate : class, IAggregateRoot<IEntityId<TAggregate>>
        {
            var cache = await EnsureCacheAsync<TAggregate>();
            return cache.Count;
        }

        #region RequestHandlers

        public async Task<VoidResult> Handle(InformativeNotification.AggregateCreatedEvent request, CancellationToken cancellationToken)
        {
            logger.LogInformation("Aggregate created: {aggregate}", request.Aggregate);
            if (request.Aggregate is not IAggregateRoot<IEntityId> aggregate)
            {
                throw new InvalidOperationException("Aggregate must implement IAggregateRoot<IEntityId>");
            }
            var cache = await EnsureCacheAsync(request.Aggregate.GetType());
            cache[aggregate.Id.Value] = request.Aggregate;
            return Result.Void();
        }

        public async Task<VoidResult> Handle(InformativeNotification.AggregateUpdatedEvent request, CancellationToken cancellationToken)
        {
            logger.LogInformation("Aggregate updated: {aggregate}", request.Aggregate);
            if (request.Aggregate is not IAggregateRoot<IEntityId> aggregate)
            {
                throw new InvalidOperationException("Aggregate must implement IAggregateRoot<IEntityId>");
            }
            var cache = await EnsureCacheAsync(request.Aggregate.GetType());
            cache[aggregate.Id.Value] = request.Aggregate;
            return Result.Void();
        }

        public async Task<VoidResult> Handle(InformativeNotification.AggregateDeletedEvent request, CancellationToken cancellationToken)
        {
            logger.LogInformation("Aggregate deleted: {aggregate}", request.Aggregate);
            if (request.Aggregate is not IAggregateRoot<IEntityId> aggregate)
            {
                throw new InvalidOperationException("Aggregate must implement IAggregateRoot<IEntityId>");
            }
            var cache = await EnsureCacheAsync(request.Aggregate.GetType());
            cache.TryRemove(aggregate.Id.Value, out _);
            return Result.Void();
        }

        #endregion

        #region CacheHandling

        private async Task<ConcurrentDictionary<Guid, IAggregateRoot>> EnsureCacheAsync(Type aggregateType)
        {
            var method = typeof(AggregateCache).GetMethod(nameof(EnsureCacheAsync), BindingFlags.NonPublic | BindingFlags.Instance, []);
            var methodGeneric = method!.MakeGenericMethod(aggregateType);
            var result = await (Task<ConcurrentDictionary<Guid, IAggregateRoot>>)methodGeneric!.Invoke(this, null)!;
            return result;
        }

        private async Task<ConcurrentDictionary<Guid, IAggregateRoot>> EnsureCacheAsync<TAggregate>()
            where TAggregate : class, IAggregateRoot<IEntityId<TAggregate>>
        {
            var type = typeof(TAggregate);
            if (_cache.TryGetValue(type, out var cache))
            {
                return cache;
            }

            var cacheLock = _cacheLocks.GetOrAdd(type, _ => new SemaphoreSlim(1, 1));
            await cacheLock.WaitAsync();
            try
            {
                if (_cache.TryGetValue(type, out cache))
                {
                    return cache;
                }

                logger.LogInformation("Creating cache for type {type}", type.Name);
                var allItems = await LoadFromStoreAsync<TAggregate>();
                cache = new ConcurrentDictionary<Guid, IAggregateRoot>(
                    allItems.Select(item => new KeyValuePair<Guid, IAggregateRoot>(item.Id.Value, item)));
                _cache[type] = cache;
                return cache;
            }
            finally
            {
                cacheLock.Release();
            }
        }

        private async Task<TAggregate[]> LoadFromStoreAsync<TAggregate>() where TAggregate : class, IAggregateRoot<IEntityId<TAggregate>>
        {
            var repository = aggregateStoreFactory.Create();
            var result = await repository.GetAllAsync<TAggregate>();
            return result;
        }

        #endregion

        #region Private
        private async Task<IEnumerable<TAggregate>> BrowseAsync<TAggregate>(Specification<TAggregate>? specification = null)
            where TAggregate : class, IAggregateRoot<IEntityId<TAggregate>>
        {
            var cache = await EnsureCacheAsync<TAggregate>();
            var values = cache.Values.OfType<TAggregate>().AsQueryable();
            TAggregate[]? result;
            if (specification != null)
            {
                result = [.. Specifications.SpecificationEvaluator.GetQuery(values, specification)];
            }
            else
            {
                result = [.. values];
            }
            return result;
        }
        #endregion
    }
}
